import { deliveryQuote } from '@/lib/pricing';
import { drivingKm, geocode, reverseGeocode } from '@/lib/server/geo';
import { clientIp, cleanText, json, rateLimit } from '@/lib/server/guard';

/** address search may try a few simplified queries one second apart (OpenStreetMap's rate limit) */
export const maxDuration = 30;

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** POST { address? | lat+lng, subtotal } -> distance, fee, resolved address. Rules live in lib/pricing.ts. */
export async function POST(req: Request) {
  if (!rateLimit(`quote:${clientIp(req)}`, 20, 60_000)) return json({ ok: false, error: 'Too many requests — please wait a minute.' }, 429);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ ok: false, error: 'Bad request.' }, 400); }

  const subtotal = num(body.subtotal) ?? 0;
  if (subtotal < 0 || subtotal > 100_000) return json({ ok: false, error: 'Bad request.' }, 400);

  let lat = num(body.lat), lng = num(body.lng);
  let label = '';
  let approx = false;
  try {
    if (lat != null && lng != null) {
      if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return json({ ok: false, error: 'Bad location.' }, 400);
      label = await reverseGeocode({ lat, lng });
    } else {
      const address = cleanText(body.address, 250);
      if (address.length < 8) return json({ ok: false, error: 'Please enter your full address.' }, 400);
      const g = await geocode(address);
      if (!g) return json({ ok: false, error: 'We could not find that address on the map. Add the area name (for example "Vijay Park, Mira Road"), or tap "Use my current location" for an exact position.' }, 404);
      lat = g.lat; lng = g.lng;
      approx = g.approx;
      label = g.approx ? g.matched : g.label; // when only the neighbourhood matched, show that instead of an unrelated place name
    }
    const { km, source, why } = await drivingKm({ lat: lat as number, lng: lng as number });
    const q = deliveryQuote(km, subtotal);
    // Why Google was not used: shown only to the owner's private diagnostic call (it carries the shared secret), never to customers.
    const diag = process.env.CRM_SYNC_SECRET && req.headers.get('x-diag') === process.env.CRM_SYNC_SECRET && why ? { routesNote: why } : {};
    return json({ ok: true, ...q, lat, lng, label, source, approx, ...diag });
  } catch (e) {
    console.error('[quote]', (e as Error).message);
    return json({ ok: false, error: 'Could not check delivery right now. Please try again, or choose Pickup.' }, 502);
  }
}
