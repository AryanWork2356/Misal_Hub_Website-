/**
 * Opening hours — one tiny file with no other imports, so the header and the order check can share it
 * without pulling the whole menu into every page. The real hours come from the CRM (Settings -> Opens / Closes);
 * DEFAULT_HOURS is only used until the CRM has answered, or if it cannot be reached.
 */
export const HOURS = { openHour: 8, closeHour: 20, tz: 'Asia/Kolkata' } as const;

/** "HH:MM", 24-hour, India time */
export type ShopHours = { open: string; close: string };
export const DEFAULT_HOURS: ShopHours = { open: '08:00', close: '20:00' };

const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;
export const validHhmm = (v: unknown): v is string => typeof v === 'string' && HHMM.test(v);
const toMin = (v: string) => { const [h, m] = v.split(':').map(Number); return h * 60 + m; };

/** Open now, India time, wherever the visitor is. A closing time before the opening time means "past midnight". */
export function isOpenNow(now: Date = new Date(), h: ShopHours = DEFAULT_HOURS): boolean {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: HOURS.tz, hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(now);
  const t = (Number(parts.find((p) => p.type === 'hour')?.value) % 24) * 60 + Number(parts.find((p) => p.type === 'minute')?.value);
  const o = validHhmm(h.open) ? toMin(h.open) : toMin(DEFAULT_HOURS.open);
  const c = validHhmm(h.close) ? toMin(h.close) : toMin(DEFAULT_HOURS.close);
  if (o === c) return true;
  return o < c ? t >= o && t < c : t >= o || t < c;
}

/** "08:00" -> "8 AM", "22:30" -> "10:30 PM" */
export function fmtTime(v: string): string {
  if (!validHhmm(v)) return v;
  const [h, m] = v.split(':').map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}`;
}
export const hoursLabel = (h: ShopHours = DEFAULT_HOURS) => `${fmtTime(h.open)} – ${fmtTime(h.close)}`;
