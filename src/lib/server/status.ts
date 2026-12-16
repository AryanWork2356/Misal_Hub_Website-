import 'server-only';
import { env } from './env';
import { crmConfigured } from './crm';
import { DEFAULT_HOURS, validHhmm, type ShopHours } from '../hours';
import { DELIVERY, type DeliveryRules } from '../delivery';

/**
 * The owner's manual switch ("Settings" tab in the Google Sheet: Delivery = YES/NO, Pickup = YES/NO, Message).
 * Anything that goes wrong reading it keeps the shop OPEN (a Google hiccup must never block orders).
 * Emergency override without the Sheet: set ORDERS_DELIVERY_PAUSED=1 / ORDERS_PICKUP_PAUSED=1 in Vercel.
 */
export type OrderStatus = { delivery: boolean; pickup: boolean; message: string; soldOut: Record<string, string>; hours: ShopHours; fees: DeliveryRules };

const fee = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 2000 ? Math.round(v) : fallback);

/** Opening hours and delivery fees as set in the CRM (Settings). Anything missing or odd keeps the built-in value. */
function rulesFrom(o: { hours?: { open?: unknown; close?: unknown }; deliveryRules?: { maxKm?: unknown; nearFee?: unknown; farFee?: unknown } }) {
  const h = o.hours ?? {};
  const hours: ShopHours = validHhmm(h.open) && validHhmm(h.close) ? { open: h.open, close: h.close } : DEFAULT_HOURS;
  const d = o.deliveryRules ?? {};
  const maxKm = typeof d.maxKm === 'number' && d.maxKm >= 1 && d.maxKm <= 50 ? d.maxKm : DELIVERY.maxKm;
  const fees: DeliveryRules = { ...DELIVERY, maxKm, nearFee: fee(d.nearFee, DELIVERY.nearFee), farFee: fee(d.farFee, DELIVERY.farFee) };
  return { hours, fees };
}

/** Open/closed switches, message and sold-out dishes as set in the CRM. null = could not reach it right now. */
async function readCrmOnce(): Promise<OrderStatus | null> {
  try {
    const res = await fetch(`${process.env.CRM_URL!.replace(/\/+$/, '')}/api/integration/status`, {
      headers: { Authorization: `Bearer ${process.env.CRM_SYNC_SECRET}` }, cache: 'no-store', signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const o = (await res.json()) as { delivery?: boolean; pickup?: boolean; message?: string; soldOut?: string[]; hours?: { open?: unknown; close?: unknown }; deliveryRules?: { maxKm?: unknown; nearFee?: unknown; farFee?: unknown } };
    if (typeof o.delivery !== 'boolean' || typeof o.pickup !== 'boolean') return null;
    const soldOut: Record<string, string> = {};
    for (const id of Array.isArray(o.soldOut) ? o.soldOut : []) soldOut[String(id)] = '';
    return { delivery: o.delivery, pickup: o.pickup, message: String(o.message || '').slice(0, 160), soldOut, ...rulesFrom(o) };
  } catch { return null; }
}

/** One quick retry, because a single failed call (a cold start, a network blip) must never flip the shop to "closed". */
async function readCrm(): Promise<OrderStatus | null> {
  return (await readCrmOnce()) ?? (await readCrmOnce());
}

/** The last answer the CRM gave on this server, kept so a hiccup keeps showing what the owner last chose. */
let lastGood: { at: number; v: OrderStatus } | null = null;
const STALE_OK_MS = 30 * 60_000;

let cache: { at: number; v: OrderStatus } | null = null;
const TTL = 5_000;

export async function getOrderStatus(): Promise<OrderStatus> {
  const forcedDelivery = process.env.ORDERS_DELIVERY_PAUSED !== '1';
  const forcedPickup = process.env.ORDERS_PICKUP_PAUSED !== '1';
  if (!cache || Date.now() - cache.at > TTL) {
    let v: OrderStatus = { delivery: true, pickup: true, message: '', soldOut: {}, hours: DEFAULT_HOURS, fees: DELIVERY };
    const url = env.appsScriptUrl();
    if (crmConfigured()) {
      // The CRM is the control panel once it is linked. The Sheet is NOT asked for open/closed any more: its old "Settings" tab
      // may still say NO, and falling back to it made the shop flip to "closed" whenever one call to the CRM failed.
      const fromCrm = await readCrm();
      if (fromCrm) { v = fromCrm; lastGood = { at: Date.now(), v: fromCrm }; }
      else if (lastGood && Date.now() - lastGood.at < STALE_OK_MS) v = lastGood.v;   // keep what the owner last chose
      // else: no answer and nothing remembered -> stay open (an outage must not block orders; the paid order still reaches the Sheet and e-mail)
    } else if (url) {
      try {
        const res = await fetch(`${url}${url.includes('?') ? '&' : '?'}action=status&secret=${encodeURIComponent(env.appsScriptSecret())}`, {
          redirect: 'follow', cache: 'no-store', signal: AbortSignal.timeout(5000),
        });
        const o = (await res.json()) as { ok?: boolean; delivery?: string; pickup?: string; message?: string; soldOut?: { id?: string; note?: string }[] };
        if (o.ok) {
          const soldOut: Record<string, string> = {};
          for (const x of Array.isArray(o.soldOut) ? o.soldOut : []) if (x?.id) soldOut[String(x.id)] = String(x.note || '').slice(0, 80);
          v = { delivery: String(o.delivery).toUpperCase() !== 'NO', pickup: String(o.pickup).toUpperCase() !== 'NO', message: String(o.message || '').slice(0, 160), soldOut, hours: DEFAULT_HOURS, fees: DELIVERY };
        }
      } catch { /* keep open */ }
    }
    cache = { at: Date.now(), v };
  }
  return { ...cache.v, delivery: cache.v.delivery && forcedDelivery, pickup: cache.v.pickup && forcedPickup };
}
