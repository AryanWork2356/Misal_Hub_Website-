import Link from 'next/link';
import { DELIVERY, rupee } from '@/lib/pricing';

/**
 * The main reason to order here: shop prices, no extra charges, free delivery on bigger orders.
 * Every claim must stay true: if a packaging or platform fee is ever added, change this file too.
 */
const PERKS = [
  {
    short: 'No app markup',
    title: 'Shop prices',
    text: 'Every dish costs the same as at our counter. No delivery-app markup.',
    icon: <path d="M4 9l1.5-5h13L20 9M4 9h16M4 9v11h16V9M9 20v-6h6v6" />,
  },
  {
    short: 'No platform or packaging fee',
    title: 'No extra charges',
    text: 'No platform fee, no packaging charge and no surge pricing added at checkout.',
    icon: <><circle cx="12" cy="12" r="9" /><path d="M6 6l12 12" /></>,
  },
  {
    short: `Free delivery ${rupee(DELIVERY.freeFrom)}+`,
    title: `Free delivery on ${rupee(DELIVERY.freeFrom)}+`,
    text: `Free within ${DELIVERY.maxKm} km on food orders of ${rupee(DELIVERY.freeFrom)} or more. Below that it is ${rupee(DELIVERY.nearFee)} or ${rupee(DELIVERY.farFee)}, shown before you pay.`,
    icon: <><circle cx="6" cy="17" r="2.5" /><circle cx="18" cy="17" r="2.5" /><path d="M8.5 17h7M15.5 17l-2-9H11M13.5 8H17l2 6M4 13h6v-3H5z" /></>,
  },
];

const Icon = ({ children }: { children: React.ReactNode }) => <svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg>;

/** full-width section for the home page */
export default function DirectPerks() {
  return (
    <section className="direct" id="direct">
      <div className="container">
        <div className="direct-head">
          <div className="pill-tag">Order Direct</div>
          <h2 className="section-title">Pay our shop price, <span className="gold">not an app price</span></h2>
          <p>Food-delivery apps can add their own markup on dishes and extra charges at checkout. Order on misalhub.com and you pay our own shop rates.</p>
        </div>
        <ul className="direct-grid">
          {PERKS.map((p) => (
            <li key={p.title}>
              <Icon>{p.icon}</Icon>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </li>
          ))}
        </ul>
        <div className="direct-cta"><Link href="/menu" className="btn btn-gold">Order direct now</Link></div>
      </div>
    </section>
  );
}

/** small card for the top of the menu page */
export function DirectStrip() {
  return (
    <div className="direct-strip">
      <b>Order direct, pay shop prices</b>
      <ul>
        {PERKS.map((p) => <li key={p.short}><Icon>{p.icon}</Icon>{p.short}</li>)}
      </ul>
    </div>
  );
}
