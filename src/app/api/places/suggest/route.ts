import { connection } from 'next/server';
import { clientIp, cleanText, json, rateLimit } from '@/lib/server/guard';
import { env } from '@/lib/server/env';
import { shopPoint } from '@/lib/server/geo';

/**
 * POST { q, token } -> { suggestions: string[], items: { text, id }[] }: street / area suggestions while the customer types (Google Places Autocomplete, new).
 * Kept small on purpose: 4+ letters, a short wait on the page between calls, a per-visitor limit here, and a small memory of recent
 * answers, so the Google bill stays close to nothing for one shop. A failure just returns no suggestions: typing still works.
 */
const recent = new Map<string, { at: number; v: { text: string; id: string }[] }>();
const KEEP_MS = 10 * 60_000;

export async function POST(req: Request) {
  await connection();
  if (!rateLimit(`suggest:${clientIp(req)}`, 40, 60_000)) return json({ suggestions: [] }, 429);
  let body: { q?: unknown; token?: unknown };
  try { body = await req.json(); } catch { return json({ suggestions: [] }, 400); }
  const q = cleanText(body.q, 120);
  const token = typeof body.token === 'string' && /^[a-zA-Z0-9-]{8,64}$/.test(body.token) ? body.token : undefined;
  const key = env.googleKey();
  if (q.length < 4 || !key) return json({ suggestions: [] });

  const hit = recent.get(q.toLowerCase());
  if (hit && Date.now() - hit.at < KEEP_MS) return json({ suggestions: hit.v.map((s) => s.text), items: hit.v });

  try {
    const shop = shopPoint();
    const res = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key },
      body: JSON.stringify({
        input: q, languageCode: 'en', includedRegionCodes: ['in'], ...(token ? { sessionToken: token } : {}),
        locationBias: { circle: { center: { latitude: shop.lat, longitude: shop.lng }, radius: 15000 } },
      }),
      cache: 'no-store', signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) { console.error('[suggest] Google refused:', res.status, (await res.text()).replace(/\s+/g, ' ').slice(0, 200)); return json({ suggestions: [] }); }
    const j = (await res.json()) as { suggestions?: { placePrediction?: { placeId?: string; text?: { text?: string } } }[] };
    const items = (j.suggestions || [])
      .map((s) => ({ text: s.placePrediction?.text?.text?.trim() || '', id: s.placePrediction?.placeId || '' }))
      .filter((s) => s.text).slice(0, 5);
    if (recent.size > 300) recent.clear();
    recent.set(q.toLowerCase(), { at: Date.now(), v: items });
    return json({ suggestions: items.map((s) => s.text), items });
  } catch (e) {
    console.error('[suggest] failed:', (e as Error).message);
    return json({ suggestions: [] });
  }
}
