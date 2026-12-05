import { json } from '@/lib/server/guard';
import { petpoojaConfig, sameSecret } from '@/lib/server/petpooja/config';
import { deliver } from '@/lib/server/petpooja/deliver';
import { posSheet } from '@/lib/server/petpooja/store';

export const maxDuration = 60;

/** Called every few minutes by the Sheet script (petpoojaRetry): sends whatever is due, one order at a time. */
export async function POST(req: Request) {
  const c = petpoojaConfig();
  if (!c) return json({ ok: false }, 404);
  if (!sameSecret(req.headers.get('authorization') || '', `Bearer ${c.cronSecret}`)) return json({ ok: false }, 401);
  const due = await posSheet<{ due: string[] }>('pos_due');
  if (!due) return json({ ok: false, error: 'sheet unavailable' }, 503);
  const results: string[] = [];
  const started = Date.now();
  for (const id of due.due) {
    if (Date.now() - started > 20_000) break;       // leave room to finish the last order; the rest go next time
    results.push(await deliver(c, id));
  }
  return json({ ok: true, due: due.due.length, results });
}
