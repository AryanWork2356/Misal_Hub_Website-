import 'server-only';
import { SHOP } from '@/lib/pricing';
import { buildSaveOrder } from '@/lib/petpooja/payload';
import { readNetworkError, readResponse, type Outcome } from '@/lib/petpooja/outcome';
import type { PosOrder } from '@/lib/petpooja/types';
import { notifySheet } from '@/lib/server/sheet';
import { callbackUrl, posMapping, type PetpoojaConfig } from './config';
import { posSheet } from './store';

async function saveOrder(c: PetpoojaConfig, payload: Record<string, unknown>): Promise<Outcome> {
  try {
    const res = await fetch(c.saveOrderUrl, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(c.timeoutMs),
    });
    return readResponse(res.status, await res.text());
  } catch (e) {
    return readNetworkError(e);
  }
}

/**
 * Sends one paid order to the POS, at most once. The Sheet's claim is the lock: whoever does not win it does nothing.
 * Safe to call any number of times, from the payment webhook and from the retry job.
 */
export async function deliver(c: PetpoojaConfig, razorpayOrderId: string): Promise<string> {
  const claim = await posSheet<{ claimed: boolean; reason?: string; attempt: number; order: PosOrder }>('pos_claim', { razorpayOrderId });
  if (!claim) return 'sheet unavailable';
  if (!claim.claimed) return `not sent: ${claim.reason}`;
  const { order, attempt } = claim;
  const report = async (o: Outcome) => {
    const outcome = o.outcome === 'unknown' && c.retryUnknown ? 'retry' : o.outcome;
    await posSheet('pos_result', { razorpayOrderId, attempt, outcome, ...('error' in o ? { error: o.error } : { petpoojaOrderId: o.petpoojaOrderId }) });
    if (outcome !== 'sent') console.error('[petpooja]', order.ref, outcome, 'error' in o ? o.error : '');
    return outcome;
  };

  // the normal "paid" step (same call the live checkout makes; the script ignores repeats). Nothing is sent until it has worked.
  if (!(await notifySheet({ action: 'order_paid', razorpayOrderId, paymentId: order.paymentId }))) {
    return report({ outcome: 'retry', error: 'The order could not be marked Paid in the Sheet.' });
  }
  let built;
  try {
    built = buildSaveOrder(order, posMapping(), c, { name: SHOP.name, address: SHOP.address, contact: SHOP.phone.replace(/\D/g, '').slice(-10) }, callbackUrl(c, order.ref));
  } catch (e) {
    return report({ outcome: 'failed', error: `Order could not be prepared: ${(e as Error).message}` });
  }
  if (!built.ok) return report({ outcome: 'failed', error: built.error });
  return report(await saveOrder(c, built.payload));
}
