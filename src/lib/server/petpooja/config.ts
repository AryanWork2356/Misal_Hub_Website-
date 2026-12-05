import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import defaultMap from '@/data/petpooja-map.json';
import type { PosMapping } from '@/lib/petpooja/types';

/**
 * The Petpooja integration is OFF unless PETPOOJA_ENABLED=1. Values come only from environment variables.
 * Nothing here has a default pointing at a real Petpooja or at the live website.
 */
export const petpoojaEnabled = () => process.env.PETPOOJA_ENABLED === '1';

export type PetpoojaConfig = {
  appKey: string; appSecret: string; accessToken: string; restId: string;
  saveOrderUrl: string; callbackBase: string; callbackSecret: string; cronSecret: string; webhookSecret: string;
  retryUnknown: boolean; timeoutMs: number;
};

const get = (name: string) => process.env[name] || '';

/** null when switched off or when anything required is missing */
export function petpoojaConfig(): PetpoojaConfig | null {
  if (!petpoojaEnabled()) return null;
  const c: PetpoojaConfig = {
    appKey: get('PETPOOJA_APP_KEY'), appSecret: get('PETPOOJA_APP_SECRET'), accessToken: get('PETPOOJA_ACCESS_TOKEN'), restId: get('PETPOOJA_REST_ID'),
    saveOrderUrl: get('PETPOOJA_SAVE_ORDER_URL'), callbackBase: get('PETPOOJA_CALLBACK_BASE').replace(/\/+$/, ''),
    callbackSecret: get('PETPOOJA_CALLBACK_SECRET'), cronSecret: get('PETPOOJA_CRON_SECRET'),
    webhookSecret: get('PETPOOJA_RZP_WEBHOOK_SECRET') || get('RAZORPAY_WEBHOOK_SECRET'),
    /* only after Petpooja confirms in writing that a repeated orderID is rejected */
    retryUnknown: get('PETPOOJA_RETRY_UNKNOWN') === '1',
    timeoutMs: Number(get('PETPOOJA_TIMEOUT_MS')) || 10_000,
  };
  const missing = (['appKey', 'appSecret', 'accessToken', 'restId', 'saveOrderUrl', 'callbackBase', 'callbackSecret', 'cronSecret', 'webhookSecret'] as const).filter((k) => !c[k]);
  if (missing.length) { console.error('[petpooja] enabled but not configured:', missing.join(', ')); return null; }
  return c;
}

export function posMapping(): PosMapping {
  const override = get('PETPOOJA_MAP_JSON');       // for tests and sandboxes
  return (override ? JSON.parse(override) : defaultMap) as PosMapping;
}

/* Petpooja's calls carry no signature, so each order gets a callback address only we and Petpooja know. */
export const callbackToken = (secret: string, ref: string) => createHmac('sha256', secret).update(`petpooja-callback:${ref}`).digest('hex').slice(0, 40);
export const callbackUrl = (c: PetpoojaConfig, ref: string) => `${c.callbackBase}/api/petpooja/callback/${callbackToken(c.callbackSecret, ref)}`;

export function sameSecret(a: string, b: string): boolean {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
