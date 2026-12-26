/**
 * Builds the two printed menu booklets as real PDFs (vector text, embedded fonts), from menu-data.mjs.
 *
 *   npm i puppeteer-core          (anywhere; set PUPPETEER_DIR to that folder if it is not this project)
 *   node print-menus/source/build.mjs
 *   python print-menus/source/check.py "<regular source.pdf>" "<jain source.pdf>"
 *
 * Page: A4 (210 x 297 mm) plus 3 mm bleed on every side = 216 x 303 mm.
 * Text stays at least 12 mm inside the cut line (15 mm from the page edge).
 * Afterwards finish.py writes the two A4 files and the two print-shop files with TrimBox/BleedBox set.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { JAIN, REGULAR, SHOP } from './menu-data.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const requireFrom = createRequire(path.join(process.env.PUPPETEER_DIR || path.resolve(here, '../..'), 'package.json'));
const puppeteer = requireFrom('puppeteer-core');
const BROWSER = process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

const asset = (f) => `assets/${f}`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/* ---------- fonts ---------- */
const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+2212,U+FEFF,U+FFFD';
const EXT = 'U+0100-02BA,U+20A0-20C0,U+2113';
const DEVA = 'U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20B9,U+25CC,U+A830-A839,U+A8E0-A8FF';
const face = (family, file, weight, style, range) =>
  `@font-face{font-family:'${family}';font-weight:${weight};font-style:${style};src:url(fonts/${file}.woff2) format('woff2');unicode-range:${range}}`;
const FONTS = [
  ...[300, 400, 500, 600, 700, 800].flatMap((w) => [face('Poppins', `poppins-latin-${w}-normal`, w, 'normal', LATIN), face('Poppins', `poppins-latin-ext-${w}-normal`, w, 'normal', EXT)]),
  ...[700, 800].flatMap((w) => ['normal', 'italic'].flatMap((st) => [face('Playfair', `playfair-display-latin-${w}-${st}`, w, st, LATIN), face('Playfair', `playfair-display-latin-ext-${w}-${st}`, w, st, EXT)])),
  face('Yatra', 'yatra-one-latin-400-normal', 400, 'normal', LATIN),
  face('Yatra', 'yatra-one-devanagari-400-normal', 400, 'normal', DEVA),
].join('\n');

/* ---------- ornaments (vector) ---------- */
function rangoli(cls) {
  const ring = (n) => Array.from({ length: n }, (_, i) => (360 / n) * i);
  return `<svg class="rg ${cls}" viewBox="-100 -100 200 200"><g fill="none" stroke="currentColor" stroke-width=".7">
  <circle r="96" stroke-dasharray="1 7"/><circle r="84"/><circle r="46"/><circle r="14"/>
  ${ring(16).map((a) => `<path d="M0 -84C13 -70 13 -58 0 -46C-13 -58 -13 -70 0 -84Z" transform="rotate(${a})"/>`).join('')}
  ${ring(8).map((a) => `<path d="M0 -46C15 -34 13 -22 0 -14C-13 -22 -15 -34 0 -46Z" transform="rotate(${a})"/>`).join('')}
  </g></svg>`;
}
const lotus = `<svg class="lotus" viewBox="0 0 240 24"><g fill="none" stroke="currentColor" stroke-width="1.3"><path d="M2 12H84M156 12H238"/><path d="M120 3C127 9 127 15 120 21C113 15 113 9 120 3Z"/><path d="M117 19C106 19 100 14 99 7C108 7 114 11 117 19ZM123 19C134 19 140 14 141 7C132 7 126 11 123 19Z"/></g><g fill="currentColor"><circle cx="90" cy="12" r="2"/><circle cx="150" cy="12" r="2"/></g></svg>`;

/* ---------- pieces ---------- */
/* Yatra One shows joined letters (म्ब, श्त, न्ह) with a loose halant under lang="mr"; lang="hi" shapes them properly. */
const lang = (t) => (t.includes('्') ? 'hi' : 'mr');
const money = (p) => (p == null ? '<em class="sea">Seasonal Price</em>' : `₹${p}`);
const heading = (marathi, title) => `<header class="head"><span class="mr" lang="${lang(marathi)}">${marathi}</span><h2>${esc(title)}</h2>${lotus}</header>`;
const sub = (marathi, title) => `<div class="sub"><h3>${esc(title)}</h3><span class="mr" lang="${lang(marathi)}">${marathi}</span></div>`;
const rows = (list, cls = '') => `<ul class="rows ${cls}">${list.map(([n, p]) => `<li><span class="n">${esc(n)}</span><i></i><span class="p">${money(p)}</span></li>`).join('')}</ul>`;
const cut = (file, cls) => `<div class="cut ${cls}"><img src="${asset(file)}"></div>`;
const round = (file, cls = '') => `<div class="round ${cls}"><img src="${asset(file)}"></div>`;
const framed = (file, cls) => `<div class="framed ${cls}"><img src="${asset(file)}"></div>`;
const foot = (label, n) => `<footer class="foot"><span>${label}</span><span>${SHOP.site} · ${SHOP.phone}</span><span>${n}</span></footer>`;
const page = (theme, body) => `<section class="pg ${theme}">${body}<i class="gem a"></i><i class="gem b"></i><i class="gem c"></i><i class="gem d"></i></section>`;
const veg = '<span class="veg"></span>';

const info = `<dl class="info">
  <div><dt>Shop Timing</dt><dd>${SHOP.timing}</dd></div>
  <div><dt>Contact On</dt><dd>${SHOP.phone}</dd></div>
  <div class="wide"><dt>Address</dt><dd>${SHOP.address.join('<br>')}</dd></div>
  <div><dt>Order Online</dt><dd>${SHOP.site}</dd></div>
</dl>`;

function backPage(label, credits) {
  return page('dark back', `${rangoli('back-motif')}
  <div class="in">
    <img class="logo back-logo" src="${asset('logo.png')}">
    <p class="mr big" lang="hi">पुन्हा भेटू!</p>
    <div class="offer">
      <div>
        <span class="new">Now Delivering</span>
        <h2>10% OFF<br><em>your first order</em></h2>
        <p><b>Same menu prices as dine-in.</b></p>
        <p>Scan to order, or visit ${SHOP.site}<br>Use code <b>MISAL10</b></p>
        <small>Mira Road &amp; Bhayandar. Delivery charge by distance, free from ₹500.</small>
      </div>
      <img class="qr" src="${asset('qr-offer.png')}">
    </div>
    <div class="review">
      <img class="qr" src="${asset('qr-review.png')}">
      <div>
        <span class="stars">★★★★★</span>
        <h2>Loved the misal?</h2>
        <p>Scan and leave Misal Hub a review on Google. It takes less than a minute.</p>
      </div>
    </div>
    ${info}
    <p class="closing">Come hungry. Leave with the taste of Maharashtra.</p>
    <p class="credits">${label}. Photos are for illustration; your plate may look a little different.${credits ? `<br>${credits}` : ''}</p>
  </div>`);
}

/* ---------- the regular menu: 8 pages ---------- */
const R = REGULAR;
const regular = [
  page('dark cover', `
    <div class="cover-photo"><img src="${asset('hero.jpg')}"></div>
    <div class="cover-shade"></div>
    <div class="in">
      <img class="logo" src="${asset('logo.png')}">
      <p class="pill">${veg} Authentic Maharashtrian Flavour</p>
      <h1>Menu</h1>
      <p class="tagline">Taste of Maharashtra</p>
    </div>
    <div class="cover-band"><div class="cover-info">
      <p><b>Shop Timing</b>${SHOP.timing}</p><p><b>Contact On</b>${SHOP.phone}</p><p><b>Order Online</b>${SHOP.site}</p>
    </div><address>${SHOP.address.join(' ')}</address></div>`),

  page('cream', `${rangoli('corner tr')}<div class="in">
    ${heading('मिसळ पाव', 'Misal Pav')}
    <div class="quad">${[
      ['misal-pav', 'Misal Pav'], ['dahi-misal-pav', 'Dahi Misal Pav'], ['vada-misal-pav', 'Vada Misal Pav'], ['cheese-misal-pav', 'Cheese Misal Pav'],
      ['fry-misal-pav', 'Fry Misal Pav'], ['cheese-fry-misal', 'Cheese Fry Misal Pav'], ['only-fry-misal', 'Only Fry Misal'], ['nikahara-misal-pav', 'Nikahara Misal Pav'],
    ].map(([f, n]) => `<figure>${framed(`shop-${f}.jpg`, 'tile')}<figcaption>${n}</figcaption></figure>`).join('')}
    </div>
    ${rows(R.misal, 'misal-rows')}
  </div>${foot('Misal Pav', 2)}`),

  page('dark', `<div class="in usal-page">
    ${heading('उसळ पाव', 'Usal Pav')}
    <div class="pair">
      <figure>${framed('shop-vada-usal-pav.jpg', 'tile')}<figcaption>Vada Usal Pav</figcaption></figure>
      <figure>${framed('shop-only-usal.jpg', 'tile')}<figcaption>Only Usal</figcaption></figure>
    </div>
    <div class="usal-block">
      ${rows(R.usal)}
    </div>
    <div class="feast">
      <div class="feast-head"><div><span class="mr" lang="mr">चुलीवरची मिसळ</span><h3>${R.chulha.name}</h3><p>${R.chulha.group}</p></div><b class="medal">₹${R.chulha.price}</b></div>
      <div class="feast-body">
        <ul>${R.chulha.includes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <div class="feast-photo"><img src="${asset('chulha.png')}"></div>
      </div>
    </div>
  </div>${foot('Usal Pav · Chulha Misal', 3)}`),

  page('cream', `${rangoli('corner bl')}<div class="in">
    ${heading('थाळी', 'Thali')}
    <div class="thalis">${R.thali.map(([n, p, inc, img], i) => `
      <article class="${i % 2 ? 'flip' : ''}">
        ${framed(img, 'plate')}
        <div><h3>${esc(n)}</h3><b class="tag">₹${p}</b><p>${esc(inc)}</p></div>
      </article>`).join('')}
    </div>
  </div>${foot('Thali', 4)}`),

  page('dark', `${rangoli('corner tr')}<div class="in">
    ${heading('कॉम्बो', 'Combo')}
    <div class="combos">${R.combo.map(([n, p, inc]) => `
      <article><h3>${esc(n)}</h3><p>${esc(inc)}</p><b>₹${p}</b></article>`).join('')}
    </div>
    <div class="vp">
      <div>${sub('वडा पाव', 'Vada Pav')}${rows(R.vadapav)}</div>
      ${round('shop-vada-pav.jpg', 'big')}
    </div>
  </div>${foot('Combo · Vada Pav', 5)}`),

  page('cream', `<div class="in">
    ${heading('नाश्ता', 'Snacks')}
    <div class="quad short">
      <figure>${framed('shop-moongdal-bhajiya.jpg', 'tile')}<figcaption>Moongdal Bhajiya</figcaption></figure>
      <figure>${cut('sabudana-vada.png', 'tile')}<figcaption>Sabudana Vada</figcaption></figure>
      <figure>${framed('sabudana.jpg', 'tile')}<figcaption>Sabudana Khichdi</figcaption></figure>
      <figure>${framed('poha.jpg', 'tile')}<figcaption>Kande Pohe</figcaption></figure>
    </div>
    <div class="cols">${rows(R.snacks.slice(0, 8), 'tight')}${rows(R.snacks.slice(8), 'tight')}</div>
    <div class="puri">
      ${round('puri-bhaji.jpg', 'mid')}
      <div>${sub('छोले पुरी', 'Chole Puri / Puri Bhaji')}${rows(R.puri, 'tight')}</div>
    </div>
  </div>${foot('Snacks · Chole Puri / Puri Bhaji', 6)}`),

  page('dark', `<div class="in">
    ${heading('सँडविच', 'Sandwich')}
    <div class="sand">${rows(R.sandwich, 'tight')}${round('masala-grill.jpg', 'big')}</div>
    <div class="paper">
      ${sub('थंड आणि गरम', 'Beverages')}
      <div class="cols">${rows(R.beverages.slice(0, 5), 'tight')}${rows(R.beverages.slice(5), 'tight')}</div>
    </div>
    ${sub('आणखी काही', 'Extras')}
    <div class="cols">${rows(R.extras.slice(0, 4), 'tight')}${rows(R.extras.slice(4), 'tight')}</div>
  </div>${foot('Sandwich · Beverages · Extras', 7)}`),

  backPage('Misal Hub menu', 'Photos from Wikimedia Commons: Puri Bhaji by Ask27 (CC BY-SA 4.0), Grilled Sandwich by Quickspicerecipes (CC BY-SA 4.0); cropped.'),
];

/* ---------- the Jain menu: 4 pages ---------- */
const J = JAIN;
const jainBadge = `<p class="jain-badge">${veg} Jain Menu</p>`;
const jain = [
  page('dark jcover', `${rangoli('jc-motif')}<div class="in">
    <img class="logo" src="${asset('logo.png')}">
    <div class="arch"><img src="${asset('hero.jpg')}"></div>
    <div class="jc-card">
      <p class="mr" lang="mr">जैन मेनू</p>
      <h1>${veg} Jain Menu</h1>
      <p>${J.note}</p>
    </div>
    <div class="jc-info"><p>Shop Timing: ${SHOP.timing} · Contact On: ${SHOP.phone} · Order Online: ${SHOP.site}</p><address>${SHOP.address.join(' ')}</address></div>
  </div>`),

  page('dark', `${rangoli('corner tr')}<div class="in">
    ${jainBadge}
    ${heading('मिसळ पाव', 'Misal Pav')}
    ${rows(J.misal, 'roomy')}
    <div class="jusal">
      ${framed('usal.jpg', 'jphoto')}
      <div>${sub('उसळ पाव', 'Usal Pav')}${rows(J.usal, 'roomy')}</div>
    </div>
  </div>${foot('Jain Menu · Misal Pav · Usal Pav', 2)}`),

  page('cream', `${rangoli('corner bl')}<div class="in">
    ${jainBadge}
    ${heading('नाश्ता', 'Snacks')}
    <div class="duo three">
      <figure>${framed('sabudana.jpg', 'tile')}<figcaption>Sabudana Khichdi</figcaption></figure>
      <figure>${framed('poha.jpg', 'tile')}<figcaption>Poha</figcaption></figure>
      <figure>${framed('shop-moongdal-jain.jpg', 'tile')}<figcaption>Moong Dal Bhaji</figcaption></figure>
    </div>
    ${rows(J.snacks)}
    <div class="jsand">${sub('सँडविच', 'Sandwich')}${rows(J.sandwich)}</div>
  </div>${foot('Jain Menu · Snacks · Sandwich', 3)}`),

  backPage('Misal Hub Jain menu', ''),
];

/* ---------- styles ---------- */
const CSS = `
${FONTS}
@page{size:216mm 303mm;margin:0}
*{margin:0;padding:0;box-sizing:border-box}
html,body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:'Poppins';color:#F5E8D0;width:216mm}
ul{list-style:none}
em{font-style:italic}
.pg{position:relative;width:216mm;height:303mm;overflow:hidden;break-after:page}
.pg:last-child{break-after:auto}
.dark{--bg:#351607;--ink:#F5E8D0;--strong:#FFF8ED;--accent:#E6B66B;--line:rgba(230,182,107,.55);--mr:#D97835;background:#351607;color:var(--ink)}
.cream{--bg:#F5E8D0;--ink:#542817;--strong:#351607;--accent:#A94F2C;--line:rgba(84,40,23,.45);--mr:#A94F2C;background:#F5E8D0;color:var(--ink)}
.in{position:absolute;left:16mm;right:16mm;top:15mm;bottom:15mm}
.mr{font-family:'Yatra';color:var(--mr)}
h1,h2,h3{font-family:'Playfair';font-weight:800;color:var(--strong);line-height:1.12}
.rg{position:absolute;color:var(--accent);opacity:.16;pointer-events:none}
.corner{width:120mm;height:120mm}.corner.tr{right:-60mm;top:-60mm}.corner.bl{left:-65mm;bottom:-65mm}
.head{text-align:center;margin-bottom:6mm}
.head .mr{display:block;font-size:15pt;line-height:1.3}
.head h2{font-size:33pt}
.lotus{display:block;width:62mm;margin:1.5mm auto 0;color:var(--accent)}
.sub{display:flex;align-items:baseline;gap:4mm;border-bottom:.35mm solid var(--line);padding-bottom:1.5mm;margin-bottom:1.5mm}
.sub h3{font-size:19pt}.sub .mr{font-size:12pt}
.rows li{display:flex;align-items:baseline;gap:2.5mm;padding:2.7mm 0}
.rows .n{font-family:'Playfair';font-weight:700;font-size:13pt;color:var(--strong)}
.rows i{flex:1;min-width:4mm;border-bottom:.6mm dotted var(--line);transform:translateY(-.8mm)}
.rows .p{font-weight:700;font-size:13pt;color:var(--accent);white-space:nowrap;font-variant-numeric:lining-nums tabular-nums}
.rows .sea{font-family:'Playfair';font-weight:700;font-size:11pt}
.rows.tight li{padding:1.55mm 0}.rows.tight .n{font-size:11.5pt}.rows.tight .p{font-size:11.5pt}.rows.tight .sea{font-size:10pt}
.rows.roomy li{padding:3.9mm 0}.rows.roomy .n{font-size:14pt}.rows.roomy .p{font-size:14pt}
.cols{display:grid;grid-template-columns:1fr 1fr;column-gap:9mm;align-items:start}
.foot{position:absolute;left:16mm;right:16mm;bottom:9.5mm;display:flex;justify-content:space-between;font-size:7.5pt;font-weight:500;letter-spacing:.12em;text-transform:uppercase;color:var(--accent)}
.foot span:nth-child(2){letter-spacing:.04em;text-transform:none}
.pg:not(.cover):not(.jcover):not(.back) .in{bottom:21mm}
.veg{display:inline-block;width:4mm;height:4mm;border:.55mm solid #2E9E41;border-radius:.6mm;position:relative;background:#FFF8ED;flex:none}
.veg::after{content:'';position:absolute;inset:.65mm;border-radius:50%;background:#2E9E41}

/* pictures */
.cut{display:flex;align-items:center;justify-content:center}
.cut img{display:block;max-width:100%;max-height:100%}
.framed{overflow:hidden;border-radius:4mm;border:.5mm solid var(--accent)}
.framed img,.round img{display:block;width:100%;height:100%;object-fit:cover}
.round{border-radius:50%;overflow:hidden;border:1mm solid var(--accent);flex:none}
.quad{display:grid;grid-template-columns:repeat(4,1fr);gap:3.5mm 3mm;margin-bottom:4mm}
.quad figure,.pair figure,.duo figure{text-align:center}
.quad .tile{height:38mm;width:100%}
.quad.short .tile{height:38mm}
.quad .cut.tile{border-radius:4mm;background:radial-gradient(circle at 50% 55%,#8a4a24 0,#542817 45%,#2A1207 100%);padding:1.5mm;border:.5mm solid var(--accent)}
.quad .cut.tile img{max-height:100%;max-width:100%;min-height:0;object-fit:contain;width:100%;height:100%}
.quad figcaption{font-size:8.6pt;margin-top:1.3mm}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin-bottom:4mm}
.pair .tile{height:66mm;width:100%}
figcaption{margin-top:1.8mm;font-family:'Playfair';font-style:italic;font-weight:700;font-size:10pt;color:var(--strong)}
.misal-rows li{padding:2.1mm 0}

/* cover */
.pg.cover{background:#351607}
.cover-photo{position:absolute;left:0;right:0;top:76mm;bottom:0}
.cover-photo img{width:100%;height:100%;object-fit:cover;object-position:50% 62%}
.cover-shade{position:absolute;left:0;right:0;top:75mm;height:60mm;background:linear-gradient(#351607 0,rgba(53,22,7,.75) 35%,rgba(53,22,7,0) 100%)}
.cover .in{text-align:center;bottom:auto}
.cover .logo{display:block;width:104mm;margin:0 auto}
.pill{display:inline-flex;align-items:center;gap:2.5mm;margin-top:4mm;padding:2mm 6mm;border:.35mm solid #E6B66B;border-radius:20mm;font-size:8.5pt;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:#E6B66B}
.cover h1{font-size:58pt;margin-top:0;letter-spacing:.01em}
.tagline{font-family:'Playfair';font-style:italic;font-weight:700;font-size:16pt;color:#E6B66B;margin-top:0}
.cover-arch{width:140mm;height:152mm;margin:6mm auto 0;padding:2.6mm;border:.5mm solid #E6B66B;border-radius:70mm 70mm 6mm 6mm}
.cover-arch img{display:block;width:100%;height:100%;object-fit:cover;border-radius:67mm 67mm 4mm 4mm}
.cover-band{position:absolute;left:0;right:0;bottom:0;height:42mm;background:#241006;border-top:.8mm solid #E6B66B;padding:6mm 15mm 0;text-align:center}
.cover-info{display:flex;justify-content:space-between;gap:4mm}
.cover-info p{flex:1;font-weight:700;font-size:13pt;color:#FFF8ED}
.cover-info b{display:block;font-size:7.5pt;letter-spacing:.2em;text-transform:uppercase;color:#E6B66B;margin-bottom:1mm;font-weight:600}
.cover-band address{font-style:normal;font-size:9.5pt;margin-top:4mm;color:#F5E8D0}

/* usal + chulha */
.usal-page .head{margin-bottom:4mm}
.feast{margin-top:5mm;border:.5mm solid #E6B66B;border-radius:5mm;padding:6mm 7mm 4mm;background:#2A1207}
.feast-head{display:flex;justify-content:space-between;align-items:center;gap:5mm}
.feast-head .mr{font-size:12pt}.feast-head h3{font-size:28pt}.feast-head p{font-size:9pt;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:#E6B66B}
.medal{display:flex;align-items:center;justify-content:center;width:31mm;height:31mm;border-radius:50%;background:#E6B66B;color:#241006;font-size:19pt;font-weight:800;border:1.2mm double #351607;flex:none}
.feast-body{display:flex;gap:5mm;align-items:center;margin-top:3mm}
.feast-body ul{flex:1}
.feast-body li{display:flex;align-items:center;gap:3mm;padding:1.35mm 0;font-size:11.5pt;font-weight:500;color:#FFF8ED;border-bottom:.2mm solid rgba(230,182,107,.25)}
.feast-body li::before{content:'';width:1.8mm;height:1.8mm;background:#D97835;transform:rotate(45deg)}
.feast-photo{width:72mm;height:74mm;border-radius:4mm;background:radial-gradient(circle,#FFF8ED 0,#F5E8D0 55%,#E6B66B 100%);display:flex;align-items:center;justify-content:center;padding:2mm}
.feast-photo img{max-width:100%;max-height:100%}

/* thali */
.thalis article{display:flex;align-items:center;gap:8mm;height:76mm;border-bottom:.35mm solid var(--line)}
.thalis article:last-child{border-bottom:0}
.thalis article.flip{flex-direction:row-reverse;text-align:right}
.thalis .plate{width:80mm;height:66mm;flex:none}
.thalis article>div:last-child{flex:1}
.thalis h3{font-size:19pt}
.thalis .tag{display:inline-block;margin:2mm 0 3mm;padding:1mm 5mm;border-radius:20mm;background:#A94F2C;color:#FFF8ED;font-size:14pt;font-weight:700}
.thalis article>div:last-child p{font-size:11.5pt;line-height:1.75;font-weight:500}

/* combo + vada pav */
.combos{display:grid;grid-template-columns:1fr 1fr;gap:5mm}
.combos article{display:flex;flex-direction:column;min-height:55mm;padding:5mm;border:.5mm dashed var(--line);border-radius:4mm;background:#2A1207;text-align:center;align-items:center}
.combos h3{font-size:14.5pt}
.combos p{font-size:9.5pt;line-height:1.6;margin:3mm 0}
.combos b{margin-top:auto;font-size:21pt;font-weight:800;color:#E6B66B}
.vp{display:flex;gap:8mm;align-items:center;margin-top:9mm}
.vp>div:first-child{flex:1}
.round.big{width:54mm;height:54mm}.round.mid{width:48mm;height:48mm}

/* snacks + puri */
.puri{display:flex;gap:8mm;align-items:center;margin-top:7mm}
.puri>div:last-child{flex:1}

/* sandwich, beverages, extras */
.pg .sand{display:flex;gap:7mm;align-items:center;margin-top:-2mm}
.sand .rows{flex:1}
.sand .round.big{width:48mm;height:48mm}
/* the longest drink name stays on one line */
.paper .cols{column-gap:7mm}.paper .rows .n{font-size:11pt}.paper .rows .sea{font-size:9pt}
.paper{--ink:#542817;--strong:#351607;--accent:#A94F2C;--line:rgba(84,40,23,.45);--mr:#A94F2C;background:#F5E8D0;border-radius:4mm;padding:4mm 6mm;margin:5mm 0}

/* jain */
.jcover .in{text-align:center}
.jc-motif{width:230mm;height:230mm;left:-7mm;top:30mm}
.jcover .logo{display:block;width:104mm;margin:2mm auto 0}
.arch{width:122mm;height:140mm;margin:8mm auto 0;padding:3mm;border:.5mm solid #E6B66B;border-radius:61mm 61mm 6mm 6mm;position:relative}
.arch img{width:100%;height:100%;object-fit:cover;object-position:50% 72%;border-radius:58mm 58mm 4mm 4mm}
.jc-card{position:relative;width:150mm;margin:-14mm auto 0;padding:5mm 6mm 6mm;border-radius:5mm;background:#F5E8D0;border-bottom:1.6mm solid #2E9E41}
.jc-card .mr{font-size:14pt;color:#A94F2C}
.jc-card h1{display:flex;align-items:center;justify-content:center;gap:5mm;font-size:42pt;color:#351607}
.jc-card h1 .veg{width:9mm;height:9mm;border-width:1.1mm}.jc-card h1 .veg::after{inset:1.4mm}
.jc-card p:last-child{font-size:9.5pt;font-weight:600;color:#542817}
.jc-info{position:absolute;left:0;right:0;bottom:1mm;font-size:9.5pt;color:#FFF8ED;font-weight:500}
.jc-info address{font-style:normal;font-size:8.5pt;margin-top:1.5mm;color:#E6B66B}
.jain-badge{display:flex;width:max-content;margin:0 auto 3mm;align-items:center;gap:2.5mm;padding:1.4mm 5mm;border:.4mm solid #2E9E41;border-radius:20mm;font-size:8.5pt;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:var(--strong)}
.jusal{display:flex;gap:7mm;align-items:center;margin-top:13mm}
.jusal>div:last-child{flex:1}
.jphoto{width:80mm;height:60mm;flex:none}
.duo{display:grid;grid-template-columns:1fr 1fr;gap:6mm;margin-bottom:3mm}
.duo .tile{height:52mm}
.duo.three{grid-template-columns:repeat(3,1fr);gap:4mm}
.duo.three .tile{height:50mm}
.jsand{margin-top:6mm}

/* back page */
.back .in{text-align:center;display:flex;flex-direction:column;align-items:center}
.back-motif{width:200mm;height:200mm;right:-110mm;top:-90mm}
.back-logo{width:70mm}
.mr.big{font-size:18pt;margin-top:1mm;color:#E6B66B}
.offer,.review{display:flex;align-items:center;gap:8mm;width:100%;border-radius:6mm;text-align:left}
.offer{margin-top:4mm;padding:6mm 8mm;background:linear-gradient(135deg,#F0C987,#E6B66B 45%,#D97835);color:#241006}
.offer>div,.review>div{flex:1}
.offer .new{display:inline-block;padding:1.2mm 4.5mm;border-radius:20mm;background:#351607;color:#FFF8ED;font-size:8.5pt;font-weight:700;letter-spacing:.2em;text-transform:uppercase}
.offer h2{font-size:25pt;color:#241006;margin-top:3mm}.offer h2 em{color:#7A2B12}
.offer p{font-size:10pt;margin-top:2.5mm;font-weight:500;line-height:1.6}
.offer small{display:block;font-size:8pt;font-weight:600;margin-top:2.5mm}
.qr{width:47mm;height:47mm;padding:2.5mm;background:#fff;border-radius:3mm;flex:none}
.review{margin-top:5mm;padding:5mm 8mm;background:#F5E8D0;color:#542817}
.review .qr{width:40mm;height:40mm;border:.4mm solid #E6B66B}
.review .stars{display:block;color:#C8861F;font-size:17pt;letter-spacing:.12em;line-height:1.2}
.review h2{font-size:21pt;color:#351607}
.review p{font-size:10pt;font-weight:500;margin-top:2mm;line-height:1.6}
.info{display:grid;grid-template-columns:1fr 1fr;gap:3mm;width:100%;margin-top:5mm}
.info div{border:.35mm solid rgba(230,182,107,.45);border-radius:3mm;padding:2.8mm 4mm}
.info dt{font-size:7.5pt;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:#E6B66B;margin-bottom:.8mm}
.info dd{font-size:11pt;font-weight:600;color:#FFF8ED;line-height:1.45}
.info .wide dd{font-size:9pt}
.closing{font-family:'Playfair';font-style:italic;font-weight:700;font-size:13.5pt;color:#FFF8ED;margin-top:6mm}
.credits{margin-top:auto;font-size:6.8pt;line-height:1.6;color:#E6B66B}

/* finish: soft light on the paper, a double gold frame and a diamond in each corner, on every page */
.pg.dark{background:radial-gradient(ellipse 120% 80% at 50% 22%,#4a2210 0,#351607 55%,#270f04 100%)}
.pg.cream{background:radial-gradient(ellipse 120% 85% at 50% 30%,#FDF5E2 0,#F5E8D0 60%,#EBD8B4 100%)}
.pg::after{content:'';position:absolute;inset:8mm;border:.45mm solid #C99A4E;outline:.2mm solid #C99A4E;outline-offset:-1.6mm;border-radius:1mm;pointer-events:none}
.gem{position:absolute;width:3.2mm;height:3.2mm;background:#C99A4E;transform:rotate(45deg);z-index:3}
.gem.a{left:6.4mm;top:6.4mm}.gem.b{right:6.4mm;top:6.4mm}.gem.c{left:6.4mm;bottom:6.4mm}.gem.d{right:6.4mm;bottom:6.4mm}
.foot{bottom:11.5mm}
.cover-band{left:8mm;right:8mm;bottom:8mm;height:36mm;padding:5mm 8mm 0}
.cover-band address{margin-top:3mm}
`;

const html = (title, pages) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>${CSS}</style></head><body>${pages.join('\n')}</body></html>`;

const browser = await puppeteer.launch({ executablePath: BROWSER, headless: true, args: ['--allow-file-access-from-files'] });
try {
  for (const [file, title, pages] of [['regular', 'Misal Hub Menu', regular], ['jain', 'Misal Hub Jain Menu', jain]]) {
    const source = path.join(here, `${file}.html`);
    fs.writeFileSync(source, html(title, pages));
    const tab = await browser.newPage();
    await tab.setViewport({ width: 816, height: 1145 });
    await tab.goto(pathToFileURL(source).href, { waitUntil: 'networkidle0' });
    await tab.evaluate(async () => { await Promise.all([...document.fonts].map((f) => f.load())); await document.fonts.ready; });
    /* anything that sticks out of its page or runs into the footer is a layout fault: report it */
    const faults = await tab.evaluate(() => [...document.querySelectorAll('.pg')].flatMap((pg, i) => {
      const box = pg.getBoundingClientRect();
      const foot = pg.querySelector('.foot')?.getBoundingClientRect();
      const mm = box.width / 216;
      return [...pg.querySelectorAll('.in :is(li, h1, h2, h3, p, b, dd, figcaption, .round, .cut, .framed, .cover-arch, .feast)')].flatMap((el) => {
        const r = el.getBoundingClientRect();
        const out = r.left < box.left + 14 * mm || r.right > box.right - 14 * mm || r.bottom > box.bottom - 14 * mm || (foot && r.bottom > foot.top - mm);
        return out ? [`page ${i + 1}: ${el.className || el.tagName} "${el.textContent.trim().slice(0, 40)}" ${Math.round((r.bottom - box.top) / mm)}mm`] : [];
      });
    }));
    console.log(file, faults.length ? `LAYOUT FAULTS:\n${faults.join('\n')}` : 'layout inside safe area');
    await tab.pdf({ path: path.join(here, `${file}.raw.pdf`), width: '216mm', height: '303mm', printBackground: true, preferCSSPageSize: true });
    await tab.close();
  }
} finally {
  await browser.close();
}
execFileSync('python', [path.join(here, 'finish.py')], { stdio: 'inherit' });
