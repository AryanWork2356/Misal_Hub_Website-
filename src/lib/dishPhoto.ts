/**
 * Which picture to show for a dish.
 *
 * 1. Chulha misal and sabudana vada: cut-outs from the shop's old artwork (public/images/dishes).
 * 2. In Jain mode, only pictures that show nothing a Jain dish may not contain.
 * 3. Otherwise the photo named in menu.ts (public/images/menu; "shop/..." is the shop's own photo),
 *    or nothing (the page shows a branded tile).
 */
import type { Item } from '@/data/menu';
import type { Mode } from './pricing';

export type DishPhoto = {
  src: string;
  /** square copy with the whole plate, for small pictures */
  thumb?: string;
  /** transparent cut-out: show whole, on a glow, instead of cropping to fill */
  cut?: boolean;
};

const cut = (name: string): DishPhoto => ({ src: `/images/dishes/${name}.webp`, cut: true });

const CUTOUT: Record<string, DishPhoto> = {
  'sabudana-vada': cut('sabudana-vada'),
  'chulha-misal': cut('chulha-misal'),
};

/** a file named in menu.ts, with its small square copy (a unit test checks that both files exist) */
export const menuFile = (name: string): DishPhoto => ({
  src: `/images/menu/${name}.jpg`,
  thumb: `/images/menu/${name.startsWith('shop/') ? `shop/thumb/${name.slice(5)}` : `thumb/${name}`}.jpg`,
});

const jainMisal: DishPhoto = { src: '/images/jain/hero-600.webp' };
const jainUsal: DishPhoto = { src: '/images/jain/usal-640.webp' };

/** Jain mode: an explicit list. Anything not listed gets the branded tile rather than a photo with onion or potato in it
    (the shop's misal photos all show the onion bowl, so Jain misal keeps its own picture). */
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
  'moongdal-bhajiya': menuFile('shop/moongdal-bhajiya'),
  'sada-sandwich': menuFile('sada-sandwich'),
  'veg-cheese-grill': menuFile('veg-cheese-grill'),
  'cheese-chilly-grill': menuFile('cheese-chilly-grill'),
};

export function dishPhoto(item: Item, mode: Mode = 'regular'): DishPhoto | null {
  // a photo uploaded in the CRM wins
  const up = mode === 'jain' ? item.jsrc : item.src;
  if (up) return { src: up, thumb: up };
  if (mode === 'jain') return JAIN[item.id] ?? null;
  return CUTOUT[item.id] ?? (item.img ? menuFile(item.img) : null);
}
