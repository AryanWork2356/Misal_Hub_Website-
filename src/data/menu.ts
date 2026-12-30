export type Item = {
  id: string;
  name: string;
  /** regular price (INR); null = seasonal / ask in store */
  p: number | null;
  /** present if the dish can be made Jain (it costs the same as p); absent = no Jain version */
  j?: number | null;
  /** note shown on the Jain menu instead of `note` */
  jn?: string;
  note?: string;
  /** file in /public/images/menu (without .jpg) */
  img?: string;
  /** full address of a photo uploaded on the CRM's Menu screen (jsrc: the Jain version) */
  src?: string;
  jsrc?: string;
};
export type Category = { id: string; name: string; blurb: string; items: Item[] };
/* ============================================================
   MISAL HUB — MENU DATA  (source: "Misal hub new menu (6).pdf")
   Edit prices / items here; the Menu page and Home page read this.

   item fields
     id     unique key
     name   display name
     p      regular price (INR)  — null = seasonal / ask in store (not orderable)
     j      present if the dish can be made Jain (same price as p) — omit if it cannot
     jn     Jain note (replaces `note` in Jain mode)
     note   short description / what is included
     img    file in public/images/menu/ (without .jpg). If the file is missing the card
            falls back to a plain tile, so you can add photos at any time.
            Each also needs a small square copy: images/menu/thumb/<name>.jpg, or for
            'shop/...' (the shop's own photos) images/menu/shop/thumb/<name>.jpg.
   ============================================================ */

export const MENU: Category[] = [
  { id: 'misal', name: 'Misal Pav', blurb: 'The heart of Misal Hub.', items: [
    { id: 'misal-pav',        name: 'Misal Pav',            p: 110,  j: 110, img: 'shop/misal-pav',  note: 'Classic misal with farsan, onion and pav.' },
    { id: 'only-misal', img: 'shop/only-misal',       name: 'Only Misal',           p: 100,  j: 100, note: 'Misal bowl without pav.' },
    { id: 'dahi-misal-pav', img: 'shop/dahi-misal-pav',   name: 'Dahi Misal Pav',       p: 130, j: 130, note: 'Misal topped with cooling dahi.' },
    { id: 'vada-misal-pav',   name: 'Vada Misal Pav',       p: 130, img: 'shop/vada-misal-pav', note: 'Crispy batata vada dunked in misal.' },
    { id: 'only-vada-misal', img: 'shop/only-vada-misal',  name: 'Only Vada Misal',      p: 125, note: 'Vada misal without pav.' },
    { id: 'cheese-misal-pav', img: 'shop/cheese-misal-pav', name: 'Cheese Misal Pav',     p: 150, j: 150, note: 'Loaded with melted cheese.' },
    { id: 'fry-misal-pav',    name: 'Fry Misal Pav',        p: 140, j: 140, img: 'shop/fry-misal-pav', note: 'Tawa-fried misal, extra crispy.' },
    { id: 'only-fry-misal', img: 'shop/only-fry-misal',   name: 'Only Fry Misal',       p: 130, j: 130, note: 'Fry misal without pav.' },
    { id: 'cheese-fry-misal', img: 'shop/cheese-fry-misal', name: 'Cheese Fry Misal Pav', p: 180, j: 180, note: 'Fry misal with melted cheese.' },
    { id: 'special-misal-pav', name: 'Special Misal Pav (One Sweet and Dahi)', p: 150, img: 'shop/special-misal-pav', note: 'Our special misal with pav.' },
    { id: 'nikahara-misal-pav', name: 'Nikahara Misal Pav', p: 145, j: 145, img: 'shop/nikahara-misal-pav', note: 'Drier, intense style served in a clay pot.' },
    { id: 'sizzling-fry-misal', name: 'Sizzling Fry Misal Pav', p: 260, note: 'Served sizzling hot on a tawa plate.' }
  ]},
  { id: 'usal', name: 'Usal Pav', blurb: 'Sprouted matki usal, the comfort classic.', items: [
    { id: 'usal-pav', img: 'usal-pav',      name: 'Usal Pav',      p: 105,  j: 105, note: 'Matki usal with buttered pav.' },
    { id: 'only-usal', img: 'shop/only-usal',     name: 'Only Usal',     p: 100,  j: 100, note: 'Usal bowl without pav.' },
    { id: 'vada-usal-pav', img: 'shop/vada-usal-pav', name: 'Vada Usal Pav', p: 130, note: 'Usal with crispy batata vada and pav.' }
  ]},
  { id: 'chulha', name: 'Chulha Misal', blurb: 'A feast for the whole table.', items: [
    { id: 'chulha-misal', name: 'Chulha Misal (Group of 4)', p: 850,
      note: '4 Misal, 15 Pav, 4 Batata Vada, 1 plate Mix Bhajiya, 4 Gulab Jamun, 2 Dahi, 2 Chaas, 2 Kokum Sarbat.' }
  ]},
  { id: 'thali', name: 'Thali', blurb: 'The complete Misal Hub spread.', items: [
    { id: 'misal-thali', name: 'Misal Thali', p: 190, j: 190, img: 'shop/misal-thali',
      note: 'Curry Rasa, Misal, Farsan, Aloo Sabji, Tarri, Dahi, Papad, Salad, 4 Pav, Chaas, Sweet.',
      jn:   'Curry Rasa, Misal, Farsan, Moongdal Bhajiya, Tarri, Dahi, Papad, Salad, 4 Pav, Chaas, Sweet.' },
    { id: 'nikhara-misal-thali', name: 'Nikhara Misal Thali', p: 220, j: 220, img: 'shop/nikhara-misal-thali',
      note: 'Curry Rasa, Misal, Farsan, Aloo Sabji, Tarri, Dahi, Papad, Salad, 4 Pav, Chaas, Sweet.',
      jn:   'Curry Rasa, Misal, Farsan, Moongdal Bhajiya, Tarri, Dahi, Papad, Achar, Salad, 4 Pav, Chaas, Sweet.' },
    { id: 'fry-misal-thali', img: 'shop/fry-misal-thali', name: 'Fry Misal Thali', p: 240, j: 240,
      note: 'Curry Rasa, Misal, Farsan, Tarri, Papad, Salad, 4 Butter Pav, Chaas, Sweet.' }
  ]},
  { id: 'combo', name: 'Combos', blurb: 'More food, better value.', items: [
    { id: 'misal-pav-combo', name: 'Misal Pav Combo', p: 165, j: 165, note: 'Misal Pav + Chaas + 1 Ltr Mineral Water.' },
    { id: 'misal-fry-combo', name: 'Misal Pav & Fry Misal Pav Combo', p: 285, j: 285, note: 'Misal Pav + Fry Misal Pav + 1 Chaas + 1 Ltr Mineral Water.' },
    { id: 'vada-usal-combo', name: 'Vada Usal Pav Combo', p: 425, note: 'Vada Usal Pav + Misal Pav + Chole Puri + 4 Puri + 4 Pav + 1 Ltr Mineral Water.' },
    { id: 'nikahara-combo',  name: 'Nikahara Misal Pav Combo', p: 330, j: 330, note: 'Nikahara Misal Pav + Fry Misal Pav + 4 Pav + 1 Chaas.' }
  ]},
  { id: 'snacks', name: 'Snacks', blurb: 'Quick bites, any hour.', items: [
    { id: 'masala-papad', img: 'masala-papad',   name: 'Masala Papad',   p: 70 },
    { id: 'samosa-pav', img: 'samosa-pav',     name: 'Samosa Pav',     p: 25 },
    { id: 'samosa-2', img: 'samosa-2',       name: 'Samosa (2 Pc)',  p: 40 },
    { id: 'kanda-bhajiya', img: 'kanda-bhajiya',  name: 'Kanda Bhajiya',  p: 100 },
    { id: 'batata-bhajiya', img: 'batata-bhajiya', name: 'Batata Bhajiya', p: 100 },
    { id: 'mix-bhajiya', img: 'mix-bhajiya',    name: 'Mix Bhajiya',    p: 140 },
    { id: 'moongdal-bhajiya', img: 'shop/moongdal-bhajiya', name: 'Moongdal Bhajiya', p: 110, j: 110 },
    { id: 'bread-cutlet', img: 'bread-cutlet',   name: 'Bread Cutlet',   p: 30 },
    { id: 'sabudana-vada',  name: 'Sabudana Vada',  p: 90, img: 'sabudana-vada' },
    { id: 'sabudana-khichdi', img: 'sabudana-khichdi', name: 'Sabudana Khichdi', p: 110, j: 110 },
    { id: 'kande-pohe', img: 'kande-pohe',     name: 'Kande Pohe',     p: 80, j: 80, jn: 'Poha (Jain).' },
    { id: 'upma', img: 'upma',           name: 'Upma',           p: 80, j: 80 },
    { id: 'tari-pohe', name: 'Tari Pohe', p: 95 },
    { id: 'aloo-paratha', img: 'aloo-paratha',   name: 'Aloo Paratha with Curd (4 Pc)', p: 100 },
    { id: 'thepla', name: 'Thepla (2 Pc)', p: 40 },
    { id: 'ban-maska', name: 'Ban Maska', p: 35 },
    { id: 'paneer-bhurji', img: 'paneer-bhurji',  name: 'Paneer Bhurji (2 Pav)', p: 170 }
  ]},
  { id: 'vadapav', name: 'Vada Pav', blurb: "Mumbai's street classic.", items: [
    { id: 'vada-pav', img: 'shop/vada-pav',        name: 'Vada Pav',        p: 25 },
    { id: 'cheese-grill-vp', img: 'cheese-grill-vp', name: 'Cheese Grill Vada Pav', p: 65 },
    { id: 'mayo-vada-pav', img: 'mayo-vada-pav',   name: 'Mayonnaise Vada Pav', p: 35 },
    { id: 'tandoori-vada-pav', img: 'tandoori-vada-pav', name: 'Tandoori Vada Pav', p: 40 },
    { id: 'loaded-cheese-vp', img: 'loaded-cheese-vp', name: 'Loaded Cheese Grill Vada Pav', p: 75 },
    { id: 'batata-vada-1', name: 'Batata Vada (1 Pc)', p: 20 },
    { id: 'batata-vada-2', img: 'batata-vada-2',   name: 'Batata Vada (2 Pc)', p: 40 }
  ]},
  { id: 'puri', name: 'Chole Puri / Puri Bhaji', blurb: 'Traditional favourites.', items: [
    { id: 'chole-puri', img: 'chole-puri', name: 'Chole Puri',   p: 120, j: 120 },
    { id: 'puri-5', img: 'puri-5',     name: 'Puri (5 Pcs)', p: 45,  j: 45 },
    { id: 'puri-bhaji', img: 'puri-bhaji', name: 'Puri Bhaji',   p: 110 },
    { id: 'only-chole', name: 'Only Chole', p: 80 },
    { id: 'only-bhaji', name: 'Only Potato Sabzi', p: 70 },
    { id: 'aamras-puri', name: 'Aamras Puri', p: null, j: null, note: 'Seasonal — ask in store.' }
  ]},
  { id: 'sandwich', name: 'Sandwich', blurb: 'Grilled, pressed, loaded.', items: [
    { id: 'sada-sandwich', img: 'sada-sandwich',     name: 'Sada Sandwich',            p: 95,  j: 95 },
    { id: 'veg-grill', name: 'Veg Grill Sandwich',       p: 135, j: 135 },
    { id: 'veg-cheese-grill', img: 'veg-cheese-grill',  name: 'Veg Cheese Grill Sandwich', p: 175, j: 175 },
    { id: 'masala-grill', img: 'masala-grill',      name: 'Masala Grill Sandwich',    p: 160 },
    { id: 'masala-cheese-grill', img: 'masala-cheese-grill', name: 'Masala Cheese Grill Sandwich', p: 195 },
    { id: 'loaded-sandwich', img: 'loaded-sandwich',   name: 'Loaded Sandwich',          p: 214 },
    { id: 'cheese-chilly-grill', img: 'cheese-chilly-grill', name: 'Cheese Chilly Grill Sandwich', p: 185, j: 185 },
    { id: 'tandoori-mayo-grill', name: 'Tandoori Mayo Cheese Grill Sandwich', p: 205 }
  ]},
  { id: 'beverages', name: 'Beverages', blurb: 'The perfect companions.', items: [
    { id: 'kulhad-tea', img: 'kulhad-tea',    name: 'Kulhad Tea',            p: 25 },
    { id: 'kulhad-coffee', img: 'kulhad-coffee', name: 'Kulhad Coffee', p: 45 },
    { id: 'ban-maska-chai', name: 'Ban Maska Chai', p: 60 },
    { id: 'chaas', img: 'chaas',         name: 'Chaas',                 p: 30 },
    { id: 'water', img: 'water',         name: 'Mineral Water 1 Ltr',   p: 30 },
    { id: 'cold-drink', img: 'cold-drink',    name: 'Cold Drink',            p: 20 },
    { id: 'kokam-soda', img: 'kokam-soda',    name: 'Kokam Soda',            p: 80 },
    { id: 'kokam-sarbat', img: 'kokam-sarbat',  name: 'Kokam Sarbat',          p: 60 },
    { id: 'solkadhi', img: 'solkadhi',      name: 'Solkadhi',              p: 60 },
    { id: 'aamras-vati',   name: 'Aamras Vati',           p: null, note: 'Seasonal — ask in store.' },
    { id: 'aamras-500',    name: 'Aamras (500 gm)',       p: null, note: 'Seasonal — ask in store.' }
  ]},
  { id: 'extras', name: 'Extras', blurb: 'Add what you love.', items: [
    { id: 'x-pav',        name: 'Pav',          p: 7 },
    { id: 'x-butter-pav', name: 'Butter Pav',   p: 20 },
    { id: 'x-farsan', img: 'x-farsan',     name: 'Farsan',       p: 15 },
    { id: 'x-papad', img: 'x-papad',      name: 'Papad',        p: 15 },
    { id: 'x-cheese', img: 'x-cheese',     name: 'Cheese',       p: 35 },
    { id: 'x-dahi', img: 'x-dahi',       name: 'Dahi',         p: 25 },
    { id: 'x-gulab-jamun', img: 'x-gulab-jamun', name: 'Gulab Jamun', p: 30 },
    { id: 'x-rassa-vati', name: 'Rassa Vati',   p: 25 }
  ]}
];

/* Best sellers shown on the Home page (ids from above) */
export const BESTSELLERS: string[] = ['misal-pav', 'fry-misal-pav', 'nikahara-misal-pav', 'vada-misal-pav', 'misal-thali', 'nikhara-misal-thali'];

