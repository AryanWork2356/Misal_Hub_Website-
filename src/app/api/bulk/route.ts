import { clientIp, json, rateLimit } from '@/lib/server/guard';
import { env } from '@/lib/server/env';
import { notifySheet } from '@/lib/server/sheet';
import { sendToCrm } from '@/lib/server/crm';
import { validateBulk } from '@/lib/bulk';
import { verifyTurnstile } from '@/lib/server/turnstile';

/** POST bulk / party order enquiry -> "Bulk Orders" tab in the Sheet + e-mail to the shop + confirmation to the customer. */
export async function POST(req: Request) {
  if (!rateLimit(`bulk:${clientIp(req)}`, 5, 60 * 60_000)) return json({ ok: false, error: 'Too many requests — please try again later or call us on +91 90041 67448.' }, 429);
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ ok: false, error: 'Bad request.' }, 400); }
  if (b.website) return json({ ok: true });                    // honeypot

  if (!(await verifyTurnstile(b['cf-turnstile-response'], clientIp(req)))) return json({ ok: false, error: 'Please tick the "I am human" check and try again.' }, 400);

  const v = validateBulk(b);
  if (!v.ok) return json({ ok: false, error: v.error }, 400);
  if (!env.appsScriptUrl()) return json({ ok: false, error: 'Bulk requests are temporarily unavailable. Please call us on +91 90041 67448.' }, 503);

  const ok = await notifySheet({ action: 'bulk', ...v.data });
  if (ok) {
    const d = v.data;
    await sendToCrm('/api/integration/lead', { kind: 'bulk', name: d.name, phone: d.phone, email: d.email, occasion: d.occasion, dateNeeded: d.date, timeNeeded: d.time, people: d.people, details: d.details, special: d.special, plates: d.cutlery, budget: d.budget, deliveryType: d.type, address: d.address, notes: d.notes });
  }
  if (!ok) return json({ ok: false, error: 'We could not save your request. Please try again or call us on +91 90041 67448.' }, 502);
  return json({ ok: true });
}
