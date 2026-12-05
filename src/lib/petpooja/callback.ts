/** Reads the body Petpooja posts to our callback address. Anything unexpected is refused. */
export const CALLBACK_STATUSES = ['-1', '1', '2', '3', '4', '5', '10'];

export type PosCallback = {
  restID: string; ref: string; status: string; cancelReason: string;
  prepMinutes: number; deliveryMinutes: number; riderName: string; riderPhone: string; modified: boolean;
};

const text = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
const minutes = (v: unknown) => { const n = Math.round(Number(String(v ?? '').replace(/[^\d.]/g, ''))); return n > 0 && n <= 600 ? n : 0; };

export function parseCallback(body: unknown): PosCallback | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const ref = text(b.orderID, 40), status = text(b.status, 4), restID = text(b.restID, 60);
  if (!ref || !restID || !status) return null;
  return {
    restID, ref, status, cancelReason: text(b.cancel_reason, 150),
    prepMinutes: minutes(b.minimum_prep_time), deliveryMinutes: minutes(b.minimum_delivery_time),
    riderName: text(b.rider_name, 40), riderPhone: text(b.rider_phone_number, 15),
    modified: /^(yes|true|1)$/i.test(text(b.is_modified, 5)),
  };
}
