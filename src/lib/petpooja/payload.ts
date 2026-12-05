/**
 * Builds the Petpooja "Save Order" body from one paid order. Pure: no network, no secrets of its own.
 * Field names and nesting follow Petpooja Online Ordering API v2.1.0.
 */
import type { PosMapping, PosOrder } from './types';

export type PosCredentials = { appKey: string; appSecret: string; accessToken: string; restId: string };
export type Restaurant = { name: string; address: string; contact: string };
export type Built = { ok: true; payload: Record<string, unknown> } | { ok: false; error: string };

const paise = (rupees: number) => Math.round(rupees * 100);
/** paise -> "12" or "12.50" */
const money = (p: number) => (p % 100 === 0 ? String(p / 100) : (p / 100).toFixed(2));

/** India time as Petpooja wants it (the server runs on UTC). */
export function indiaTime(ms: number): { date: string; time: string } {
  const iso = new Date(ms + 330 * 60_000).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 19) };
}

/** Split a discount over the lines in proportion to their value; the shares add up to the discount to the paisa. */
export function splitDiscount(lineTotals: number[], discount: number): number[] {
  const sum = lineTotals.reduce((a, b) => a + b, 0);
  if (!sum || !discount) return lineTotals.map(() => 0);
  const exact = lineTotals.map((l) => (discount * l) / sum);
  const out = exact.map(Math.floor);
  let left = discount - out.reduce((a, b) => a + b, 0);
  const order = exact.map((e, i) => [e - out[i], i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; left > 0; k++, left--) out[order[k % order.length][1]]++;
  return out;
}

export function buildSaveOrder(order: PosOrder, mapping: PosMapping, creds: PosCredentials, restaurant: Restaurant, callbackUrl: string): Built {
  const bad = (error: string): Built => ({ ok: false, error });
  if (!order.ref) return bad('Order reference is missing.');
  if (!Array.isArray(order.lines) || !order.lines.length) return bad('The order has no items.');
  if (!/^\d{10}$/.test(order.phone)) return bad('Customer phone is not a 10-digit number.');
  if (order.type !== 'Delivery' && order.type !== 'Pickup') return bad(`Unknown order type "${order.type}".`);

  for (const l of order.lines) {
    if (!Number.isInteger(l.qty) || l.qty < 1 || !(l.unit > 0) || paise(l.unit) * l.qty !== paise(l.total)) return bad(`Quantity or price is wrong for ${l.name}.`);
  }
  const subtotal = order.lines.reduce((a, l) => a + paise(l.total), 0);
  const discount = paise(order.discount), fee = paise(order.deliveryFee), total = paise(order.total);
  if (subtotal !== paise(order.subtotal)) return bad('Item totals do not add up to the subtotal.');
  if (discount < 0 || discount > subtotal || fee < 0) return bad('Discount or delivery fee is out of range.');
  if (subtotal - discount + fee !== total) return bad('Subtotal, discount and delivery fee do not add up to the paid total.');

  const missing = order.lines.filter((l) => !mapping.items[l.id]?.[l.mode]?.id).map((l) => `${l.name}${l.mode === 'jain' ? ' (Jain)' : ''}`);
  if (missing.length) return bad(`Not mapped to Petpooja: ${missing.join(', ')}.`);

  const shares = splitDiscount(order.lines.map((l) => paise(l.total)), discount);
  const gst = mapping.gst;
  const sumPercent = gst ? gst.taxes.reduce((a, t) => a + t.percent, 0) : 0;
  const taxTotals = new Map<string, number>();

  const items = order.lines.map((l, i) => {
    const m = mapping.items[l.id]![l.mode]!;
    const per = mapping.discountBasis === 'unit' ? l.qty : 1;                       // what item_discount / final_price describe
    const lineDiscount = Math.round(shares[i] / per);
    const finalPrice = (mapping.discountBasis === 'unit' ? paise(l.unit) : paise(l.total)) - lineDiscount;
    const net = paise(l.total) - shares[i];
    const itemTax = (gst?.taxes ?? []).map((t) => {
      const amount = Math.round((net * t.percent) / (100 + sumPercent));             // tax already inside the price
      taxTotals.set(t.id, (taxTotals.get(t.id) ?? 0) + amount);
      return { id: t.id, name: t.name, tax_percentage: String(t.percent), amount: money(amount) };
    });
    return {
      id: m.id, name: m.name, tax_inclusive: true, gst_liability: gst?.liability ?? 'restaurant', item_tax: itemTax,
      item_discount: money(lineDiscount), price: money(paise(l.unit)), final_price: money(finalPrice), quantity: String(l.qty),
      description: l.mode === 'jain' ? 'Jain' : '', variation_name: m.variation?.name ?? '', variation_id: m.variation?.id ?? '',
      AddonItem: { details: (m.addons ?? []).map((a) => ({ id: a.id, name: a.name, group_name: a.groupName, price: String(a.price), group_id: a.groupId, quantity: String(a.quantity ?? 1) })) },
    };
  });
  const taxTotal = [...taxTotals.values()].reduce((a, b) => a + b, 0);
  const when = indiaTime(order.createdAt);
  const delivery = order.type === 'Delivery';
  const description = [order.notes, `Paid online${order.paymentId ? `, Razorpay ${order.paymentId}` : ''}`].filter(Boolean).join(' | ');

  return {
    ok: true,
    payload: {
      app_key: creds.appKey, app_secret: creds.appSecret, access_token: creds.accessToken,
      orderinfo: {
        OrderInfo: {
          Restaurant: { details: { res_name: restaurant.name, address: restaurant.address, contact_information: restaurant.contact, restID: creds.restId } },
          Customer: { details: { email: order.email, name: order.name, address: delivery ? order.address : 'Pickup at the shop', phone: order.phone, latitude: delivery ? order.lat : '', longitude: delivery ? order.lng : '' } },
          Order: {
            details: {
              orderID: order.ref, preorder_date: when.date, preorder_time: when.time, created_on: `${when.date} ${when.time}`,
              order_type: delivery ? 'H' : 'P', advanced_order: 'N', urgent_order: false, payment_type: 'ONLINE',
              delivery_charges: money(fee), dc_tax_percentage: '0', dc_tax_amount: '0',
              packing_charges: '0', pc_tax_percentage: '0', pc_tax_amount: '0', service_charge: '0', sc_tax_amount: '0',
              discount_total: money(discount), discount_type: 'F', tax_total: money(taxTotal), total: money(total),
              description, table_no: '', no_of_persons: '0', enable_delivery: 1, callback_url: callbackUrl,
            },
          },
          OrderItem: { details: items },
          Tax: { details: (gst?.taxes ?? []).map((t) => ({ id: t.id, title: t.name, type: 'P', price: String(t.percent), tax: money(taxTotals.get(t.id) ?? 0), restaurant_liable_amt: gst!.liability === 'restaurant' ? money(taxTotals.get(t.id) ?? 0) : '0' })) },
          Discount: { details: discount ? [{ id: mapping.discounts[order.promo] ?? '', title: order.promo || 'Discount', type: 'F', price: money(discount) }] : [] },
        },
        udid: '', device_type: 'Web',
      },
    },
  };
}
