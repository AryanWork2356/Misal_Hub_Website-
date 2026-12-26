import Link from 'next/link';
import { Yatra_One } from 'next/font/google';
import PageShell from '@/components/PageShell';
import { LivePrice } from '@/components/LivePrice';
import { AddedDishes, LiveName, LiveNote, LivePhoto } from '@/components/LiveDish';
import Topbar from '@/components/Topbar';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FloatButtons from '@/components/FloatButtons';
import JsonLd from '@/components/JsonLd';
import { MENU, type Category, type Item } from '@/data/menu';
import { dishPhoto } from '@/lib/dishPhoto';
import { DELIVERY, SHOP } from '@/lib/pricing';
import { breadcrumbSchema, pageMeta } from '@/lib/seo';
import { Divider, Icon, Rangoli, type IconKind } from '../jain-menu/art';
import '@/styles/about.css';
import j from '../jain-menu/jain.module.css';
import m from './ourmenu.module.css';

const marathi = Yatra_One({ weight: '400', subsets: ['devanagari', 'latin'], variable: '--jm-marathi', display: 'swap' });

export const metadata = pageMeta({
  title: 'Our Menu – Misal Pav, Thali, Combos & Snacks',
  description: 'The full Misal Hub menu with prices: misal pav, usal pav, chulha misal, thalis, combos, snacks, vada pav, sandwiches and drinks. Jain menu available. Mira Road East.',
  path: '/our-menu',
});

const PHONE = '9004167448';
const DIRECTIONS = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent('Misal Hub, Shop No. 2 & 3, Silver Cassia, Pleasant Park Road, Mira Road East')}`;

/** Every category the shop sells; the temporary payment-test item is never shown on the menu. */
const CATS = MENU.filter((c) => c.id !== 'test');
const byId = new Map(CATS.map((c) => [c.id, c]));
const category = (id: string): Category => {
  const c = byId.get(id);
  if (!c) throw new Error(`menu category "${id}" is missing from menu.ts`);
  return c;
};

const MARATHI: Record<string, string> = {
  misal: 'मिसळ पाव', usal: 'उसळ पाव', chulha: 'चुलीवरची मिसळ', thali: 'थाळी', combo: 'कॉम्बो', snacks: 'नाश्ता',
  vadapav: 'वडा पाव', puri: 'छोले पुरी', sandwich: 'सँडविच', beverages: 'थंड आणि गरम', extras: 'आणखी काही',
};

/* Yatra One shows joined letters (म्ब, श्त) with a loose halant under lang="mr"; lang="hi" shapes them properly. */
const script = (t: string) => (t.includes('्') ? 'hi' : 'mr');
const orderLink = (it: Item) => `/menu#item-${it.id}`;

function iconFor(it: Item, cat: string): IconKind {
  if (it.name.includes('Cheese')) return 'cheese';
  if (it.name.includes('Dahi') || it.name === 'Chaas') return 'dahi';
  if (it.name.includes('Fry')) return 'flame';
  if (cat === 'beverages' || it.name.startsWith('Only') || it.name.includes('Rassa')) return 'bowl';
  return it.name.includes('Nikahara') ? 'pot' : 'pav';
}

function Heading({ id, title, blurb }: { id: string; title?: string; blurb?: string }) {
  const c = category(id);
  return (
    <div className={`${j.heading} ${m.secHead} reveal`}>
      <span className={j.devanagari} lang={script(MARATHI[id])}>{MARATHI[id]}</span>
      <h2>{title ?? c.name}</h2>
      <Divider className={j.divider} />
      <p className={j.kicker}>{blurb ?? c.blurb}</p>
    </div>
  );
}

/** `small`: a round list picture, which always uses the square copy; larger ones use it on phones only. */
function Picture({ item, cat, className, small = false }: { item: Item; cat: string; className: string; small?: boolean }) {
  const p = dishPhoto(item);
  if (!p) return <span className={`${className} ${m.blank}`} aria-hidden="true"><Icon kind={iconFor(item, cat)} className={m.blankIcon} /></span>;
  return (
    <span className={`${className} ${p.cut ? m.cut : m.cover}`}>
      <picture>
        {p.thumb && <source media={small ? undefined : '(max-width: 640px)'} srcSet={p.thumb} />}
        <img src={p.src} alt={item.name} loading="lazy" decoding="async" />
      </picture>
    </span>
  );
}

/** A list of dishes: round picture, name, note, price. Tapping a row opens that dish on the order page. */
function List({ items, cat, wide = false }: { items: Item[]; cat: string; wide?: boolean }) {
  return (
    <ul className={`${m.list} ${wide ? m.listWide : ''}`}>
      {items.map((it) => (
        <li key={it.id} className="reveal">
          <Link href={orderLink(it)} className={m.line}>
            <LivePhoto id={it.id} alt={it.name}><Picture item={it} cat={cat} className={m.dot} small /></LivePhoto>
            <span className={m.text}>
              <span className={m.top}>
                <span className={j.name}><LiveName id={it.id} name={it.name} /></span>
                <span className={j.leader} aria-hidden="true" />
                <span className={`${j.price} ${it.p == null ? m.season : ''}`}>{<LivePrice id={it.id} p={it.p} empty="Seasonal" />}</span>
              </span>
              <LiveNote id={it.id} note={it.note} className={m.note} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function OurMenuPage() {
  const misal = category('misal').items;
  const featured = ['misal-pav', 'fry-misal-pav', 'nikahara-misal-pav'].map((id) => misal.find((i) => i.id === id)!);
  const otherMisal = misal.filter((i) => !featured.includes(i));
  const chulha = category('chulha').items[0];
  const thalis = category('thali').items;
  const heroThali = thalis[0];

  return (
    <PageShell page="about">
      <Topbar />
      <Navbar active="fullmenu" />

      <div className={`${j.jain} ${m.mm} ${marathi.variable}`}>
        {/* ---------- opening ---------- */}
        <header className={j.hero}>
          <Rangoli className={j.heroMotif} />
          <div className={j.heroGrid}>
            <div className={j.heroText}>
              <img className={j.logo} src="/images/jain/logo.webp" alt="Misal Hub. Authentic महाराष्ट्रीयन Flavour" width={674} height={255} />
              <p className={j.badge}><span className={j.veg} role="img" aria-label="Pure vegetarian" /> Our Menu</p>
              <h1>Misal, made the <em>Maharashtrian way</em></h1>
              <p className={j.lead}>From the first bowl of misal pav to a chulha feast for four. Freshly prepared, every day since 2015.</p>
              <p className={j.lead}><strong><span aria-hidden="true">🌶️</span> Spicy or less spicy, made on request</strong></p>
              <div className={j.actions}>
                <Link className={j.primary} href="/menu">Order Online</Link>
                <Link className={m.jainButton} href="/jain-menu"><span className={j.veg} aria-hidden="true" /> Explore Jain Menu</Link>
              </div>
            </div>
            <div className={m.heroPlate}>
              <Rangoli className={m.plateMotif} />
              <img src="/images/menu/shop/misal-thali-round.jpg" alt={`${heroThali.name} with misal, rassa, pav, chaas and sweet`} width={800} height={800} fetchPriority="high" />
              <p className={m.plateTag}><span>{heroThali.name}</span><strong>{<LivePrice id={heroThali.id} p={heroThali.p} empty="Seasonal" />}</strong></p>
              <p className={`${j.seal} ${m.seal}`}><span>Since</span><strong>2015</strong></p>
            </div>
          </div>
        </header>

        <div className={m.direct}>
          <p><strong>Order direct, pay shop prices.</strong> No app markup, platform or packaging fee. Free delivery on orders of ₹{DELIVERY.freeFrom} or more. First order: 10% off with <b>MISAL10</b>.</p>
        </div>

        <nav className={`${j.tabs} ${m.tabs}`} aria-label="Menu sections">
          <div>
            {CATS.map((c) => <a key={c.id} href={`#${c.id}`}>{c.id === 'puri' ? 'Chole Puri' : c.name}</a>)}
            <Link href="/jain-menu" className={m.jainTab}>Jain Menu →</Link>
          </div>
        </nav>

        {/* ---------- misal pav ---------- */}
        <section id="misal" className={`${j.section} ${j.misal}`}>
          <div className={j.wrap}>
            <Heading id="misal" blurb="The heart of Misal Hub" />
            <ul className={m.stars}>
              {featured.map((it) => (
                <li key={it.id} className={`${m.star} reveal`}>
                  <Link href={orderLink(it)}>
                    <Picture item={it} cat="misal" className={m.starPhoto} />
                    <span className={m.starBody}>
                      <h3>{it.name}</h3>
                      <span className={m.note}>{it.note}</span>
                      <span className={m.starFoot}><strong>{<LivePrice id={it.id} p={it.p} empty="Seasonal" />}</strong><em>Order</em></span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <List items={otherMisal} cat="misal" wide />
          </div>
        </section>

        {/* ---------- usal ---------- */}
        <section id="usal" className={`${j.section} ${j.usal}`}>
          <div className={`${j.wrap} ${j.split}`}>
            <div className={`${j.frame} reveal`}>
              <img src="/images/menu/shop/vada-usal-pav.jpg" alt="Vada usal pav served at Misal Hub" width={840} height={630} loading="lazy" decoding="async" />
            </div>
            <div>
              <Heading id="usal" />
              <List items={category('usal').items} cat="usal" />
            </div>
          </div>
        </section>

        {/* ---------- chulha misal ---------- */}
        <section id="chulha" className={`${j.section} ${m.chulha}`}>
          <div className={j.wrap}>
            <article className={`${m.feast} reveal`}>
              <div className={m.feastPhoto}>
                <Rangoli className={m.feastMotif} />
                <img src="/images/dishes/chulha-misal.webp" alt="Chulha misal spread served at Misal Hub" width={433} height={452} loading="lazy" decoding="async" />
              </div>
              <div className={m.feastText}>
                <span className={j.devanagari} lang="mr">{MARATHI.chulha}</span>
                <h2>Chulha Misal</h2>
                <p className={j.kicker}>A feast for a group of 4</p>
                <ul className={m.chips}>
                  {(chulha.note ?? '').replace(/\.$/, '').split(', ').map((x) => <li key={x}>{x}</li>)}
                </ul>
                <div className={m.feastFoot}>
                  <strong>{<LivePrice id={chulha.id} p={chulha.p} empty="Seasonal" />}</strong>
                  <Link className={j.primary} href={orderLink(chulha)}>Order the feast</Link>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* ---------- thali (on cream paper) ---------- */}
        <section id="thali" className={`${j.section} ${j.snacks} ${m.paper}`}>
          <div className={j.wrap}>
            <Heading id="thali" />
            <ul className={m.thalis}>
              {thalis.map((it) => (
                <li key={it.id} className={`${m.thali} reveal`}>
                  <Picture item={it} cat="thali" className={m.thaliPhoto} />
                  <div className={m.thaliBody}>
                    <h3>{it.name}</h3>
                    <span className={j.tag}>{<LivePrice id={it.id} p={it.p} empty="Seasonal" />}</span>
                    <p>{it.note}</p>
                    <Link href={orderLink(it)} className={m.pill}>Order this thali</Link>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- combos ---------- */}
        <section id="combo" className={`${j.section} ${j.sandwiches}`}>
          <div className={j.wrap}>
            <Heading id="combo" />
            <ul className={m.combos}>
              {category('combo').items.map((it) => (
                <li key={it.id} className={`${m.combo} reveal`}>
                  <h3>{it.name}</h3>
                  <ul>{(it.note ?? '').replace(/\.$/, '').split(' + ').map((x) => <li key={x}>{x}</li>)}</ul>
                  <div><strong>{<LivePrice id={it.id} p={it.p} empty="Seasonal" />}</strong><Link href={orderLink(it)} className={m.pill}>Order</Link></div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- snacks ---------- */}
        <section id="snacks" className={`${j.section} ${j.misal}`}>
          <div className={j.wrap}>
            <Heading id="snacks" />
            <List items={category('snacks').items} cat="snacks" wide />
          </div>
        </section>

        {/* ---------- vada pav + chole puri ---------- */}
        <section className={`${j.section} ${j.usal}`}>
          <div className={`${j.wrap} ${m.pair}`}>
            <div id="vadapav" className={m.panel}>
              <Heading id="vadapav" />
              <List items={category('vadapav').items} cat="vadapav" />
            </div>
            <div id="puri" className={m.panel}>
              <Heading id="puri" title="Chole Puri & Puri Bhaji" />
              <List items={category('puri').items} cat="puri" />
            </div>
          </div>
        </section>

        {/* ---------- sandwiches ---------- */}
        <section id="sandwich" className={`${j.section} ${j.misal}`}>
          <div className={j.wrap}>
            <Heading id="sandwich" title="Sandwiches" />
            <List items={category('sandwich').items} cat="sandwich" wide />
          </div>
        </section>

        {/* ---------- beverages and extras (on cream paper) ---------- */}
        <section id="beverages" className={`${j.section} ${j.snacks} ${m.paper}`}>
          <div className={j.wrap}>
            <Heading id="beverages" />
            <ul className={m.drinks}>
              {category('beverages').items.map((it) => (
                <li key={it.id} className={`${m.drink} reveal`}>
                  <Link href={orderLink(it)}>
                    <Picture item={it} cat="beverages" className={m.drinkPhoto} small />
                    <span className={m.drinkName}>{it.name}</span>
                    <span className={`${m.drinkPrice} ${it.p == null ? m.season : ''}`}>{<LivePrice id={it.id} p={it.p} empty="Seasonal" />}</span>
                  </Link>
                </li>
              ))}
            </ul>

            <div id="extras" className={`${m.extras} reveal`}>
              <h3>Extras</h3>
              <ul>{category('extras').items.map((it) => <li key={it.id}><Link href={orderLink(it)}><span><LiveName id={it.id} name={it.name} /></span><strong>{<LivePrice id={it.id} p={it.p} empty="Seasonal" />}</strong></Link></li>)}</ul>
            </div>
          </div>
        </section>

        <AddedDishes classes={{ section: j.section, wrap: j.wrap, box: m.extras }} />

        {/* ---------- jain menu invitation ---------- */}
        <section className={`${j.section} ${m.jainSection}`}>
          <div className={j.wrap}>
            <Link href="/jain-menu" className={`${m.jainCard} reveal`}>
              <span className={m.jainPhoto}><img src="/images/jain/hero-600.webp" alt="" width={600} height={748} loading="lazy" decoding="async" /></span>
              <span className={m.jainText}>
                <span className={j.badge}><span className={j.veg} aria-hidden="true" /> Jain Menu</span>
                <span className={m.jainTitle}>Looking for Jain food?</span>
                <span className={m.jainSub}>A menu of its own, prepared without onion, garlic or root vegetables, at the same prices.</span>
                <span className={j.primary}>Explore Jain Menu →</span>
              </span>
            </Link>
          </div>
        </section>

        {/* ---------- visit / order ---------- */}
        <section className={`${j.section} ${j.visit}`}>
          <div className={j.wrap}>
            <div className={`${j.heading} reveal`}>
              <span className={j.devanagari} lang="mr">या, बसा, चाखा</span>
              <h2>Visit Misal Hub</h2>
              <Divider className={j.divider} />
            </div>
            <dl className={`${j.info} reveal`}>
              <div><dt>Shop Timings</dt><dd>8:00 AM – 8:00 PM</dd></div>
              <div><dt>Order Online</dt><dd><Link href="/menu">misalhub.com</Link></dd></div>
              <div><dt>Contact</dt><dd><a href={`tel:+91${PHONE}`}>{PHONE}</a></dd></div>
              <div><dt>Address</dt><dd><address>{SHOP.address}</address></dd></div>
            </dl>
            <div className={`${j.actions} ${j.centered} reveal`}>
              <Link className={j.primary} href="/menu">Order Online</Link>
              <a className={j.ghost} href={`tel:+91${PHONE}`}>Call Now</a>
              <a className={j.ghost} href={DIRECTIONS} target="_blank" rel="noopener noreferrer">Get Directions</a>
            </div>
            <blockquote className={`${j.closing} reveal`}>
              <p>Come hungry. Leave with the taste of Maharashtra.</p>
              <cite lang="hi">पुन्हा भेटू!</cite>
            </blockquote>
            <p className={j.small}>Aamras is seasonal. Photos are for illustration; your plate may look a little different. <Link href="/credits">Photo credits</Link></p>
          </div>
        </section>
      </div>

      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Our Menu', path: '/our-menu' }])} />
      <Footer variant="about" />
      <FloatButtons />
    </PageShell>
  );
}
