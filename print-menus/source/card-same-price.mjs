/**
 * Four visiting-card designs (54 x 90 mm upright, two sides): "same price as dine-in".
 * No other delivery app is named and no price is printed, so nothing goes out of date.
 *   PUPPETEER_DIR=<folder with puppeteer-core> node print-menus/source/card-same-price.mjs
 * Writes, in print-menus/card-designs-same-price/:
 *   Choose-a-card.pdf                  all four together, then each one large
 *   Card-<1..4>-...-print-shop.pdf     60 x 96 mm, 3 mm bleed
 *   Card-<1..4>-...-A4-9-per-sheet.pdf for your own printer
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const puppeteer = createRequire(path.join(process.env.PUPPETEER_DIR || path.resolve(here, '../..'), 'package.json'))('puppeteer-core');
const BROWSER = process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const OUT = path.resolve(here, '../card-designs-same-price');

const face = (family, file, weight, style = 'normal') => `@font-face{font-family:'${family}';font-weight:${weight};font-style:${style};src:url(fonts/${file}.woff2) format('woff2')}`;
const two = (family, stem, weights) => weights.flatMap((w) => [face(family, `${stem}-latin-${w}-normal`, w), face(family + 'X', `${stem}-latin-ext-${w}-normal`, w)]);
const FONTS = [
  ...two('Anton', 'anton', [400]), ...two('Lilita', 'lilita-one', [400]), ...two('Baloo', 'baloo-2', [600, 800]),
  ...[600, 800].map((w) => face('BalooM', `baloo-2-devanagari-${w}-normal`, w)),
  face('Playfair', 'playfair-display-latin-800-normal', 800), face('Playfair', 'playfair-display-latin-800-italic', 800, 'italic'),
].join('');

/* The words that must be the same on every design. */
const QR = 'assets/qr-card.png'; // opens misalhub.com/offer
const SITE = 'misalhub.com';
const TEL = '90041 67448 · Mira Road &amp; Bhayandar';
const OFFER = '<b>10% OFF</b> your first order';
const CODE = 'Code <em>MISAL10</em>';
const CHARGE = 'Delivery charged by distance · Free above ₹500';
const MR = `<span lang="hi">दुकानातला भाव, आता घरी!</span>`; // the shop's price, now at home

/* ───────── 1: the plate, edge to edge ───────── */
const P1 = {
  name: '1-Full-Plate', title: 'Card 1 · Full Plate',
  front: `<section class="card one">
  <img class="photo" src="assets/shop-fry-misal-thali.jpg">
  <div class="shade"></div>
  <div class="brand"><img src="assets/logo.png"></div>
  <div class="words">
    <p class="kicker">NOW WE DELIVER</p>
    <h1>SAME PRICE<br>AS DINE-IN</h1>
    <p class="mr">${MR}</p>
    <p class="foot">Flip &amp; scan to order ➜</p>
  </div>
</section>`,
  back: `<section class="card one back">
  <div class="col">
    <h2>Eat here or<br>at home.</h2>
    <p class="big">ONE PRICE.</p>
    <div class="qr"><img src="${QR}"></div>
    <p class="scan">SCAN TO ORDER</p>
    <div class="pill"><span>${OFFER}</span><span>${CODE}</span></div>
    <p class="site">${SITE}</p>
    <p class="charge">${CHARGE}</p>
    <p class="tel">${TEL}</p>
  </div>
</section>`,
  css: `
.one{background:#150602;color:#fff}
.one .photo{left:-9mm;top:0;width:78mm;height:66mm;object-fit:cover;object-position:46% 58%;filter:saturate(1.2) contrast(1.06) brightness(1.04)}
.one .shade{left:0;right:0;top:0;bottom:0;background:linear-gradient(180deg,rgba(21,6,2,.55) 0,rgba(21,6,2,0) 17mm,rgba(21,6,2,0) 44mm,#150602 63mm)}
.one .brand{left:17mm;top:6.4mm;width:26mm;padding:1.1mm 1.8mm;border-radius:2.4mm;background:rgba(0,0,0,.82)}
.one .brand img{display:block;width:100%}
.one .words{left:5mm;right:5mm;bottom:6.4mm}
.one .kicker{display:inline-block;background:#D7190F;border-radius:1mm;padding:.2mm 2.4mm;font-size:6.2pt;font-weight:800;letter-spacing:.2em;line-height:1.7}
.one h1{font-family:'Anton','AntonX';font-weight:400;font-size:25pt;line-height:1.12;color:#FFC21A;margin-top:1.2mm;text-shadow:0 .7mm 1.4mm rgba(0,0,0,.6)}
.one .mr{font-family:'BalooM','Baloo';font-weight:800;font-size:9pt;margin-top:.6mm}
.one .foot{font-size:5.8pt;font-weight:600;color:#e9cfb0;margin-top:1.4mm}
.one.back{background:#FFC21A;color:#210a02}
.one .col{left:5mm;right:5mm;top:6.4mm;bottom:5.4mm;display:flex;flex-direction:column;align-items:center}
.one h2{font-family:'Playfair';font-style:italic;font-weight:800;font-size:15pt;line-height:1.08}
.one .big{font-family:'Anton','AntonX';font-size:23pt;line-height:1.2;color:#B3160F}
.one .qr{width:29mm;height:29mm;margin-top:1mm;padding:1.6mm;border-radius:3mm;background:#fff;box-shadow:0 1.1mm 0 #B3160F}
.one .qr img{display:block;width:100%;height:100%}
.one .scan{font-size:6pt;font-weight:800;letter-spacing:.3em;text-indent:.3em;margin-top:2mm}
.one .pill{align-self:stretch;margin-top:1.2mm;border-radius:2mm;background:#210a02;color:#fff;font-size:6.4pt;line-height:1.35;padding:1mm 0;display:flex;flex-direction:column}
.one .pill b{font-family:'Anton','AntonX';font-weight:400;font-size:9.5pt;color:#FFC21A}
.one .pill em{font-style:normal;font-weight:800;color:#FFC21A;letter-spacing:.08em}
.one .site{font-family:'Lilita','LilitaX';font-size:11pt;margin-top:auto;line-height:1.2}
.one .charge{font-size:4.9pt;font-weight:600;line-height:1.4}
.one .tel{font-size:4.9pt;font-weight:800;line-height:1.4}
`,
};

/* ───────── 2: Paithani, peacock green and gold ───────── */
const P2 = {
  name: '2-Paithani', title: 'Card 2 · Paithani (festive Maharashtrian)',
  front: `<section class="card two">
  <div class="zari top"></div><div class="zari bot"></div>
  <div class="col">
    <img class="logo" src="assets/logo.png">
    <p class="mr big" lang="hi">दुकानातला भाव,<br>आता घरी!</p>
    <div class="plate"><img src="assets/shop-special-misal-pav.jpg"></div>
    <p class="en">The dine-in price,</p>
    <p class="en2">delivered home</p>
  </div>
</section>`,
  back: `<section class="card two">
  <div class="zari top"></div><div class="zari bot"></div>
  <div class="col">
    <p class="mr mid" lang="hi">आमंत्रण</p>
    <p class="invite">You are invited to order<br>straight from our kitchen</p>
    <div class="qr"><img src="${QR}"></div>
    <p class="scan">SCAN TO ORDER</p>
    <p class="same">Same menu price as dine-in</p>
    <p class="offer">${OFFER}<br>${CODE}</p>
    <p class="site">${SITE}</p>
    <p class="charge">${CHARGE}</p>
    <p class="tel">${TEL}</p>
  </div>
</section>`,
  css: `
.two{background:radial-gradient(circle at 50% 40%,#0E6B5C,#06342D 75%);color:#FBEFCB}
.two .zari{left:0;right:0;height:8mm;background:
  linear-gradient(135deg,#E9B949 25%,transparent 25%) 0 0/3mm 3mm,
  linear-gradient(225deg,#E9B949 25%,transparent 25%) 0 0/3mm 3mm,#8E1452}
.two .zari.top{top:0;border-bottom:.7mm solid #E9B949;box-shadow:0 1mm 0 #06342D,0 1.5mm 0 #E9B949}
.two .zari.bot{bottom:0;transform:scaleY(-1);border-bottom:.7mm solid #E9B949;box-shadow:0 1mm 0 #06342D,0 1.5mm 0 #E9B949}
.two .col{left:5mm;right:5mm;top:11mm;bottom:11mm;display:flex;flex-direction:column;align-items:center;justify-content:space-between}
.two .logo{width:23mm}
.two .big{font-family:'BalooM','Baloo';font-weight:800;font-size:15.5pt;line-height:1.22;color:#FFD66B}
.two .plate{width:34mm;height:34mm;border-radius:50%;overflow:hidden;border:1mm solid #E9B949;box-shadow:0 0 0 .8mm #8E1452,0 0 0 1.4mm #E9B949,0 2mm 3mm rgba(0,0,0,.45)}
.two .plate img{width:100%;height:100%;object-fit:cover;object-position:50% 60%;transform:scale(1.1);filter:saturate(1.2) brightness(1.05)}
.two .en{font-family:'Playfair';font-style:italic;font-weight:800;font-size:11pt;line-height:1;margin-bottom:-2mm}
.two .en2{font-family:'Anton','AntonX';font-size:15pt;letter-spacing:.04em;text-transform:uppercase;line-height:1.1}
.two .mid{font-family:'BalooM','Baloo';font-weight:800;font-size:15pt;line-height:1.1;color:#FFD66B}
.two .invite{font-size:6.4pt;font-weight:600;line-height:1.35}
.two .qr{width:28mm;height:28mm;padding:1.5mm;border-radius:2mm;background:#FFFDF4;box-shadow:0 0 0 .7mm #E9B949}
.two .qr img{display:block;width:100%;height:100%}
.two .scan{font-size:5.8pt;font-weight:800;letter-spacing:.3em;text-indent:.3em;color:#FFD66B}
.two .same{align-self:stretch;background:#E9B949;color:#3d0722;border-radius:1.4mm;font-size:6.8pt;font-weight:800;line-height:1.3;padding:.7mm 0}
.two .offer{font-size:6pt;font-weight:600;line-height:1.35}
.two .offer b{color:#FFD66B;font-weight:800}
.two .offer em{font-style:normal;font-weight:800;color:#FFD66B;letter-spacing:.08em}
.two .site{font-family:'Playfair';font-weight:800;font-size:10pt;line-height:1.1}
.two .charge,.two .tel{font-size:4.7pt;font-weight:600;line-height:1.25;margin-top:-.8mm}
`,
};

/* ───────── 3: red and cream poster: dine-in = home ───────── */
const ICON = {
  shop: `<svg viewBox="0 0 40 36"><path d="M4 14L8 3h24l4 11" fill="#FFF3DC"/><path d="M4 14h32v2a4 4 0 0 1-8 0 4 4 0 0 1-8 0 4 4 0 0 1-8 0 4 4 0 0 1-8 0z" fill="#FFC21A"/><path d="M7 21v13h26V21" fill="none" stroke="#FFF3DC" stroke-width="2.6"/><path d="M17 34v-9h7v9" fill="#FFF3DC"/></svg>`,
  home: `<svg viewBox="0 0 40 36"><path d="M3 17L20 3l17 14" fill="none" stroke="#FFC21A" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 17v17h24V17" fill="none" stroke="#FFF3DC" stroke-width="2.6"/><path d="M16 34V24h8v10" fill="#FFF3DC"/></svg>`,
};
const P3 = {
  name: '3-Same-Same', title: 'Card 3 · Dine-in = Home (bold poster)',
  front: `<section class="card three">
  <div class="col">
    <img class="logo" src="assets/logo.png">
    <div class="eq">
      <figure>${ICON.shop}<figcaption>AT OUR<br>SHOP</figcaption></figure>
      <b>=</b>
      <figure>${ICON.home}<figcaption>AT YOUR<br>HOME</figcaption></figure>
    </div>
    <h1>SAME<br>PRICE.</h1>
  </div>
  <div class="band"><img src="assets/shop-misal-pav.jpg"></div>
  <p class="tag">Our own delivery</p>
</section>`,
  back: `<section class="card three back">
  <div class="col">
    <h2>ORDER<br>DIRECT</h2>
    <p class="mr">${MR}</p>
    <div class="qr"><img src="${QR}"></div>
    <p class="site">${SITE}</p>
    <ul><li>Same menu price as dine-in</li><li>${OFFER}</li><li>${CODE}</li></ul>
    <p class="charge">${CHARGE}</p>
    <p class="tel">${TEL}</p>
  </div>
</section>`,
  css: `
.three{background:#C8160D;color:#FFF3DC}
.three .col{left:5mm;right:5mm;top:6.4mm;display:flex;flex-direction:column;align-items:center}
.three .logo{width:28mm;padding:1.1mm 1.8mm;border-radius:2.4mm;background:#1b0402}
.three .eq{align-self:stretch;display:flex;align-items:center;justify-content:center;gap:2.2mm;margin-top:3.4mm}
.three figure{width:18mm}
.three figure svg{width:14mm;height:12.6mm;display:block;margin:0 auto}
.three figcaption{font-size:6.4pt;font-weight:800;line-height:1.2;margin-top:1mm}
.three .eq b{font-family:'Anton','AntonX';font-weight:400;font-size:30pt;line-height:1;color:#FFC21A;margin-top:-5mm}
.three h1{font-family:'Anton','AntonX';font-weight:400;font-size:32pt;line-height:1.04;margin-top:1mm;color:#FFC21A;text-shadow:0 1mm 0 #6d0803}
.three .band{left:0;right:0;top:71.5mm;bottom:0;overflow:hidden;border-top:1mm solid #FFC21A}
.three .band img{width:100%;height:100%;object-fit:cover;object-position:50% 66%;filter:saturate(1.2) brightness(1.05)}
.three .tag{left:12mm;right:12mm;top:69.2mm;background:#1b0402;border-radius:5mm;font-size:6.6pt;font-weight:800;line-height:1.3;padding:.7mm 0;border:.5mm solid #FFC21A}
.three.back{background:#FFF3DC;color:#2a0a04}
.three.back .col{bottom:5.4mm}
.three h2{font-family:'Anton','AntonX';font-weight:400;font-size:22pt;line-height:1.1;color:#C8160D}
.three .mr{font-family:'BalooM','Baloo';font-weight:800;font-size:8.6pt;margin-top:.6mm}
.three .qr{width:31mm;height:31mm;margin-top:1.4mm;padding:1.4mm;background:#fff;border:1mm solid #C8160D;border-radius:2.6mm}
.three .qr img{display:block;width:100%;height:100%}
.three .site{font-family:'Lilita','LilitaX';font-size:11pt;line-height:1.2;margin-top:1.2mm;color:#C8160D}
.three ul{align-self:stretch;margin-top:1.2mm}
.three li{font-size:6.3pt;font-weight:600;line-height:1.5;border-top:.25mm solid rgba(200,22,13,.3)}
.three li b{font-weight:800;color:#C8160D}
.three li em{font-style:normal;font-weight:800;color:#C8160D;letter-spacing:.08em}
.three .charge{font-size:4.9pt;font-weight:600;margin-top:auto;line-height:1.4}
.three .tel{font-size:4.9pt;font-weight:800;line-height:1.4}
`,
};

/* ───────── 4: the parcel from our kitchen ───────── */
const P4 = {
  name: '4-Parcel', title: 'Card 4 · Parcel from our kitchen (kraft paper)',
  front: `<section class="card four">
  <div class="tape"></div>
  <div class="col">
    <div class="brand"><img src="assets/logo.png"></div>
    <h1>Packed in our<br>kitchen for you</h1>
    <figure class="snap"><img src="assets/shop-vada-misal-pav.jpg"><figcaption>garam garam!</figcaption></figure>
  </div>
  <div class="stamp"><small>SAME PRICE</small><b>AS</b><small>DINE-IN</small></div>
</section>`,
  back: `<section class="card four">
  <div class="col">
    <div class="label">
      <p class="from">FROM: MISAL HUB · TO: YOUR DOOR</p>
      <div class="qr"><img src="${QR}"></div>
      <p class="scan">SCAN TO ORDER</p>
      <p class="site">${SITE}</p>
    </div>
    <p class="same">You pay the dine-in menu price</p>
    <p class="offer">${OFFER}<br>${CODE}</p>
    <p class="mr">${MR}</p>
    <p class="charge">${CHARGE}</p>
    <p class="tel">${TEL}</p>
  </div>
</section>`,
  css: `
.four{background:#B98B57 url(assets/tex-kraft.jpg) center/cover;color:#2c1606}
.four .tape{left:-6mm;right:-6mm;top:13mm;height:9mm;background:repeating-linear-gradient(90deg,#B3160F 0 7mm,#C9241a 7mm 14mm);opacity:.92;transform:rotate(-3deg);box-shadow:0 .6mm 1.2mm rgba(50,20,0,.3)}
.four .col{left:5mm;right:5mm;top:6.4mm;bottom:5.4mm;display:flex;flex-direction:column;align-items:center}
.four .brand{width:29mm;padding:1.4mm 2mm;border-radius:2mm;background:#1f0d03;margin-top:5.4mm;box-shadow:0 1mm 2mm rgba(40,15,0,.4)}
.four .brand img{display:block;width:100%}
.four h1{font-family:'Playfair';font-style:italic;font-weight:800;font-size:15.5pt;line-height:1.1;margin-top:5mm}
.four .snap{margin-top:3.4mm;width:40mm;background:#fffdf7;padding:2mm 2mm .6mm;transform:rotate(-3.5deg);box-shadow:0 1.4mm 2.6mm rgba(50,20,0,.45)}
.four .snap img{display:block;width:100%;height:30mm;object-fit:cover;object-position:50% 62%;filter:saturate(1.2) brightness(1.05)}
.four .snap figcaption{text-align:left;padding-left:.6mm;font-family:'Lilita','LilitaX';font-size:9pt;color:#B3160F;line-height:1.5}
.four .stamp{left:33.6mm;top:70.4mm;width:20mm;height:20mm;border-radius:50%;background:#B3160F;color:#fff;border:.6mm dashed #fff;box-shadow:0 0 0 1.1mm #B3160F,0 1.4mm 2.4mm rgba(50,10,0,.45);transform:rotate(12deg);display:flex;flex-direction:column;justify-content:center;font-family:'Anton','AntonX';line-height:1.15}
.four .stamp small{font-size:8.2pt;letter-spacing:.02em}
.four .stamp b{font-weight:400;font-size:7pt;color:#FFD66B}
.four .label{align-self:stretch;background:#fffdf7;border-radius:2mm;padding:1.6mm 2mm 1.2mm;display:flex;flex-direction:column;align-items:center;box-shadow:0 1.2mm 2.4mm rgba(50,20,0,.4)}
.four .from{align-self:stretch;font-size:5.2pt;font-weight:800;letter-spacing:.04em;border-bottom:.35mm dashed #2c1606;padding-bottom:.8mm}
.four .qr{width:30mm;height:30mm;margin-top:1.6mm}
.four .qr img{display:block;width:100%;height:100%}
.four .scan{font-size:5.8pt;font-weight:800;letter-spacing:.3em;text-indent:.3em;margin-top:.8mm}
.four .site{font-family:'Lilita','LilitaX';font-size:11pt;line-height:1.2;color:#B3160F}
.four .same{align-self:stretch;margin-top:2.6mm;background:#B3160F;color:#fff;border-radius:1.2mm;font-size:6.6pt;font-weight:800;line-height:1.35;padding:.8mm 0}
.four .offer{font-size:6.4pt;font-weight:800;line-height:1.35;margin-top:1.6mm}
.four .offer b{font-family:'Anton','AntonX';font-weight:400;font-size:9pt;color:#8d0d07}
.four .offer em{font-style:normal;color:#8d0d07;letter-spacing:.08em}
.four .mr{font-family:'BalooM','Baloo';font-weight:800;font-size:8pt;margin-top:1mm}
.four .charge{font-size:4.9pt;font-weight:800;margin-top:auto;line-height:1.4}
.four .tel{font-size:4.9pt;font-weight:800;line-height:1.4}
`,
};

const BASE = `${FONTS}
*{margin:0;padding:0;box-sizing:border-box}
html,body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:'Baloo','BalooX','BalooM'}
ul{list-style:none}
.card{position:relative;width:60mm;height:96mm;overflow:hidden;text-align:center;isolation:isolate}
.card>*{position:absolute}
`;
const BLEED = `@page{size:60mm 96mm;margin:0}body{width:60mm}.card{break-after:page}.card:last-child{break-after:auto}`;

const marks = [0, 1, 2, 3].map((i) => `<i style="left:${23.9 + 54 * i}mm;top:6mm;width:.2mm;height:6mm"></i><i style="left:${23.9 + 54 * i}mm;bottom:6mm;width:.2mm;height:6mm"></i>`).join('')
  + [0, 1, 2, 3].map((i) => `<i style="top:${13.4 + 90 * i}mm;left:14mm;height:.2mm;width:8mm"></i><i style="top:${13.4 + 90 * i}mm;right:14mm;height:.2mm;width:8mm"></i>`).join('');
const sheet = (card) => `<section class="a4">${marks}<div class="grid">${Array(9).fill(`<div class="slot">${card}</div>`).join('')}</div></section>`;
const A4 = `
@page{size:210mm 297mm;margin:0}
body{width:210mm}
.a4{position:relative;width:210mm;height:297mm;overflow:hidden;break-after:page}
.a4:last-child{break-after:auto}
.a4>i{position:absolute;background:#000}
.grid{position:absolute;left:24mm;top:13.5mm;display:grid;grid-template-columns:repeat(3,54mm);grid-auto-rows:90mm}
.slot{position:relative;width:54mm;height:90mm;overflow:hidden}
.slot .card{position:absolute;left:-3mm;top:-3mm}
`;

const CHOOSE = `
@page{size:297mm 210mm;margin:0}
body{width:297mm}
.page{width:297mm;height:210mm;background:#e9e6e1;text-align:center;break-after:page;overflow:hidden}
.page:last-child{break-after:auto}
.page>h3{font-size:14pt;font-weight:800;color:#222;padding-top:3mm;line-height:1.3}
.pair{display:flex;justify-content:center;gap:14mm;margin-top:4mm}
.pair figure{font-size:9pt;font-weight:600;color:#555}
.view{width:102.6mm;height:171mm;overflow:hidden;box-shadow:0 2mm 6mm rgba(0,0,0,.3);border-radius:2mm}
.view>.card{zoom:1.9;margin:-3mm 0 0 -3mm}
.all{display:flex;justify-content:center;gap:9mm;margin-top:1mm}
.all figure{font-size:9pt;font-weight:800;color:#222}
.all .small{width:54mm;height:90mm;overflow:hidden;box-shadow:0 1mm 3mm rgba(0,0,0,.3);border-radius:1mm;margin-top:2mm}
.all .small>.card{margin:-3mm 0 0 -3mm}
`;
const overview = (list) => `<section class="page"><h3>Which card? (shown at real size: fronts, then backs)</h3>
<div class="all">${list.map((d, i) => `<figure>Card ${i + 1}<div class="small">${d.front}</div><div class="small">${d.back}</div></figure>`).join('')}</div></section>`;
const choose = (d) => `<section class="page"><h3>${d.title}</h3><div class="pair"><figure><div class="view">${d.front}</div><figcaption>Front</figcaption></figure><figure><div class="view">${d.back}</div><figcaption>Back</figcaption></figure></div></section>`;

fs.mkdirSync(OUT, { recursive: true });
const designs = [P1, P2, P3, P4];
const jobs = [
  ['Choose-a-card.pdf', designs.map((d) => d.css).join('') + CHOOSE, overview(designs) + designs.map(choose).join('')],
  ...designs.flatMap((d) => [
    [`Card-${d.name}-print-shop.pdf`, d.css + BLEED, d.front + d.back],
    [`Card-${d.name}-A4-9-per-sheet.pdf`, d.css + A4, sheet(d.front) + sheet(d.back)],
  ]),
];

const browser = await puppeteer.launch({ executablePath: BROWSER, headless: true, args: ['--allow-file-access-from-files'] });
try {
  const source = path.join(here, 'card-same-price.html');
  for (const [out, css, body] of jobs) {
    fs.writeFileSync(source, `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${BASE}${css}</style></head><body>${body}</body></html>`);
    const tab = await browser.newPage();
    await tab.goto(pathToFileURL(source).href, { waitUntil: 'networkidle0' });
    const missing = await tab.evaluate(async () => {
      await Promise.all([...document.fonts].map((f) => f.load()));
      await document.fonts.ready;
      return [...document.images].filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src'));
    });
    if (missing.length) console.log('MISSING PICTURES:', [...new Set(missing)]);
    if (out.endsWith('print-shop.pdf')) {
      // every line of words must stay 2 mm or more inside the cut, and inside its card
      const bad = await tab.evaluate(() => {
        const mm = 96 / 25.4;
        return [...document.querySelectorAll('.card')].flatMap((card, n) => {
          const c = card.getBoundingClientRect();
          return [...card.querySelectorAll('h1,h2,p,li,figcaption,small,b,.qr')].filter((e) => {
            const r = e.getBoundingClientRect();
            return r.top < c.top + 5 * mm || r.bottom > c.bottom - 5 * mm || r.left < c.left + 4.9 * mm || r.right > c.right - 4.9 * mm;
          }).map((e) => `side ${n + 1}: ${e.className || e.tagName} "${e.textContent.trim().slice(0, 30)}"`);
        });
      });
      console.log(out, bad.length ? 'CHECK ' + bad.join(' | ') : 'fits');
    }
    await tab.pdf({ path: path.join(OUT, out), printBackground: true, preferCSSPageSize: true });
    await tab.close();
  }
  fs.rmSync(source);
  console.log('written', jobs.length, 'files');
} finally {
  await browser.close();
}
