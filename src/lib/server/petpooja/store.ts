import 'server-only';
import { callSheet } from '@/lib/server/sheet';

/** Calls into apps-script/Petpooja.gs. null = the Sheet could not be reached or refused. */
export async function posSheet<T extends object = Record<string, unknown>>(action: string, data: Record<string, unknown> = {}): Promise<(T & { ok: true }) | null> {
  const out = (await callSheet({ ...data, action })) as (T & { ok?: boolean; error?: string }) | null;
  if (!out?.ok) { console.error('[petpooja] sheet action failed:', action, out?.error ?? 'no answer'); return null; }
  return out as T & { ok: true };
}
