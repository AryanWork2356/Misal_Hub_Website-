/**
 * Upright visiting-card-size price card (54 x 90 mm, two sides) for order bags, the bright "poster" design.
 *   PUPPETEER_DIR=<folder with puppeteer-core> node print-menus/source/card-v2.mjs
 * Writes print-menus/for-print-shop/Misal-Hub-Poster-Card-bleed.pdf (60 x 96 mm, 3 mm bleed)
 * and    print-menus/Misal-Hub-Poster-Card-A4-9up.pdf (nine per A4 sheet, for your own printer).
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const puppeteer = createRequire(path.join(process.env.PUPPETEER_DIR || path.resolve(here, '../..'), 'package.json'))('puppeteer-core');
const BROWSER = process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

/* The numbers printed on the card. Check them before every print run. */
const ZOMATO = 349;      // 2 Misal Pav on Zomato, delivered (owner's figure)
const MISAL_PAV = 110;   // our menu price
const DELIVERY = 50;     // our delivery fee within 2 km
const FIRST_OFF = 0.10;  // MISAL10, first order
const food = 2 * MISAL_PAV;
const regular = food + DELIVERY;
const first = food - Math.round(food * FIRST_OFF) + DELIVERY;

const face = (family, file, weight) => `@font-face{font-family:'${family}';font-weight:${weight};src:url(fonts/${file}.woff2) format('woff2')}`;
const FONTS = [
  face('Anton', 'anton-latin-400-normal', 400), face('AntonX', 'anton-latin-ext-400-normal', 400),
  ...[600, 800].flatMap((w) => [face('Baloo', `baloo-2-latin-${w}-normal`, w), face('BalooX', `baloo-2-latin-ext-${w}-normal`, w), face('BalooM', `baloo-2-devanagari-${w}-normal`, w)]),
].join('');

/* a many-pointed "offer" sticker */
const burst = Array.from({ length: 40 }, (_, i) => {
  const r = i % 2 ? 43 : 50, a = (Math.PI * i) / 20;
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');
const check = '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="10" fill="#1E7B34"/><path d="M5 10.4l3.2 3.2L15 6.8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const front = `<section class="card front">
  <div class="photo"><img src="assets/hero.jpg"></div>
  <div class="shade"></div>
  <img class="logo" src="assets/logo.png">
  <div class="sticker"><svg viewBox="0 0 100 100"><polygon points="${burst}" fill="#FFC21A"/><circle cx="50" cy="50" r="37" fill="none" stroke="#9E120C" stroke-width="1.6" stroke-dasharray="3 3"/></svg><p><small>YOU SAVE</small>₹${ZOMATO - first}</p></div>
  <h1><span>SAME MISAL.</span><em>SMALLER BILL.</em></h1>
  <p class="what">2 MISAL PAV, DELIVERED</p>
  <div class="them"><small>ON ZOMATO</small><s>₹${ZOMATO}</s></div>
  <div class="us"><small>DIRECT FROM US</small><strong>₹${first}<i>*</i></strong></div>
  <p class="fine">*First order with code MISAL10, delivery within 2 km included. Later orders ₹${regular}.</p>
</section>`;

const back = `<section class="card back">
  <p class="mr" lang="hi">आता घरपोच!</p>
  <h2>ORDER DIRECT</h2>
  <div class="qr"><img src="assets/qr-card.png"></div>
  <p class="pill">SCAN &amp; ORDER</p>
  <ul>
    <li>${check}Same rates as dine-in</li>
    <li>${check}No platform or packing fee</li>
    <li>${check}Free delivery above ₹500</li>
  </ul>
  <div class="band"><b>10% OFF</b><span>your first order<br>code <em>MISAL10</em></span></div>
  <p class="site">misalhub.com</p>
  <p class="tel">90041 67448 · Mira Road &amp; Bhayandar</p>
</section>`;

/* boxes are placed in mm on the 60 x 96 bleed page; text stays 5.5 mm or more inside it */
const CSS = `${FONTS}
*{margin:0;padding:0;box-sizing:border-box}
html,body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:'Baloo','BalooX','BalooM'}
ul{list-style:none}
.card{position:relative;width:60mm;height:96mm;overflow:hidden;text-align:center}
.card>*{position:absolute}
h1,h2,small,.what,s,strong,.sticker p,.band b,.pill{font-family:'Anton','AntonX';font-weight:400}

.front{background:#7E0D08;color:#fff}
.photo{left:0;top:11mm;width:60mm;height:45mm;overflow:hidden}
.photo img{width:100%;height:100%;object-fit:cover;object-position:50% 56%;filter:saturate(1.18) contrast(1.06) brightness(1.04)}
.shade{left:0;top:0;width:60mm;height:56.3mm;background:linear-gradient(180deg,#150602 0,#150602 19.5%,rgba(21,6,2,0) 36%,rgba(21,6,2,0) 54%,rgba(60,6,2,.8) 77%,#7E0D08 100%)}
.logo{left:17mm;top:5.6mm;width:26mm}
.sticker{left:38.5mm;top:20mm;width:17mm;height:17mm;transform:rotate(11deg);filter:drop-shadow(0 .6mm 1mm rgba(0,0,0,.55))}
.sticker svg{width:100%;height:100%;display:block}
.sticker p{position:absolute;left:0;right:0;top:3.6mm;color:#7E0D08;font-size:14.5pt;line-height:1;font-family:'Anton','AntonX'}
.sticker small{display:block;font-size:6pt;letter-spacing:.06em;margin-bottom:.3mm}
h1{left:5.5mm;right:5.5mm;top:40mm;line-height:1.08;text-shadow:0 .5mm 1.4mm rgba(0,0,0,.6)}
h1 span{display:block;font-size:18pt}
h1 em{display:block;font-style:normal;font-size:19.5pt;color:#FFC21A}
.what{left:5.5mm;right:5.5mm;top:58mm;font-size:8.2pt;letter-spacing:.12em;color:#FFE7B0}
.them,.us{top:64mm;height:18.6mm;border-radius:2.6mm;padding-top:1.5mm}
.them{left:5.5mm;width:20mm;background:rgba(0,0,0,.3);color:#E9C9BC}
.us{left:27.5mm;width:27mm;background:#FFF4D6;color:#7E0D08;box-shadow:0 0 0 .7mm #FFC21A}
small{display:block;font-size:6pt;letter-spacing:.09em}
.them s{display:block;font-size:17pt;line-height:1.75;text-decoration:none;position:relative}
.them s::after{content:'';position:absolute;left:3mm;right:3mm;top:50%;height:.8mm;background:#FF4B33;transform:rotate(-11deg)}
.us strong{display:block;font-size:25pt;line-height:1.25}
.us i{font-style:normal;font-size:11pt;vertical-align:super}
.fine{left:5.5mm;right:5.5mm;top:84mm;font-size:5.4pt;font-weight:600;line-height:1.3;color:#FFD9C9}

.back{background:radial-gradient(ellipse 130% 80% at 50% 30%,#FFD95A 0,#FFC21A 60%,#F7AB00 100%);color:#2A0D03}
.mr{left:0;right:0;top:5.4mm;font-family:'BalooM','Baloo';font-weight:800;font-size:12pt;line-height:1.25;color:#B3160F}
h2{left:4mm;right:4mm;top:11.4mm;font-size:22pt;line-height:1.15}
.qr{left:13.5mm;top:24mm;width:33mm;height:33mm;padding:2mm;background:#fff;border:1.1mm solid #B3160F;border-radius:3.5mm;box-shadow:0 1mm 2.4mm rgba(90,30,0,.35)}
.qr img{display:block;width:100%;height:100%}
.pill{left:17mm;width:26mm;top:54.8mm;padding:.5mm 0;border-radius:5mm;background:#B3160F;color:#fff;font-size:7.6pt;letter-spacing:.1em}
ul{left:8.5mm;right:5.5mm;top:61.4mm;text-align:left}
li{display:flex;align-items:center;gap:1.8mm;font-size:7.6pt;font-weight:800;line-height:1.55}
li svg{width:3mm;height:3mm;flex:none}
.band{left:0;right:0;top:74.6mm;height:9.4mm;background:#B3160F;color:#fff;display:flex;align-items:center;justify-content:center;gap:2.6mm}
.band b{font-size:17pt;line-height:1;color:#FFC21A}
.band span{font-size:6.8pt;font-weight:600;line-height:1.3;text-align:left}
.band em{font-style:normal;font-weight:800;letter-spacing:.06em;color:#FFC21A}
.site{left:0;right:0;top:84.4mm;font-weight:800;font-size:11pt;line-height:1.15}
.tel{left:0;right:0;top:88.6mm;font-size:5.6pt;font-weight:600;line-height:1.3}
`;
const BLEEDCSS = `@page{size:60mm 96mm;margin:0}body{width:60mm}.card{break-after:page}.card:last-child{break-after:auto}`;

/* nine cards of 54 x 90 mm on A4 with cut marks outside the grid; centred, so both sides line up */
const marks = [0, 1, 2, 3].map((i) => `<i style="left:${23.9 + 54 * i}mm;top:6mm;width:.2mm;height:6mm"></i><i style="left:${23.9 + 54 * i}mm;bottom:6mm;width:.2mm;height:6mm"></i>`).join('')
  + [0, 1, 2, 3].map((i) => `<i style="top:${13.4 + 90 * i}mm;left:14mm;height:.2mm;width:8mm"></i><i style="top:${13.4 + 90 * i}mm;right:14mm;height:.2mm;width:8mm"></i>`).join('');
const sheet = (card) => `<section class="a4">${marks}<div class="grid">${Array(9).fill(`<div class="slot">${card}</div>`).join('')}</div></section>`;
const A4CSS = `
@page{size:210mm 297mm;margin:0}
body{width:210mm}
.a4{position:relative;width:210mm;height:297mm;overflow:hidden;break-after:page}
.a4:last-child{break-after:auto}
.a4>i{position:absolute;background:#000}
.grid{position:absolute;left:24mm;top:13.5mm;display:grid;grid-template-columns:repeat(3,54mm);grid-auto-rows:90mm}
.slot{position:relative;width:54mm;height:90mm;overflow:hidden}
.slot .card{position:absolute;left:-3mm;top:-3mm}
`;

const browser = await puppeteer.launch({ executablePath: BROWSER, headless: true, args: ['--allow-file-access-from-files'] });
try {
  for (const [out, css, body] of [
    ['../for-print-shop/Misal-Hub-Poster-Card-bleed.pdf', BLEEDCSS, front + back],
    ['../Misal-Hub-Poster-Card-A4-9up.pdf', A4CSS, sheet(front) + sheet(back)],
  ]) {
    const source = path.join(here, 'card-v2.html');
    fs.writeFileSync(source, `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${CSS}${css}</style></head><body>${body}</body></html>`);
    const tab = await browser.newPage();
    await tab.goto(pathToFileURL(source).href, { waitUntil: 'networkidle0' });
    await tab.evaluate(async () => { await Promise.all([...document.fonts].map((f) => f.load())); await document.fonts.ready; });
    await tab.pdf({ path: path.join(here, out), printBackground: true, preferCSSPageSize: true });
    await tab.close();
  }
  fs.rmSync(path.join(here, 'card-v2.html'));
} finally {
  await browser.close();
}
