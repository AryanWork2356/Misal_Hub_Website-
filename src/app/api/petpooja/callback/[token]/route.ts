import { json } from '@/lib/server/guard';
import { CALLBACK_STATUSES, parseCallback } from '@/lib/petpooja/callback';
import { callbackToken, petpoojaConfig, sameSecret } from '@/lib/server/petpooja/config';
import { posSheet } from '@/lib/server/petpooja/store';

/** Petpooja -> us: the restaurant accepted, cancelled, prepared, dispatched or delivered an order. */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const c = petpoojaConfig();
  if (!c) return json({ success: '0' }, 404);
  const { token } = await params;
  let body: unknown;
  try { body = await req.json(); } catch { return json({ success: '0', message: 'Bad request.' }, 400); }
  const cb = parseCallback(body);
  if (!cb) return json({ success: '0', message: 'Bad request.' }, 400);
  if (cb.restID !== c.restId || !sameSecret(token, callbackToken(c.callbackSecret, cb.ref))) return json({ success: '0', message: 'Not allowed.' }, 401);
  if (!CALLBACK_STATUSES.includes(cb.status)) { console.error('[petpooja] unknown status', cb.status, cb.ref); return json({ success: '1', message: 'Ignored.' }); }

  const saved = await posSheet<{ found: boolean }>('pos_callback', { ...cb });
  if (!saved) return json({ success: '0', message: 'Please try again.' }, 503);
  if (!saved.found) return json({ success: '0', message: 'Unknown order.' }, 404);
  return json({ success: '1', message: 'Order status updated.' });
}
