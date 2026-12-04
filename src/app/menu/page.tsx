import type { Metadata } from 'next';
import { Yatra_One } from 'next/font/google';
import PageShell from '@/components/PageShell';
import Topbar from '@/components/Topbar';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FloatButtons from '@/components/FloatButtons';
import MenuApp from '@/components/MenuApp';
import JsonLd from '@/components/JsonLd';
import { pageMeta, menuSchema, breadcrumbSchema } from '@/lib/seo';
import '@/styles/menu.css';
import './order-theme.css';

const marathi = Yatra_One({ weight: '400', subsets: ['devanagari', 'latin'], variable: '--om-marathi', display: 'swap' });

export const metadata: Metadata = pageMeta({
  title: 'Order Misal Pav Online – Mira Road East | Misal Hub',
  description: 'Full Misal Hub menu with prices: misal pav, fry misal, thali, vada pav, sandwiches and Jain options. Order online for hot, fresh delivery in Mira Road East.',
  path: '/menu',
  absoluteTitle: true,
});

export default function MenuPage() {
  return (
    <PageShell page="menu" className={`order-page ${marathi.variable}`}>
      <Topbar />
      <Navbar active="menu" />
      <MenuApp />
      <JsonLd data={menuSchema()} />
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Order Online', path: '/menu' }])} />
      <Footer variant="menu" />
      <FloatButtons threshold={500} />
    </PageShell>
  );
}
