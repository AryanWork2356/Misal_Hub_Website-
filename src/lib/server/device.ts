import 'server-only';
import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { openSigned, sealSigned } from './session';

/**
 * "One welcome offer per device".
 *
 * A website cannot read a phone's serial number or IMEI, so a "device" here is one browser: on its first visit to the
 * offer / checkout it is given a random ID, signed with the server secret so it cannot be edited or made up.
 * The ID is kept in a long-lived cookie, with a backup copy in the browser's local storage (the page sends it back).
 * It is also written to the Orders tab of the Sheet next to orders that used the offer.
 * This works together with the one-per-phone-number and one-per-account checks: clearing the browser gives a new ID,
 * but the same phone number or e-mail is still refused.
 */
const COOKIE = 'mh_device';
const MAX_AGE = 400 * 24 * 60 * 60;   // the longest browsers allow; renewed every time it is saved

export type Device = {
  id: string;
  /** the welcome offer has been paid for from this browser */
  used?: boolean;
  /** Razorpay order ids started with the offer, waiting to see whether they get paid */
  pending?: string[];
};

const parse = (token: unknown): Device | null => {
  const d = openSigned<Device>('device', token);
  return d && typeof d.id === 'string' ? d : null;
};

/** the cookie, else the page's backup copy, else a brand-new ID */
export async function getDevice(backup?: unknown): Promise<Device> {
  const a = parse((await cookies()).get(COOKIE)?.value);
  const b = parse(backup);
  if (a && b) {
    const pending = [...new Set([...(a.pending ?? []), ...(b.pending ?? [])])].slice(-5);
    return { id: a.id, used: a.used || b.used, pending };
  }
  return a ?? b ?? { id: randomUUID() };
}

/** write the cookie and return the signed value, so the page can keep its backup copy */
export async function saveDevice(d: Device): Promise<string> {
  const token = sealSigned('device', d);
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: MAX_AGE });
  return token;
}
