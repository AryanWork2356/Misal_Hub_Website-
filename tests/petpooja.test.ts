import { describe, expect, it } from 'vitest';
import { MENU } from '@/data/menu';
import defaultMap from '@/data/petpooja-map.json';
import { parseCallback } from '@/lib/petpooja/callback';
import { checkMapping, sellable, suggestMapping } from '@/lib/petpooja/mapping';
import { readNetworkError, readResponse } from '@/lib/petpooja/outcome';
import { buildSaveOrder, indiaTime, splitDiscount } from '@/lib/petpooja/payload';
import type { PosMapping, PosOrder } from '@/lib/petpooja/types';
import { loadAppsScript } from './stubs/appsScript.mjs';

const mapping: PosMapping = {
  discountBasis: 'line', gst: null, discounts: { MISAL10: '363' },
  items: {
    'misal-pav': { regular: { id: '1001', name: 'Misal Pav' }, jain: { id: '2001', name: 'Misal Pav', variation: { id: '89', name: 'Jain' } } },
    'misal-thali': { regular: { id: '1002', name: 'Misal Thali' }, jain: { id: '1002', name: 'Misal Thali', addons: [{ id: '77', name: 'Jain', groupId: '5', groupName: 'Preparation', price: 0 }] } },
  },
};
const order = (over: Partial<PosOrder> = {}): PosOrder => ({
  ref: 'MH261205-AB12', razorpayOrderId: 'order_X1', paymentId: 'pay_X1', createdAt: Date.UTC(2026, 11, 5, 20, 15, 9),
  name: 'Test Person', phone: '9820145678', email: 't@example.com', type: 'Delivery', address: 'Flat 4, Test Society', lat: '19.28', lng: '72.87',
  subtotal: 350, deliveryFee: 50, discount: 35, total: 365, promo: 'MISAL10', notes: 'Less spicy',
  lines: [{ id: 'misal-pav', name: 'Misal Pav', mode: 'regular', qty: 2, unit: 90, total: 180 }, { id: 'misal-thali', name: 'Misal Thali', mode: 'regular', qty: 1, unit: 170, total: 170 }],
  ...over,
});
const creds = { appKey: 'k', appSecret: 's', accessToken: 't', restId: 'REST1' };
const shop = { name: 'Misal Hub', address: 'Shop', contact: '9004167448' };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const build = (o = order(), m = mapping): any => { const r = buildSaveOrder(o, m, creds, shop, 'https://test.invalid/api/petpooja/callback/abc'); if (!r.ok) throw new Error(r.error); return r.payload; };

describe('Save Order body', () => {
  it('maps a delivery order to the documented fields', () => {
    const p = build();
    const info = p.orderinfo.OrderInfo;
    expect([p.app_key, p.app_secret, p.access_token]).toEqual(['k', 's', 't']);
    expect(info.Restaurant.details.restID).toBe('REST1');
    expect(info.Customer.details).toMatchObject({ phone: '9820145678', latitude: '19.28', longitude: '72.87' });
    expect(info.Order.details).toMatchObject({ orderID: 'MH261205-AB12', order_type: 'H', payment_type: 'ONLINE', delivery_charges: '50', discount_total: '35', discount_type: 'F', total: '365', tax_total: '0', enable_delivery: 1 });
    expect(info.Order.details).not.toHaveProperty('collect_cash');
    expect(info.Order.details.description).toBe('Less spicy | Paid online, Razorpay pay_X1');
    expect(info.OrderItem.details.map((i: { id: string; quantity: string; price: string; item_discount: string; final_price: string }) => [i.id, i.quantity, i.price, i.item_discount, i.final_price]))
      .toEqual([['1001', '2', '90', '18', '162'], ['1002', '1', '170', '17', '153']]);
    expect(info.Discount.details).toEqual([{ id: '363', title: 'MISAL10', type: 'F', price: '35' }]);
    expect(p.orderinfo.device_type).toBe('Web');
  });
  it('uses India time, also across midnight', () => {
    expect(indiaTime(Date.UTC(2026, 11, 5, 20, 15, 9))).toEqual({ date: '2026-12-06', time: '01:45:09' });
    expect(build().orderinfo.OrderInfo.Order.details.created_on).toBe('2026-12-06 01:45:09');
  });
  it('splits a discount to the exact paisa', () => {
    for (const [lines, d] of [[[100, 100, 100], 100], [[8500, 3000, 500], 1201], [[1, 99999], 7]] as [number[], number][]) {
      const s = splitDiscount(lines, d);
      expect(s.reduce((a, b) => a + b, 0)).toBe(d);
      s.forEach((x, i) => expect(x).toBeLessThanOrEqual(lines[i]));
    }
  });
  it('can describe discounts per unit instead of per line', () => {
    const items = build(order(), { ...mapping, discountBasis: 'unit' }).orderinfo.OrderInfo.OrderItem.details;
    expect([items[0].item_discount, items[0].final_price]).toEqual(['9', '81']);
  });
  it('sends Jain dishes through their variation or add-on', () => {
    const o = order({ promo: '', discount: 0, subtotal: 315, total: 365, lines: [{ id: 'misal-pav', name: 'Misal Pav', mode: 'jain', qty: 1, unit: 115, total: 115 }, { id: 'misal-thali', name: 'Misal Thali', mode: 'jain', qty: 1, unit: 200, total: 200 }] });
    const info = build(o).orderinfo.OrderInfo;
    expect(info.OrderItem.details[0]).toMatchObject({ id: '2001', variation_id: '89', variation_name: 'Jain', description: 'Jain' });
    expect(info.OrderItem.details[1].AddonItem.details).toEqual([{ id: '77', name: 'Jain', group_name: 'Preparation', price: '0', group_id: '5', quantity: '1' }]);
    expect(info.Discount.details).toEqual([]);
  });
  it('splits GST that is already inside the price and keeps the total unchanged', () => {
    const info = build(order(), { ...mapping, gst: { liability: 'restaurant', taxes: [{ id: '11', name: 'CGST', percent: 2.5 }, { id: '12', name: 'SGST', percent: 2.5 }] } }).orderinfo.OrderInfo;
    expect(info.OrderItem.details[0].item_tax[0]).toEqual({ id: '11', name: 'CGST', tax_percentage: '2.5', amount: '3.86' });   // 162 * 2.5 / 105
    expect(info.Order.details.tax_total).toBe('15');
    expect(info.Order.details.total).toBe('365');
    expect(info.Tax.details).toHaveLength(2);
  });
  it('marks pickup as parcel without a location', () => {
    const info = build(order({ type: 'Pickup', deliveryFee: 0, total: 315 })).orderinfo.OrderInfo;
    expect(info.Order.details.order_type).toBe('P');
    expect(info.Customer.details).toMatchObject({ latitude: '', longitude: '' });
  });
  it('refuses orders that are unmapped or do not add up', () => {
    const error = (o: PosOrder) => { const r = buildSaveOrder(o, mapping, creds, shop, 'u'); return r.ok ? '' : r.error; };
    expect(error(order({ discount: 0, subtotal: 25, total: 75, lines: [{ id: 'vada-pav', name: 'Vada Pav', mode: 'regular', qty: 1, unit: 25, total: 25 }] }))).toContain('Not mapped to Petpooja: Vada Pav');
    expect(error(order({ total: 364 }))).toContain('do not add up');
    expect(error(order({ subtotal: 300 }))).toContain('subtotal');
    expect(error(order({ lines: [] }))).toContain('no items');
    expect(error(order({ phone: '123' }))).toContain('phone');
  });
});

describe('reading Petpooja', () => {
  it('only calls it safe to resend when the order certainly did not arrive', () => {
    expect(readResponse(200, '{"success":"1","orderID":"26"}')).toEqual({ outcome: 'sent', petpoojaOrderId: '26' });
    expect(readResponse(400, '{"success":"0","errorCode":"SO_106","message":"x","validation_errors":{"name":["y"]}}').outcome).toBe('failed');
    expect(readResponse(403, '<html>').outcome).toBe('failed');
    expect(readResponse(429, '').outcome).toBe('retry');
    expect(readResponse(502, '<html>').outcome).toBe('unknown');
    expect(readResponse(200, 'garbage').outcome).toBe('unknown');
    expect(readNetworkError({ cause: { code: 'ECONNREFUSED' } }).outcome).toBe('retry');
    expect(readNetworkError({ cause: { code: 'ECONNRESET' } }).outcome).toBe('unknown');
    expect(readNetworkError({ name: 'TimeoutError' }).outcome).toBe('unknown');
  });
  it('reads a callback and ignores nonsense', () => {
    expect(parseCallback({ restID: 'R', orderID: 'A-1', status: '1', minimum_prep_time: 20, is_modified: 'Yes' })).toMatchObject({ prepMinutes: 20, modified: true });
    expect(parseCallback({ orderID: 'A-1', status: '1' })).toBeNull();
    expect(parseCallback('x')).toBeNull();
  });
});

describe('menu mapping', () => {
  it('knows every dish that needs a Petpooja item, and the shipped file maps none yet', () => {
    expect(sellable(MENU).filter((s) => s.mode === 'regular')).toHaveLength(72);
    expect(sellable(MENU).filter((s) => s.mode === 'jain')).toHaveLength(26);
    expect(checkMapping(MENU, defaultMap as PosMapping).missing).toHaveLength(98);
    expect(sellable(MENU).some((s) => s.id === 'test-1rs')).toBe(false);
  });
  it('drafts a mapping from a fetched menu and reports what a person must settle', () => {
    const r = suggestMapping(MENU, { items: [
      { itemid: '1', itemname: 'Misal Pav', price: '90' }, { itemid: '2', itemname: 'Misal Pav Jain', price: '115' },
      { itemid: '3', itemname: 'Vada Pav', price: '30' }, { itemid: '4', itemname: 'Chaas', price: '30' }, { itemid: '5', itemname: 'Chaas', price: '30' },
    ] });
    expect(r.items['misal-pav']).toEqual({ regular: { id: '1', name: 'Misal Pav' }, jain: { id: '2', name: 'Misal Pav Jain' } });
    expect(r.priceDifferences).toEqual(['Vada Pav: website Rs 25, Petpooja Rs 30']);
    expect(r.unmatched.some((u) => u.id === 'chaas')).toBe(true);        // two items with that name: not guessed
    expect(checkMapping(MENU, { ...mapping, items: { ...mapping.items, 'vada-pav': { regular: { id: '1001', name: 'x' } } } }).repeated).toEqual(['misal-pav (regular) and vada-pav (regular)']);
  });
});

/* ---------- the Sheet side: real Code.gs + Petpooja.gs ---------- */
const created = (n: number, over: Record<string, unknown> = {}) => ({
  action: 'order_created', ref: `MH-T-${n}`, razorpayOrderId: `order_T${n}`, customer: { name: 'Test Person', phone: '9820145678', email: 't@example.com' },
  type: 'Delivery', address: 'Flat 4, Test Society', mapLink: 'https://www.google.com/maps/search/?api=1&query=19.28,72.87', distanceKm: 0.8,
  items: [{ id: 'misal-pav', name: 'Misal Pav', mode: 'regular', qty: 2, unit: 90, total: 180 }], subtotal: 180, deliveryFee: 50, total: 230, notes: '', promo: '', discount: 0, ...over,
});
function shopSheet(props: Record<string, string> = { PETPOOJA: 'YES' }) {
  const s = loadAppsScript({ props });
  const row = (n: number) => s.table('Petpooja').find((r) => r['Order ref'] === `MH-T-${n}`)!;
  const orderRow = (n: number) => s.table('Orders').find((r) => r['Order ref'] === `MH-T-${n}`)!;
  const pay = (n: number, over: Record<string, unknown> = {}) => s.post({ action: 'pos_payment', event: 'captured', razorpayOrderId: `order_T${n}`, paymentId: `pay_T${n}`, amountPaise: 23000, ...over });
  const claim = (n: number) => s.post({ action: 'pos_claim', razorpayOrderId: `order_T${n}` });
  const result = (n: number, attempt: number, outcome: string) => s.post({ action: 'pos_result', razorpayOrderId: `order_T${n}`, attempt, outcome, error: 'why', petpoojaOrderId: '26' });
  const callback = (n: number, status: string, over: Record<string, unknown> = {}) => s.post({ action: 'pos_callback', ref: `MH-T-${n}`, status, cancelReason: '', prepMinutes: 0, deliveryMinutes: 0, riderName: '', riderPhone: '', modified: false, ...over });
  const make = (n: number, over: Record<string, unknown> = {}) => s.post(created(n, over));
  return { s, row, orderRow, pay, claim, result, callback, make };
}

describe('Sheet script', () => {
  it('does nothing at all unless switched on', () => {
    const { s, make } = shopSheet({});
    expect(make(1)).toEqual({ ok: true });
    expect(s.sheets.has('Petpooja')).toBe(false);
    expect(s.post({ action: 'pos_claim', razorpayOrderId: 'order_T1' })).toEqual({ ok: false, error: 'petpooja is off' });
    s.run('petpoojaRetry()');
    expect(s.fetches).toHaveLength(0);
  });
  it('Code.gs still works when Petpooja.gs is not in the project', () => {
    const s = loadAppsScript({ petpoojaFile: false });
    expect(s.post(created(1))).toEqual({ ok: true });
    expect(s.post({ action: 'order_paid', razorpayOrderId: 'order_T1', paymentId: 'pay_T1' })).toEqual({ ok: true });
    expect(s.post({ action: 'pos_claim' })).toEqual({ ok: false, error: 'unknown action' });
  });
  it('keeps the order data it needs, without touching the Orders layout', () => {
    const { s, row, make } = shopSheet();
    make(1);
    expect(row(1)).toMatchObject({ 'Payment status': 'PENDING', 'POS status': 'NOT SENT', Attempts: 0 });
    expect(JSON.parse(String(row(1)['Order data']))).toMatchObject({ lat: '19.28', lng: '72.87', lines: [{ id: 'misal-pav', qty: 2 }] });
    const plain = loadAppsScript({ petpoojaFile: false });
    plain.post(created(1));
    expect(s.sheets.get('Orders')!.rows[0]).toEqual(plain.sheets.get('Orders')!.rows[0]);
  });
  it('tracks PENDING, FAILED, PAID and REFUNDED, and never lets a late failure undo a payment', () => {
    const { row, make, pay, claim } = shopSheet();
    make(1);
    expect(claim(1)).toMatchObject({ claimed: false, reason: 'payment is PENDING' });
    pay(1, { event: 'failed', reason: 'Card declined' });
    expect(row(1)['Payment status']).toBe('FAILED');
    pay(1);
    expect(row(1)['Payment status']).toBe('PAID');
    pay(1, { event: 'failed' });
    expect(row(1)['Payment status']).toBe('PAID');
    pay(1, { event: 'refunded', refundedPaise: 5000 });
    expect(row(1)).toMatchObject({ 'Payment status': 'PAID', 'Last problem': 'Partly refunded: Rs 50' });
    pay(1, { event: 'refunded', refundedPaise: 23000 });
    expect(row(1)['Payment status']).toBe('REFUNDED');
    pay(1);
    expect(row(1)['Payment status']).toBe('REFUNDED');
    expect(claim(1).claimed).toBe(false);
  });
  it('refuses a wrong amount and warns once; warns about a second payment', () => {
    const { s, row, make, pay } = shopSheet();
    make(1);
    expect(pay(1, { amountPaise: 100 })).toMatchObject({ accepted: false, reason: 'amount mismatch' });
    pay(1, { amountPaise: 100 });
    expect(row(1)['Payment status']).toBe('PENDING');
    expect(s.mails.filter((m) => /does not match/.test(m.subject))).toHaveLength(1);
    pay(1);
    pay(1, { paymentId: 'pay_OTHER' });
    expect(s.mails.filter((m) => /paid twice/.test(m.subject))).toHaveLength(1);
  });
  it('lets only one caller send an order', () => {
    const { make, pay, claim, result, row } = shopSheet();
    make(1); pay(1);
    const first = claim(1);
    expect(first).toMatchObject({ claimed: true, attempt: 1, order: { ref: 'MH-T-1', total: 230, lat: '19.28' } });
    expect(claim(1)).toMatchObject({ claimed: false, reason: 'POS status is SENDING' });
    result(1, 1, 'sent');
    expect(row(1)).toMatchObject({ 'POS status': 'SENT', 'Petpooja order id': '26' });
    expect(claim(1).claimed).toBe(false);
    expect(result(1, 1, 'retry')).toMatchObject({ ignored: true });
  });
  it('waits longer after each safe failure, then hands the order to staff', () => {
    const { s, make, pay, claim, result, row } = shopSheet();
    make(1); pay(1);
    for (let attempt = 1; attempt <= 5; attempt++) {
      expect(claim(1)).toMatchObject({ claimed: true, attempt });
      result(1, attempt, 'retry');
      if (attempt < 5) {
        expect(row(1)['POS status']).toBe('RETRY');
        expect(claim(1)).toMatchObject({ claimed: false, reason: 'waiting to retry' });
        expect(s.post({ action: 'pos_due' }).due).toEqual([]);
        s.set('Petpooja', row(1)._row, 'Next try at', s.ago(1));
        expect(s.post({ action: 'pos_due' }).due).toEqual(['order_T1']);
      }
    }
    expect(row(1)['POS status']).toBe('MANUAL');
    expect(s.mails.filter((m) => /did NOT reach the POS/.test(m.subject))).toHaveLength(1);
    expect(s.post({ action: 'pos_due' }).due).toEqual([]);
  });
  it('never resends an order whose fate is unknown', () => {
    const { s, make, pay, claim, result, row } = shopSheet();
    make(1); pay(1); claim(1); result(1, 1, 'unknown');
    expect(row(1)['POS status']).toBe('CHECK POS');
    make(2); pay(2); claim(2);                                  // the sender dies here
    s.set('Petpooja', row(2)._row, 'Claimed at', s.ago(6));
    expect(s.post({ action: 'pos_due' }).due).toEqual([]);
    expect(row(2)['POS status']).toBe('CHECK POS');
    expect(claim(2).claimed).toBe(false);
    expect(s.mails.filter((m) => /may or may not/.test(m.subject))).toHaveLength(2);
  });
  it('skips the test item and cancelled orders, and refuses a repeated reference', () => {
    const { s, make, pay, claim, row, orderRow } = shopSheet();
    make(1, { items: [{ id: 'test-1rs', name: 'Test', mode: 'regular', qty: 1, unit: 1, total: 1 }], total: 1, subtotal: 1, deliveryFee: 0 });
    pay(1, { amountPaise: 100 });
    expect(claim(1).claimed).toBe(false);
    expect(row(1)['POS status']).toBe('SKIPPED');
    make(2); pay(2);
    s.set('Orders', orderRow(2)._row, 'Progress', 'Cancelled');
    expect(claim(2).claimed).toBe(false);
    make(3); make(4, { ref: 'MH-T-3' }); pay(3); pay(4);
    expect(claim(3)).toMatchObject({ claimed: false, reason: 'Order reference MH-T-3 is used by two orders' });
  });
  it('moves an order forward on callbacks only', () => {
    const { s, make, pay, claim, callback, orderRow, row } = shopSheet();
    make(1); pay(1); s.post({ action: 'order_paid', razorpayOrderId: 'order_T1', paymentId: 'pay_T1' }); claim(1);
    callback(1, '1', { prepMinutes: 25, deliveryMinutes: 40 });          // arrives before our "sent" is recorded
    expect(row(1)['POS status']).toBe('SENT');
    expect(orderRow(1)).toMatchObject({ Progress: 'Preparing', 'ETA (min)': 40 });
    callback(1, '5');
    expect(orderRow(1)).toMatchObject({ Progress: 'Preparing', 'Message to customer': 'Your food is ready.' });
    callback(1, '4', { riderName: 'Ravi', riderPhone: '9000000001' });
    expect(orderRow(1)).toMatchObject({ Progress: 'Out for delivery', 'Message to customer': 'Delivery by Ravi 9000000001' });
    expect(callback(1, '1')).toMatchObject({ ignored: 'late or repeated' });
    callback(1, '10');
    expect(orderRow(1).Progress).toBe('Delivered');
    expect(callback(1, '-1')).toMatchObject({ ignored: 'late or repeated' });
    expect(orderRow(1).Progress).toBe('Delivered');
    expect(callback(99, '1')).toMatchObject({ found: false });
  });
  it('cancels with a refund warning and keeps messages the staff typed', () => {
    const { s, make, pay, claim, callback, orderRow } = shopSheet();
    make(1, { type: 'Pickup' }); pay(1); claim(1);
    callback(1, '2', { prepMinutes: 15, modified: true });
    expect(orderRow(1)['ETA (min)']).toBe(15);
    s.set('Orders', orderRow(1)._row, 'Message to customer', 'Staff note');
    callback(1, '-1', { cancelReason: 'Item over' });
    expect(orderRow(1)).toMatchObject({ Progress: 'Cancelled', 'Message to customer': 'Staff note' });
    expect(s.mails.some((m) => /REFUND NEEDED/.test(m.subject))).toBe(true);
    expect(s.mails.some((m) => /changed on the POS/.test(m.subject))).toBe(true);
    make(2); pay(2); claim(2); callback(2, '-1', { cancelReason: 'Closed' });
    expect(orderRow(2)['Message to customer']).toBe('The restaurant could not take this order. Reason: Closed');
  });
  it('the timed retry calls the website only when there is work', () => {
    const { s, make, pay, claim, result } = shopSheet({ PETPOOJA: 'YES', PETPOOJA_RETRY_URL: 'https://test.invalid/api/petpooja/retry', PETPOOJA_CRON_SECRET: 'c' });
    make(1);
    s.run('petpoojaRetry()');
    expect(s.fetches).toHaveLength(0);
    pay(1);
    s.run('petpoojaRetry()');
    expect(s.fetches).toHaveLength(1);
    claim(1); result(1, 1, 'sent');
    s.run('petpoojaRetry()');
    expect(s.fetches).toHaveLength(1);
  });
});
