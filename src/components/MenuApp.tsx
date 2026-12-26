'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { BESTSELLERS, MENU, type Item } from '@/data/menu';
import { getLenis } from '@/lib/lenis';
import { cartServerSnapshot, cartSnapshot, parseCart, subscribeCart, writeCart, type Cart } from '@/lib/cart';
import { SHOP, deliveryQuote, fmtTime, freeDelivery, hasModePrice, hoursLabel, isOpenNow, isOut, livePrice, rupee, type Mode } from '@/lib/pricing';
import { deviceToken, keepDevice, markOfferUsed, offerUsedHere, useOfferUsed } from '@/lib/deviceStore';
import FreeDeliveryBar from './FreeDeliveryBar';
import { DirectStrip } from './DirectPerks';
import { useOrderStatus } from '@/lib/useOrderStatus';
import { withExtras } from '@/lib/menuExtras';
import { normCode, promoDiscount, PROMOS } from '@/lib/promo';
import { validMobile } from '@/lib/phone';
import SignInCard from './SignInCard';
import { isComplete, refreshAccount, signOut, useAccount } from '@/lib/useAccount';
import { dishPhoto } from '@/lib/dishPhoto';
import { Rangoli } from '@/app/jain-menu/art';

type Line = { key: string; it: Item; m: Mode; qty: number; price: number };
type Step = 'cart' | 'details' | 'success';
type Quote = { distanceKm: number; lat: number; lng: number; label: string; address: string; deliverable: boolean; message: string; approx: boolean; id?: number };
type Saved = { id: number; flat: string; street: string; address: string; lat: number; lng: number; distanceKm: number };
type RzpResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };

declare global {
  interface Window {
    Razorpay?: new (o: Record<string, unknown>) => { open(): void; on(ev: string, cb: (r: { error?: { description?: string } }) => void): void };
  }
}

const keyOf = (it: Item, m: Mode) => `${it.id}:${m === 'jain' ? 'j' : 'r'}`;
const parseKey = (key: string, byId: Record<string, Item>): { it: Item; m: Mode } | null => {
  const [id, mm] = key.split(':');
  const it = byId[id];
  return it ? { it, m: mm === 'j' ? 'jain' : 'regular' } : null;
};
/** Quick add-ons offered in the cart (regular-menu items). */
const ADDON_IDS = ['x-butter-pav', 'x-papad', 'chaas', 'x-gulab-jamun', 'water'];

const CUSTOMER_KEY = 'mh_customer_v1';
const subscribeMinute = (cb: () => void) => { const t = setInterval(cb, 30_000); return () => clearInterval(t); };

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

/** Card picture. Dishes without a photo (or whose file is missing) get a branded tile, so the grid stays even. */
function DishImg({ item, mode }: { item: Item; mode: Mode }) {
  const photo = dishPhoto(item, mode);
  const [failed, setFailed] = useState('');
  if (!photo || failed === photo.src) {
    return <div className="item-media is-blank" aria-hidden="true"><Rangoli /><span>{item.name.charAt(0)}</span></div>;
  }
  return (
    <div className={`item-media${photo.cut ? ' is-cut' : ''}`}>
      <picture>
        {photo.thumb && <source media="(max-width: 640px)" srcSet={photo.thumb} />}
        <img src={photo.src} alt={item.name} loading="lazy" onError={() => setFailed(photo.src)} />
      </picture>
    </div>
  );
}

/** Small round-cornered dish picture for cart rows; a lettered tile when there is no photo. */
function Thumb({ item, mode = 'regular', className = 'cl-thumb' }: { item: Item; mode?: Mode; className?: string }) {
  const photo = dishPhoto(item, mode);
  const [failed, setFailed] = useState('');
  if (photo && failed !== photo.src) {
    return <img className={`${className}${photo.cut ? ' is-cut' : ''}`} src={photo.thumb ?? photo.src} alt="" loading="lazy" onError={() => setFailed(photo.src)} />;
  }
  return <span className={`${className} cl-thumb-ph`} aria-hidden="true">{item.name.charAt(0)}</span>;
}

function Stepper({ qty, onDec, onInc }: { qty: number; onDec: () => void; onInc: () => void }) {
  return (
    <div className="stepper">
      <button type="button" onClick={onDec} aria-label="Remove one">−</button>
      <span>{qty}</span>
      <button type="button" onClick={onInc} aria-label="Add one">+</button>
    </div>
  );
}

export default function MenuApp() {
  const [mode, setMode] = useState<Mode>('regular');
  const [query, setQuery] = useState('');
  const cartJson = useSyncExternalStore(subscribeCart, cartSnapshot, cartServerSnapshot);
  const cart = useMemo(() => parseCart(cartJson), [cartJson]);
  const ost = useOrderStatus();   // owner's switches, opening hours and delivery fees (all set in the CRM)
  // the menu as the CRM has it: new names, photos and new dishes on top of the website's list
  const menu = useMemo(() => withExtras(MENU, ost.extras), [ost.extras]);
  const BY_ID = useMemo(() => Object.fromEntries(menu.flatMap((c) => c.items.map((i) => [i.id, i]))) as Record<string, Item>, [menu]);
  const open = useSyncExternalStore(subscribeMinute, () => isOpenNow(new Date(), ost.hours), () => true);
  const acct = useAccount();      // who is signed in (sign-in is required to order)
  const user = acct.user;
  const ready = isComplete(user);  // signed in AND name + mobile saved

  const [drawer, setDrawer] = useState(false);
  const [step, setStep] = useState<Step>('cart');
  const [type, setType] = useState<'Delivery' | 'Pickup'>('Delivery');
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState('');
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [paid, setPaid] = useState<{ ref: string; total: number } | null>(null);
  const [activeCat, setActiveCat] = useState('');
  const [promo, setPromo] = useState('');            // applied offer code
  const [promoInput, setPromoInput] = useState('');
  const [promoMsg, setPromoMsg] = useState('');
  const [promoBusy, setPromoBusy] = useState(false);
  const offerUsed = useOfferUsed();                   // the welcome offer was already used on this device

  const rootRef = useRef<HTMLElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const change = useCallback((key: string, delta: number) => {
    const r = parseKey(key, BY_ID);
    if (!r || livePrice(r.it, r.m, ost.prices) == null) return;
    const current = parseCart(cartSnapshot());
    const n = Math.max(0, Math.min(50, (current[key] || 0) + delta));
    const next: Cart = { ...current };
    if (n) next[key] = n; else delete next[key];
    writeCart(next);
  }, [ost.prices, BY_ID]);

  /* ---------- visible menu ---------- */
  const cats = useMemo(() => {
    const q = query.trim().toLowerCase();
    return menu.map((cat) => ({
      ...cat,
      items: cat.items.filter((it) => {
        if (!hasModePrice(it, mode)) return false;
        if (!q) return true;
        return `${it.name} ${it.note || ''} ${it.jn || ''}`.toLowerCase().includes(q);
      }),
    })).filter((c) => c.items.length);
  }, [menu, mode, query]);

  /* ---------- cart totals ---------- */
  const { lines, count, sum } = useMemo(() => {
    const out: Line[] = [];
    Object.keys(cart).forEach((key) => {
      const r = parseKey(key, BY_ID);
      if (!r || !cart[key]) return;
      const price = livePrice(r.it, r.m, ost.prices);
      if (price == null) return;
      out.push({ key, it: r.it, m: r.m, qty: cart[key], price });
    });
    return { lines: out, count: out.reduce((a, l) => a + l.qty, 0), sum: out.reduce((a, l) => a + l.qty * l.price, 0) };
  }, [cart, ost.prices, BY_ID]);

  /* delivery fee follows the cart total live (distance comes from the one address check) */
  const dq = type === 'Delivery' && quote ? deliveryQuote(quote.distanceKm, sum, ost.fees) : null;
  const fee = dq && dq.deliverable ? dq.fee : 0;
  const freeUnlocked = freeDelivery(sum, ost.fees).unlocked;
  const pd = promo && !offerUsed ? promoDiscount(promo, sum) : null;
  const discount = pd?.discount ?? 0;
  const total = sum - discount + fee;
  const typeOn = type === 'Delivery' ? ost.delivery : ost.pickup;
  const soldLines = lines.filter((l) => isOut(ost.soldOut, l.it.id, l.m));
  const canPay = ready && open && typeOn && soldLines.length === 0 && count > 0 && !paying && (type === 'Pickup' || (!!dq && dq.deliverable));

  /* what is closed right now (shop hours, or the owner's manual switch) — shown BEFORE the customer fills anything in */
  const allPaused = !ost.delivery && !ost.pickup;
  const blocked = !open || allPaused || soldLines.length > 0;
  const closedLabel = soldLines.length ? 'Remove sold-out items' : !open ? 'Closed now' : allPaused ? 'Ordering closed' : !typeOn ? (type === 'Delivery' ? 'Delivery closed' : 'Pickup closed') : '';
  const msg = ost.message ? ` ${ost.message}` : '';
  const notice = !open ? (
    <div className="closed-banner" role="status"><b>We are closed right now</b><span>Online orders are open every day, {hoursLabel(ost.hours)}. Your cart is saved, so you can order when we open.</span></div>
  ) : allPaused ? (
    <div className="closed-banner" role="status"><b>Ordering is closed today</b><span>Delivery and pickup are both paused.{msg} Your cart is saved, so please come back later.</span></div>
  ) : !ost.delivery ? (
    <div className="info-banner" role="status"><b>Delivery is closed today</b><span>You can still order for <b>Pickup</b> from our shop.{msg}</span></div>
  ) : !ost.pickup ? (
    <div className="info-banner" role="status"><b>Pickup is closed today</b><span>We are delivering as usual. Choose <b>Delivery</b>.{msg}</span></div>
  ) : null;

  /* an offer link (?promo=MISAL10) or the /offer page remembers the code; it is re-checked on the server when paying */
  useEffect(() => {
    try {
      /* people who scanned the QR / opened /offer have the code saved: apply it for them */
      const code = normCode(localStorage.getItem('mh_promo'));
      if (code && PROMOS[code] && !offerUsedHere()) setPromo(code);
    } catch { /* ignore */ }
  }, []);

  /* if the owner pauses delivery, switch the customer to Pickup (when that is still on) */
  useEffect(() => { if (!ost.delivery && ost.pickup && type === 'Delivery') setType('Pickup'); }, [ost.delivery, ost.pickup, type]);

  /* ---------- active category tab ---------- */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setActiveCat(e.target.id.replace('cat-', '')); }),
      { rootMargin: '-35% 0px -60% 0px' },
    );
    root.querySelectorAll('.cat').forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [cats]);

  useEffect(() => {
    const wrap = tabsRef.current;
    const a = wrap?.querySelector<HTMLElement>(`a[data-cat="${activeCat}"]`);
    if (wrap && a) wrap.scrollTo({ left: a.offsetLeft - (wrap.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' });
  }, [activeCat]);

  /* ---------- /menu?jain=1 (from the Jain menu page) opens in Jain mode ---------- */
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('jain')) setMode('jain');
  }, []);

  /* ---------- deep links (#item-…, #cat-…) ---------- */
  useEffect(() => {
    if (!window.location.hash) return;
    const t = setTimeout(() => {
      const el = document.getElementById(window.location.hash.slice(1));
      if (el) el.scrollIntoView({ block: el.classList.contains('item') ? 'center' : 'start' });
    }, 160);
    return () => clearTimeout(t);
  }, []);

  /* address boxes (flat / building, street + Google suggestions); the helpers sit with the delivery check below */
  const [flat, setFlat] = useState('');
  const [street, setStreet] = useState('');
  const [sugg, setSugg] = useState<{ text: string; id: string }[]>([]);
  const [suggOpen, setSuggOpen] = useState(false);
  const suggToken = useRef('');
  const suggTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suggCalls = useRef(0);
  const suggSeq = useRef(0);   // only the answer to the latest typing is shown (a slow older answer is ignored)
  const picked = useRef<{ text: string; id: string; token: string } | null>(null);   // the suggestion the customer chose
  const recheck = useRef(false);   // a remembered address is measured again, never shown with an old saved distance

  /* ---------- remembered customer details ---------- */
  useEffect(() => {
    const f = formRef.current;
    if (!f) return;
    try {
      const saved = JSON.parse(localStorage.getItem(CUSTOMER_KEY) || '{}');
      (['name', 'phone', 'email'] as const).forEach((k) => {
        const el = f.elements.namedItem(k) as HTMLInputElement | null;
        if (el && saved[k]) el.value = saved[k];
      });
      if (typeof saved.address === 'string' && saved.address) { setStreet(saved.address); recheck.current = saved.type !== 'Pickup'; }   // remembered address shows in the street box and is measured again
      if (saved.type === 'Pickup') setType('Pickup');
    } catch { /* ignore */ }
  }, []);

  /* ---------- the account fills the form: name + phone, and the e-mail is always the account's ---------- */
  useEffect(() => {
    const f = formRef.current;
    if (!f || !isComplete(user)) return;
    const set = (k: string, v: string, lock = false) => {
      const el = f.elements.namedItem(k) as HTMLInputElement | null;
      if (!el) return;
      if (lock || !el.value.trim()) el.value = v;
      if (lock) el.readOnly = true;
    };
    set('name', user.name); set('phone', user.phone);
  }, [user, step]);

  /* ---------- drawer: lock scroll, focus, Esc ---------- */
  useEffect(() => {
    const lenis = getLenis();
    if (drawer) {
      if (lenis) lenis.stop(); else document.documentElement.style.overflow = 'hidden';
      closeRef.current?.focus();
    }
    return () => { if (lenis) lenis.start(); document.documentElement.style.overflow = ''; };
  }, [drawer]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setDrawer(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  /* "Clear cart" asks for a second tap (it un-arms itself after a few seconds, or when the cart changes) */
  const [confirmClear, setConfirmClear] = useState(false);
  useEffect(() => {
    if (!confirmClear) return;
    const t = setTimeout(() => setConfirmClear(false), 3500);
    return () => clearTimeout(t);
  }, [confirmClear, count]);

  /* the header's "Cart · N" button (components/Navbar.tsx) opens the drawer from anywhere on the page */
  useEffect(() => {
    const openIt = () => { setError(''); setStep((s) => (s === 'success' ? 'cart' : s)); setDrawer(true); };
    window.addEventListener('mh:open-cart', openIt);
    return () => window.removeEventListener('mh:open-cart', openIt);
  }, []);

  const field = (name: string) => (formRef.current?.elements.namedItem(name) as HTMLInputElement | null)?.value.trim() || '';

  /* ---------- address: two boxes (flat / building, then street) with Google suggestions on the street ---------- */
  /** the one string the rest of checkout uses (price check, order, saved details) */
  const fullAddress = [flat.trim(), street.trim()].filter(Boolean).join(', ');
  function onStreetInput(v: string) {
    setStreet(v); if (quote) setQuote(null); setQuoteError('');
    picked.current = null;   // the text changed, so the chosen place no longer applies
    if (suggTimer.current) clearTimeout(suggTimer.current);
    const seq = ++suggSeq.current;
    if (v.trim().length < 4) { setSugg([]); if (!v.trim()) suggCalls.current = 0; return; }
    if (suggCalls.current >= 30) return;   // generous, but still a cap per address so a bot cannot run up the Google bill
    suggTimer.current = setTimeout(async () => {
      try {
        if (!suggToken.current) suggToken.current = (crypto.randomUUID?.() ?? String(Math.random()).slice(2) + Date.now()).replace(/[^a-zA-Z0-9-]/g, '');
        suggCalls.current += 1;
        const r = await fetch('/api/places/suggest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: v, token: suggToken.current }) });
        const j = await r.json();
        if (seq !== suggSeq.current) return;   // the customer kept typing: a newer answer is on its way
        const items: { text: string; id: string }[] = Array.isArray(j.items) ? j.items
          : Array.isArray(j.suggestions) ? j.suggestions.map((t: string) => ({ text: t, id: '' })) : [];
        setSugg(items); setSuggOpen(items.length > 0);
      } catch { if (seq === suggSeq.current) setSugg([]); }
    }, 350);
  }
  function pickSuggestion(s: { text: string; id: string }) {
    suggSeq.current++;   // ignore any answer still on its way
    setStreet(s.text); setSugg([]); setSuggOpen(false); if (quote) setQuote(null); setQuoteError('');
    picked.current = s.id ? { text: s.text, id: s.id, token: suggToken.current } : null;
    suggToken.current = ''; suggCalls.current = 0;
  }

  /* ---------- delivery check ---------- */
  async function checkDelivery(coords?: { lat: number; lng: number }) {
    const address = field('address');
    if (!coords && address.length < 8) { setQuoteError('Please enter your full address first.'); return; }
    setQuoting(true); setQuoteError('');
    try {
      const res = await fetch('/api/delivery/quote', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(coords ?? { address, ...(picked.current && picked.current.text === street.trim() ? { placeId: picked.current.id, token: picked.current.token } : {}) }),
          subtotal: sum,
        }),
      });
      const j = await res.json();
      if (!j.ok) { setQuote(null); setQuoteError(j.error || 'Could not check delivery.'); return; }
      let shownAddress = address;
      // "use my location" fills an empty street box, so the rider and the saved address always have a street
      if (coords && !street.trim() && j.label) { setStreet(j.label); shownAddress = [flat.trim(), j.label.trim()].filter(Boolean).join(', '); }
      setQuote({ distanceKm: j.distanceKm, lat: j.lat, lng: j.lng, label: j.label, address: shownAddress, deliverable: j.deliverable, message: j.message, approx: !!j.approx });
      if (!j.deliverable) setQuoteError(j.message);
    } catch {
      setQuote(null); setQuoteError('Could not check delivery. Please check your internet and try again.');
    } finally {
      setQuoting(false);
    }
  }

  /* ---------- saved addresses: kept for the account, picked with one tap, no map look-up needed ---------- */
  const [book, setBook] = useState<Saved[] | null>(null);   // null = not asked yet
  const flatRef = useRef<HTMLInputElement>(null);
  const account = ready ? user?.email ?? '' : '';
  useEffect(() => { setBook(null); }, [account]);
  useEffect(() => {
    if (!account || step !== 'details') return;
    let on = true;
    fetch('/api/addresses', { cache: 'no-store' }).then((r) => r.json())
      .then((j) => { if (on) setBook(Array.isArray(j.addresses) ? j.addresses : []); })
      .catch(() => { if (on) setBook((b) => b ?? []); });
    return () => { on = false; };
  }, [account, step]);

  function pickSaved(a: Saved) {
    const flatPart = a.street || a.flat ? a.flat : '';
    const streetPart = a.street || a.flat ? a.street : a.address;
    setFlat(flatPart); setStreet(streetPart); setSugg([]); setSuggOpen(false); suggSeq.current++; picked.current = null; recheck.current = false;
    const q = deliveryQuote(a.distanceKm, sum, ost.fees);
    setQuote({ id: a.id, distanceKm: a.distanceKm, lat: a.lat, lng: a.lng, label: '', approx: false, deliverable: q.deliverable, message: q.message,
      address: [flatPart.trim(), streetPart.trim()].filter(Boolean).join(', ') });
    setQuoteError(q.deliverable ? '' : q.message);
  }
  function newAddress() {
    setFlat(''); setStreet(''); setQuote(null); setQuoteError(''); setSugg([]); picked.current = null; recheck.current = false;
    flatRef.current?.focus();
  }
  async function removeSaved(id: number) {
    setBook((b) => b?.filter((a) => a.id !== id) ?? b);
    if (quote?.id === id) newAddress();
    try { await fetch('/api/addresses', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) }); } catch { /* it comes back next time */ }
  }
  /* on reaching the details: use the address typed earlier if it is a saved one, otherwise the most recent */
  useEffect(() => {
    if (!book?.length || quote || type !== 'Delivery') return;
    const match = street ? book.find((a) => a.address === fullAddress) : book[0];
    if (match) pickSaved(match);
  }, [book]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!recheck.current || !street || type !== 'Delivery' || !ost.delivery) return;
    if (!acct.loaded || (ready && book === null)) return;   // it may be a saved one, which needs no look-up
    if (book?.some((a) => a.address === fullAddress)) { recheck.current = false; return; }
    recheck.current = false;
    const t = setTimeout(() => void checkDelivery(), 50);   // after the hidden address box has the restored text
    return () => clearTimeout(t);
  }, [street, type, ost.delivery, acct.loaded, ready, book]); // eslint-disable-line react-hooks/exhaustive-deps

  function useMyLocation() {
    if (!navigator.geolocation) { setQuoteError('Your browser cannot share location. Please type your address instead.'); return; }
    setQuoting(true); setQuoteError('');
    navigator.geolocation.getCurrentPosition(
      (p) => { setQuoting(false); checkDelivery({ lat: p.coords.latitude, lng: p.coords.longitude }); },
      () => { setQuoting(false); setQuoteError('Could not get your location. Please type your address instead.'); },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }

  /* ---------- offer code ---------- */
  function removePromo() {
    setPromo(''); setPromoMsg('');
    try { localStorage.removeItem('mh_promo'); } catch { /* ignore */ }
  }
  /** the offer cannot be used (again): take it off this order (the customer can still order) */
  function retirePromo() { removePromo(); }
  async function applyPromo(raw: string) {
    const code = normCode(raw);
    setPromoMsg('');
    if (!code) return setPromoMsg('Pick an offer or type a code first.');
    if (!PROMOS[code]) return setPromoMsg('That code is not valid.');
    const phone = field('phone');
    if (!phone.trim()) return setPromoMsg('Enter your mobile number above first. The offer is for the first order on each number.');
    if (!validMobile(phone)) return setPromoMsg('That does not look like a real 10-digit mobile number. Please check it.');
    setPromoBusy(true);
    try {
      const r = await fetch('/api/promo/check', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, phone, device: deviceToken() }),
      });
      const j = await r.json();
      keepDevice(j);
      if (j.scope === 'device') markOfferUsed();
      if (!j.ok) { if (j.code === 'promo_used') retirePromo(); setPromoMsg(j.error || 'That offer could not be applied.'); return; }
      setPromo(code); setPromoInput('');
      try { localStorage.setItem('mh_promo', code); } catch { /* ignore */ }
    } catch {
      setPromoMsg('Could not check the offer. Please try again.');
    } finally {
      setPromoBusy(false);
    }
  }

  /** keep the order on this device so the floating tracker can follow it */
  function rememberOrder(ref: string, phone: string) {
    try { localStorage.setItem('mh_active_order', JSON.stringify({ ref, phone, at: Date.now() })); } catch { /* ignore */ }
    window.dispatchEvent(new Event('mh:order-placed'));   // the tracker asks the server for this account's active order
  }

  /* ---------- pay ---------- */
  async function pay() {
    setError('');
    const name = field('name'), phone = field('phone'), email = user?.email ?? '', notes = field('notes'), address = field('address');
    if (name.length < 2) return setError('Please enter your name.');
    if (!validMobile(phone)) return setError('Please enter a real 10-digit mobile number — we call this number about your order.');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return setError('That email address does not look right.');
    if (type === 'Delivery') {
      if (address.length < 8) return setError('Please enter your full delivery address.');
      if (!quote || !dq?.deliverable) return setError('Please tap "Save address" under the address boxes first.');
      if (quote.address !== address) return setError('You changed the address, please tap "Save address" again.');
    }
    setPaying(true);
    try {
      const res = await fetch('/api/checkout/create', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: lines.map((l) => ({ id: l.it.id, mode: l.m, qty: l.qty })),
          customer: { name, phone, email }, type, notes, promo: pd?.code, device: deviceToken(), src: (() => { try { return localStorage.getItem('mh_src') || undefined; } catch { return undefined; } })(),
          ...(type === 'Delivery' && quote ? { address, lat: quote.lat, lng: quote.lng, flat: flat.trim(), street: street.trim(), addressId: quote.id } : {}),
        }),
      });
      const j = await res.json();
      keepDevice(j);
      if (!j.ok) {
        if (j.scope === 'device') markOfferUsed();
        if (j.code === 'soldout') setStep('cart');
        if (j.code === 'signin') refreshAccount();
        if (j.code === 'promo_used') retirePromo();    // the offer was already used with this number: drop it, the customer can still order
        setError(j.error || 'Could not start payment.'); setPaying(false); return;
      }
      try { localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ name, phone, email, address, quote: type === 'Delivery' ? quote : null, type })); } catch { /* ignore */ }

      if (j.demo) {   // TEST MODE (no payment keys yet): the order is already in the Sheet
        writeCart({});
        if (pd) { markOfferUsed(); retirePromo(); }
        rememberOrder(j.ref, phone);
        setPaid({ ref: j.ref, total: j.totals.total });
        setStep('success'); setPaying(false); return;
      }

      if (!(await loadRazorpay()) || !window.Razorpay) { setError('Could not load the payment window. Please check your internet and try again.'); setPaying(false); return; }
      const rz = new window.Razorpay({
        key: j.razorpay.key, amount: j.razorpay.amount, currency: j.razorpay.currency, order_id: j.razorpay.orderId,
        name: SHOP.name, description: `Order ${j.ref}`, prefill: j.prefill, theme: { color: '#FF8A1F' },
        handler: async (r: RzpResponse) => {
          try {
            const v = await fetch('/api/checkout/verify', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ...r, ref: j.ref, device: deviceToken() }),
            }).then((x) => x.json());
            keepDevice(v);
            if (!v.ok) { setError(v.error || 'Payment could not be verified.'); setPaying(false); return; }
          } catch {
            setError('Payment went through but we could not confirm it on screen. Please call us with reference ' + j.ref + '.');
            setPaying(false); return;
          }
          writeCart({});
          if (pd) { markOfferUsed(); retirePromo(); }
          rememberOrder(j.ref, phone);
          setPaid({ ref: j.ref, total: j.totals.total });
          setStep('success'); setPaying(false);
        },
        modal: { ondismiss: () => setPaying(false) },
      });
      rz.on('payment.failed', (r) => { setError(r.error?.description || 'Payment failed. You have not been charged — please try again.'); setPaying(false); });
      rz.open();
    } catch {
      setError('Something went wrong. Please try again.'); setPaying(false);
    }
  }

  function goCat(id: string, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const target = document.getElementById(`cat-${id}`);
    if (!target) return;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(target, { offset: -150 });
    else target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const openDrawer = () => { setError(''); if (step === 'success') setStep('cart'); setDrawer(true); };
  const closeDrawer = () => setDrawer(false);
  const startOver = () => {
    const notes = formRef.current?.elements.namedItem('notes') as HTMLTextAreaElement | null;
    if (notes) notes.value = '';
    setPaid(null); setStep('cart'); setDrawer(false);
  };

  const addons = ADDON_IDS.map((id) => BY_ID[id]).filter((it) => it && !cart[keyOf(it, 'regular')]);

  return (
    <>
      {/* ===== HERO ===== */}
      <header className="om-hero">
        <Rangoli className="om-motif" />
        <div className="om-plate" aria-hidden="true">
          <Rangoli />
          <img src={mode === 'jain' ? '/images/jain/hero-600.webp' : '/images/menu/shop/misal-thali-round.jpg'} alt="" className={mode === 'jain' ? 'is-arch' : 'is-round'} />
        </div>
        <div className="container om-hero-inner">
          <div className="mb-breadcrumb"><Link href="/">Home</Link> › <Link href="/our-menu">Menu</Link> › <span>Order Online</span></div>
          <p className="om-kicker" lang="mr">गरमागरम, घरपोच</p>
          <h1 className="om-title">Order <em>Online</em></h1>
          <p className="om-sub">Add your favourites, pay securely online and we will have it on its way.</p>
          <p className="om-spice"><span aria-hidden="true">🌶️</span> Spicy or less spicy, made on request</p>
          <p className="om-links">
            <Link href="/our-menu">See the full menu →</Link>
            <Link href="/jain-menu" className="is-jain"><span className="veg-mark" aria-hidden="true" /> Explore Jain Menu →</Link>
          </p>
          <div className="om-controls">
            <div className="mode-switch" role="group" aria-label="Menu type">
              <button type="button" className={mode === 'regular' ? 'on' : undefined} onClick={() => setMode('regular')}>Regular Menu</button>
              <button type="button" className={mode === 'jain' ? 'on' : undefined} onClick={() => setMode('jain')}>Jain Menu</button>
            </div>
            <label className="om-search">
              <span className="sr-only">Search the menu</span>
              <input id="q" type="search" placeholder="Search the menu" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
          </div>
          <p className="om-jain-note" hidden={mode !== 'jain'}>Jain menu: prepared without onion, garlic or root vegetables. Same prices as the regular menu.</p>
          <DirectStrip />
          <p className="om-delivery-note">
            <strong>Free delivery on orders of {rupee(ost.fees.freeFrom)} or more.</strong> Below that, ₹{ost.fees.nearFee} up to {ost.fees.nearKm} km and ₹{ost.fees.farFee} beyond — we deliver up to {ost.fees.maxKm} km.
            {!open && <strong> We are closed right now — orders reopen at {fmtTime(ost.hours.open)}.</strong>}
            {pd && <strong className="promo-note"> Offer {pd.code} applied: {pd.blurb}.</strong>}
            {open && !ost.delivery && <strong> Delivery is paused right now{ost.message ? ` — ${ost.message}` : ''}.{ost.pickup ? ' Pickup is still available.' : ' Orders are paused.'}</strong>}
            {open && ost.delivery && !ost.pickup && <strong> Pickup is paused right now{ost.message ? ` — ${ost.message}` : ''}.</strong>}
          </p>
          <p className="bulk-strip"><span aria-hidden="true">🍽️</span> Ordering for a party or office? <Link href="/bulk-orders">Bulk orders →</Link></p>
          {!pd && !offerUsed && (
            <p className="first-offer"><span aria-hidden="true">🎁</span> <b>First order? Get 10% OFF</b> — choose <em>MISAL10</em> at checkout</p>
          )}
        </div>
      </header>

      {/* ===== CATEGORY BAR ===== */}
      <div className="cat-bar" id="catBar">
        <div className="container">
          <div className="cat-scroll" id="catScroll" ref={tabsRef}>
            {cats.map((c) => (
              <a key={c.id} href={`#cat-${c.id}`} data-cat={c.id} className={activeCat === c.id ? 'on' : undefined} onClick={(e) => goCat(c.id, e)}>
                {(() => { const it = c.items.find((x) => dishPhoto(x, mode)); return it ? <Thumb key={`${it.id}-${mode}`} item={it} mode={mode} className="cat-thumb" /> : null; })()}
                {c.name}
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* ===== MENU ===== */}
      <main className="container om-main" id="menuRoot" ref={rootRef}>
        {cats.length === 0 && (
          <p className="no-match">No dishes match “{query}”. <button type="button" className="linkish" onClick={() => setQuery('')}>Clear search</button></p>
        )}
        {!query.trim() && (
          <section className="feat" aria-labelledby="feat-title">
            <div className="cat-head"><h2 id="feat-title">Best Sellers</h2><p>The plates people come back for.</p></div>
            <div className="feat-row" data-lenis-prevent-horizontal="">
              {BESTSELLERS.map((id) => BY_ID[id]).filter((it) => it && hasModePrice(it, mode)).map((it) => {
                const p = livePrice(it, mode, ost.prices);
                const key = keyOf(it, mode);
                const qty = cart[key] || 0;
                if (p == null) return null;
                return (
                  <article className={`feat-card${qty ? ' in-cart' : ''}`} key={it.id}>
                    <DishImg item={it} mode={mode} />
                    <div className="feat-body">
                      <h3>{it.name}</h3>
                      <div className="item-foot">
                        <span className="price">{rupee(p)}</span>
                        {isOut(ost.soldOut, it.id, mode) ? (
                          <span className="out-tag">Out of stock</span>
                        ) : qty ? (
                          <Stepper qty={qty} onDec={() => change(key, -1)} onInc={() => change(key, 1)} />
                        ) : (
                          <button type="button" className="add" onClick={() => change(key, 1)} aria-label={`Add ${it.name} to order`}>Add +</button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
        {cats.map((cat) => (
          <section className="cat" id={`cat-${cat.id}`} key={cat.id}>
            <div className="cat-head"><h2>{cat.name}</h2><p>{cat.blurb}</p></div>
            <div className="item-grid">
              {cat.items.map((it) => {
                const p = livePrice(it, mode, ost.prices);
                const note = mode === 'jain' && it.jn ? it.jn : it.note || '';
                const key = keyOf(it, mode);
                const qty = cart[key] || 0;
                const out = isOut(ost.soldOut, it.id, mode);
                return (
                  <article className={`item spot${out ? ' is-out' : ''}${qty ? ' in-cart' : ''}`} id={`item-${it.id}`} key={it.id}>
                    {out && <span className="out-ribbon">Out of stock</span>}
                    {qty > 0 && <span className="in-badge" key={qty}>{qty} in order</span>}
                    <DishImg item={it} mode={mode} />
                    <div className="item-body">
                      <h3>{it.name}</h3>
                      {note && <p className="note">{note}</p>}
                      <div className="item-foot">
                        {p == null ? (
                          <>
                            <span className="price seasonal">Seasonal</span>
                            <span className="ask">Ask in store</span>
                          </>
                        ) : (
                          <>
                            <span className="price">{rupee(p)}</span>
                            <span className="ctrl">
                              {out ? (
                                <span className="out-tag" title={ost.soldOut[it.id] || undefined}>{ost.soldOut[it.id] || 'Currently unavailable'}</span>
                              ) : qty ? (
                                <Stepper qty={qty} onDec={() => change(key, -1)} onInc={() => change(key, 1)} />
                              ) : (
                                <button type="button" className="add" onClick={() => change(key, 1)} aria-label={`Add ${it.name} to order`}>Add</button>
                              )}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </main>

      <section className="om-foot container">
        <p>
          Prices are in Indian Rupees. Seasonal items (Aamras) are available in store. Online payment only — UPI, cards, net banking and wallets.
          Questions? <a href={`https://wa.me/${SHOP.whatsapp}`} target="_blank" rel="noopener noreferrer">Chat with us on WhatsApp</a>.
        </p>
      </section>

      {/* ===== CART BAR ===== */}
      <div className="cart-fab" id="cartFab" hidden={count === 0}>
        {ost.delivery && <FreeDeliveryBar sum={sum} className="fd-float" />}
        <button type="button" className="fab" id="openCart" onClick={openDrawer} aria-label={`View your order, ${count} items, ${rupee(sum)}`}>
          <span className="fab-thumbs" aria-hidden="true">
            {lines.slice(0, 3).map((l) => <Thumb key={l.key} item={l.it} mode={l.m} className="fab-thumb" />)}
            {lines.length > 3 && <span className="fab-thumb fab-more">+{lines.length - 3}</span>}
          </span>
          <span className="fab-info">
            <b key={count} className="cf-count" aria-live="polite"><span id="cartCount">{count}</span> {count === 1 ? 'item' : 'items'}</b>
            <span id="cartTotal">{rupee(sum)}</span>
          </span>
          <span className="fab-go">View order <i aria-hidden="true">→</i></span>
        </button>
      </div>

      {/* ===== CART + CHECKOUT PANEL ===== */}
      <div className={`scrim${drawer ? ' open' : ''}`} id="scrim" onClick={closeDrawer} />
      <aside className={`cart-drawer${drawer ? ' open' : ''}`} id="cartDrawer" data-lenis-prevent role="dialog" aria-modal="true" aria-hidden={!drawer} aria-label="Your order">
        <div className="cd-head">
          <div className="cd-title">
            <h2>{step === 'details' ? 'Checkout' : step === 'success' ? 'Order placed' : 'Your Order'}</h2>
            {step !== 'success' && count > 0 && <span className="cd-badge">{count} {count === 1 ? 'item' : 'items'}</span>}
          </div>
          <button type="button" className="cd-close" aria-label="Close" onClick={closeDrawer} ref={closeRef}>×</button>
        </div>

        {step !== 'success' && (
          <ol className="cd-steps" aria-label="Checkout progress">
            <li className={step === 'cart' ? 'now' : 'done'}><i>{step === 'cart' ? '1' : '✓'}</i>Cart</li>
            <li className={step === 'details' ? 'now' : ''}><i>2</i>Details</li>
            <li><i>3</i>Pay</li>
          </ol>
        )}

        {step === 'success' && paid && (
          <div className="cd-done" id="cdDone">
            <svg className="done-check" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M14 27l8 8 16-17" /></svg>
            <h3>Thank you!</h3>
            <p>We have received your payment and are preparing your order.</p>
            <div className="ticket">
              <div><small>Order reference</small><b>{paid.ref}</b></div>
              <div><small>Amount paid</small><b>{rupee(paid.total)}</b></div>
            </div>
            <p className="cd-small">If you gave an email address, a confirmation is on its way. Questions? Call {SHOP.phone}.</p>
            <div className="done-actions">
              <button type="button" className="btn btn-gold" onClick={() => { startOver(); window.dispatchEvent(new Event('mh:open-tracker')); }}>🛵 Track my order</button>
              <button type="button" className="btn btn-sm" onClick={startOver}>Done</button>
            </div>
          </div>
        )}

        {/* the whole checkout stays mounted (just hidden after payment) so name / phone / address stay filled for the next order */}
        <div className="cd-scroll" id="cdBody" hidden={step === 'success'}>
          {/* ---- step 1: review ---- */}
          <div hidden={step !== 'cart'}>
            {lines.length === 0 ? (
              <div className="cart-empty">
                <b>Your order is empty</b>
                <p>Pick something delicious from the menu — or start with a favourite:</p>
                <div className="pop-list">
                  {BESTSELLERS.map((id) => BY_ID[id]).filter(Boolean).slice(0, 4).map((it) => (
                    <button type="button" key={it.id} className="pop" onClick={() => change(keyOf(it, 'regular'), 1)}>
                      <Thumb item={it} /><span><b>{it.name}</b><small>{rupee(livePrice(it, 'regular', ost.prices) ?? 0)}</small></span><em>+</em>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="cart-tools">
                  <span>{count} {count === 1 ? 'item' : 'items'} in your order</span>
                  <button
                    type="button"
                    className={`clear-btn${confirmClear ? ' sure' : ''}`}
                    onClick={() => { if (confirmClear) { writeCart({}); setConfirmClear(false); } else setConfirmClear(true); }}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" /></svg>
                    {confirmClear ? 'Tap again to clear' : 'Clear cart'}
                  </button>
                </div>

                {notice}
                {soldLines.length > 0 && (
                  <div className="closed-banner" role="alert"><b>Some items are out of stock</b><span>{soldLines.map((l) => l.it.name).join(', ')} {soldLines.length > 1 ? 'are' : 'is'} not available right now. Please remove {soldLines.length > 1 ? 'them' : 'it'} to continue.</span></div>
                )}
                <div className="cart-lines">
                  {lines.map((l, i) => (
                    <div className={`cl${isOut(ost.soldOut, l.it.id, l.m) ? ' is-out' : ''}`} key={l.key} style={{ '--i': i } as React.CSSProperties}>
                      <Thumb item={l.it} mode={l.m} />
                      <div className="cl-main">
                        <b>{l.it.name}</b>
                        <small>{isOut(ost.soldOut, l.it.id, l.m) ? <span className="out-inline">Out of stock</span> : <>{l.m === 'jain' ? 'Jain · ' : ''}{rupee(l.price)} each</>}</small>
                        <Stepper qty={l.qty} onDec={() => change(l.key, -1)} onInc={() => change(l.key, 1)} />
                      </div>
                      <span className="cl-total">{rupee(l.qty * l.price)}</span>
                    </div>
                  ))}
                </div>

                {addons.length > 0 && (
                  <div className="addons">
                    <small>Complete your meal</small>
                    <div className="addon-row">
                      {addons.filter((it) => !(it.id in ost.soldOut)).map((it) => (
                        <button type="button" key={it.id} className="addon-chip" onClick={() => change(keyOf(it, 'regular'), 1)} aria-label={`Add ${it.name}`}>
                          <Thumb item={it} />
                          <span><b>{it.name}</b><small>{rupee(livePrice(it, 'regular', ost.prices) ?? 0)}</small></span>
                          <em>+</em>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* ---- step 2: details ---- */}
          {/* sign-in comes first: orders, tracking and offers belong to the customer's account */}
          <div className="signin-gate" hidden={step !== 'details' || ready}>
            <button type="button" className="cd-back" onClick={() => setStep('cart')}>← Back to your order</button>
            {notice}
            <SignInCard />
          </div>
          <form id="checkoutForm" ref={formRef} className="order-form" hidden={step !== 'details' || !ready} noValidate onSubmit={(e) => { e.preventDefault(); pay(); }}>
            <button type="button" className="cd-back" onClick={() => setStep('cart')}>← Back to your order</button>
            {notice}
            {user && <p className="acct-strip">👤 Signed in as <b>{user.email}</b> · <button type="button" onClick={signOut}>Sign out</button></p>}

            <h3>Contact</h3>
            <label>Name<input name="name" type="text" autoComplete="name" required placeholder="Your name" /></label>
            <label>Phone number<input name="phone" type="tel" inputMode="numeric" autoComplete="tel" required placeholder="10-digit mobile number" /></label>

            {true && (
              <div className="offers">
                <div className="offers-head"><h3>Offers for you</h3><span className="offers-tag">FIRST ORDER</span></div>
                {pd ? (
                  <div className="coupon is-on promo-on" role="status">
                    <div className="coupon-left"><span className="coupon-tick" aria-hidden="true">✓</span></div>
                    <div className="coupon-body">
                      <div className="coupon-info">
                        <b>{pd.code} applied!</b>
                        <small>You save <strong>{rupee(pd.discount)}</strong> on this order</small>
                      </div>
                      <button type="button" className="coupon-x" onClick={removePromo}>Remove</button>
                    </div>
                  </div>
                ) : offerUsed ? (
                  <p className="offer-done">You have already used the welcome offer on this device. You still get our shop prices{ost.delivery ? ` and free delivery from ${rupee(ost.fees.freeFrom)}` : ''}.</p>
                ) : (
                  <>
                    {Object.entries(PROMOS).map(([c, o]) => (
                      <button type="button" key={c} className="coupon" onClick={() => applyPromo(c)} disabled={promoBusy} aria-label={`Apply offer ${c}: ${o.blurb}`}>
                        <div className="coupon-left"><strong>{o.percent}<sup>%</sup></strong><span>OFF</span></div>
                        <div className="coupon-body">
                          <div className="coupon-info">
                            <b>{o.title}</b>
                            <small>Use code <i>{c}</i></small>
                            <em>First time only · once per customer and device</em>
                          </div>
                          <span className="coupon-cta">{promoBusy ? 'Checking…' : 'APPLY'}</span>
                        </div>
                      </button>
                    ))}
                    <div className="code-box">
                      <label htmlFor="promoCode">Have a code? Type it here</label>
                      <div className="code-row promo-row">
                        <input id="promoCode" value={promoInput} onChange={(e) => setPromoInput(e.target.value.toUpperCase())} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyPromo(promoInput); } }} placeholder="Enter code" autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-label="Offer code" />
                        <button type="button" onClick={() => applyPromo(promoInput)} disabled={promoBusy}>{promoBusy ? '…' : 'Apply'}</button>
                      </div>
                    </div>
                  </>
                )}
                {promoMsg && <p className="promo-msg" role="alert">{promoMsg}</p>}
              </div>
            )}

            <h3>How would you like it?</h3>
            <div className="otype" role="radiogroup" aria-label="Order type">
              <label className={`otype-card${type === 'Delivery' ? ' on' : ''}`}>
                <input type="radio" name="type" value="Delivery" checked={type === 'Delivery'} disabled={!ost.delivery} onChange={() => setType('Delivery')} />
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>
                <b>Delivery</b><small>{ost.delivery ? (ost.etaDeliveryMin ? `At your door in about ${ost.etaDeliveryMin} min` : 'To your door') : 'Closed today'}</small>
              </label>
              <label className={`otype-card${type === 'Pickup' ? ' on' : ''}`}>
                <input type="radio" name="type" value="Pickup" checked={type === 'Pickup'} disabled={!ost.pickup} onChange={() => setType('Pickup')} />
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l-1 12H7L6 8z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
                <b>Pickup</b><small>{ost.pickup ? (ost.etaPickupMin ? `Ready in about ${ost.etaPickupMin} min` : 'From our shop') : 'Closed today'}</small>
              </label>
            </div>

            <div hidden={type !== 'Delivery' || !ost.delivery} className="addr-block">
              {!!book?.length && (
                <div className="addr-book">
                  <p className="addr-book-title">Your saved addresses</p>
                  {book.map((a) => (
                    <div key={a.id} className={`addr-saved${quote?.id === a.id ? ' on' : ''}`}>
                      <button type="button" className="addr-pick" aria-pressed={quote?.id === a.id} onClick={() => pickSaved(a)}>
                        <span className="addr-dot" aria-hidden="true" />
                        <span>{a.address}<small>{a.distanceKm < 1 ? `${Math.round(a.distanceKm * 1000)} m` : `${a.distanceKm} km`} from our shop</small></span>
                      </button>
                      <button type="button" className="addr-remove" aria-label={`Remove saved address ${a.address}`} onClick={() => removeSaved(a.id)}>×</button>
                    </div>
                  ))}
                  <button type="button" className="addr-new" onClick={newAddress}>+ Use a different address</button>
                </div>
              )}
              <label>Flat / building / wing
                <input ref={flatRef} type="text" name="flat" value={flat} autoComplete="address-line2" maxLength={80} placeholder="e.g. Flat 302, Shanti Heights, B wing"
                  onChange={(e) => { setFlat(e.target.value); if (quote) setQuote(null); setQuoteError(''); }} />
              </label>
              <label className="addr-street">Street address
                <input type="text" name="street" value={street} autoComplete="off" maxLength={160} placeholder="Start typing your street or area"
                  role="combobox" aria-expanded={suggOpen && sugg.length > 0} aria-controls="street-suggest" aria-autocomplete="list"
                  onChange={(e) => onStreetInput(e.target.value)}
                  onFocus={() => { if (sugg.length) setSuggOpen(true); }}
                  onBlur={() => setTimeout(() => setSuggOpen(false), 180)} />
                {suggOpen && sugg.length > 0 && (
                  <ul className="addr-suggest" id="street-suggest" role="listbox">
                    {sugg.map((t) => (
                      <li key={t.id || t.text} role="option" aria-selected="false" onMouseDown={(e) => { e.preventDefault(); pickSuggestion(t); }}>{t.text}</li>
                    ))}
                  </ul>
                )}
              </label>
              <input type="hidden" name="address" value={fullAddress} />
              <div className="addr-actions">
                <button type="button" className="btn btn-sm loc-btn" onClick={useMyLocation} disabled={quoting}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /><circle cx="12" cy="12" r="8" /></svg>
                  {quoting ? 'Checking…' : 'Use my current location'}
                </button>
                <button type="button" className="btn btn-sm loc-btn" onClick={() => checkDelivery()} disabled={quoting}>{quoting ? 'Saving…' : quote ? '✓ Address saved' : 'Save address'}</button>
              </div>
              {quote && dq && dq.deliverable && (
                <p className="quote-ok" role="status">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7" /></svg>
                  <span>Address saved · {dq.distanceKm < 1 ? `${Math.round(dq.distanceKm * 1000)} m` : `${dq.distanceKm} km`} from our shop<small>{quote.approx ? `Approximate spot near ${quote.label}. For an exact charge, tap “Use my current location”.` : quote.label}</small></span>
                </p>
              )}
              {quoteError && <p className="form-error" role="alert">{quoteError}</p>}
            </div>
            {type === 'Pickup' && ost.pickup && <p className="pickup-note">Collect your order at {SHOP.address}. We will have it ready for you.</p>}

            <label><span>Notes <em className="opt">optional</em></span><textarea name="notes" rows={2} placeholder="Spice level, extra pav, anything else" /></label>
          </form>
        </div>

        {/* ---- sticky footer: always-visible totals + main button ---- */}
        {step !== 'success' && (
          <div className="cd-foot">
            {ost.delivery && (step === 'cart' || type === 'Delivery') && <FreeDeliveryBar sum={sum} />}
            {step === 'cart' ? (
              <>
                <div className="foot-rows cd-totals">
                  <div><span>Subtotal</span><b>{rupee(sum)}</b></div>
                  {discount > 0 && <div className="sum-disc"><span>Offer {promo}</span><b>−{rupee(discount)}</b></div>}
                  <small className="cd-small cd-direct">Shop prices. No app markup, platform or packaging fee.{!freeUnlocked && ' Delivery charge shows after your address.'}</small>
                </div>
                <button type="button" className="btn btn-gold full-w btn-next" disabled={count === 0 || blocked} onClick={() => { setError(''); setStep('details'); }}>
                  {blocked ? closedLabel : <>Continue to checkout <span className="btn-amt">{rupee(sum)}</span></>}
                </button>
              </>
            ) : (
              <>
                <div className="sum">
                  <div><span>Subtotal</span><b>{rupee(sum)}</b></div>
                  {discount > 0 && <div className="sum-disc"><span>Offer {promo}</span><b>−{rupee(discount)}</b></div>}
                  <div><span>Delivery</span><b>{type === 'Pickup' ? '—' : dq?.deliverable ? (dq.free ? <><s>{rupee(dq.baseFee)}</s> <em className="fd-free">FREE</em></> : rupee(dq.fee)) : freeUnlocked ? <em className="fd-free">FREE</em> : 'Save address'}</b></div>
                  <div className="sum-total"><span>Total</span><b>{rupee(total)}</b></div>
                </div>
                {error && <p className="form-error" role="alert">{error}</p>}
                <button type="submit" form="checkoutForm" className="btn btn-gold full-w btn-pay" disabled={!canPay}>
                  {paying ? 'Opening secure payment…' : !ready ? 'Sign in to continue' : closedLabel ? closedLabel : `Pay ${rupee(total)} securely`}
                </button>
                <p className="secure">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
                  Secure online payment by Razorpay · UPI, cards, net banking, wallets
                </p>
              </>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
