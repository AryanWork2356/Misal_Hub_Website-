import type { Metadata } from 'next';
import { Yatra_One } from 'next/font/google';
import PageShell from '@/components/PageShell';
import Topbar from '@/components/Topbar';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FloatButtons from '@/components/FloatButtons';
import QrMenu from './QrMenu';
import '@/styles/about.css';
import s from './qrmenu.module.css';

const marathi = Yatra_One({ weight: '400', subsets: ['devanagari', 'latin'], variable: '--qm-marathi', display: 'swap' });

export const metadata: Metadata = {
  title: 'Menu Card',
  description: 'The Misal Hub menu card: misal pav, thali, combos, snacks and more, with prices.',
  alternates: { canonical: '/menu-card' },
  robots: { index: false, follow: true },
};

/* The shop's printed QR opens this address (/menu-card?src=qr): the address must never change. */
export default function MenuCardPage() {
  return (
    <PageShell page="about" className={`${s.root} ${marathi.variable}`}>
      <Topbar />
      <Navbar active="fullmenu" />
      <QrMenu />
      <Footer variant="about" />
      <FloatButtons />
    </PageShell>
  );
}
