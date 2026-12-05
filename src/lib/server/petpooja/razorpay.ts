import 'server-only';
import { createHmac } from 'node:crypto';
import { env } from '@/lib/server/env';
import { sameSecret } from './config';

export const signedByRazorpay = (secret: string, rawBody: string, signature: string) =>
  !!signature && sameSecret(createHmac('sha256', secret).update(rawBody).digest('hex'), signature);

export type RzpPayment = { id: string; order_id: string; amount: number; amount_refunded?: number; status: string; currency: string };

/** Ask Razorpay itself about a payment, so we never rely only on what a message claims. null = could not ask. */
export async function fetchPayment(paymentId: string): Promise<RzpPayment | null> {
  if (!/^pay_[A-Za-z0-9]+$/.test(paymentId)) return null;
  try {
    const auth = Buffer.from(`${env.razorpayKeyId()}:${env.razorpayKeySecret()}`).toString('base64');
    const res = await fetch(`${env.razorpayApiBase()}/v1/payments/${paymentId}`, { headers: { Authorization: `Basic ${auth}` }, cache: 'no-store', signal: AbortSignal.timeout(6000) });
    if (!res.ok) { console.error('[petpooja] Razorpay lookup failed: HTTP', res.status); return null; }
    return (await res.json()) as RzpPayment;
  } catch (e) {
    console.error('[petpooja] Razorpay lookup failed:', (e as Error).message);
    return null;
  }
}
