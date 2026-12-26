/**
 * Visiting-card-size price card (90 x 54 mm, two sides) for order bags: 2 Misal Pav on Zomato against ordering direct.
 *   PUPPETEER_DIR=<folder with puppeteer-core> node print-menus/source/card-mini.mjs
 * Writes print-menus/for-print-shop/Misal-Hub-Price-Card-bleed.pdf (96 x 60 mm, 3 mm bleed)
 * and    print-menus/Misal-Hub-Price-Card-A4-10up.pdf (ten per A4 sheet, for your own printer).
 * The A6 card (card.mjs) is a separate, older design.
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

const face = (family, file, weight, style = 'normal') => `@font-face{font-family:'${family}';font-weight:${weight};font-style:${style};src:url(fonts/${file}.woff2) format('woff2')}`;
const FONTS = [
  ...[500, 600, 700, 800].map((w) => face('Poppins', `poppins-latin-${w}-normal`, w)),
  face('PoppinsX', 'poppins-latin-ext-800-normal', 800), face('PoppinsX', 'poppins-latin-ext-700-normal', 700),
  face('Playfair', 'playfair-display-latin-800-normal', 800),
  face('Yatra', 'yatra-one-devanagari-400-normal', 400),
].join('');

const front = `<section class="card dark">
  <img class="logo" src="assets/logo.png">
  <p class="head"><span lang="hi">तीच मिसळ, कमी भाव!</span>2 Misal Pav, delivered</p>
  <img class="dish" src="assets/shop-misal-pav.jpg">
  <div class="them"><small>On Zomato</small><s>₹${ZOMATO}</s></div>
  <div class="us"><small>Direct from us</small><strong>₹${first}<i>*</i></strong></div>
  <p class="save">You save ₹${ZOMATO - first}</p>
  <p class="fine">*First order with code MISAL10, delivery within 2 km included. Later orders ₹${regular}.</p>
</section>`;

const back = `<section class="card cream">
  <div class="qr"><img src="assets/qr-card.png"><b>Scan to order</b></div>
  <div class="words">
    <p class="mr" lang="hi">आता घरपोच!</p>
    <h2>Order straight from our kitchen</h2>
    <p class="same">Same rates as dine-in.<br>Only delivery charge extra.</p>
    <p class="code">10% OFF first order · <em>MISAL10</em></p>
  </div>
  <p class="foot"><b>misalhub.com</b><span>90041 67448 · Mira Road &amp; Bhayandar</span></p>
</section>`;

/* every box is placed in mm from the card's bleed edge (3 mm bleed: keep text 6 mm in) */
const CSS = `${FONTS}
*{margin:0;padding:0;box-sizing:border-box}
html,body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:'Poppins','PoppinsX'}
.card{position:relative;width:96mm;height:60mm;overflow:hidden}
.card>*{position:absolute}
.dark{background:radial-gradient(ellipse 100% 100% at 30% 20%,#552811 0,#351607 55%,#210c02 100%);color:#F5E8D0}
.cream{background:radial-gradient(ellipse 110% 100% at 50% 40%,#FFF8E8 0,#F5E8D0 65%,#EAD6B0 100%);color:#542817}
.logo{left:6mm;top:5.5mm;width:27mm}
.head{right:6mm;top:5.8mm;text-align:right;font-family:'Playfair';font-weight:800;font-size:10.5pt;line-height:1.3;color:#FFF8ED}
.head span{display:block;font-family:'Yatra';font-weight:400;font-size:8.5pt;color:#E98A3C}
.dish{left:6mm;top:20mm;width:25mm;height:25mm;border-radius:50%;object-fit:cover;border:.6mm solid #E6B66B}
.them,.us{top:20.5mm;height:18.5mm;border-radius:2.5mm;text-align:center;display:flex;flex-direction:column;justify-content:center}
.them{left:34mm;width:23mm;border:.3mm solid rgba(245,232,208,.45);color:#D9C3A0}
.us{left:59mm;width:31mm;background:linear-gradient(135deg,#F6D597,#E6B66B 55%,#D97835);color:#3a1404}
small{display:block;font-size:5.8pt;font-weight:700;letter-spacing:.1em;text-transform:uppercase}
.them s{font-family:'PoppinsX','Poppins';font-weight:700;font-size:17pt;line-height:1.35;text-decoration-color:#E2553B;text-decoration-thickness:.6mm}
.us strong{font-family:'PoppinsX','Poppins';font-weight:800;font-size:24pt;line-height:1.2}
.us i{font-style:normal;font-size:12pt;vertical-align:super}
.save{left:34mm;width:56mm;top:40.5mm;text-align:center;font-size:9.5pt;font-weight:800;color:#F6D597;font-family:'PoppinsX','Poppins'}
.fine{left:6mm;right:6mm;bottom:6mm;text-align:center;font-size:5.6pt;font-weight:500;line-height:1.4;color:#E6CFA6}
.qr{left:6mm;top:6.5mm;width:30mm;text-align:center}
.qr img{display:block;width:30mm;height:30mm;background:#fff;padding:1.2mm;border:.6mm solid #A94F2C;border-radius:2mm}
.qr b{display:block;margin-top:1.4mm;font-size:6pt;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#A94F2C}
.words{left:40mm;right:6mm;top:6mm}
.mr{font-family:'Yatra';font-size:9pt;line-height:1.35;color:#A94F2C}
h2{font-family:'Playfair';font-weight:800;font-size:11.5pt;line-height:1.15;color:#351607}
.same{margin-top:2mm;font-size:6.8pt;font-weight:600;line-height:1.45}
.code{margin-top:2mm;padding:1.3mm 1mm;border:.35mm dashed #A94F2C;border-radius:1.5mm;background:#FFF8ED;text-align:center;font-size:6.6pt;font-weight:700;color:#351607}
.code em{font-style:normal;font-weight:800;color:#A94F2C;letter-spacing:.06em}
.foot{left:6mm;right:6mm;bottom:6mm;padding-top:1.6mm;border-top:.25mm solid #C99A4E;display:flex;justify-content:space-between;align-items:baseline}
.foot b{font-family:'Playfair';font-weight:800;font-size:11pt;color:#351607}
.foot span{font-size:6.2pt;font-weight:600}
`;
const BLEEDCSS = `@page{size:96mm 60mm;margin:0}body{width:96mm}.card{break-after:page}.card:last-child{break-after:auto}`;

/* ten cards of 90 x 54 mm on A4, with short cut marks outside the grid; centred, so both sides line up */
const marks = [0, 1, 2].map((i) => `<i style="left:${15 + 90 * i}mm;top:6mm;width:.2mm;height:6mm"></i><i style="left:${15 + 90 * i}mm;bottom:6mm;width:.2mm;height:6mm"></i>`).join('')
  + [0, 1, 2, 3, 4, 5].map((i) => `<i style="top:${13.5 + 54 * i}mm;left:6mm;height:.2mm;width:6mm"></i><i style="top:${13.5 + 54 * i}mm;right:6mm;height:.2mm;width:6mm"></i>`).join('');
const sheet = (card) => `<section class="a4">${marks}<div class="grid">${Array(10).fill(`<div class="slot">${card}</div>`).join('')}</div></section>`;
const A4CSS = `
@page{size:210mm 297mm;margin:0}
body{width:210mm}
.a4{position:relative;width:210mm;height:297mm;overflow:hidden;break-after:page}
.a4:last-child{break-after:auto}
.a4>i{position:absolute;background:#000}
.grid{position:absolute;left:15mm;top:13.5mm;display:grid;grid-template-columns:90mm 90mm;grid-auto-rows:54mm}
.slot{position:relative;width:90mm;height:54mm;overflow:hidden}
.slot .card{position:absolute;left:-3mm;top:-3mm}
`;

const require2 = createRequire(path.resolve(here, '../../../Misalhub_crm/package.json'));
if (!fs.existsSync(path.join(here, 'assets/qr-card.png'))) {
  await require2('qrcode').toFile(path.join(here, 'assets/qr-card.png'), 'https://www.misalhub.com/offer?src=bag', { width: 1000, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#241006', light: '#ffffff' } });
}

const browser = await puppeteer.launch({ executablePath: BROWSER, headless: true, args: ['--allow-file-access-from-files'] });
try {
  for (const [out, css, body] of [
    ['../for-print-shop/Misal-Hub-Price-Card-bleed.pdf', BLEEDCSS, front + back],
    ['../Misal-Hub-Price-Card-A4-10up.pdf', A4CSS, sheet(front) + sheet(back)],
  ]) {
    const source = path.join(here, 'card-mini.html');
    fs.writeFileSync(source, `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${CSS}${css}</style></head><body>${body}</body></html>`);
    const tab = await browser.newPage();
    await tab.goto(pathToFileURL(source).href, { waitUntil: 'networkidle0' });
    await tab.evaluate(async () => { await Promise.all([...document.fonts].map((f) => f.load())); await document.fonts.ready; });
    /* anything closer than 2.5 mm to the cut line would be at risk */
    const faults = await tab.evaluate(() => [...document.querySelectorAll('.card')].flatMap((c) => {
      const box = c.getBoundingClientRect(), mm = box.width / 96;
      return [...c.children].filter((e) => { const r = e.getBoundingClientRect(); return r.left < box.left + 5.4 * mm || r.top < box.top + 5.4 * mm || r.right > box.right - 5.4 * mm || r.bottom > box.bottom - 5.4 * mm || e.scrollWidth > e.clientWidth + 1; }).map((e) => e.className || e.tagName);
    }));
    if (faults.length) console.log('LAYOUT FAULTS:', [...new Set(faults)]);
    await tab.pdf({ path: path.join(here, out), printBackground: true, preferCSSPageSize: true });
    await tab.close();
  }
  fs.rmSync(path.join(here, 'card-mini.html'));
} finally {
  await browser.close();
}
