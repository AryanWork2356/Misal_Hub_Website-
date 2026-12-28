/**
 * The Jain menu card shown on /jain-menu. Names and order follow the owner's printed Jain menu;
 * prices come from the Jain prices (`j`) in menu.ts, so the card can never disagree with online ordering.
 */
import { MENU } from './menu';

export type JainDish = {
  id: string;
  name: string;
  /** null = seasonal, no fixed price */
  price: number | null;
};

const jainPrice = new Map(MENU.flatMap((c) => c.items.map((i) => [i.id, i.j] as const)));

function dish(id: string, name: string): JainDish {
  const price = jainPrice.get(id);
  if (price === undefined) throw new Error(`"${id}" has no Jain price in menu.ts`);
  return { id, name, price };
}

export const JAIN_MISAL: JainDish[] = [
  dish('misal-pav', 'Misal Pav'),
  dish('only-misal', 'Only Misal'),
  dish('dahi-misal-pav', 'Dahi Misal Pav'),
  dish('cheese-misal-pav', 'Cheese Misal Pav'),
  dish('fry-misal-pav', 'Fry Misal Pav'),
  dish('only-fry-misal', 'Only Fry Misal'),
  dish('cheese-fry-misal', 'Cheese Fry Misal Pav'),
  dish('nikahara-misal-pav', 'Nikahara Misal Pav'),
];

export const JAIN_USAL: JainDish[] = [dish('usal-pav', 'Usal Pav'), dish('only-usal', 'Only Usal')];

export const JAIN_SNACKS: JainDish[] = [
  dish('sabudana-khichdi', 'Sabudana Khichdi'),
  dish('kande-pohe', 'Poha'),
  dish('upma', 'Upma'),
  dish('moongdal-bhajiya', 'Moong Dal Bhaji'),
  dish('chole-puri', 'Chole Puri'),
  dish('puri-5', 'Puri (5 pcs)'),
  dish('aamras-puri', 'Aamras Puri'),
  dish('vada-pav', 'Vada Pav'),
];

export const JAIN_SANDWICHES: JainDish[] = [
  dish('sada-sandwich', 'Sada Sandwich'),
  dish('veg-grill', 'Veg Grill Sandwich'),
  dish('veg-cheese-grill', 'Veg Cheese Grill Sandwich'),
  dish('cheese-chilly-grill', 'Cheese Chilly Grill Sandwich'),
];
