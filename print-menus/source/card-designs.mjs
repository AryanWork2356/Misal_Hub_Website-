/**
 * Three visiting-card-size designs (54 x 90 mm upright, two sides) to choose from.
 *   PUPPETEER_DIR=<folder with puppeteer-core> node print-menus/source/card-designs.mjs
 * Writes, in print-menus/card-designs/:
 *   Choose-a-design.pdf                       all three, shown large
 *   Design-<A|B|C>-...-print-shop.pdf         60 x 96 mm, 3 mm bleed
 *   Design-<A|B|C>-...-A4-9-per-sheet.pdf     for your own printer
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const puppeteer = createRequire(path.join(process.env.PUPPETEER_DIR || path.resolve(here, '../..'), 'package.json'))('puppeteer-core');
const BROWSER = process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const OUT = path.resolve(here, '../card-designs');

/* The numbers printed on the cards. Check them before every print run. */
const APP_PRICE = 349;   // 2 Misal Pav delivered, on Zomato, Swiggy and Toing (owner's figure: check each app)
const MISAL_PAV = 110;
const DELIVERY = 50;     // within 2 km
const FIRST_OFF = 0.10;  // MISAL10, first order
const food = 2 * MISAL_PAV;
const regular = food + DELIVERY;
const first = food - Math.round(food * FIRST_OFF) + DELIVERY;

const face = (family, file, weight, style = 'normal') => `@font-face{font-family:'${family}';font-weight:${weight};font-style:${style};src:url(fonts/${file}.woff2) format('woff2')}`;
const two = (family, stem, weights) => weights.flatMap((w) => [face(family, `${stem}-latin-${w}-normal`, w), face(family + 'X', `${stem}-latin-ext-${w}-normal`, w)]);
const FONTS = [
  ...two('Anton', 'anton', [400]), ...two('Lilita', 'lilita-one', [400]), ...two('Mono', 'space-mono', [400, 700]),
  ...two('Baloo', 'baloo-2', [600, 800]), ...[600, 800].map((w) => face('BalooM', `baloo-2-devanagari-${w}-normal`, w)),
  face('Playfair', 'playfair-display-latin-800-normal', 800), face('Playfair', 'playfair-display-latin-800-italic', 800, 'italic'),
].join('');

const spiky = (n, inner) => Array.from({ length: n * 2 }, (_, i) => {
  const r = i % 2 ? inner : 50, a = (Math.PI * i) / n;
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');
const tick = (bg, fg) => `<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="10" fill="${bg}"/><path d="M5 10.4l3.2 3.2L15 6.8" fill="none" stroke="${fg}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const PERKS = ['Same rates as dine-in', 'No platform or packing fee', 'Free delivery above ₹500'];
const QR = 'assets/qr-card.png';
const TEL = '90041 67448 · Mira Road &amp; Bhayandar';
const CONDITION = `*First order with code MISAL10, delivery within 2 km included.`;

/* ───────── A: black and gold ───────── */
const A = {
  name: 'A-Black-Gold', title: 'Design A · Black & Gold (premium)',
  front: `<section class="card a">
  <div class="goldframe"></div>
  <img class="logo" src="assets/logo.png">
  <p class="before">BEFORE YOU OPEN</p>
  <p class="apps">ZOMATO · SWIGGY · TOING</p>
  <img class="bowl" src="assets/hero.jpg">
  <h1>order direct.</h1>
  <div class="price"><p class="two">2 Misal Pav, delivered</p><p class="on">on Zomato · Swiggy · Toing</p><p class="was"><s>₹${APP_PRICE}</s></p><strong>₹${first}<i>*</i></strong></div>
  <p class="fine">${CONDITION}</p>
</section>`,
  back: `<section class="card a">
  <div class="goldframe"></div>
  <p class="mr" lang="hi">आता घरपोच!</p>
  <h2>Straight from<br>our kitchen</h2>
  <div class="qr"><img src="${QR}"></div>
  <p class="scan">SCAN TO ORDER</p>
  <ul>${PERKS.map((p) => `<li><b></b>${p}</li>`).join('')}</ul>
  <div class="foil"><b>10% OFF</b> first order · MISAL10</div>
  <p class="site">misalhub.com</p>
  <p class="tel">${TEL}</p>
</section>`,
  css: `
.a{background:#000;color:#F6E7C4}
.a .goldframe{inset:4.6mm;border:.3mm solid #C9A04A;border-radius:2mm;z-index:3}
.a .logo{left:19mm;top:6.6mm;width:22mm}
.a .before{left:0;right:0;top:15.6mm;font-size:6pt;font-weight:600;letter-spacing:.34em;color:#D9B667;text-indent:.34em}
.a .apps{left:0;right:0;top:18.8mm;font-family:'Anton','AntonX';font-size:10.6pt;letter-spacing:.07em;color:#fff}
.a .bowl{left:3mm;top:22mm;width:54mm;height:47mm;object-fit:cover;object-position:50% 56%;filter:saturate(1.15) contrast(1.08);-webkit-mask-image:radial-gradient(ellipse 50% 50% at 50% 50%,#000 62%,transparent 100%)}
.a h1{left:0;right:0;top:62.2mm;font-family:'Playfair';font-style:italic;font-weight:800;font-size:19pt;color:#F3CF7A;line-height:1.1;text-shadow:0 .5mm 1.2mm #000}
.a .price{left:7mm;right:7mm;top:71.6mm;height:12.6mm;border-top:.25mm solid rgba(201,160,74,.6)}
.a .price p{position:absolute;left:0;text-align:left;line-height:1.2}
.a .two{top:1.1mm;font-size:6.8pt;font-weight:800;color:#fff}
.a .on{top:4.4mm;font-size:5.2pt;font-weight:600;color:#D9C595}
.a .was{top:6.9mm;color:#BFAE8B}
.a .was s{font-family:'Anton','AntonX';font-size:12.5pt;text-decoration-color:#FF5238;text-decoration-thickness:.55mm}
.a .price strong{position:absolute;right:0;top:.6mm;font-family:'Anton','AntonX';font-weight:400;font-size:27pt;line-height:1.2;color:#F3CF7A}
.a .price i{font-style:normal;font-size:11pt;vertical-align:super}
.a .fine{left:6mm;right:6mm;top:85.8mm;font-size:4.9pt;font-weight:600;color:#BFAE8B}
.a .mr{left:0;right:0;top:7.4mm;font-family:'BalooM','Baloo';font-weight:800;font-size:10.5pt;color:#F08A35}
.a h2{left:0;right:0;top:13mm;font-family:'Playfair';font-weight:800;font-size:17pt;line-height:1.08;color:#fff}
.a .qr{left:14.5mm;top:29.4mm;width:31mm;height:31mm;padding:1.6mm;border-radius:2.4mm;background:#fff;box-shadow:0 0 0 .5mm #000,0 0 0 1.1mm #C9A04A}
.a .qr img{display:block;width:100%;height:100%}
.a .scan{left:0;right:0;top:62.4mm;font-size:6pt;font-weight:800;letter-spacing:.3em;color:#D9B667;text-indent:.3em}
.a ul{left:12mm;right:7mm;top:65.8mm;text-align:left}
.a li{display:flex;align-items:center;gap:2mm;font-size:6.4pt;font-weight:600;line-height:1.45}
.a li b{width:1.4mm;height:1.4mm;background:#C9A04A;transform:rotate(45deg);flex:none}
.a .foil{left:7.4mm;right:7.4mm;top:76.6mm;padding:.3mm 0;line-height:1.35;border-radius:1.2mm;background:linear-gradient(100deg,#A87A22,#F7DC8E 45%,#C9992F);color:#1c1002;font-size:6.6pt;font-weight:800}
.a .foil b{font-family:'Anton','AntonX';font-weight:400;font-size:9pt}
.a .site{left:0;right:0;top:84.2mm;font-family:'Playfair';font-weight:800;font-size:9.5pt;line-height:1.1;color:#fff}
.a .tel{left:0;right:0;top:88mm;font-size:4.8pt;font-weight:600;color:#BFAE8B}
`,
};

/* ───────── B: the two bills ───────── */
const line = (l, r, cls = '') => `<p class="row ${cls}"><span>${l}</span><i></i><span>${r}</span></p>`;
const B = {
  name: 'B-Two-Bills', title: 'Design B · Two Bills (shows the full maths)',
  front: `<section class="card b">
  <img class="logo" src="assets/logo.png">
  <p class="apps">ZOMATO? SWIGGY? TOING?</p>
  <h1>CHECK YOUR BILL.</h1>
  <div class="slip old"><p class="head">ZOMATO / SWIGGY / TOING</p><p class="sub">2 Misal Pav, delivered</p><p class="total"><s>₹${APP_PRICE}</s></p></div>
  <div class="slip new"><p class="head">MISAL HUB DIRECT</p>
    ${line('2 x Misal Pav', '₹' + food)}
    ${line('Delivery, 2 km', '₹' + DELIVERY)}
    ${line('Platform fee', '₹0')}
    <div class="sum"><span>TOTAL</span><b>₹${regular}</b></div>
    <p class="promo">First order: <em>₹${first}</em><br>with code MISAL10</p>
  </div>
  <div class="stamp"><small>YOU SAVE</small>₹${APP_PRICE - regular}</div>
</section>`,
  back: `<section class="card b back">
  <div class="slip full">
    <p class="head">SCAN. ORDER. SAVE.</p>
    <p class="mr" lang="hi">आता घरपोच!</p>
    <img class="qr" src="${QR}">
    <p class="url">misalhub.com</p>
    <ul>${PERKS.map((p) => `<li>${tick('#1E7B34', '#fff')}${p}</li>`).join('')}</ul>
    <p class="off">10% OFF first order<br><em>MISAL10</em></p>
    <div class="bars"></div>
    <p class="thanks">THANK YOU · VISIT AGAIN</p>
    <p class="tel">${TEL}</p>
  </div>
</section>`,
  css: `
.b{background:#A8150F repeating-linear-gradient(135deg,rgba(255,255,255,.05) 0 2mm,transparent 2mm 4mm);color:#fff}
.b .apps{left:0;right:0;top:13.6mm;font-family:'Anton','AntonX';font-size:9.6pt;letter-spacing:.05em}
.b h1{left:4mm;right:4mm;top:17.8mm;font-family:'Anton','AntonX';font-weight:400;font-size:19.5pt;line-height:1.2;color:#FFD23E;text-shadow:0 .6mm 0 rgba(60,0,0,.55)}
.slip{font-family:'Mono','MonoX';color:#231410;background:#FFFDF6;filter:drop-shadow(0 1.1mm 1.4mm rgba(50,0,0,.45))}
.slip::before,.slip::after{content:'';position:absolute;left:0;right:0;height:1.6mm;background:linear-gradient(-45deg,transparent 1.1mm,#FFFDF6 0),linear-gradient(45deg,transparent 1.1mm,#FFFDF6 0);background-size:2.2mm 1.6mm}
.slip::before{top:-1.55mm}
.slip::after{bottom:-1.55mm;transform:scaleY(-1)}
.b .old{left:6mm;top:30mm;width:36mm;padding:1.2mm 2mm;transform:rotate(-4deg)}
.b .old{text-align:left}
.old .head{font-size:5.8pt;font-weight:700}
.old .sub{font-size:5.6pt}
.old .total{font-family:'Anton','AntonX';font-size:19pt;line-height:1.3;color:#8d7a73}
.old .total s{text-decoration-color:#D3200F;text-decoration-thickness:.9mm}
.b .new{left:8.5mm;top:48.2mm;width:43mm;padding:1.8mm 3mm 1.4mm;transform:rotate(2deg)}
.new .head{font-size:7.2pt;font-weight:700;border-bottom:.3mm dashed #231410;padding-bottom:.7mm;margin-bottom:.8mm}
.row{display:flex;align-items:baseline;font-size:6.3pt;line-height:1.6}
.row i{flex:1;border-bottom:.3mm dotted #9b877f;margin:0 1mm}
.sum{display:flex;justify-content:space-between;align-items:center;border-top:.3mm dashed #231410;margin-top:.8mm;font-size:8.5pt;font-weight:700}
.sum b{font-family:'Anton','AntonX';font-weight:400;font-size:21pt;line-height:1.3;color:#A8150F}
.promo{font-size:5.8pt;line-height:1.45;background:#FFE69A;border-radius:1mm;padding:.6mm 0}
.promo em{font-style:normal;font-weight:700;font-size:8pt}
.b .stamp{left:39mm;top:30.6mm;width:15mm;height:15mm;border-radius:50%;background:#FFD23E;color:#7a0c07;border:.6mm dashed #A8150F;box-shadow:0 0 0 .9mm #FFD23E,0 1mm 2mm rgba(40,0,0,.5);transform:rotate(10deg);font-family:'Anton','AntonX';font-size:13pt;line-height:1;padding-top:2.9mm;z-index:4}
.stamp small{display:block;font-size:5.4pt;letter-spacing:.06em;margin-bottom:.4mm}
.b .logo{left:19mm;top:5.4mm;width:22mm}
.b .full{left:6mm;top:6.4mm;width:48mm;height:83.2mm;padding:2.6mm 3mm}
.full .head{font-family:'Anton','AntonX';font-size:12.4pt;line-height:1.3}
.full .mr{font-family:'BalooM','Baloo';font-weight:800;font-size:8.6pt;color:#A8150F;line-height:1.4}
.full .qr{display:block;width:26mm;height:26mm;margin:.6mm auto 0}
.full .url{font-weight:700;font-size:8.6pt;line-height:1.6}
.full ul{margin-top:1mm;padding-top:1.2mm;border-top:.3mm dashed #231410;text-align:left}
.full li{display:flex;align-items:center;gap:1.4mm;font-size:5.6pt;line-height:1.6}
.full li svg{width:2.4mm;height:2.4mm;flex:none}
.full .off{margin-top:1.2mm;font-size:6.6pt;font-weight:700;background:#FFE69A;border-radius:1mm;padding:.8mm 0;line-height:1.45}
.full .off em{font-style:normal;font-size:10pt;color:#A8150F;letter-spacing:.08em}
.bars{margin:1.4mm 3mm 0;height:3.6mm;background:repeating-linear-gradient(90deg,#231410 0 .35mm,transparent .35mm .8mm,#231410 .8mm 1.6mm,transparent 1.6mm 2mm,#231410 2mm 2.3mm,transparent 2.3mm 3.3mm)}
.full .thanks{font-size:5.6pt;font-weight:700;margin-top:.8mm}
.full .tel{font-size:4.6pt;line-height:1.5}
`,
};

/* ───────── C: bright pop, our own thali photo ───────── */
const C = {
  name: 'C-Bright-Pop', title: 'Design C · Bright Pop (photo of our own plate)',
  front: `<section class="card c">
  <div class="rays"></div>
  <div class="brand"><img src="assets/logo.png"></div>
  <p class="apps">ZOMATO? SWIGGY? TOING?</p>
  <h1>NAH. ORDER<br>DIRECT!</h1>
  <div class="plate"><img src="assets/shop-misal-pav.jpg"></div>
  <div class="burst"><svg viewBox="0 0 100 100"><polygon points="${spiky(16, 41)}" fill="#D7190F" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/></svg><p><small>2 MISAL PAV</small>₹${first}<i>*</i></p></div>
  <p class="was">Zomato · Swiggy · Toing <s>₹${APP_PRICE}</s></p>
  <div class="foot"><p>SAME RATES AS DINE-IN</p><small>${CONDITION}</small></div>
</section>`,
  back: `<section class="card c back">
  <div class="rays"></div>
  <h2>HUNGRY?<br>SCAN!</h2>
  <p class="mr" lang="hi">आता घरपोच!</p>
  <div class="qr"><img src="${QR}"></div>
  <div class="ticket"><b>10% OFF</b><span>your first order · code <em>MISAL10</em></span></div>
  <ul>${PERKS.map((p) => `<li>${tick('#FFC21A', '#8d0d07')}${p}</li>`).join('')}</ul>
  <p class="site">misalhub.com</p>
  <p class="tel">${TEL}</p>
</section>`,
  css: `
.c{background:#FFC21A;color:#2A0D03}
.c .rays{left:-30mm;top:-12mm;width:120mm;height:120mm;background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.3) 0 7.5deg,transparent 7.5deg 15deg);border-radius:50%}
.c .brand{left:16.5mm;top:5.6mm;width:27mm;padding:1.1mm 2mm;border-radius:2.4mm;background:#2A0D03}
.c .brand img{display:block;width:100%}
.c .apps{left:0;right:0;top:17.6mm;font-family:'Lilita','LilitaX';font-size:9.4pt;letter-spacing:.02em}
.c h1{left:3mm;right:3mm;top:22.4mm;font-family:'Lilita','LilitaX';font-weight:400;font-size:21pt;line-height:1;color:#D7190F;-webkit-text-stroke:1.5mm #fff;paint-order:stroke fill;filter:drop-shadow(0 .7mm 0 rgba(90,20,0,.35))}
.c .plate{left:8.5mm;top:39mm;width:43mm;height:43mm;border-radius:50%;overflow:hidden;border:1.4mm solid #fff;box-shadow:0 1.6mm 3mm rgba(90,30,0,.45)}
.c .plate img{width:100%;height:100%;object-fit:cover;object-position:50% 62%;transform:scale(1.14);filter:saturate(1.22) contrast(1.05) brightness(1.06)}
.c .burst{left:33.6mm;top:61.6mm;width:22mm;height:22mm;transform:rotate(-9deg);filter:drop-shadow(0 .8mm 1mm rgba(70,0,0,.45))}
.c .burst svg{width:100%;height:100%;display:block}
.c .burst p{position:absolute;left:0;right:0;top:5mm;font-family:'Lilita','LilitaX';font-size:18pt;line-height:1;color:#fff}
.c .burst small{display:block;font-size:5.6pt;color:#FFE08A;margin-bottom:.4mm}
.c .burst i{font-style:normal;font-size:9pt;vertical-align:super}
.c .was{left:5.6mm;top:72.8mm;width:25mm;padding:.8mm 0;border-radius:1.6mm;background:#fff;font-size:5pt;font-weight:800;line-height:1.2;transform:rotate(-6deg);box-shadow:0 .8mm 1.6mm rgba(70,20,0,.35)}
.c .was s{display:block;font-family:'Lilita','LilitaX';font-size:11.5pt;font-weight:400;color:#8a6f66;text-decoration-color:#D7190F;text-decoration-thickness:.6mm}
.c .foot{left:0;right:0;top:84.6mm;bottom:0;background:#2A0D03;color:#fff;padding-top:.9mm}
.c .foot p{font-family:'Lilita','LilitaX';font-size:7.6pt;letter-spacing:.06em;color:#FFC21A;line-height:1.3}
.c .foot small{display:block;font-size:4.7pt;font-weight:600;padding:0 5.5mm;line-height:1.35}
.c.back{background:#D7190F;color:#fff}
.c.back .rays{background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.09) 0 7.5deg,transparent 7.5deg 15deg)}
.c h2{left:0;right:0;top:6mm;font-family:'Lilita','LilitaX';font-weight:400;font-size:23pt;line-height:.98;color:#FFC21A;text-shadow:0 .8mm 0 #7a0c07}
.c .mr{left:0;right:0;top:23.6mm;font-family:'BalooM','Baloo';font-weight:800;font-size:9.5pt}
.c .qr{left:13.5mm;top:29.4mm;width:33mm;height:33mm;padding:2mm;border-radius:4mm;background:#fff;box-shadow:0 1.4mm 0 #7a0c07;transform:rotate(-2deg)}
.c .qr img{display:block;width:100%;height:100%}
.c .ticket{left:6mm;right:6mm;top:65mm;height:8.4mm;border-radius:2mm;background:#FFC21A;color:#2A0D03;display:flex;align-items:center;justify-content:center;gap:2mm}
.c .ticket b{font-family:'Lilita','LilitaX';font-weight:400;font-size:13pt;color:#B3160F}
.c .ticket span{font-size:5.4pt;font-weight:800;line-height:1.25;text-align:left;width:20mm}
.c .ticket em{font-style:normal;color:#B3160F}
.c ul{left:11mm;right:5.5mm;top:74.6mm;text-align:left}
.c li{display:flex;align-items:center;gap:1.6mm;font-size:5.9pt;font-weight:800;line-height:1.45}
.c li svg{width:2.4mm;height:2.4mm;flex:none}
.c .site{left:0;right:0;top:83.6mm;font-family:'Lilita','LilitaX';font-size:10.5pt;line-height:1.2;color:#FFC21A}
.c .tel{left:0;right:0;top:88.2mm;font-size:4.7pt;font-weight:600}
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
.page>h3{font-size:16pt;font-weight:800;color:#222;padding-top:7mm;line-height:1.3}
.pair{display:flex;justify-content:center;gap:14mm;margin-top:4mm}
.pair figure{font-size:9pt;font-weight:600;color:#555}
.view{width:102.6mm;height:171mm;overflow:hidden;box-shadow:0 2mm 6mm rgba(0,0,0,.3);border-radius:2mm}
.view>.card{zoom:1.9;margin:-3mm 0 0 -3mm}
`;
const choose = (d) => `<section class="page"><h3>${d.title}</h3><div class="pair"><figure><div class="view">${d.front}</div><figcaption>Front</figcaption></figure><figure><div class="view">${d.back}</div><figcaption>Back</figcaption></figure></div></section>`;

fs.mkdirSync(OUT, { recursive: true });
const designs = [A, B, C];
const jobs = [
  ['Choose-a-design.pdf', designs.map((d) => d.css).join('') + CHOOSE, designs.map(choose).join('')],
  ...designs.flatMap((d) => [
    [`Design-${d.name}-print-shop.pdf`, d.css + BLEED, d.front + d.back],
    [`Design-${d.name}-A4-9-per-sheet.pdf`, d.css + A4, sheet(d.front) + sheet(d.back)],
  ]),
];

const browser = await puppeteer.launch({ executablePath: BROWSER, headless: true, args: ['--allow-file-access-from-files'] });
try {
  const source = path.join(here, 'card-designs.html');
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
    await tab.pdf({ path: path.join(OUT, out), printBackground: true, preferCSSPageSize: true });
    await tab.close();
  }
  fs.rmSync(source);
  console.log('written', jobs.length, 'files');
} finally {
  await browser.close();
}
