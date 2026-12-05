import { after } from 'next/server';
import { json } from '@/lib/server/guard';
import { petpoojaConfig } from '@/lib/server/petpooja/config';
import { deliver } from '@/lib/server/petpooja/deliver';
import { fetchPayment, signedByRazorpay } from '@/lib/server/petpooja/razorpay';
import { posSheet } from '@/lib/server/petpooja/store';

export const maxDuration = 60;

type Entity = { id?: string; order_id?: string; payment_id?: string; error_description?: string };
type Event = { event?: string; payload?: { payment?: { entity?: Entity }; refund?: { entity?: Entity } } };

/**
 * A SECOND Razorpay webhook, used only by the Petpooja integration; /api/razorpay/webhook is unchanged.
 * Events: payment.captured, order.paid, payment.failed, refund.processed.
 * An error answer (503) makes Razorpay deliver the event again, so nothing is lost if the Sheet is down.
 */
export async function POST(req: Request) {
  const c = petpoojaConfig();
  if (!c) return json({ ok: false }, 404);
  const raw = await req.text();
  if (!signedByRazorpay(c.webhookSecret, raw, req.headers.get('x-razorpay-signature') || '')) return json({ ok: false }, 400);
  let e: Event;
  try { e = JSON.parse(raw); } catch { return json({ ok: false }, 400); }

  const payment = e.payload?.payment?.entity;
  const later = (ok: unknown) => (ok ? json({ ok: true }) : json({ ok: false, error: 'try again' }, 503));

  if (e.event === 'payment.failed') {
    if (!payment?.order_id) return json({ ok: true, ignored: true });
    return later(await posSheet('pos_payment', { event: 'failed', razorpayOrderId: payment.order_id, paymentId: payment.id ?? '', reason: String(payment.error_description ?? '').slice(0, 150) }));
  }

  const paid = e.event === 'payment.captured' || e.event === 'order.paid';
  if (!paid && e.event !== 'refund.processed') return json({ ok: true, ignored: true });
  const paymentId = payment?.id || e.payload?.refund?.entity?.payment_id || '';
  if (!paymentId) return json({ ok: true, ignored: true });

  const real = await fetchPayment(paymentId);
  if (!real) return later(false);
  if (!real.order_id || real.currency !== 'INR') return json({ ok: true, ignored: true });

  if (!paid) {
    return later(await posSheet('pos_payment', { event: 'refunded', razorpayOrderId: real.order_id, paymentId: real.id, refundedPaise: real.amount_refunded ?? 0 }));
  }
  if (real.status !== 'captured') return json({ ok: true, ignored: `payment is ${real.status}` });
  const saved = await posSheet<{ found: boolean; accepted?: boolean; reason?: string }>('pos_payment', { event: 'captured', razorpayOrderId: real.order_id, paymentId: real.id, amountPaise: real.amount });
  if (!saved) return later(false);
  if (!saved.found || !saved.accepted) return json({ ok: true, ignored: saved.reason ?? 'unknown order' });
  after(() => deliver(c, real.order_id));        // answer Razorpay first, then talk to the POS
  return json({ ok: true });
}
