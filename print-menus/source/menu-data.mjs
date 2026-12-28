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
    ['Misal Pav', 110], ['Only Misal', 105], ['Dahi Misal Pav', 130], ['Vada Misal Pav', 130], ['Only Vada Misal', 125],
    ['Cheese Misal Pav', 150], ['Fry Misal Pav', 140], ['Only Fry Misal', 130], ['Cheese Fry Misal Pav', 180],
    ['Special Misal Pav (One Sweet and Dahi)', 150], ['Nikahara Misal Pav', 145], ['Sizzling Fry Misal Pav', 260],
  ],
  usal: [['Usal Pav', 105], ['Only Usal', 100], ['Vada Usal Pav', 120]],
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
    ['Masala Papad', 70], ['Samosa Pav', 30], ['Samosa (2 Pc)', 50], ['Kanda Bhajiya', 100], ['Batata Bhajiya', 100],
    ['Mix Bhajiya', 140], ['Moongdal Bhajiya', 110], ['Bread Cutlet', 30], ['Sabudana Vada', 90], ['Sabudana Khichdi', 110],
    ['Kande Pohe', 80], ['Tari Pohe', 95], ['Upma', 80], ['Aloo Paratha with Curd (4 Pc)', 100], ['Thepla (1 Pc)', 20], ['Paneer Bhurji (2 Pav)', 170],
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
