/**
 * Promo codes. A flat percentage (no cap) of the FOOD subtotal (never to the delivery fee).
 * The server recomputes everything; the browser only previews it.
 * One use per customer: per phone number and account e-mail (checked in the Google Sheet, see apps-script/Code.gs,
 * promoUsedBy_) and per device (lib/server/device.ts, also recorded in the Sheet).
 */
export const PROMOS: Record<string, { percent: number; title: string; blurb: string }> = {
  MISAL10: { percent: 10, title: '10% off your first order', blurb: '10% off your first order' },
};

export const DEVICE_USED_MESSAGE = 'The first-order offer has already been used on this device. You can still order at our normal shop prices.';

export const normCode = (c: unknown) => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);

export type PromoResult = { code: string; discount: number; blurb: string };

/** discount for `code` on a food subtotal, or null when the code is unknown / empty. Whole rupees, rounded down. */
export function promoDiscount(code: unknown, subtotal: number): PromoResult | null {
  const c = normCode(code);
  const p = PROMOS[c];
  if (!p || !Number.isFinite(subtotal) || subtotal <= 0) return null;
  const discount = Math.floor((subtotal * p.percent) / 100);
  return { code: c, discount, blurb: p.blurb };
}
