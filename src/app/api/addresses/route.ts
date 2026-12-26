import { clientIp, json, rateLimit } from '@/lib/server/guard';
import { getSession } from '@/lib/server/session';
import { savedAddresses } from '@/lib/server/addresses';
import { sendToCrm } from '@/lib/server/crm';

/** GET -> the signed-in customer's saved delivery addresses. Only their own: the e-mail comes from the signed cookie. */
export async function GET(req: Request) {
  if (!rateLimit(`addresses:${clientIp(req)}`, 30, 60_000)) return json({ ok: false, error: 'Too many requests. Please wait a minute.' }, 429);
  const s = await getSession();
  if (!s) return json({ ok: false, code: 'signin', addresses: [] }, 401);
  return json({ ok: true, addresses: await savedAddresses(s.email) });
}

/** DELETE { id } -> takes one address off the customer's list. */
export async function DELETE(req: Request) {
  if (!rateLimit(`addresses:${clientIp(req)}`, 30, 60_000)) return json({ ok: false, error: 'Too many requests. Please wait a minute.' }, 429);
  const s = await getSession();
  if (!s) return json({ ok: false, code: 'signin' }, 401);
  let id = 0;
  try { id = Number(((await req.json()) as { id?: unknown }).id); } catch { /* handled below */ }
  if (!Number.isInteger(id) || id <= 0) return json({ ok: false, error: 'Bad request.' }, 400);
  const ok = await sendToCrm('/api/integration/customer', { event: 'address.remove', email: s.email, id });
  return ok ? json({ ok: true }) : json({ ok: false, error: 'Could not remove it just now.' }, 502);
}
