import 'server-only';

/**
 * Cloudflare Turnstile (free "are you a person" check) for public forms.
 * OFF until TURNSTILE_SECRET_KEY is set: then every form must carry a valid token, otherwise it is refused.
 * The widget on the page is switched on by NEXT_PUBLIC_TURNSTILE_SITE_KEY (see src/components/Turnstile.tsx).
 */
export const turnstileOn = () => !!process.env.TURNSTILE_SECRET_KEY;

export async function verifyTurnstile(token: unknown, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;                                          // feature not switched on
  if (typeof token !== 'string' || token.length < 10 || token.length > 4096) return false;
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip && ip !== 'unknown') body.set('remoteip', ip);
    const base = process.env.TURNSTILE_VERIFY_URL || 'https://challenges.cloudflare.com/turnstile/v0/siteverify'; // overridable for tests
    const r = await fetch(base, { method: 'POST', body, signal: AbortSignal.timeout(5000) });
    if (!r.ok) return false;
    const j = (await r.json()) as { success?: boolean };
    return j.success === true;
  } catch {
    return false;                                                    // fail closed: no proof, no submission
  }
}
