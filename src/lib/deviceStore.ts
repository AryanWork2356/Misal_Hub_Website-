'use client';
/**
 * Browser side of "one welcome offer per device" (see lib/server/device.ts, which does the real checking):
 * keeps the backup copy of the signed device ID, and remembers that the offer has been used here so it is not shown again.
 */
import { useSyncExternalStore } from 'react';

const TOKEN = 'mh_device';
const USED = 'mh_offer_used';
const EVENT = 'mh:offer-used';

const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };

export const deviceToken = () => read(TOKEN) || undefined;
export const offerUsedHere = () => read(USED) === '1';

/** store the signed ID the server sent back */
export function keepDevice(reply: { device?: unknown } | null | undefined) {
  if (typeof reply?.device !== 'string') return;
  try { localStorage.setItem(TOKEN, reply.device); } catch { /* private mode */ }
}

export function markOfferUsed() {
  try { localStorage.setItem(USED, '1'); localStorage.removeItem('mh_promo'); } catch { /* private mode */ }
  window.dispatchEvent(new Event(EVENT));
}

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener('storage', cb); };
};
export const useOfferUsed = () => useSyncExternalStore(subscribe, offerUsedHere, () => false);
