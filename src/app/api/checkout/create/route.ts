import { deliveryQuote, hoursLabel, isOpenNow, isOut, mapsLink, priceCart } from '@/lib/pricing';
import { drivingKm, geocode, haversineKm } from '@/lib/server/geo';
import { env, paymentsConfigured } from '@/lib/server/env';
import { cleanPhone, cleanText, clientIp, json, rateLimit } from '@/lib/server/guard';
import { createRazorpayOrder } from '@/lib/server/razorpay';
import { callSheet, notifySheet } from '@/lib/server/sheet';
import { sendToCrm } from '@/lib/server/crm';
import { savedAddresses } from '@/lib/server/addresses';
import { after } from 'next/server';
import { getSession } from '@/lib/server/session';
import { DEVICE_USED_MESSAGE, normCode, promoDiscount } from '@/lib/promo';
import { getDevice, saveDevice, type Device } from '@/lib/server/device';
import { getOrderStatus } from '@/lib/server/status';
import { withExtras } from '@/lib/menuExtras';
import { MENU } from '@/data/menu';

const makeRef = () => {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `MH${ymd}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
};

/**
 * POST { items:[{id,mode,qty}], customer:{name,phone,email?}, type:'Delivery'|'Pickup', address?, lat?, lng?, notes? }
 * Re-prices everything on the server, works out delivery, creates the Razorpay order and records the (unpaid) order.
 */
export async function POST(req: Request) {
  if (!rateLimit(`checkout:${clientIp(req)}`, 12, 10 * 60_000)) return json({ ok: false, error: 'Too many attempts — please wait a few minutes.' }, 429);
  // TEST MODE only ever applies while real payment keys are missing, so it can never bypass a live payment
  const demo = env.testMode() && !paymentsConfigured();
  if (!paymentsConfigured() && !demo) return json({ ok: false, code: 'not_configured', error: 'Online payment is being set up. Please call us on +91 90041 67448 to order.' }, 503);

  const session = await getSession();
  if (!session) return json({ ok: false, code: 'signin', error: 'Please sign in to place your order.' }, 401);

  let b: {
    items?: unknown; promo?: unknown; device?: unknown; src?: unknown; type?: unknown; address?: unknown; flat?: unknown; street?: unknown; addressId?: unknown; lat?: unknown; lng?: unknown; notes?: unknown;
    customer?: { name?: unknown; phone?: unknown; email?: unknown };
  };
  try { b = await req.json(); } catch { return json({ ok: false, error: 'Bad request.' }, 400); }

  const status = await getOrderStatus();   // switches, opening hours and delivery fees, as set in the CRM
  if (!demo && !env.ignoreHours() && !isOpenNow(new Date(), status.hours)) return json({ ok: false, code: 'closed', error: `We are closed right now. Orders are open from ${hoursLabel(status.hours)} — please come back then.` }, 409);

  const wantsDelivery = b.type !== 'Pickup';
  if (wantsDelivery && !status.delivery) return json({ ok: false, code: 'paused', error: `Delivery is paused right now.${status.message ? ' ' + status.message : ''}${status.pickup ? ' You can still choose Pickup.' : ''}` }, 409);
  if (!wantsDelivery && !status.pickup) return json({ ok: false, code: 'paused', error: `Pickup orders are paused right now.${status.message ? ' ' + status.message : ''}` }, 409);

  const priced = priceCart(b.items, status.prices, withExtras(MENU, status.extras));   // the CRM's current prices
  if (!priced.ok) return json({ ok: false, error: priced.error }, 400);
  const gone = priced.lines.filter((l) => isOut(status.soldOut, l.id, l.mode));
  if (gone.length) return json({ ok: false, code: 'soldout', ids: gone.map((l) => l.id), error: `Sorry, ${gone.map((l) => l.name).join(', ')} ${gone.length > 1 ? 'are' : 'is'} out of stock right now. Please remove ${gone.length > 1 ? 'them' : 'it'} from your order.` }, 409);

  const name = cleanText(b.customer?.name, 80);
  const phone = cleanPhone(b.customer?.phone);
  const email = session.email;                       // the verified account e-mail (never typed)
  if (name.length < 2) return json({ ok: false, error: 'Please enter your name.' }, 400);
  if (!phone) return json({ ok: false, error: 'Please enter a valid 10-digit mobile number.' }, 400);

  const type = b.type === 'Pickup' ? 'Pickup' : 'Delivery';
  const notes = cleanText(b.notes, 300);
  let address = '', lat: number | null = null, lng: number | null = null;
  let distanceKm = 0, fee = 0;

  const savedId = type === 'Delivery' ? Number(b.addressId) : 0;
  // an address this account used before: its position and distance come from our record, so no map look-up is needed
  const saved = Number.isInteger(savedId) && savedId > 0
    ? (await savedAddresses(email)).find((a) => a.id === savedId && a.address === cleanText(b.address, 300))
    : undefined;

  if (saved) {
    address = saved.address; lat = saved.lat; lng = saved.lng;
    const q = deliveryQuote(saved.distanceKm, priced.subtotal, status.fees);
    if (!q.deliverable) return json({ ok: false, error: q.message }, 422);
    distanceKm = q.distanceKm; fee = q.fee;
  } else if (type === 'Delivery') {
    address = cleanText(b.address, 300);
    lat = typeof b.lat === 'number' ? b.lat : null;
    lng = typeof b.lng === 'number' ? b.lng : null;
    if (address.length < 8) return json({ ok: false, error: 'Please enter your full delivery address.' }, 400);
    if (lat == null || lng == null || Math.abs(lat) > 90 || Math.abs(lng) > 180) return json({ ok: false, error: 'Please save your delivery address first so we can work out the delivery charge.' }, 400);
    /* the phone sends the pin; do not take it on trust. If the typed address can be found exactly and lies far
       from the pin, the pin was changed or is wrong -> ask the customer to check the address again.
       (If the map lookup is unavailable or only matches the area, we carry on, as before.) */
    try {
      const g = await geocode(address);
      if (g && !g.approx && haversineKm(g, { lat, lng }) > 2) return json({ ok: false, error: 'The map location does not match the address you typed. Please check your address again so we can work out the right delivery charge.' }, 422);
    } catch { /* lookup unavailable: fall through */ }
    try {
      const { km } = await drivingKm({ lat, lng });
      const q = deliveryQuote(km, priced.subtotal, status.fees);
      if (!q.deliverable) return json({ ok: false, error: q.message }, 422);
      distanceKm = q.distanceKm; fee = q.fee;
    } catch {
      return json({ ok: false, error: 'Could not check delivery right now. Please try again, or choose Pickup.' }, 502);
    }
  }

  if (type === 'Delivery' && lat != null && lng != null) {
    /* remember it for next time (or move it to the top of the list) */
    const book = { event: 'address.save', email, flat: cleanText(b.flat, 80), street: cleanText(b.street, 300), address, lat, lng, distanceKm };
    after(() => sendToCrm('/api/integration/customer', book));
  }

  /* optional offer code: valid code + first use for this device, phone number and account (the Sheet is the record of who used it) */
  const promoCode = normCode(b.promo);
  let discount = 0;
  let device: Device | null = null;       // only looked at when an offer is being used
  if (promoCode) {
    const d = promoDiscount(promoCode, priced.subtotal);
    if (!d) return json({ ok: false, error: 'That offer code is not valid.' }, 400);
    device = await getDevice(b.device);
    if (device.used) return json({ ok: false, code: 'promo_used', scope: 'device', device: await saveDevice(device), error: `${DEVICE_USED_MESSAGE} Your total is updated, tap Pay to continue.` }, 409);
    const chk = await callSheet({ action: 'promo_check', phone, email, code: promoCode, device: device.id });
    if (chk?.used && chk.by === 'device') return json({ ok: false, code: 'promo_used', scope: 'device', device: await saveDevice({ ...device, used: true }), error: `${DEVICE_USED_MESSAGE} Your total is updated, tap Pay to continue.` }, 409);
    if (chk?.used) return json({ ok: false, code: 'promo_used', error: 'Welcome back! The first-order offer was already used with this number, so it has been taken off. Your total is updated, tap Pay to continue.' }, 409);
    discount = d.discount;
  }
  const total = priced.subtotal - discount + fee;
  const ref = demo ? `TEST-${makeRef()}` : makeRef();

  if (demo) {
    const items = priced.lines;
    const common = { ref, promo: promoCode, discount, device: device?.id ?? '', source: cleanText(b.src, 20).replace(/[^a-zA-Z0-9_-]/g, ''), customer: { name, phone, email }, type, address, mapLink: lat != null && lng != null ? mapsLink(lat, lng) : '', distanceKm, items, subtotal: priced.subtotal, deliveryFee: fee, total, notes: `TEST ORDER - no payment was taken.${notes ? ' ' + notes : ''}` };
    const created = await callSheet({ action: 'order_created', razorpayOrderId: `TEST-${ref}`, status: 'Awaiting payment', ...common });
    if (created?.error === 'promo_used') return json({ ok: false, code: 'promo_used', error: 'Welcome back! The first-order offer was already used with this number.' }, 409);
    const okRow = !!created?.ok;
    const okPaid = okRow && await notifySheet({ action: 'order_paid', razorpayOrderId: `TEST-${ref}`, paymentId: 'TEST-NO-PAYMENT' });
    if (!okRow || !okPaid) return json({ ok: false, error: 'Test order could not be saved to the Sheet. Check APPS_SCRIPT_URL and APPS_SCRIPT_SECRET in Vercel.' }, 502);
    const demoToken = device ? await saveDevice({ ...device, used: true }) : undefined;
    return json({ ok: true, demo: true, ref, device: demoToken, totals: { subtotal: priced.subtotal, discount, deliveryFee: fee, total, distanceKm }, prefill: { name, email, contact: phone } });
  }

  let rzp;
  try {
    rzp = await createRazorpayOrder(total, ref, { ref, name, phone, type });
  } catch (e) {
    console.error('[checkout]', (e as Error).message);
    return json({ ok: false, error: 'Payment could not be started. Please try again in a moment.' }, 502);
  }

  const created = await callSheet({
    action: 'order_created',
    ref, razorpayOrderId: rzp.id, status: 'Awaiting payment', promo: promoCode, discount, device: device?.id ?? '', source: cleanText(b.src, 20).replace(/[^a-zA-Z0-9_-]/g, ''),
    customer: { name, phone, email }, type, address,
    mapLink: lat != null && lng != null ? mapsLink(lat, lng) : '',
    distanceKm, items: priced.lines, subtotal: priced.subtotal, deliveryFee: fee, total, notes,
  });
  if (created?.error === 'promo_used') return json({ ok: false, code: 'promo_used', error: 'Welcome back! The first-order offer was already used with this number, so it has been taken off. Your total is updated, tap Pay to continue.' }, 409);
  // never open the payment popup for an order we could not record (the customer's items and address would be lost)
  if (!created?.ok) {
    console.error('[checkout] order could not be recorded in the Sheet', ref);
    return json({ ok: false, error: 'We could not record your order just now, and you have not been charged. Please try again in a moment.' }, 502);
  }

  // the CRM gets the checkout details now and turns them into an order only when the payment is confirmed (best effort, the Sheet above is the record)
  await sendToCrm('/api/integration/web-order', {
    event: 'created', razorpayOrderId: rzp.id, ref, type, customer: { name, phone, email }, address,
    source: cleanText(b.src, 20).replace(/[^a-zA-Z0-9_-]/g, ''),
    mapLink: lat != null && lng != null ? mapsLink(lat, lng) : '', distanceKm, promo: promoCode, discount, deliveryFee: fee,
    subtotal: priced.subtotal, total, notes, items: priced.lines,
  });

  /* remember which payment carries the offer: it counts against this device only if it is actually paid */
  const token = device ? await saveDevice({ ...device, pending: [...(device.pending ?? []), rzp.id].slice(-5) }) : undefined;

  return json({
    ok: true, ref, device: token,
    razorpay: { key: env.razorpayKeyId(), orderId: rzp.id, amount: rzp.amount, currency: rzp.currency },
    totals: { subtotal: priced.subtotal, discount, deliveryFee: fee, total, distanceKm },
    prefill: { name, email, contact: phone },
  });
}
