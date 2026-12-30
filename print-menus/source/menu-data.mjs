/**
 * Content of the PRINTED menu. First typed from the owner's source files, then updated from the owner's price list:
 *   regular: "SHOP TIMING  8am To 8pm.pdf"          (9 pages)
 * Spellings are the source's own ("Nikahara Misal Pav", "Nikhara Misal Thali"); only capital letters were tidied.
 * A price of null prints as "Seasonal Price" (the source shows ₹** / ₹***).
 *
 * After editing, rebuild with build.mjs and check with check.py.
 */

export const SHOP = {
  timing: '8am To 8pm',
  site: 'misalhub.com',
  phone: '9004167448',
  address: ['Shop No. 2 & 3, Silver Cassia,', 'Pleasant Park Road, Mira Road East'],
};

export const REGULAR = {
  misal: [
    ['Misal Pav', 110], ['Only Misal', 100], ['Dahi Misal Pav', 130], ['Vada Misal Pav', 130], ['Only Vada Misal', 125],
    ['Cheese Misal Pav', 150], ['Fry Misal Pav', 140], ['Only Fry Misal', 130], ['Cheese Fry Misal Pav', 180],
    ['Special Misal Pav (One Sweet and Dahi)', 150], ['Nikahara Misal Pav', 145], ['Sizzling Fry Misal Pav', 260],
  ],
  usal: [['Usal Pav', 105], ['Only Usal', 100], ['Vada Usal Pav', 130]],
  chulha: {
    name: 'Chulha Misal', price: 850, group: 'For group of 4',
    includes: ['4 Misal', '15 Pav', '4 Batata Vada', '1 plate Mix Bhajiya', '4 Gulab Jamun', '2 Dahi', '2 Chaas', '2 Kokum Sarbat'],
  },
  thali: [
    ['Misal Thali', 190, 'Curry Rasa, Misal, Farsan, Aloo Sabji, Tarri, Dahi, Papad, Salad, 4 Pav, Chaas, Sweet', 'shop-misal-thali.jpg'],
    ['Nikhara Misal Thali', 220, 'Curry Rasa, Misal, Farsan, Aloo Sabji, Tarri, Dahi, Papad, Salad, 4 Pav, Chaas, Sweet', 'shop-nikhara-misal-thali.jpg'],
    ['Fry Misal Thali', 240, 'Curry Rasa, Misal, Farsan, Tarri, Papad, Salad, 4 Butter Pav, Chaas, Sweet', 'shop-fry-misal-thali.jpg'],
  ],
  combo: [
    ['Misal Pav Combo', 165, 'Misal Pav + Chaas + 1 Ltr Mineral Water'],
    ['Misal Pav & Fry Misal Pav Combo', 285, 'Misal Pav + Fry Misal Pav + 1 Chaas + 1 Ltr Mineral Water'],
    ['Vada Usal Pav Combo', 425, 'Vada Usal Pav + Misal Pav + Chole Puri + 4 Puri + 4 Pav + 1 Ltr Mineral Water'],
    ['Nikahara Misal Pav Combo', 330, 'Nikahara Misal Pav + Fry Misal Pav + 4 Pav + 1 Chaas'],
  ],
  vadapav: [
    ['Vada Pav', 25], ['Cheese Grill Vada Pav', 65], ['Mayonnaise Vada Pav', 35], ['Tandoori Vada Pav', 40],
    ['Loaded Cheese Grill Vada Pav', 75], ['Batata Vada (2 Pc)', 40],
  ],
  snacks: [
    ['Masala Papad', 70], ['Samosa Pav', 25], ['Samosa (2 Pc)', 40], ['Kanda Bhajiya', 100], ['Batata Bhajiya', 100],
    ['Mix Bhajiya', 140], ['Moongdal Bhajiya', 110], ['Bread Cutlet', 30], ['Sabudana Vada', 90], ['Sabudana Khichdi', 110],
    ['Kande Pohe', 80], ['Tari Pohe', 95], ['Upma', 80], ['Aloo Paratha with Curd (4 Pc)', 100], ['Thepla (2 Pc)', 40], ['Paneer Bhurji (2 Pav)', 170], ['Ban Maska', 35], ['Ban Maska Chai', 60],
  ],
  puri: [['Chole Puri', 120], ['Only Chole', 80], ['Puri 5 Pcs', 45], ['Puri Bhaji', 110], ['Only Potato Sabzi', 70], ['Aamras Puri (Seasonal)', null]],
  beverages: [
    ['Kulhad Tea', 25], ['Kulhad Coffee', 45], ['Chaas', 30], ['Mineral Water 1 Ltr', 30], ['Cold Drink', 20],
    ['Kokam Soda', 80], ['Kokam Sarbat', 60], ['Solkadhi', 60], ['Aamras Vati (Seasonal)', null], ['Aamras (500 gm) (Seasonal)', null],
  ],
  sandwich: [
    ['Sada Sandwich', 95], ['Veg Grill Sandwich', 135], ['Veg Cheese Grill Sandwich', 175], ['Masala Grill Sandwich', 160],
    ['Masala Cheese Grill Sandwich', 195], ['Loaded Sandwich', 214], ['Cheese Chilly Grill Sandwich', 185],
    ['Tandoori Mayo Cheese Grill Sandwich', 205],
  ],
  extras: [['Pav', 5], ['Butter Pav', 20], ['Farsan', 15], ['Papad', 15], ['Cheese', 35], ['Dahi', 25], ['Gulab Jamun', 30], ['Rassa Vati', 25]],
};

/** AC dining prices, from the owner's notebook (30 Dec 2026). Dishes with a fixed price only. */
export const AC_PRICE = {
  'Misal Pav': 125, 'Only Misal': 115, 'Dahi Misal Pav': 150, 'Vada Misal Pav': 145, 'Only Vada Misal': 140,
  'Cheese Misal Pav': 165, 'Fry Misal Pav': 155, 'Only Fry Misal': 145, 'Cheese Fry Misal Pav': 195,
  'Special Misal Pav (One Sweet and Dahi)': 165, 'Nikahara Misal Pav': 160, 'Sizzling Fry Misal Pav': 275,
  'Usal Pav': 120, 'Only Usal': 115, 'Vada Usal Pav': 145, 'Chulha Misal': 865,
  'Misal Thali': 205, 'Nikhara Misal Thali': 235, 'Fry Misal Thali': 255,
  'Misal Pav Combo': 180, 'Misal Pav & Fry Misal Pav Combo': 300, 'Vada Usal Pav Combo': 440, 'Nikahara Misal Pav Combo': 345,
  'Vada Pav': 30, 'Cheese Grill Vada Pav': 70, 'Mayonnaise Vada Pav': 40, 'Tandoori Vada Pav': 45,
  'Loaded Cheese Grill Vada Pav': 80, 'Batata Vada (2 Pc)': 45,
  'Masala Papad': 85, 'Samosa Pav': 40, 'Samosa (2 Pc)': 55, 'Kanda Bhajiya': 115, 'Batata Bhajiya': 115, 'Mix Bhajiya': 155,
  'Moongdal Bhajiya': 125, 'Bread Cutlet': 40, 'Sabudana Vada': 105, 'Sabudana Khichdi': 125, 'Kande Pohe': 95, 'Tari Pohe': 110,
  'Upma': 95, 'Aloo Paratha with Curd (4 Pc)': 125, 'Thepla (2 Pc)': 55, 'Paneer Bhurji (2 Pav)': 185,
  'Ban Maska': 45, 'Ban Maska Chai': 75,
  'Chole Puri': 135, 'Only Chole': 95, 'Puri 5 Pcs': 60, 'Puri Bhaji': 125, 'Only Potato Sabzi': 85,
  'Kulhad Tea': 30, 'Kulhad Coffee': 50, 'Chaas': 35, 'Mineral Water 1 Ltr': 35, 'Cold Drink': 25,
  'Kokam Soda': 85, 'Kokam Sarbat': 65, 'Solkadhi': 65,
  'Sada Sandwich': 110, 'Veg Grill Sandwich': 150, 'Veg Cheese Grill Sandwich': 190, 'Masala Grill Sandwich': 175,
  'Masala Cheese Grill Sandwich': 210, 'Loaded Sandwich': 229, 'Cheese Chilly Grill Sandwich': 200,
  'Tandoori Mayo Cheese Grill Sandwich': 220,
  'Pav': 10, 'Butter Pav': 25, 'Farsan': 20, 'Papad': 20, 'Cheese': 40, 'Dahi': 30, 'Gulab Jamun': 35, 'Rassa Vati': 30,
};

/** AC prices that were NOT on the notebook pages (or looked like a slip): the owner should check these. */
export const AC_TO_CHECK = new Set([
  'Only Vada Misal', 'Only Fry Misal', 'Chulha Misal', 'Misal Pav Combo',
  'Cheese Grill Vada Pav', 'Mayonnaise Vada Pav', 'Tandoori Vada Pav', 'Loaded Cheese Grill Vada Pav', 'Batata Vada (2 Pc)',
  'Thepla (2 Pc)', 'Cold Drink', 'Kokam Soda', 'Kokam Sarbat', 'Solkadhi',
  'Pav', 'Butter Pav', 'Farsan', 'Papad', 'Cheese', 'Dahi', 'Gulab Jamun', 'Rassa Vati',
]);

/** The same menu at AC prices. Stops the build if a priced dish has no AC price. */
export function acMenu() {
  const at = (n, p) => {
    if (p == null) return p;
    if (!(n in AC_PRICE)) throw new Error(`No AC price for "${n}"`);
    return AC_PRICE[n];
  };
  const out = {};
  for (const [key, v] of Object.entries(REGULAR)) {
    out[key] = key === 'chulha' ? { ...v, price: at(v.name, v.price) } : v.map(([n, p, ...rest]) => [n, at(n, p), ...rest]);
  }
  return out;
}

/**
 * There is one menu. These dishes can also be made Jain (no onion, garlic or root vegetables) at the same price,
 * and are printed with "(Jain available)". The same dishes the website offers on its Jain menu.
 */
export const JAIN_AVAILABLE = new Set([
  'Misal Pav', 'Only Misal', 'Dahi Misal Pav', 'Cheese Misal Pav', 'Fry Misal Pav', 'Only Fry Misal', 'Cheese Fry Misal Pav', 'Nikahara Misal Pav',
  'Usal Pav', 'Only Usal',
  'Misal Thali', 'Nikhara Misal Thali', 'Fry Misal Thali',
  'Misal Pav Combo', 'Misal Pav & Fry Misal Pav Combo', 'Nikahara Misal Pav Combo',
  'Moongdal Bhajiya', 'Sabudana Khichdi', 'Kande Pohe', 'Upma',
  'Chole Puri', 'Puri 5 Pcs', 'Vada Pav',
  'Sada Sandwich', 'Veg Grill Sandwich', 'Veg Cheese Grill Sandwich', 'Cheese Chilly Grill Sandwich',
]);

export const SPICE = 'Spicy or less spicy, made on request';

/** A dish name as printed: the note in brackets a little smaller, then "(Jain available)" where it applies. */
export const label = (name) =>
  name.replace(/&/g, '&amp;').replace(/\(([^)]*)\)/, '<span class="nb">($1)</span>') + (JAIN_AVAILABLE.has(name) ? ' <span class="jn">(Jain available)</span>' : '');
