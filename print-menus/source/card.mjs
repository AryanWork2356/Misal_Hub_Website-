/**
 * The "we deliver ourselves" card that goes into every order bag. A6, two sides.
 *   PUPPETEER_DIR=<folder with puppeteer-core> node print-menus/source/card.mjs
 * Writes print-menus/for-print-shop/Misal-Hub-Delivery-Card-bleed.pdf (111 x 154 mm, 3 mm bleed)
 * and    print-menus/Misal-Hub-Delivery-Card-A4-4up.pdf (four per A4 sheet, for your own printer).
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const puppeteer = createRequire(path.join(process.env.PUPPETEER_DIR || path.resolve(here, '../..'), 'package.json'))('puppeteer-core');
const BROWSER = process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

const face = (family, file, weight, style = 'normal') => `@font-face{font-family:'${family}';font-weight:${weight};font-style:${style};src:url(fonts/${file}.woff2) format('woff2')}`;
const FONTS = [
  ...[500, 600, 700, 800].map((w) => face('Poppins', `poppins-latin-${w}-normal`, w)),
  face('PoppinsX', 'poppins-latin-ext-800-normal', 800), face('PoppinsX', 'poppins-latin-ext-700-normal', 700),
  face('Playfair', 'playfair-display-latin-800-normal', 800), face('Playfair', 'playfair-display-latin-800-italic', 800, 'italic'),
  face('Yatra', 'yatra-one-devanagari-400-normal', 400),
].join('');

const tick = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  plate: tick('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>'),
  scooter: tick('<circle cx="6" cy="17" r="2.6"/><circle cx="18" cy="17" r="2.6"/><path d="M8.6 17H15l2-7h-3M15 6h2.5L19 14M3.5 13h7v4"/>'),
  gift: tick('<path d="M4 11h16v9H4zM3 7.5h18V11H3zM12 7.5V20M12 7.5C9 7.5 7.5 6 8 4.6c.7-1.700 3.3-.9 4 2.9.7-3.8 3.3-4.6 4-2.9.5 1.4-1 2.9-4 2.9z"/>'),
};

const front = `<section class="card dark">
  <div class="frame"></div>
  <img class="logo" src="assets/logo.png">
  <p class="mr" lang="hi">आता घरपोच!</p>
  <h1>We deliver<br><em>ourselves now.</em></h1>
  <div class="ticket">
    <small>Order direct and save</small>
    <strong>₹50–100</strong>
    <span>on your food, compared with<br>Zomato and Swiggy</span>
  </div>
  <ul>
    <li>${ICON.plate}<div><b>Same rates as dine-in</b><span>No app mark-up on the menu price</span></div></li>
    <li>${ICON.scooter}<div><b>Only delivery charge extra</b><span>And it is free above ₹500</span></div></li>
  </ul>
  <p class="turn">Turn over to order &rarr;</p>
</section>`;

const back = `<section class="card cream">
  <div class="frame"></div>
  <p class="mr" lang="hi">पुढच्या वेळी,</p>
  <h2>Order straight<br>from our kitchen</h2>
  <div class="qrbox"><i></i><i></i><i></i><i></i><img src="assets/qr-card.png"></div>
  <p class="scan">Scan with your phone camera</p>
  <div class="coupon">
    ${ICON.gift}
    <div><b>10% OFF your first order</b><span>Use code <em>MISAL10</em></span></div>
  </div>
  <p class="site">misalhub.com</p>
  <p class="meta">Call 90041 67448 &middot; Mira Road &amp; Bhayandar, within 5 km</p>
  <p class="thanks"><span lang="hi">धन्यवाद!</span> Thank you for choosing Misal Hub.</p>
</section>`;

const CSS = `${FONTS}
*{margin:0;padding:0;box-sizing:border-box}
html,body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:'Poppins','PoppinsX'}
ul{list-style:none}
em{font-style:italic}
.card{position:relative;width:111mm;height:154mm;overflow:hidden;text-align:center;display:flex;flex-direction:column;align-items:center;padding:10mm 10mm 9mm}
.dark{background:radial-gradient(ellipse 120% 75% at 50% 18%,#552811 0,#351607 55%,#240e03 100%);color:#F5E8D0}
.cream{background:radial-gradient(ellipse 120% 80% at 50% 30%,#FFF8E8 0,#F5E8D0 62%,#EAD6B0 100%);color:#542817}
.frame{position:absolute;inset:6.5mm;border:.4mm solid #C99A4E;outline:.18mm solid #C99A4E;outline-offset:-1.3mm;border-radius:1mm}
.card>*:not(.frame){position:relative}
.logo{width:58mm;margin-top:.5mm}
.mr{font-family:'Yatra';font-size:16pt;line-height:1.3}
.dark .mr{color:#E98A3C;margin-top:2.5mm}
h1,h2{font-family:'Playfair';font-weight:800;line-height:1.06}
h1{font-size:25pt;color:#FFF8ED}h1 em{color:#E6B66B}
.ticket{width:100%;margin-top:6mm;padding:3mm 4mm 3.4mm;border-radius:4mm;color:#241006;background:linear-gradient(135deg,#F6D597,#E6B66B 50%,#D97835);
  -webkit-mask:radial-gradient(circle 3mm at 0 50%,transparent 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 3mm at 100% 50%,transparent 98%,#000) right/51% 100% no-repeat}
.ticket small{display:block;font-size:7pt;font-weight:700;letter-spacing:.22em;text-transform:uppercase}
.ticket strong{display:block;font-family:'PoppinsX','Poppins';font-weight:800;font-size:34pt;line-height:1.12;color:#4a1906}
.ticket span{display:block;font-size:8pt;font-weight:600;line-height:1.45}
ul{width:100%;margin-top:7mm;text-align:left}
li{display:flex;gap:3.5mm;align-items:center;padding:2.2mm 1mm;border-bottom:.2mm solid rgba(230,182,107,.3)}
li:last-child{border-bottom:0}
li svg{width:8mm;height:8mm;flex:none;color:#E6B66B}
li b{display:block;font-size:10pt;font-weight:700;color:#FFF8ED;line-height:1.3}
li span{display:block;font-size:7.6pt;font-weight:500;color:#E6CFA6}
.turn{margin-top:auto;font-size:7pt;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#E6B66B}
.cream .mr{color:#A94F2C;margin-top:1.5mm}
h2{font-size:21pt;color:#351607}
.qrbox{margin-top:4.5mm;padding:4mm;position:relative}
.qrbox img{display:block;width:52mm;height:52mm;background:#fff;padding:2mm;border-radius:2mm}
.qrbox i{position:absolute;width:8mm;height:8mm;border:1mm solid #A94F2C}
.qrbox i:nth-child(1){left:0;top:0;border-right:0;border-bottom:0;border-radius:2.5mm 0 0 0}
.qrbox i:nth-child(2){right:0;top:0;border-left:0;border-bottom:0;border-radius:0 2.5mm 0 0}
.qrbox i:nth-child(3){left:0;bottom:0;border-right:0;border-top:0;border-radius:0 0 0 2.5mm}
.qrbox i:nth-child(4){right:0;bottom:0;border-left:0;border-top:0;border-radius:0 0 2.5mm 0}
.scan{font-size:7pt;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#A94F2C;margin-top:2mm}
.coupon{display:flex;align-items:center;gap:4mm;width:100%;margin-top:4mm;padding:2.8mm 4mm;border:.55mm dashed #A94F2C;border-radius:3.5mm;text-align:left;background:#FFF8ED}
.coupon svg{width:9mm;height:9mm;color:#A94F2C;flex:none}
.coupon b{display:block;font-size:11pt;font-weight:800;color:#351607;line-height:1.3}
.coupon span{display:block;font-size:8pt;font-weight:600}
.coupon em{font-style:normal;font-weight:800;color:#A94F2C;letter-spacing:.08em}
.site{margin-top:auto;font-family:'Playfair';font-weight:800;font-size:17pt;color:#351607}
.meta{font-size:7pt;font-weight:600}
.thanks{font-size:7pt;font-weight:500;margin-top:1.2mm;color:#8a5a3c}
.thanks span{font-family:'Yatra';font-size:8.5pt;color:#A94F2C}
`;

/* four A6 cards on each A4 side, cut lines between them. Front and back grids are both centred, so double-sided printing lines up. */
const sheet = (card) => `<section class="a4">${Array(4).fill(`<div class="slot">${card}</div>`).join('')}<i class="h"></i><i class="v"></i></section>`;
const A4CSS = `
@page{size:210mm 297mm;margin:0}
body{width:210mm}
.a4{position:relative;width:210mm;height:297mm;display:grid;grid-template-columns:105mm 105mm;grid-template-rows:148.5mm 148.5mm;overflow:hidden;break-after:page}
.a4:last-child{break-after:auto}
.slot{position:relative;width:105mm;height:148.5mm;overflow:hidden}
.slot .card{position:absolute;left:-3mm;top:-2.75mm}
.a4>i{position:absolute;background:#fff}
.a4>i.h{left:0;right:0;top:148.4mm;height:.2mm}
.a4>i.v{top:0;bottom:0;left:104.9mm;width:.2mm}
`;
const BLEEDCSS = `@page{size:111mm 154mm;margin:0}body{width:111mm}.card{break-after:page}.card:last-child{break-after:auto}`;

const require2 = createRequire(path.resolve(here, '../../../Misalhub_crm/package.json'));
if (!fs.existsSync(path.join(here, 'assets/qr-card.png'))) {
  await require2('qrcode').toFile(path.join(here, 'assets/qr-card.png'), 'https://www.misalhub.com/offer?src=bag', { width: 1000, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#241006', light: '#ffffff' } });
}

const browser = await puppeteer.launch({ executablePath: BROWSER, headless: true, args: ['--allow-file-access-from-files'] });
try {
  for (const [out, css, body] of [
    ['../for-print-shop/Misal-Hub-Delivery-Card-bleed.pdf', BLEEDCSS, front + back],
    ['../Misal-Hub-Delivery-Card-A4-4up.pdf', A4CSS, sheet(front) + sheet(back)],
  ]) {
    const source = path.join(here, 'card.html');
    fs.writeFileSync(source, `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${CSS}${css}</style></head><body>${body}</body></html>`);
    const tab = await browser.newPage();
    await tab.goto(pathToFileURL(source).href, { waitUntil: 'networkidle0' });
    await tab.evaluate(async () => { await Promise.all([...document.fonts].map((f) => f.load())); await document.fonts.ready; });
    const faults = await tab.evaluate(() => [...document.querySelectorAll('.card')].flatMap((c) => {
      const box = c.getBoundingClientRect(), mm = box.width / 111;
      return [...c.querySelectorAll('p, h1, h2, li, .ticket, .coupon, .qrbox, .logo')].filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > box.bottom - 8 * mm || r.right > box.right - 8 * mm; }).map((e) => e.textContent.trim().slice(0, 30));
    }));
    if (faults.length) console.log('LAYOUT FAULTS:', [...new Set(faults)]);
    await tab.pdf({ path: path.join(here, out), printBackground: true, preferCSSPageSize: true });
    await tab.close();
  }
  fs.rmSync(path.join(here, 'card.html'));
} finally {
  await browser.close();
}
