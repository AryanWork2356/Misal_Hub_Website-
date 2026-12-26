import 'server-only';

/**
 * Optional link to the CRM (Misal Hub OS). Every order, payment, franchise application and bulk request is ALSO sent there,
 * so staff manage everything in one app. The Google Sheet stays as the backup copy and is always written first.
 * Switched off until CRM_URL and CRM_SYNC_SECRET are set. A CRM problem is logged and never stops a customer or loses an order.
 */
type CrmPath = '/api/integration/web-order' | '/api/integration/lead' | '/api/integration/customer';

export const crmConfigured = () => !!(process.env.CRM_URL && process.env.CRM_SYNC_SECRET);

export async function sendToCrm(path: CrmPath, payload: Record<string, unknown>): Promise<boolean> {
  return (await askCrm(path, payload)) !== null;
}

/** Same call, when the answer matters. null = the CRM is not linked or did not accept it. */
export async function askCrm<T = Record<string, unknown>>(path: CrmPath, payload: Record<string, unknown>): Promise<T | null> {
  const base = process.env.CRM_URL;
  const secret = process.env.CRM_SYNC_SECRET;
  if (!base || !secret) return null;
  try {
    const res = await fetch(`${base.replace(/\/+$/, '')}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${secret}` },
      body: JSON.stringify(payload),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error('[crm] rejected', path, String(payload.event || payload.kind || ''), res.status);
    return res.ok ? (await res.json().catch(() => ({}))) as T : null;
  } catch (e) {
    console.error('[crm] request failed', path, (e as Error).message);
    return null;
  }
}
