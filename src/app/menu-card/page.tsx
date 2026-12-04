import type { Metadata } from 'next';
import { Yatra_One } from 'next/font/google';
import QrMenu from './QrMenu';
import s from './qrmenu.module.css';

const marathi = Yatra_One({ weight: '400', subsets: ['devanagari', 'latin'], variable: '--qm-marathi', display: 'swap' });

export const metadata: Metadata = {
  title: 'Menu Card',
  description: 'The Misal Hub menu card: misal pav, thali, combos, snacks and more, with prices.',
  alternates: { canonical: '/menu-card' },
  robots: { index: false, follow: true },
};

/*
 * The shop's printed QR opens this address (/menu-card?src=qr): the address must never change.
 * Owner's rule: dine-in customers only look at dishes and prices here. Do not add the site header or
 * footer, floating buttons, the order tracker, or any link or button that leads to ordering or another page.
 */
export default function MenuCardPage() {
  return (
    <div className={`${s.root} ${marathi.variable}`}>
      <QrMenu />
    </div>
  );
}
