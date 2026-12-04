/**
 * Which picture to show for a dish.
 *
 * 1. The shop's own plate photos, cut out of the old poster graphics (public/images/dishes).
 * 2. In Jain mode, only pictures that show nothing a Jain dish may not contain.
 * 3. Otherwise the photo named in menu.ts (public/images/menu), or nothing (the page shows a branded tile).
 */
import type { Item } from '@/data/menu';
import type { Mode } from './pricing';

export type DishPhoto = {
  src: string;
  /** transparent cut-out: show whole, on a glow, instead of cropping to fill */
  cut?: boolean;
};

const cut = (name: string): DishPhoto => ({ src: `/images/dishes/${name}.webp`, cut: true });

const SHOP: Record<string, DishPhoto> = {
  'misal-pav': cut('misal-pav'),
  'fry-misal-pav': cut('fry-misal-pav'),
  'misal-thali': cut('misal-thali'),
  'nikhara-misal-thali': cut('nikahara-misal-thali'),
  'sabudana-vada': cut('sabudana-vada'),
  'chulha-misal': cut('chulha-misal'),
  'nikahara-misal-pav': { src: '/images/dishes/nikahara-misal-pav.webp' },
  'vada-misal-pav': { src: '/images/dishes/vada-misal-pav.webp' },
};

const jainMisal: DishPhoto = { src: '/images/jain/hero-600.webp' };
const jainUsal: DishPhoto = { src: '/images/jain/usal-640.webp' };
const menuFile = (name: string): DishPhoto => ({ src: `/images/menu/${name}.jpg` });

/** Jain mode: an explicit list. Anything not listed gets the branded tile rather than a photo with onion or potato in it. */
const JAIN: Record<string, DishPhoto> = {
  'misal-pav': jainMisal,
  'only-misal': jainMisal,
  'dahi-misal-pav': jainMisal,
  'cheese-misal-pav': jainMisal,
  'fry-misal-pav': jainMisal,
  'only-fry-misal': jainMisal,
  'cheese-fry-misal': jainMisal,
  'nikahara-misal-pav': jainMisal,
  'usal-pav': jainUsal,
  'only-usal': jainUsal,
  'sabudana-khichdi': { src: '/images/jain/sabudana-520.webp' },
  'kande-pohe': { src: '/images/jain/poha-520.webp' },
  'moongdal-bhajiya': menuFile('moongdal-bhajiya'),
  'sada-sandwich': menuFile('sada-sandwich'),
  'veg-cheese-grill': menuFile('veg-cheese-grill'),
  'cheese-chilly-grill': menuFile('cheese-chilly-grill'),
};

export function dishPhoto(item: Item, mode: Mode = 'regular'): DishPhoto | null {
  if (mode === 'jain') return JAIN[item.id] ?? null;
  return SHOP[item.id] ?? (item.img ? menuFile(item.img) : null);
}
