/**
 * Prices, delivery rules and opening hours — ONE place, used by the server (authoritative) and the browser (preview).
 * Never trust a price sent from the browser: the checkout API re-prices the cart with priceCart() below.
 */
import { MENU, type Category, type Item } from '@/data/menu';

export type Mode = 'regular' | 'jain';
export type CartInput = { id: string; mode: Mode; qty: number }[];
export type PricedLine = { id: string; name: string; mode: Mode; qty: number; unit: number; total: number };

/** The shop. Coordinates are where delivery distance is measured from (the shop's Google Maps pin). */
export const SHOP = {
  name: 'Misal Hub',
  address: 'Shop 2/3, Silver Cassia Apartment, Pleasant Park Road, Mira Road East, Thane 401107',
  lat: 19.274968,   // the shop's Google Maps pin
  lng: 72.8772034,
  phone: '+91 90041 67448',
  whatsapp: '919004167448',
};

export { DELIVERY, type DeliveryRules } from './delivery';
import { DELIVERY, type DeliveryRules } from './delivery';


export { HOURS, isOpenNow, hoursLabel, fmtTime, DEFAULT_HOURS, type ShopHours } from './hours';

const byId = (menu: Category[]) => new Map<string, Item>(menu.flatMap((c) => c.items.map((i) => [i.id, i])));
const BY_ID = byId(MENU);

export const unitPrice = (it: Item, mode: Mode): number | null => (mode === 'jain' ? it.j ?? null : it.p);
/** Prices set in the CRM, in rupees: regular dishes by website dish id, Jain dishes as "jain:<id>". */
export type PriceMap = Record<string, number>;
const priceKey = (id: string, mode: Mode) => (mode === 'jain' ? `jain:${id}` : id);
/** The price to charge: the CRM's price when there is one, otherwise the website's own price. */
export const livePrice = (it: Item, mode: Mode, prices?: PriceMap): number | null => {
  if (unitPrice(it, mode) == null) return null;          // seasonal / not on this menu
  const crm = prices?.[priceKey(it.id, mode)];
  return crm && crm > 0 ? crm : unitPrice(it, mode);
};
/** Sold out or switched off in the CRM: the dish itself, or (on the Jain menu) its Jain version. */
export const isOut = (soldOut: Record<string, string>, id: string, mode: Mode) =>
  id in soldOut || (mode === 'jain' && `jain:${id}` in soldOut);
export const hasModePrice = (it: Item, mode: Mode) => (mode === 'jain' ? Object.prototype.hasOwnProperty.call(it, 'j') : true);

/** Re-price a cart from the menu data. Rejects unknown, seasonal, wrong-menu or silly quantities. */
export function priceCart(input: unknown, prices?: PriceMap, menu?: Category[]): { ok: true; lines: PricedLine[]; subtotal: number } | { ok: false; error: string } {
  if (!Array.isArray(input) || input.length === 0) return { ok: false, error: 'Your order is empty.' };
  if (input.length > 40) return { ok: false, error: 'Too many different items in one order.' };
  const dishes = menu ? byId(menu) : BY_ID;   // the menu with the CRM's new and renamed dishes

  const merged = new Map<string, PricedLine>();
  for (const raw of input) {
    const r = raw as { id?: unknown; mode?: unknown; qty?: unknown };
    const mode: Mode = r.mode === 'jain' ? 'jain' : 'regular';
    const qty = Number(r.qty);
    const it = typeof r.id === 'string' ? dishes.get(r.id) : undefined;
    if (!it) return { ok: false, error: 'An item in your order is no longer on the menu.' };
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) return { ok: false, error: `Invalid quantity for ${it.name}.` };
    if (!hasModePrice(it, mode)) return { ok: false, error: `${it.name} is not on the ${mode === 'jain' ? 'Jain' : 'regular'} menu.` };
    const unit = livePrice(it, mode, prices);
    if (unit == null) return { ok: false, error: `${it.name} is seasonal — please ask in store.` };
    const key = `${it.id}:${mode}`;
    const prev = merged.get(key);
    const nextQty = (prev?.qty ?? 0) + qty;
    if (nextQty > 50) return { ok: false, error: `Invalid quantity for ${it.name}.` };
    merged.set(key, { id: it.id, name: it.name, mode, qty: nextQty, unit, total: nextQty * unit });
  }
  const lines = [...merged.values()];
  return { ok: true, lines, subtotal: lines.reduce((a, l) => a + l.total, 0) };
}

export type DeliveryQuote = {
  deliverable: boolean;
  /** driving distance, rounded to 0.1 km (this rounded value is what the fee is based on) */
  distanceKm: number;
  fee: number;
  /** what delivery would cost without the free-delivery rule */
  baseFee: number;
  /** true when the food total is high enough for free delivery */
  free: boolean;
  message: string;
};

/**
 * Owner's rules:
 *  - food total ₹500 or more -> free delivery (within 5 km)
 *  - otherwise up to nearKm (inclusive) -> nearFee, beyond that up to maxKm -> farFee (all set in the CRM)
 *  - beyond 5 km -> not deliverable, whatever the total
 */
export function deliveryQuote(rawKm: number, subtotal = 0, rules: DeliveryRules = DELIVERY): DeliveryQuote {
  const DELIVERY = rules;
  const distanceKm = Math.round(rawKm * 10) / 10;
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    return { deliverable: false, distanceKm: 0, fee: 0, baseFee: 0, free: false, message: 'We could not work out the distance to your address.' };
  }
  if (distanceKm > DELIVERY.maxKm) {
    return { deliverable: false, distanceKm, fee: 0, baseFee: 0, free: false, message: `Sorry, we deliver up to ${DELIVERY.maxKm} km only. You are ${distanceKm} km away. You can choose Pickup instead.` };
  }
  const baseFee = distanceKm <= DELIVERY.nearKm ? DELIVERY.nearFee : DELIVERY.farFee;
  const free = subtotal >= DELIVERY.freeFrom;
  return { deliverable: true, distanceKm, fee: free ? 0 : baseFee, baseFee, free, message: free ? `${distanceKm} km — free delivery.` : `${distanceKm} km — delivery ₹${baseFee}.` };
}

/** how close a food total is to free delivery (for the progress bar) */
export function freeDelivery(subtotal: number, rules: DeliveryRules = DELIVERY) {
  const DELIVERY = rules;
  const remaining = Math.max(0, DELIVERY.freeFrom - subtotal);
  return { unlocked: remaining === 0, remaining, percent: Math.min(100, Math.max(0, Math.floor((subtotal / DELIVERY.freeFrom) * 100))) };
}

export const rupee = (n: number) => `₹${n}`;
export const mapsLink = (lat: number, lng: number) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
