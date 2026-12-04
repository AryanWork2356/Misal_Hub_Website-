'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { MENU, type Item } from '@/data/menu';
import { SHOP, hasModePrice, unitPrice, type Mode } from '@/lib/pricing';
import { getLenis } from '@/lib/lenis';
import { dishPhoto } from '@/lib/dishPhoto';
import s from './qrmenu.module.css';

/** short chip label and Marathi heading for each category */
const LABEL: Record<string, [string, string]> = {
  misal: ['Misal', 'मिसळ पाव'], usal: ['Usal', 'उसळ पाव'], chulha: ['Chulha', 'चुलीवरची मिसळ'], thali: ['Thali', 'थाळी'],
  combo: ['Combos', 'कॉम्बो'], snacks: ['Snacks', 'नाश्ता'], vadapav: ['Vada Pav', 'वडा पाव'], puri: ['Chole Puri', 'छोले पुरी'],
  sandwich: ['Sandwich', 'सँडविच'], beverages: ['Drinks', 'थंड आणि गरम'], extras: ['Extras', 'आणखी काही'],
};
/** categories where the customer needs to read what is included */
const WITH_NOTE = new Set(['chulha', 'thali', 'combo']);
/** "Kande" means onion, so the Jain list uses the name on the printed Jain card */
const JAIN_NAME: Record<string, string> = { 'kande-pohe': 'Poha' };
const PICTURES = 10;

/* Yatra One shows joined letters with a loose halant under lang="mr"; lang="hi" shapes them properly. */
const script = (t: string) => (t.includes('्') ? 'hi' : 'mr');

/** the temporary payment-test item is never listed on a menu */
const categories = (mode: Mode) =>
  MENU.filter((c) => c.id !== 'test')
    .map((c) => ({ ...c, items: c.items.filter((i) => hasModePrice(i, mode)) }))
    .filter((c) => c.items.length > 0);

/** A section gets small pictures when most of its dishes have one. The Jain list stays text only. */
const showPictures = (id: string, items: Item[], mode: Mode) =>
  mode === 'regular' && id !== 'extras' && items.filter((i) => dishPhoto(i)).length * 2 >= items.length;

function Picture({ item }: { item: Item }) {
  const p = dishPhoto(item);
  if (!p) return <span className={`${s.thumb} ${s.noThumb}`} aria-hidden="true">{item.name.charAt(0)}</span>;
  return <img className={`${s.thumb} ${p.cut ? s.cutThumb : ''}`} src={p.thumb ?? p.src} alt="" width={50} height={50} loading="lazy" decoding="async" />;
}

function Row({ item, mode, note, picture }: { item: Item; mode: Mode; note: boolean; picture: boolean }) {
  const price = unitPrice(item, mode);
  const detail = note ? (mode === 'jain' ? item.jn ?? item.note : item.note) : undefined;
  return (
    <li className={s.row}>
      {picture && <Picture item={item} />}
      <span className={s.text}>
        <span className={s.line}>
          <span className={s.name}>{(mode === 'jain' && JAIN_NAME[item.id]) || item.name}</span>
          <span className={s.dots} aria-hidden="true" />
          <span className={price == null ? s.season : s.price}>{price == null ? 'Seasonal' : `₹${price}`}</span>
        </span>
        {detail && <span className={s.note}>{detail}</span>}
      </span>
    </li>
  );
}

/**
 * The menu customers see after scanning the shop's QR code: every dish and price as a compact list,
 * so a phone shows many items at once. Prices come from menu.ts, the same ones online ordering charges.
 */
export default function QrMenu() {
  const [mode, setMode] = useState<Mode>('regular');
  const [active, setActive] = useState('misal');
  const [scrolledPast, setScrolledPast] = useState(false);   // the Regular / Jain buttons are out of sight
  const bar = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const cats = categories(mode);
  const order = mode === 'jain' ? '/menu?jain=1' : '/menu';

  const goTo = (el: HTMLElement) => {
    const offset = (bar.current?.offsetHeight ?? 52) + (document.getElementById('navbar')?.offsetHeight ?? 64) + 8;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(el, { offset: -offset });
    else window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - offset, behavior: 'smooth' });
  };
  const switchFromBar = () => {
    setMode((m) => (m === 'jain' ? 'regular' : 'jain'));
    if (list.current) goTo(list.current);
  };

  /* highlight the chip of the section being read, and keep that chip in view */
  useEffect(() => {
    const onScroll = () => {
      const line = (bar.current?.getBoundingClientRect().bottom ?? 120) + 40;
      let current = 'misal';
      list.current?.querySelectorAll<HTMLElement>('section[data-cat]').forEach((el) => {
        if (el.getBoundingClientRect().top <= line) current = el.dataset.cat!;
      });
      setActive(current);
      setScrolledPast(window.scrollY > 120);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [mode]);
  useEffect(() => {
    const strip = bar.current?.firstElementChild as HTMLElement | null;
    const chip = strip?.querySelector<HTMLElement>(`[data-chip="${active}"]`);
    if (strip && chip) strip.scrollTo({ left: chip.offsetLeft - strip.clientWidth / 2 + chip.offsetWidth / 2, behavior: 'smooth' });
  }, [active]);

  return (
    <main className={s.menu}>
      <header className={s.head}>
        <div>
          <h1>Our <em>Menu</em></h1>
          <p><span className={s.veg} role="img" aria-label="Pure vegetarian" /> Pure veg · 8 AM – 8 PM</p>
        </div>
        <div className={s.toggle} role="group" aria-label="Choose menu">
          <button type="button" aria-pressed={mode === 'regular'} onClick={() => setMode('regular')}>Regular</button>
          <button type="button" aria-pressed={mode === 'jain'} onClick={() => setMode('jain')}>Jain</button>
        </div>
        <Link href={order} className={s.headOrder}>Order Online</Link>
      </header>

      <nav className={s.bar} ref={bar} aria-label="Menu sections">
        <div data-lenis-prevent-horizontal="">
          {scrolledPast && <button type="button" className={s.swap} onClick={switchFromBar}>{mode === 'jain' ? 'Regular ⇄' : 'Jain ⇄'}</button>}
          {cats.map((c) => (
            <button key={c.id} type="button" data-chip={c.id} aria-current={active === c.id ? 'true' : undefined}
              onClick={() => { const el = document.getElementById(`qm-${c.id}`); if (el) goTo(el); }}>
              {LABEL[c.id]?.[0] ?? c.name}
            </button>
          ))}
        </div>
      </nav>

      <div className={`${s.list} ${mode === 'jain' ? s.isJain : ''}`} ref={list}>
        {mode === 'jain' && <p className={s.jainFlag}><span className={s.veg} aria-hidden="true" /> Jain menu · Jain prices</p>}
        <div className={s.columns}>
          {cats.map((c) => (
            <section key={c.id} id={`qm-${c.id}`} data-cat={c.id} className={s.card}>
              <h2>
                <span>{c.id === 'chulha' ? 'Chulha Misal' : c.name}</span>
                {LABEL[c.id] && <span className={s.marathi} lang={script(LABEL[c.id][1])}>{LABEL[c.id][1]}</span>}
              </h2>
              <ul className={c.id === 'extras' ? s.pairs : undefined}>
                {c.items.map((i) => <Row key={i.id} item={i} mode={mode} note={WITH_NOTE.has(c.id)} picture={showPictures(c.id, c.items, mode)} />)}
              </ul>
            </section>
          ))}
        </div>

        <div className={s.after}>
          <p>Prices in ₹. Seasonal items: please ask in store. Free delivery on online orders of ₹500 or more.</p>
          <p className={s.links}>
            <Link href={mode === 'jain' ? '/jain-menu' : '/our-menu'}>See the menu with photos</Link>
            <a href="/Misal-Hub-Menu.pdf?v=4" download>Download PDF</a>
          </p>
          <details className={s.pictures}>
            <summary>Show the picture menu card</summary>
            <div>
              {Array.from({ length: PICTURES }, (_, i) => (
                <img key={i} src={`/images/menucard/p${i + 1}.webp?v=4`} alt={`Misal Hub menu card, page ${i + 1} of ${PICTURES}`} width={1200} height={1200} loading="lazy" decoding="async" />
              ))}
            </div>
          </details>
        </div>
      </div>

      <div className={s.dock}>
        <Link href={order} className={s.dockOrder}>Order Online</Link>
        <a href={`tel:+${SHOP.whatsapp}`}>Call</a>
        <a href={`https://wa.me/${SHOP.whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      </div>
    </main>
  );
}
