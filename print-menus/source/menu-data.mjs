/**
 * Content of the two PRINTED menus. Typed from the owner's source files, and nothing else:
 *   regular: "SHOP TIMING  8am To 8pm.pdf"          (9 pages)
 *   jain:    "SHOP TIMING  8am To 8pm (1) (1).pdf"  (4 pages)
 * The two lists are separate on purpose: never copy a price from one into the other.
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
    ['Misal Pav', 90], ['Only Misal', 85], ['Dahi Misal Pav', 110], ['Vada Misal Pav', 110], ['Only Vada Misal', 105],
    ['Cheese Misal Pav', 130], ['Fry Misal Pav', 120], ['Only Fry Misal', 110], ['Cheese Fry Misal Pav', 160],
    ['Nikahara Misal Pav', 125], ['Sizzling Fry Misal Pav', 240],
  ],
  usal: [['Usal Pav', 85], ['Only Usal', 80], ['Vada Usal Pav', 100]],
  chulha: {
    name: 'Chulha Misal', price: 850, group: 'For group of 4',
    includes: ['4 Misal', '15 Pav', '4 Batata Vada', '1 plate Mix Bhajiya', '4 Gulab Jamun', '2 Dahi', '2 Chaas', '2 Kokum Sarbat'],
  },
  thali: [
    ['Misal Thali', 170, 'Curry Rasa, Misal, Farsan, Aloo Sabji, Tarri, Dahi, Papad, Salad, 4 Pav, Chaas, Sweet', 'shop-misal-thali.jpg'],
    ['Nikhara Misal Thali', 200, 'Curry Rasa, Misal, Farsan, Aloo Sabji, Tarri, Dahi, Papad, Salad, 4 Pav, Chaas, Sweet', 'shop-nikhara-misal-thali.jpg'],
    ['Fry Misal Thali', 220, 'Curry Rasa, Misal, Farsan, Tarri, Papad, Salad, 4 Butter Pav, Chaas, Sweet', 'shop-fry-misal-thali.jpg'],
  ],
  combo: [
    ['Misal Pav Combo', 145, 'Misal Pav + Chaas + 1 Ltr Mineral Water'],
    ['Misal Pav & Fry Misal Pav Combo', 265, 'Misal Pav + Fry Misal Pav + 1 Chaas + 1 Ltr Mineral Water'],
    ['Vada Usal Pav Combo', 385, 'Vada Usal Pav + Misal Pav + Chole Puri + 4 Puri + 4 Pav + 1 Ltr Mineral Water'],
    ['Nikahara Misal Pav Combo', 290, 'Nikahara Misal Pav + Fry Misal Pav + 4 Pav + 1 Chaas'],
  ],
  vadapav: [
    ['Vada Pav', 25], ['Cheese Grill Vada Pav', 65], ['Mayonnaise Vada Pav', 35], ['Tandoori Vada Pav', 40],
    ['Loaded Cheese Grill Vada Pav', 75], ['Batata Vada (2 Pc)', 40],
  ],
  snacks: [
    ['Masala Papad', 70], ['Samosa Pav', 25], ['Samosa (2 Pc)', 40], ['Kanda Bhajiya', 100], ['Batata Bhajiya', 100],
    ['Mix Bhajiya', 140], ['Moongdal Bhajiya', 110], ['Bread Cutlet', 30], ['Sabudana Vada', 90], ['Sabudana Khichdi', 110],
    ['Kande Pohe', 80], ['Tari Pohe', 95], ['Upma', 80], ['Aloo Paratha with Curd (4 Pc)', 100], ['Paneer Bhurji (2 Pav)', 170],
  ],
  puri: [['Chole Puri', 120], ['Only Chole', 80], ['Puri 5 Pcs', 45], ['Puri Bhaji', 110], ['Only Bhaji', 70], ['Aamras Puri (Seasonal)', null]],
  beverages: [
    ['Kulhad Tea', 25], ['Kulhad Nescafe Coffee', 45], ['Chaas', 30], ['Mineral Water 1 Ltr', 30], ['Cold Drink', 20],
    ['Kokam Soda', 80], ['Kokam Sarbat', 60], ['Solkadhi', 60], ['Aamras Vati (Seasonal)', null], ['Aamras (500 gm) (Seasonal)', null],
  ],
  sandwich: [
    ['Sada Sandwich', 80], ['Veg Grill Sandwich', 120], ['Veg Cheese Grill Sandwich', 160], ['Masala Grill Sandwich', 145],
    ['Masala Cheese Grill Sandwich', 180], ['Loaded Sandwich', 199], ['Cheese Chilly Grill Sandwich', 170],
    ['Tandoori Mayo Cheese Grill Sandwich', 190],
  ],
  extras: [['Pav', 5], ['Butter Pav', 20], ['Farsan', 15], ['Papad', 15], ['Cheese', 35], ['Dahi', 25], ['Gulab Jamun', 30], ['Rassa Vati', 25]],
};

export const JAIN = {
  misal: [
    ['Misal Pav', 115], ['Only Misal', 110], ['Dahi Misal Pav', 130], ['Cheese Misal Pav', 165], ['Fry Misal Pav', 155],
    ['Only Fry Misal', 150], ['Cheese Fry Misal Pav', 195], ['Nikahara Misal Pav', 150],
  ],
  usal: [['Usal Pav', 110], ['Only Usal', 105]],
  snacks: [
    ['Sabudana Khichdi', 110], ['Poha', 90], ['Upma', 90], ['Moong Dal Bhaji', 110], ['Chole Puri', 130], ['Puri 5 Pcs', 45],
    ['Aamras Puri (Seasonal)', null],
  ],
  sandwich: [['Sada Sandwich', 80], ['Veg Grill Sandwich', 130], ['Veg Cheese Grill Sandwich', 170], ['Cheese Chilly Grill Sandwich', 190]],
  /** Not printed in the source PDF; it is the line already shown on the website's Jain menu. Owner to confirm. */
  note: 'Prepared without onion, garlic or root vegetables.',
};
