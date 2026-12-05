/**
 * What a Save Order attempt means for duplicates:
 *   sent    Petpooja saved it
 *   retry   it certainly did NOT reach Petpooja, so sending again is safe
 *   failed  Petpooja refused it; sending the same thing again will not help
 *   unknown it may have been saved. The documentation promises no duplicate rejection, so do not resend.
 */
export type Outcome =
  | { outcome: 'sent'; petpoojaOrderId: string }
  | { outcome: 'retry' | 'failed' | 'unknown'; error: string };

export function readResponse(status: number, body: string): Outcome {
  let r: { success?: unknown; orderID?: unknown; message?: unknown; errorCode?: unknown; validation_errors?: unknown } | null = null;
  try { r = JSON.parse(body); } catch { /* not JSON */ }
  const said = r && r.success != null ? String(r.success) : '';
  if (said === '1') return { outcome: 'sent', petpoojaOrderId: String(r!.orderID ?? '') };
  if (status === 429) return { outcome: 'retry', error: 'Petpooja asked us to slow down (HTTP 429).' };
  if (said === '0' && status < 500) {
    const detail = r!.validation_errors ? ` ${JSON.stringify(r!.validation_errors)}` : '';
    return { outcome: 'failed', error: `Petpooja refused the order: ${String(r!.errorCode ?? '')} ${String(r!.message ?? '')}${detail}`.trim().slice(0, 400) };
  }
  if (status >= 400 && status < 500) return { outcome: 'failed', error: `Petpooja rejected the request (HTTP ${status}). Check the address and credentials.` };
  return { outcome: 'unknown', error: `Unclear answer from Petpooja (HTTP ${status}).` };
}

/** errors raised before a single byte of the order can have left */
const NEVER_LEFT = new Set(['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'ENETUNREACH', 'EHOSTUNREACH', 'UND_ERR_CONNECT_TIMEOUT']);

export function readNetworkError(e: unknown): Outcome {
  const err = e as { name?: string; message?: string; code?: string; cause?: { code?: string; errors?: { code?: string }[] } };
  const code = err?.cause?.code ?? err?.cause?.errors?.[0]?.code ?? err?.code ?? '';
  if (NEVER_LEFT.has(code)) return { outcome: 'retry', error: `Could not connect to Petpooja (${code}).` };
  const what = err?.name === 'TimeoutError' ? 'no answer in time' : code || err?.message || 'connection problem';
  return { outcome: 'unknown', error: `The order was sent but the result is unknown: ${what}.` };
}
