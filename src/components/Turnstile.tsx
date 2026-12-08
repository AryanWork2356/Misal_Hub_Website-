'use client';
import { useEffect, useRef } from 'react';

type TurnstileApi = { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void };
declare global { interface Window { turnstile?: TurnstileApi } }

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

/** Cloudflare bot check. Shows nothing until NEXT_PUBLIC_TURNSTILE_SITE_KEY is set. The token goes into the form as "cf-turnstile-response". */
export default function Turnstile() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!SITE_KEY || !box.current) return;
    const el = box.current;
    let id: string | undefined;
    const draw = () => { if (window.turnstile && !id && el.isConnected) id = window.turnstile.render(el, { sitekey: SITE_KEY, theme: 'dark' }); };
    if (window.turnstile) draw();
    else {
      let s = document.querySelector<HTMLScriptElement>('script[data-turnstile]');
      if (!s) { s = document.createElement('script'); s.src = SRC; s.async = true; s.dataset.turnstile = '1'; document.head.appendChild(s); }
      s.addEventListener('load', draw);
    }
  }, []);
  return SITE_KEY ? <div ref={box} className="cf-turnstile-box" style={{ margin: '12px 0' }} /> : null;
}

/** A token can be used only once: call this after a failed submit so the visitor gets a fresh one. */
export const resetTurnstile = () => { try { window.turnstile?.reset(); } catch { /* widget not on the page */ } };
