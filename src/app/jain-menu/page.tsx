import Link from 'next/link';
import { Yatra_One } from 'next/font/google';
import PageShell from '@/components/PageShell';
import Topbar from '@/components/Topbar';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FloatButtons from '@/components/FloatButtons';
import { JAIN_MISAL, JAIN_SANDWICHES, JAIN_SNACKS, JAIN_USAL, type JainDish } from '@/data/jainMenu';
import { pageMeta } from '@/lib/seo';
import { CholePuriArt, Divider, Icon, Rangoli, SandwichArt, UpmaArt, type IconKind } from './art';
import '@/styles/about.css';
import s from './jain.module.css';

const marathi = Yatra_One({ weight: '400', subsets: ['devanagari', 'latin'], variable: '--jm-marathi', display: 'swap' });

export const metadata = pageMeta({
  title: 'Jain Menu',
  description: 'The Misal Hub Jain menu: misal pav, usal pav, snacks and grill sandwiches with prices. Order online or visit us in Mira Road East, open 8 AM to 8 PM.',
  path: '/jain-menu',
});

const ORDER = '/menu?jain=1';
const PHONE = '9004167448';
const ADDRESS = ['Shop No. 2 & 3, Silver Cassia,', 'Pleasant Park Road,', 'Mira Road East.'];
const DIRECTIONS = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`Misal Hub, ${ADDRESS.join(' ')}`)}`;

const SECTIONS = [
  { id: 'jain-misal', label: 'Misal Pav' },
  { id: 'jain-usal', label: 'Usal Pav' },
  { id: 'jain-snacks', label: 'Snacks' },
  { id: 'jain-sandwiches', label: 'Sandwiches' },
];

const rupee = (n: number) => `₹${n}`;

function iconFor(name: string): IconKind {
  if (name.startsWith('Nikahara')) return 'pot';
  if (name.includes('Cheese')) return 'cheese';
  if (name.includes('Dahi')) return 'dahi';
  if (name.includes('Fry')) return 'flame';
  return name.startsWith('Only') ? 'bowl' : 'pav';
}

function Heading({ marathiName, title, children }: { marathiName: string; title: string; children?: React.ReactNode }) {
  return (
    <div className={`${s.heading} reveal`}>
      {/* joined letters need lang="hi" to shape properly in Yatra One */}
      <span className={s.devanagari} lang={marathiName.includes('्') ? 'hi' : 'mr'}>{marathiName}</span>
      <h2>{title}</h2>
      <Divider className={s.divider} />
      {children}
    </div>
  );
}

function Rows({ dishes }: { dishes: JainDish[] }) {
  return (
    <ul className={s.rows}>
      {dishes.map((d) => (
        <li key={d.id} className={`${s.row} reveal`}>
          <Icon kind={iconFor(d.name)} className={s.icon} />
          <span className={s.name}>{d.name}</span>
          <span className={s.leader} aria-hidden="true" />
          <span className={s.price}>{rupee(d.price as number)}</span>
        </li>
      ))}
    </ul>
  );
}

const SNACK_VISUALS: Record<string, { photo?: string; small?: string; art?: React.ReactNode }> = {
  'sabudana-khichdi': { photo: '/images/jain/sabudana-900.webp', small: '/images/jain/sabudana-520.webp' },
  'kande-pohe': { photo: '/images/jain/poha-900.webp', small: '/images/jain/poha-520.webp' },
  upma: { art: <UpmaArt /> },
  'moongdal-bhajiya': { photo: '/images/menu/shop/moongdal-bhajiya.jpg' },
  'chole-puri': { art: <CholePuriArt /> },
};

export default function JainMenuPage() {
  const [signature, ...variations] = JAIN_MISAL;
  const cards = JAIN_SNACKS.filter((d) => SNACK_VISUALS[d.id]);
  const puri = JAIN_SNACKS.find((d) => d.id === 'puri-5')!;
  const aamras = JAIN_SNACKS.find((d) => d.id === 'aamras-puri')!;
  const vadaPav = JAIN_SNACKS.find((d) => d.id === 'vada-pav')!;

  return (
    <PageShell page="about">
      <Topbar />
      <Navbar active="fullmenu" />

      <div className={`${s.jain} ${marathi.variable}`}>
        {/* ---------- opening ---------- */}
        <header className={s.hero}>
          <Rangoli className={s.heroMotif} />
          <div className={s.heroGrid}>
            <div className={s.heroText}>
              <img className={s.logo} src="/images/jain/logo.webp" alt="Misal Hub. Authentic महाराष्ट्रीयन Flavour" width={674} height={255} />
              <p className={s.badge}><span className={s.veg} role="img" aria-label="Pure vegetarian" /> Jain Menu</p>
              <h1>Taste of <em>Maharashtra</em></h1>
              <p className={s.lead}>Authentic flavours. Freshly prepared. Made with love.</p>
              <p className={s.note}>Prepared without onion, garlic or root vegetables.</p>
              <p className={s.note}><span aria-hidden="true">🌶️</span> Spicy or less spicy, made on request</p>
              <div className={s.actions}>
                <a className={s.primary} href="#jain-misal">Explore Our Menu</a>
                <Link className={s.ghost} href={ORDER}>Order Online</Link>
              </div>
            </div>
            <div className={s.heroPhoto}>
              <div className={s.arch}>
                <img src="/images/jain/hero-1000.webp" srcSet="/images/jain/hero-600.webp 600w, /images/jain/hero-1000.webp 1000w" sizes="(max-width: 900px) 88vw, 460px"
                  alt="Jain misal in a terracotta bowl with farsan and coriander, served with two pav and tarri" width={1000} height={1246} fetchPriority="high" />
              </div>
              <p className={s.seal}><span>Since</span><strong>2015</strong></p>
            </div>
          </div>
        </header>

        <nav className={s.tabs} aria-label="Menu sections">
          <div>{SECTIONS.map((c) => <a key={c.id} href={`#${c.id}`}>{c.label}</a>)}</div>
        </nav>

        {/* ---------- misal pav: the signature ---------- */}
        <section id="jain-misal" className={`${s.section} ${s.misal}`}>
          <div className={s.wrap}>
            <Heading marathiName="मिसळ पाव" title="Misal Pav"><p className={s.kicker}>Our signature</p></Heading>

            <article className={`${s.signature} reveal`}>
              <div className={s.signaturePhoto}>
                <img src="/images/jain/hero-1000.webp" srcSet="/images/jain/hero-600.webp 600w, /images/jain/hero-1000.webp 1000w" sizes="(max-width: 760px) 92vw, 480px"
                  alt="Misal Pav, Jain preparation" width={1000} height={1246} loading="lazy" decoding="async" />
              </div>
              <div className={s.signatureText}>
                <p className={s.kicker}>The one that started it all</p>
                <h3>{signature.name}</h3>
                <p>Spicy misal with farsan and coriander, served with pav.</p>
                <p className={s.medallion}>{rupee(signature.price as number)}</p>
                <Link className={s.primary} href={ORDER}>Order Online</Link>
              </div>
            </article>

            <Rows dishes={variations} />
          </div>
        </section>

        {/* ---------- usal pav ---------- */}
        <section id="jain-usal" className={`${s.section} ${s.usal}`}>
          <div className={`${s.wrap} ${s.split}`}>
            <div className={`${s.frame} reveal`}>
              <img src="/images/jain/usal-1200.webp" srcSet="/images/jain/usal-640.webp 640w, /images/jain/usal-1200.webp 1200w" sizes="(max-width: 860px) 92vw, 560px"
                alt="Usal in a hammered copper bowl with two pav" width={1200} height={904} loading="lazy" decoding="async" />
            </div>
            <div>
              <Heading marathiName="उसळ पाव" title="Usal Pav" />
              <Rows dishes={JAIN_USAL} />
            </div>
          </div>
        </section>

        {/* ---------- snacks (on cream paper) ---------- */}
        <section id="jain-snacks" className={`${s.section} ${s.snacks}`}>
          <div className={s.wrap}>
            <Heading marathiName="नाश्ता" title="Snacks" />
            <ul className={s.cards}>
              {cards.map((d) => {
                const v = SNACK_VISUALS[d.id];
                return (
                  <li key={d.id} className={`${s.card} reveal`}>
                    <div className={v.photo ? s.cardPhoto : s.cardArt}>
                      {v.photo
                        ? <img src={v.photo} srcSet={v.small ? `${v.small} 520w, ${v.photo} 900w` : undefined} sizes={v.small ? '(max-width: 640px) 92vw, 360px' : undefined}
                            alt={d.name} width={900} height={678} loading="lazy" decoding="async" />
                        : v.art}
                    </div>
                    <div className={s.cardFoot}>
                      <h3>{d.name}</h3>
                      <span className={s.tag}>{rupee(d.price as number)}</span>
                    </div>
                  </li>
                );
              })}
              <li className={`${s.card} ${s.seasonal} reveal`}>
                <Rangoli className={s.seasonalMotif} />
                <p className={s.ribbon}>Seasonal special</p>
                <h3>{aamras.name}</h3>
                <p className={s.seasonPrice}>Seasonal Price</p>
                <a href={`tel:+91${PHONE}`}>Call to ask</a>
              </li>
            </ul>
            <p className={`${s.ticket} reveal`}><span>{puri.name}</span><span className={s.leader} aria-hidden="true" /><strong>{rupee(puri.price as number)}</strong></p>
            <p className={`${s.ticket} reveal`}><span>{vadaPav.name}</span><span className={s.leader} aria-hidden="true" /><strong>{rupee(vadaPav.price as number)}</strong></p>
          </div>
        </section>

        {/* ---------- sandwiches ---------- */}
        <section id="jain-sandwiches" className={`${s.section} ${s.sandwiches}`}>
          <div className={`${s.wrap} ${s.split} ${s.splitFlip}`}>
            <div>
              <Heading marathiName="सँडविच" title="Sandwiches" />
              <ul className={s.rows}>
                {JAIN_SANDWICHES.map((d) => (
                  <li key={d.id} className={`${s.row} reveal`}>
                    <span className={s.name}>{d.name}</span>
                    <span className={s.leader} aria-hidden="true" />
                    <span className={s.price}>{rupee(d.price as number)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className={`${s.sandwichArt} reveal`}>
              <Rangoli className={s.artMotif} />
              <SandwichArt />
              <p lang="mr">गरमागरम ग्रिल</p>
            </div>
          </div>
        </section>

        {/* ---------- visit / order ---------- */}
        <section className={`${s.section} ${s.visit}`}>
          <div className={s.wrap}>
            <Heading marathiName="या, बसा, चाखा" title="Visit Misal Hub" />
            <dl className={`${s.info} reveal`}>
              <div><dt>Shop Timings</dt><dd>8:00 AM – 8:00 PM</dd></div>
              <div><dt>Order Online</dt><dd><a href="https://misalhub.com">misalhub.com</a></dd></div>
              <div><dt>Contact</dt><dd><a href={`tel:+91${PHONE}`}>{PHONE}</a></dd></div>
              <div><dt>Address</dt><dd><address>{ADDRESS.map((l) => <span key={l}>{l}</span>)}</address></dd></div>
            </dl>
            <div className={`${s.actions} ${s.centered} reveal`}>
              <Link className={s.primary} href={ORDER}>Order Online</Link>
              <a className={s.ghost} href={`tel:+91${PHONE}`}>Call Now</a>
              <a className={s.ghost} href={DIRECTIONS} target="_blank" rel="noopener noreferrer">Get Directions</a>
            </div>
            <blockquote className={`${s.closing} reveal`}>
              <p>Come hungry. Leave with the taste of Maharashtra.</p>
              <cite lang="hi">पुन्हा भेटू!</cite>
            </blockquote>
            <p className={s.small}>Photos are for illustration; your plate may look a little different. <Link href="/credits">Photo credits</Link></p>
          </div>
        </section>
      </div>

      <Footer variant="about" />
      <FloatButtons />
    </PageShell>
  );
}
