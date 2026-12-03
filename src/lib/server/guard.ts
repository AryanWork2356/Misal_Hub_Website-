import { validMobile } from '@/lib/phone';
import 'server-only';

/** Best-effort per-instance rate limiter (protects paid map/API quotas from abuse). */
const hits = new Map<string, number[]>();
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) { hits.set(key, arr); return false; }
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) for (const k of hits.keys()) { if (!hits.get(k)?.some((t) => now - t < windowMs)) hits.delete(k); }
  return true;
}

/* On Cloudflare the visitor can put anything in x-forwarded-for; cf-connecting-ip is set by Cloudflare itself.
   (Only trusted there: on other hosts a visitor could send that header.) */
const onCloudflare = () => typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers';
export const clientIp = (req: Request) =>
  (onCloudflare() && req.headers.get('cf-connecting-ip')) || req.headers.get('x-forwarded-for')?.split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown';

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

/** 10-digit Indian mobile, tolerant of +91 / spaces. */
export function cleanPhone(raw: unknown): string | null {
  return validMobile(raw);
}
export const cleanText = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 120;
