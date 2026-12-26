'use client';
import { useSyncExternalStore } from 'react';
import { DEFAULT_HOURS, validHhmm, type ShopHours } from './hours';
import { DELIVERY, type DeliveryRules } from './delivery';
import { NO_EXTRAS, type Extras } from './menuExtras';

export type OrderStatus = { delivery: boolean; pickup: boolean; message: string; soldOut: Record<string, string>; hours: ShopHours; fees: DeliveryRules; prices: Record<string, number>; extras: Extras; etaDeliveryMin: number | null; etaPickupMin: number | null; loaded: boolean };
const START: OrderStatus = { delivery: true, pickup: true, message: '', soldOut: {}, hours: DEFAULT_HOURS, fees: DELIVERY, prices: {}, extras: NO_EXTRAS, etaDeliveryMin: null, etaPickupMin: null, loaded: false };

const num = (v: unknown, f: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : f);
let state = START;
const subs = new Set<() => void>();
let started = false;

async function load() {
  try {
    const r = await fetch('/api/status', { cache: 'no-store' });
    if (!r.ok) return;
    const j = await r.json();
    const h = j.hours ?? {}, f = j.fees ?? {};
    state = {
      delivery: j.delivery !== false, pickup: j.pickup !== false, message: String(j.message || ''),
      soldOut: j.soldOut && typeof j.soldOut === 'object' ? j.soldOut : {},
      hours: validHhmm(h.open) && validHhmm(h.close) ? { open: h.open, close: h.close } : DEFAULT_HOURS,
      fees: { ...DELIVERY, nearFee: num(f.nearFee, DELIVERY.nearFee), farFee: num(f.farFee, DELIVERY.farFee), maxKm: num(f.maxKm, DELIVERY.maxKm), nearKm: num(f.nearKm, DELIVERY.nearKm), freeFrom: num(f.freeFrom, DELIVERY.freeFrom) },
      prices: j.prices && typeof j.prices === 'object' && !Array.isArray(j.prices) ? j.prices : {},
      extras: j.extras?.edits && Array.isArray(j.extras.added) ? j.extras : NO_EXTRAS,
      etaDeliveryMin: typeof j.etaDeliveryMin === 'number' ? j.etaDeliveryMin : null,
      etaPickupMin: typeof j.etaPickupMin === 'number' ? j.etaPickupMin : null,
      loaded: true,
    };
    subs.forEach((cb) => cb());
  } catch { /* keep last value */ }
}

function subscribe(cb: () => void) {
  subs.add(cb);
  if (!started) {
    started = true;
    void load();
    setInterval(load, 20_000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void load(); });
  }
  return () => { subs.delete(cb); };
}

/** The owner's switches, opening hours and delivery fees (set in the CRM). One shared request, refreshed every 20 s. */
export function useOrderStatus(): OrderStatus {
  return useSyncExternalStore(subscribe, () => state, () => START);
}
