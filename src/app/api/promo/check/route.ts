import { cleanPhone, clientIp, json, rateLimit } from '@/lib/server/guard';
import { callSheet } from '@/lib/server/sheet';
import { DEVICE_USED_MESSAGE, normCode, promoDiscount } from '@/lib/promo';
import { getDevice, saveDevice } from '@/lib/server/device';
import { getSession } from '@/lib/server/session';

/** POST { code, phone, device? } -> can this device, phone number and account still use the offer? The final check repeats when paying. */
export async function POST(req: Request) {
  if (!rateLimit(`promo:${clientIp(req)}`, 20, 10 * 60_000)) return json({ ok: false, error: 'Too many attempts — please wait a few minutes.' }, 429);
  const session = await getSession();
  if (!session) return json({ ok: false, code: 'signin', error: 'Please sign in first.' }, 401);
  let b: { code?: unknown; phone?: unknown; device?: unknown };
  try { b = await req.json(); } catch { return json({ ok: false, error: 'Bad request.' }, 400); }

  const code = normCode(b.code);
  const d = promoDiscount(code, 1000);
  if (!code || !d) return json({ ok: false, error: 'That code is not valid.' }, 404);

  const device = await getDevice(b.device);
  if (device.used) return json({ ok: false, code: 'promo_used', scope: 'device', device: await saveDevice(device), error: DEVICE_USED_MESSAGE }, 409);

  const phone = cleanPhone(b.phone);
  if (!phone) return json({ ok: false, code: 'need_phone', error: 'Enter your mobile number above first. The offer is for the first order on each number.' }, 400);

  const r = await callSheet({ action: 'promo_check', phone, email: session.email, code, device: device.id });
  if (r?.used && r.by === 'device') return json({ ok: false, code: 'promo_used', scope: 'device', device: await saveDevice({ ...device, used: true }), error: DEVICE_USED_MESSAGE }, 409);
  if (r?.used) return json({ ok: false, code: 'promo_used', error: 'Welcome back! The first-order offer is for new customers, so it is not available on this account or number. You can still order at the normal price.' }, 409);
  return json({ ok: true, code, blurb: d.blurb, device: await saveDevice(device) });
}
