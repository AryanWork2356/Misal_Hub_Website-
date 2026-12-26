import { describe, expect, it } from 'vitest';
import { createHmac } from 'node:crypto';
import { existsSync } from 'node:fs';
import { dishPhoto } from '@/lib/dishPhoto';
import { DELIVERY, deliveryQuote, fmtTime, freeDelivery, hoursLabel, isOpenNow, isOut, priceCart } from '@/lib/pricing';
import { addressQueries } from '@/lib/addressQueries';
import { verifyPaymentSignature, verifyWebhookSignature } from '@/lib/server/razorpay';
import { MENU } from '@/data/menu';
import { JAIN_MISAL, JAIN_SANDWICHES, JAIN_SNACKS, JAIN_USAL } from '@/data/jainMenu';
import { normCode, promoDiscount } from '@/lib/promo';
import { validMobile } from '@/lib/phone';
import { earliestDate, validateBulk } from '@/lib/bulk';
import { minutesLeft, stepIndex, isFinished } from '@/lib/eta';

describe('delivery fee — the owner rules (₹50 up to 1 km, ₹80 beyond, nothing past 5 km)', () => {
  it('rules in code match what was agreed', () => {
    expect(DELIVERY).toEqual({ nearKm: 1, nearFee: 50, farFee: 80, maxKm: 5, freeFrom: 500 });
  });

  it('up to 1 km (inclusive) costs ₹50', () => {
    expect(deliveryQuote(0)).toMatchObject({ deliverable: true, fee: 50 });
    expect(deliveryQuote(0.6)).toMatchObject({ deliverable: true, fee: 50 });
    expect(deliveryQuote(1.0)).toMatchObject({ deliverable: true, fee: 50 });
  });

  it('beyond 1 km (up to 5 km) costs ₹80', () => {
    expect(deliveryQuote(1.1)).toMatchObject({ deliverable: true, fee: 80 });
    expect(deliveryQuote(3)).toMatchObject({ deliverable: true, fee: 80 });
    expect(deliveryQuote(5)).toMatchObject({ deliverable: true, fee: 80 });
  });

  it('under ₹500 pays the fee; ₹500 or more is free', () => {
    expect(deliveryQuote(0.5, 499)).toMatchObject({ fee: 50, baseFee: 50, free: false });
    expect(deliveryQuote(0.5, 500)).toMatchObject({ fee: 0, baseFee: 50, free: true });
    expect(deliveryQuote(4, 499)).toMatchObject({ fee: 80, free: false });
    expect(deliveryQuote(4, 850)).toMatchObject({ fee: 0, baseFee: 80, free: true });
  });

  it('a big order does not stretch the delivery area', () => {
    expect(deliveryQuote(6, 2000)).toMatchObject({ deliverable: false, free: false });
  });

  it('the progress bar says how much is missing', () => {
    expect(freeDelivery(351)).toEqual({ unlocked: false, remaining: 149, percent: 70 });
    expect(freeDelivery(0)).toEqual({ unlocked: false, remaining: 500, percent: 0 });
    expect(freeDelivery(499)).toEqual({ unlocked: false, remaining: 1, percent: 99 });
    expect(freeDelivery(500)).toEqual({ unlocked: true, remaining: 0, percent: 100 });
    expect(freeDelivery(900)).toEqual({ unlocked: true, remaining: 0, percent: 100 });
  });

  it('the fee uses the distance rounded to 0.1 km', () => {
    expect(deliveryQuote(1.04)).toMatchObject({ distanceKm: 1, fee: 50 });
    expect(deliveryQuote(1.06)).toMatchObject({ distanceKm: 1.1, fee: 80 });
  });

  it('beyond 5 km we do not deliver', () => {
    expect(deliveryQuote(5.04).deliverable).toBe(true);   // rounds to 5.0
    expect(deliveryQuote(5.05).deliverable).toBe(false);  // rounds to 5.1
    expect(deliveryQuote(25)).toMatchObject({ deliverable: false, fee: 0 });
  });

  it('rejects nonsense distances', () => {
    expect(deliveryQuote(NaN).deliverable).toBe(false);
    expect(deliveryQuote(-1).deliverable).toBe(false);
  });
});

describe('address simplifier — long Indian addresses the map cannot match directly', () => {
  const full = 'A/504 , Ankur Enclave , Vijay Park , Opp Tokyo Tower , Near GN Residency .';

  it('tries the full text first, then drops the flat number and landmarks', () => {
    const q = addressQueries(full);
    expect(q[0]).toMatchObject({ approx: false });
    expect(q[1].q).toBe('Ankur Enclave, Vijay Park, Mira Road, Thane');
    expect(q[1].approx).toBe(true);
  });

  it('then falls back to the neighbourhood, and finally to the landmarks', () => {
    const qs = addressQueries(full, 6).map((x) => x.q);
    expect(qs).toContain('Vijay Park, Mira Road, Thane');
    expect(qs).toContain('Tokyo Tower, Mira Road, Thane');
    expect(qs.slice(1).some((s) => /A\/504|Opp|Near/i.test(s))).toBe(false);
  });

  it('does not add local context when the customer already gave it', () => {
    const qs = addressQueries('Flat 4, Silver Cassia, Pleasant Park Road, Mira Road East 401107').map((x) => x.q);
    expect(qs[1]).toBe('Silver Cassia, Pleasant Park Road, Mira Road East');   // flat + pincode removed, no extra suffix
  });

  it('keeps "5th floor" style words and does not repeat a locality the customer already gave', () => {
    const qs = addressQueries('5th Floor, Sai Heights, Station Road, Bhayander West').map((x) => x.q);
    expect(qs.some((s) => /^5th Floor/.test(s))).toBe(true);                         // "5th Floor" is not mistaken for a flat number
    expect(qs).toContain('Sai Heights, Station Road, Bhayander West');                // simplified version without the floor
    expect(qs.some((s) => /Bhayander West, Bhayander|, Mira Road, Thane/.test(s))).toBe(false);  // no redundant locality added
  });

  it('is safe on junk and caps the number of searches', () => {
    expect(addressQueries('   ')).toEqual([]);
    expect(addressQueries('1, 2, 3, 4, 5, 6, 7, 8, 9, 10')[0].approx).toBe(false);
    expect(addressQueries('A, B, C, D, E, F, G, H, I, J, K', 4).length).toBeLessThanOrEqual(4);
  });
});

describe('priceCart — the server never trusts browser prices', () => {
  it('prices regular and Jain items from the menu', () => {
    const r = priceCart([{ id: 'misal-pav', mode: 'regular', qty: 2 }, { id: 'misal-pav', mode: 'jain', qty: 1 }, { id: 'misal-thali', mode: 'regular', qty: 1 }]);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.subtotal).toBe(2 * 110 + 115 + 190);
      expect(r.lines).toHaveLength(3);
    }
  });

  it('ignores any price the browser tries to send', () => {
    const r = priceCart([{ id: 'misal-pav', mode: 'regular', qty: 1, price: 1, unit: 1, total: 1 } as never]);
    expect(r.ok && r.subtotal).toBe(110);
  });

  it('merges duplicate lines', () => {
    const r = priceCart([{ id: 'chaas', mode: 'regular', qty: 2 }, { id: 'chaas', mode: 'regular', qty: 3 }]);
    expect(r.ok && r.lines[0].qty).toBe(5);
  });

  it('rejects empty carts, unknown items, seasonal items, items not on the Jain menu', () => {
    expect(priceCart([]).ok).toBe(false);
    expect(priceCart('nope').ok).toBe(false);
    expect(priceCart([{ id: 'does-not-exist', mode: 'regular', qty: 1 }]).ok).toBe(false);
    expect(priceCart([{ id: 'aamras-vati', mode: 'regular', qty: 1 }]).ok).toBe(false);          // seasonal, no price
    expect(priceCart([{ id: 'vada-misal-pav', mode: 'jain', qty: 1 }]).ok).toBe(false);          // not a Jain item
  });

  it('rejects bad quantities', () => {
    for (const qty of [0, -1, 1.5, 51, NaN, '3; DROP']) {
      expect(priceCart([{ id: 'misal-pav', mode: 'regular', qty: qty as number }]).ok).toBe(false);
    }
    expect(priceCart([{ id: 'misal-pav', mode: 'regular', qty: 30 }, { id: 'misal-pav', mode: 'regular', qty: 30 }]).ok).toBe(false);
  });

  it('every priced menu item can be ordered with a positive integer price', () => {
    for (const c of MENU) for (const it of c.items) {
      for (const p of [it.p, it.j]) if (p != null) expect(Number.isInteger(p) && p > 0).toBe(true);
    }
  });
});

describe('opening hours (India time, 8 AM – 8 PM)', () => {
  const at = (iso: string) => isOpenNow(new Date(iso));
  it('opens at 08:00 IST and closes at 20:00 IST', () => {
    expect(at('2026-11-02T02:29:00Z')).toBe(false); // 07:59 IST
    expect(at('2026-11-02T02:30:00Z')).toBe(true);  // 08:00 IST
    expect(at('2026-11-02T14:29:00Z')).toBe(true);  // 19:59 IST
    expect(at('2026-11-02T14:30:00Z')).toBe(false); // 20:00 IST
    expect(at('2026-11-02T20:00:00Z')).toBe(false); // 01:30 IST
  });
});

describe('Razorpay signatures', () => {
  process.env.RAZORPAY_KEY_SECRET = 'test_secret_123';
  process.env.RAZORPAY_WEBHOOK_SECRET = 'whsec_456';

  it('accepts only a correct payment signature', () => {
    const good = createHmac('sha256', 'test_secret_123').update('order_A|pay_B').digest('hex');
    expect(verifyPaymentSignature('order_A', 'pay_B', good)).toBe(true);
    expect(verifyPaymentSignature('order_A', 'pay_B', good.replace(/.$/, good.endsWith('0') ? '1' : '0'))).toBe(false);
    expect(verifyPaymentSignature('order_X', 'pay_B', good)).toBe(false);
    expect(verifyPaymentSignature('order_A', 'pay_B', '')).toBe(false);
    expect(verifyPaymentSignature('order_A', 'pay_B', 'short')).toBe(false);
  });

  it('accepts only a correct webhook signature', () => {
    const body = JSON.stringify({ event: 'payment.captured' });
    const good = createHmac('sha256', 'whsec_456').update(body).digest('hex');
    expect(verifyWebhookSignature(body, good)).toBe(true);
    expect(verifyWebhookSignature(body + ' ', good)).toBe(false);
    expect(verifyWebhookSignature(body, '')).toBe(false);
  });
});

describe('promo code MISAL10 — flat 10% off the food total, no cap', () => {
  it('10% rounded down to whole rupees', () => {
    expect(promoDiscount('MISAL10', 90)).toMatchObject({ code: 'MISAL10', discount: 9 });
    expect(promoDiscount('MISAL10', 285)?.discount).toBe(28);   // 28.5 -> 28
    expect(promoDiscount('MISAL10', 5)?.discount).toBe(0);
  });
  it('no cap: 10% of any order, big or small', () => {
    expect(promoDiscount('MISAL10', 500)?.discount).toBe(50);
    expect(promoDiscount('MISAL10', 680)?.discount).toBe(68);
    expect(promoDiscount('MISAL10', 5000)?.discount).toBe(500);
  });
  it('codes are not case or space sensitive', () => {
    expect(normCode(' misal-10 ')).toBe('MISAL10');
    expect(promoDiscount('misal 10', 200)?.discount).toBe(20);
  });
  it('unknown / empty codes and silly totals give nothing', () => {
    expect(promoDiscount('FREE100', 300)).toBeNull();
    expect(promoDiscount('', 300)).toBeNull();
    expect(promoDiscount('MISAL10', 0)).toBeNull();
    expect(promoDiscount('MISAL10', NaN)).toBeNull();
  });
});

describe('mobile number check — real-looking Indian numbers only', () => {
  it('accepts normal numbers in any common format', () => {
    expect(validMobile('98201 45678')).toBe('9820145678');
    expect(validMobile('+91 9930217654')).toBe('9930217654');
    expect(validMobile('09820145678')).toBe('9820145678');
    expect(validMobile('7021334455')).toBe('7021334455');
    expect(validMobile('9876543212')).toBe('9876543212');   // ordinary test numbers are fine
  });
  it('rejects wrong lengths and numbers that cannot be mobiles', () => {
    expect(validMobile('982014567')).toBeNull();
    expect(validMobile('98201456789')).toBeNull();
    expect(validMobile('5820145678')).toBeNull();     // must start with 6-9
    expect(validMobile('')).toBeNull();
    expect(validMobile(undefined)).toBeNull();
  });
  it('rejects obviously made-up numbers', () => {
    expect(validMobile('9999999999')).toBeNull();
    expect(validMobile('9898989898')).toBeNull();
    expect(validMobile('9876543210')).toBeNull();
    expect(validMobile('9123456789')).toBeNull();
    expect(validMobile('9000000000')).toBeNull();
    expect(validMobile('8888877777')).toBeNull();
    expect(validMobile('9000000000')).toBeNull();
  });
});

describe('bulk / party order enquiry — everything the shop needs', () => {
  const now = new Date('2026-11-02T08:00:00Z');   // 13:30 in India
  const good = { name: 'Asha Rao', phone: '98201 45678', email: '', occasion: 'Birthday party', date: '2026-11-05', time: '18:30', people: '25 – 50 people',
    details: '40 Misal Pav, 20 Vada Pav', special: '', cutlery: 'No, we have our own', budget: '', type: 'Delivery', address: 'Flat 4, Silver Cassia, Mira Road East, near Gayatri Dham', notes: '' };
  it('accepts a complete request', () => {
    const r = validateBulk(good, now);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data).toMatchObject({ phone: '9820145678', time: '18:30', people: '25 – 50 people', type: 'Delivery' });
  });
  it('tomorrow (India time) is the earliest date', () => {
    expect(earliestDate(now)).toBe('2026-11-03');
    expect(validateBulk({ ...good, date: '2026-11-03' }, now).ok).toBe(true);
    expect(validateBulk({ ...good, date: '2026-11-02' }, now).ok).toBe(false);   // today is too late
    expect(validateBulk({ ...good, date: '2026-10-30' }, now).ok).toBe(false);
    expect(validateBulk({ ...good, date: '2027-06-30' }, now).ok).toBe(false);   // too far ahead
  });
  it('needs a real phone, a time, people, order details and the plates question', () => {
    expect(validateBulk({ ...good, phone: '9999999999' }, now).ok).toBe(false);
    expect(validateBulk({ ...good, time: '' }, now).ok).toBe(false);
    expect(validateBulk({ ...good, time: '25:00' }, now).ok).toBe(false);
    expect(validateBulk({ ...good, people: '' }, now).ok).toBe(false);
    expect(validateBulk({ ...good, details: 'x' }, now).ok).toBe(false);
    expect(validateBulk({ ...good, occasion: '' }, now).ok).toBe(false);
    expect(validateBulk({ ...good, cutlery: '' }, now).ok).toBe(false);
  });
  it('delivery needs an address; pickup does not (and drops it)', () => {
    expect(validateBulk({ ...good, address: '' }, now).ok).toBe(false);
    const p = validateBulk({ ...good, type: 'Pickup', address: '' }, now);
    expect(p.ok).toBe(true);
    if (p.ok) expect(p.data.address).toBe('');
  });
});

describe('order tracking countdown — drops by itself, follows a new ETA', () => {
  const etaAt = Date.parse('2026-11-02T10:40:00Z');          // the shop set "40 min" at 10:00
  it('40 minutes at the start, then 39, 38 ... one per minute', () => {
    expect(minutesLeft(etaAt, Date.parse('2026-11-02T10:00:00Z'))).toBe(40);
    expect(minutesLeft(etaAt, Date.parse('2026-11-02T10:00:30Z'))).toBe(40);
    expect(minutesLeft(etaAt, Date.parse('2026-11-02T10:01:00Z'))).toBe(39);
    expect(minutesLeft(etaAt, Date.parse('2026-11-02T10:02:01Z'))).toBe(38);
    expect(minutesLeft(etaAt, Date.parse('2026-11-02T10:39:10Z'))).toBe(1);
  });
  it('reaches 0 at the ETA and goes negative when late (the page then says "Arriving soon")', () => {
    expect(minutesLeft(etaAt, Date.parse('2026-11-02T10:40:00Z'))).toBe(0);
    expect(minutesLeft(etaAt, Date.parse('2026-11-02T10:45:00Z'))).toBeLessThan(0);
  });
  it('the shop adds time: a later ETA instantly gives a bigger number', () => {
    const later = Date.parse('2026-11-02T10:55:00Z');       // owner typed a new value at 10:15 -> ready-by 10:55
    expect(minutesLeft(later, Date.parse('2026-11-02T10:15:00Z'))).toBe(40);
    expect(minutesLeft(later, Date.parse('2026-11-02T10:30:00Z'))).toBe(25);
  });
  it('no ETA yet -> null', () => { expect(minutesLeft(null, Date.now())).toBeNull(); });
  it('progress steps', () => {
    expect(stepIndex('Preparing')).toBe(1);
    expect(stepIndex('Out for delivery')).toBe(2);
    expect(stepIndex('Ready for pickup')).toBe(2);
    expect(stepIndex('Delivered')).toBe(3);
    expect(isFinished('Delivered')).toBe(true); expect(isFinished('Cancelled')).toBe(true); expect(isFinished('Preparing')).toBe(false);
  });
});

describe('Jain menu page matches the printed Jain menu', () => {
  it('lists every dish, in order, at the printed price', () => {
    const rows = [...JAIN_MISAL, ...JAIN_USAL, ...JAIN_SNACKS, ...JAIN_SANDWICHES].map((d) => [d.name, d.price]);
    expect(rows).toEqual([
      ['Misal Pav', 115], ['Only Misal', 110], ['Dahi Misal Pav', 130], ['Cheese Misal Pav', 165], ['Fry Misal Pav', 155], ['Only Fry Misal', 150], ['Cheese Fry Misal Pav', 195], ['Nikahara Misal Pav', 150],
      ['Usal Pav', 110], ['Only Usal', 105],
      ['Sabudana Khichdi', 110], ['Poha', 90], ['Upma', 90], ['Moong Dal Bhaji', 110], ['Chole Puri', 130], ['Puri (5 pcs)', 45], ['Aamras Puri', null],
      ['Sada Sandwich', 80], ['Veg Grill Sandwich', 130], ['Veg Cheese Grill Sandwich', 170], ['Cheese Chilly Grill Sandwich', 190],
    ]);
  });
});

describe('dish pictures', () => {
  it('every picture a menu can show exists, with its small copy', () => {
    const missing = MENU.flatMap((c) => c.items).flatMap((i) => (['regular', 'jain'] as const).flatMap((mode) => {
      const p = dishPhoto(i, mode);
      return p ? [p.src, p.thumb].filter((f): f is string => !!f && !existsSync(`public${f}`)) : [];
    }));
    expect([...new Set(missing)]).toEqual([]);
  });
});

describe('hours and fees set in the CRM', () => {
  // 21:00 India time = 15:30 UTC
  const nine_pm = new Date('2026-12-16T15:30:00Z');
  it('uses the CRM closing time', () => {
    expect(isOpenNow(nine_pm)).toBe(false);                                   // built-in 8 AM - 8 PM
    expect(isOpenNow(nine_pm, { open: '08:00', close: '22:00' })).toBe(true);  // CRM says 10 PM
    expect(isOpenNow(nine_pm, { open: '08:00', close: '21:00' })).toBe(false); // closes exactly at 9 PM
  });
  it('handles hours past midnight', () => {
    expect(isOpenNow(nine_pm, { open: '18:00', close: '02:00' })).toBe(true);
    expect(isOpenNow(new Date('2026-12-16T06:30:00Z'), { open: '18:00', close: '02:00' })).toBe(false); // noon
  });
  it('formats times', () => {
    expect(hoursLabel({ open: '08:00', close: '22:30' })).toBe('8 AM – 10:30 PM');
    expect(fmtTime('12:00')).toBe('12 PM');
    expect(fmtTime('00:15')).toBe('12:15 AM');
  });
  it('uses the CRM delivery fees and range', () => {
    const rules = { ...DELIVERY, nearFee: 1, farFee: 80, maxKm: 5 };
    expect(deliveryQuote(0.8, 100, rules).fee).toBe(1);
    expect(deliveryQuote(2, 100, rules).fee).toBe(80);
    expect(deliveryQuote(6, 100, { ...rules, maxKm: 7 }).deliverable).toBe(true);
    expect(deliveryQuote(6, 100, rules).deliverable).toBe(false);
    expect(deliveryQuote(0.8, 600, rules).fee).toBe(0);
  });
});

describe('prices set in the CRM', () => {
  const misal = MENU.flatMap((c) => c.items).find((i) => i.p != null && i.j != null)!;
  it('charges the CRM regular price and keeps the website Jain price', () => {
    const r = priceCart([{ id: misal.id, mode: 'regular', qty: 2 }, { id: misal.id, mode: 'jain', qty: 1 }], { [misal.id]: 999 });
    expect(r.ok && r.lines.find((l) => l.mode === 'regular')!.unit).toBe(999);
    expect(r.ok && r.lines.find((l) => l.mode === 'jain')!.unit).toBe(misal.j);
    expect(r.ok && r.subtotal).toBe(999 * 2 + (misal.j as number));
  });
  it('falls back to the website price when the CRM has none', () => {
    const r = priceCart([{ id: misal.id, mode: 'regular', qty: 1 }], {});
    expect(r.ok && r.subtotal).toBe(misal.p);
  });
  it('charges the CRM Jain price when the CRM has the Jain menu', () => {
    const r = priceCart([{ id: misal.id, mode: 'regular', qty: 1 }, { id: misal.id, mode: 'jain', qty: 1 }], { [misal.id]: 100, [`jain:${misal.id}`]: 140 });
    expect(r.ok && r.lines.find((l) => l.mode === 'jain')!.unit).toBe(140);
    expect(r.ok && r.subtotal).toBe(240);
  });
  it('never sells a non-Jain dish on the Jain menu, even with a CRM price', () => {
    expect(priceCart([{ id: 'vada-misal-pav', mode: 'jain', qty: 1 }], { 'jain:vada-misal-pav': 50 }).ok).toBe(false);
  });
  it('a Jain dish switched off in the CRM is out only on the Jain menu', () => {
    const off = { [`jain:${misal.id}`]: '' };
    expect(isOut(off, misal.id, 'jain')).toBe(true);
    expect(isOut(off, misal.id, 'regular')).toBe(false);
    expect(isOut({ [misal.id]: '' }, misal.id, 'jain')).toBe(true);
  });
});

describe('first-fee distance set in the CRM (e.g. ₹5 up to 2 km, then ₹8)', () => {
  const rules = { ...DELIVERY, nearKm: 2, nearFee: 5, farFee: 8, maxKm: 5 };
  it('charges the first fee up to and including the set distance', () => {
    expect(deliveryQuote(1.8, 100, rules).fee).toBe(5);
    expect(deliveryQuote(2.0, 100, rules).fee).toBe(5);
  });
  it('charges the second fee beyond it, up to the radius', () => {
    expect(deliveryQuote(2.1, 100, rules).fee).toBe(8);
    expect(deliveryQuote(5.0, 100, rules).fee).toBe(8);
  });
  it('still refuses beyond the radius and stays free above the free-delivery total', () => {
    expect(deliveryQuote(5.1, 100, rules).deliverable).toBe(false);
    expect(deliveryQuote(3, 600, rules).fee).toBe(0);
  });
});
