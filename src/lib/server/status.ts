import 'server-only';
import { env } from './env';
import { crmConfigured } from './crm';

/**
 * The owner's manual switch ("Settings" tab in the Google Sheet: Delivery = YES/NO, Pickup = YES/NO, Message).
 * Anything that goes wrong reading it keeps the shop OPEN (a Google hiccup must never block orders).
 * Emergency override without the Sheet: set ORDERS_DELIVERY_PAUSED=1 / ORDERS_PICKUP_PAUSED=1 in Vercel.
 */
export type OrderStatus = { delivery: boolean; pickup: boolean; message: string; soldOut: Record<string, string> };

/** Open/closed switches, message and sold-out dishes as set in the CRM. null = could not reach it (the Sheet answers instead). */
async function readCrm(): Promise<OrderStatus | null> {
  try {
    const res = await fetch(`${process.env.CRM_URL!.replace(/\/+$/, '')}/api/integration/status`, {
      headers: { Authorization: `Bearer ${process.env.CRM_SYNC_SECRET}` }, cache: 'no-store', signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const o = (await res.json()) as { delivery?: boolean; pickup?: boolean; message?: string; soldOut?: string[] };
    if (typeof o.delivery !== 'boolean' || typeof o.pickup !== 'boolean') return null;
    const soldOut: Record<string, string> = {};
    for (const id of Array.isArray(o.soldOut) ? o.soldOut : []) soldOut[String(id)] = '';
    return { delivery: o.delivery, pickup: o.pickup, message: String(o.message || '').slice(0, 160), soldOut };
  } catch { return null; }
}

let cache: { at: number; v: OrderStatus } | null = null;
const TTL = 15_000;

export async function getOrderStatus(): Promise<OrderStatus> {
  const forcedDelivery = process.env.ORDERS_DELIVERY_PAUSED !== '1';
  const forcedPickup = process.env.ORDERS_PICKUP_PAUSED !== '1';
  if (!cache || Date.now() - cache.at > TTL) {
    let v: OrderStatus = { delivery: true, pickup: true, message: '', soldOut: {} };
    const url = env.appsScriptUrl();
    const fromCrm = crmConfigured() ? await readCrm() : null;   // the CRM is the control panel once it is linked
    if (fromCrm) v = fromCrm;
    else if (url) {
      try {
        const res = await fetch(`${url}${url.includes('?') ? '&' : '?'}action=status&secret=${encodeURIComponent(env.appsScriptSecret())}`, {
          redirect: 'follow', cache: 'no-store', signal: AbortSignal.timeout(5000),
        });
        const o = (await res.json()) as { ok?: boolean; delivery?: string; pickup?: string; message?: string; soldOut?: { id?: string; note?: string }[] };
        if (o.ok) {
          const soldOut: Record<string, string> = {};
          for (const x of Array.isArray(o.soldOut) ? o.soldOut : []) if (x?.id) soldOut[String(x.id)] = String(x.note || '').slice(0, 80);
          v = { delivery: String(o.delivery).toUpperCase() !== 'NO', pickup: String(o.pickup).toUpperCase() !== 'NO', message: String(o.message || '').slice(0, 160), soldOut };
        }
      } catch { /* keep open */ }
    }
    cache = { at: Date.now(), v };
  }
  return { delivery: cache.v.delivery && forcedDelivery, pickup: cache.v.pickup && forcedPickup, message: cache.v.message, soldOut: cache.v.soldOut };
}
