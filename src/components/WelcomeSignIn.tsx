'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import SignInCard from '@/components/SignInCard';
import { isComplete, useAccount } from '@/lib/useAccount';
import s from './welcome.module.css';

const SEEN = 'mh-welcome';
/* not on the printed QR menu (view only), pages that already have their own sign-in, or the policy pages */
const SKIP = ['/menu-card', '/my-orders', '/privacy-policy', '/terms', '/refund-policy', '/delivery-policy'];

/** A new visitor is asked to sign up (Google or e-mail) 2 seconds after arriving. Once per browser; "Not now" closes it. */
export default function WelcomeSignIn() {
  return SKIP.includes(usePathname()) ? null : <Welcome />;
}

function Welcome() {
  const acct = useAccount();
  const [open, setOpen] = useState(false);
  const wanted = acct.loaded && acct.available && !acct.user;

  useEffect(() => {
    if (!wanted) return;
    try { if (localStorage.getItem(SEEN)) return; } catch { return; }
    const t = setTimeout(() => {
      try { localStorage.setItem(SEEN, '1'); } catch { /* private window */ }
      setOpen(true);
    }, 2000);
    return () => clearTimeout(t);
  }, [wanted]);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);

  if (!open || isComplete(acct.user)) return null;
  return (
    <div className={s.back} data-lenis-prevent onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className={s.box} role="dialog" aria-modal="true" aria-label="Sign up">
        <button type="button" className={s.close} aria-label="Close" onClick={() => setOpen(false)}>✕</button>
        <p className={s.offer}><span aria-hidden="true">🎁</span> <b>10% OFF</b> your first order with code <b>MISAL10</b></p>
        <SignInCard title="Welcome to Misal Hub" />
        <button type="button" className={s.later} onClick={() => setOpen(false)}>Not now</button>
      </div>
    </div>
  );
}
