/**
 * Counter stand (A5) asking customers to scan and leave a Google review.
 *   PUPPETEER_DIR=<folder with puppeteer-core> node print-menus/source/review-stand.mjs
 * Writes, in print-menus/review-stand/:
 *   Misal-Hub-Review-Stand-A5.pdf                  one stand, A5
 *   Misal-Hub-Review-Stand-print-shop.pdf          154 x 216 mm, 3 mm bleed
 *   Misal-Hub-Review-Stand-A4-2-per-sheet.pdf      two stands on A4, for your own printer
 * Google does not allow rewards for reviews, so the stand offers none.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const puppeteer = createRequire(path.join(process.env.PUPPETEER_DIR || path.resolve(here, '../..'), 'package.json'))('puppeteer-core');
const BROWSER = process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const OUT = path.resolve(here, '../review-stand');

const face = (file, weight) => `@font-face{font-family:'Baloo';font-weight:${weight};src:url(fonts/${file}.woff2) format('woff2')}`;
const FONTS = [600, 800].flatMap((w) => ['latin', 'latin-ext', 'devanagari'].map((set) => face(`baloo-2-${set}-${w}-normal`, w))).join('');

const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const CAMERA = icon('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/>');
const SCAN = icon('<path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4"/><path d="M8 8h3v3H8zM13 13h3v3h-3zM14 8h2v2M8 14v2h2"/>');
const WRITE = icon('<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1z"/><path d="M14.5 6.5l3 3M12 20h8"/>');
const STAR = '<svg class="star" viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.5 7 .9-5.1 4.9 1.3 7-6.3-3.4-6.3 3.4 1.3-7L1.9 9.2l7-.9z"/></svg>';

const step = (n, svg, en, mr) => `<div class="step"><div class="dot">${svg}<b>${n}</b></div><p>${en}</p><small>${mr}</small></div>`;

const html = `<!doctype html><html lang="mr"><head><meta charset="utf-8"><style>
${FONTS}
@page{size:154mm 216mm;margin:0}
*{margin:0;padding:0;box-sizing:border-box}
html,body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{width:154mm;height:216mm;overflow:hidden;position:relative;font-family:'Baloo';color:#fff;text-align:center;
  background:linear-gradient(180deg,#571c0b 0,#571c0b 71mm,#7c2810 128mm,#2a0d04 216mm)}
.photo{position:absolute;left:0;top:0;width:154mm;height:70mm;object-fit:cover;object-position:50% 58%}
.fade{position:absolute;left:0;top:0;width:154mm;height:71mm;background:linear-gradient(180deg,rgba(35,11,3,.25) 0,rgba(35,11,3,0) 35%,rgba(58,17,6,.88) 80%,#571c0b 100%)}
.brand{position:absolute;left:39mm;top:0;width:76mm;padding:8mm 5mm 3.5mm;background:#1b0a03;border-radius:0 0 7mm 7mm;border:.7mm solid #F2B632;border-top:0}
.brand img{display:block;width:100%}
h1{position:absolute;left:0;right:0;top:48mm;font-weight:800;font-size:44pt;line-height:1.25;color:#FFC53D;text-shadow:0 1mm 3mm rgba(0,0,0,.65)}
h2{position:absolute;left:0;right:0;top:68.5mm;font-weight:600;font-size:17pt;letter-spacing:.3mm}
.card{position:absolute;left:31mm;top:84mm;width:92mm;height:91mm;background:#fff;border-radius:7mm;border:1.6mm solid #F2B632;box-shadow:0 3mm 9mm rgba(0,0,0,.45)}
.ribbon{position:absolute;left:36mm;width:82mm;top:79.5mm;height:10mm;line-height:10mm;background:#D42416;border-radius:5mm;font-weight:800;font-size:13pt;letter-spacing:.5mm;box-shadow:0 1.5mm 4mm rgba(0,0,0,.35);z-index:2}
.qr{position:absolute;left:10.4mm;top:7mm;width:68mm;height:68mm}
.corner{position:absolute;width:11mm;height:11mm;border:1.5mm solid #D42416}
.c1{left:5mm;top:5mm;border-right:0;border-bottom:0;border-radius:3mm 0 0 0}
.c2{right:5mm;top:5mm;border-left:0;border-bottom:0;border-radius:0 3mm 0 0}
.c3{left:5mm;top:66mm;border-right:0;border-top:0;border-radius:0 0 0 3mm}
.c4{right:5mm;top:66mm;border-left:0;border-top:0;border-radius:0 0 3mm 0}
.stars{position:absolute;left:0;right:0;top:77.5mm;display:flex;justify-content:center;gap:1.6mm}
.star{width:8.4mm;height:8.4mm;fill:#FFB400}
.steps{position:absolute;left:12mm;right:12mm;top:178.5mm;display:flex}
.steps::before{content:'';position:absolute;left:28mm;right:28mm;top:6mm;border-top:.7mm dashed #F2B632}
.step{flex:1;position:relative}
.dot{position:relative;width:12.5mm;height:12.5mm;margin:0 auto 1mm;border-radius:50%;background:#FFC53D;color:#3a1206;display:flex;align-items:center;justify-content:center}
.dot svg{width:7.6mm;height:7.6mm}
.dot b{position:absolute;right:-1.6mm;top:-1.4mm;width:5mm;height:5mm;line-height:5.2mm;border-radius:50%;background:#D42416;color:#fff;font-size:8.5pt;font-weight:800}
.step p{font-weight:800;font-size:10.5pt;line-height:1.2}
.step small{display:block;font-weight:600;font-size:9.5pt;color:#FFD98A;line-height:1.3}
.thanks{position:absolute;left:8mm;right:8mm;top:204mm;font-weight:600;font-size:10pt;color:#FBE9CF}
</style></head><body>
<img class="photo" src="assets/shop-misal-pav.jpg"><div class="fade"></div>
<div class="brand"><img src="assets/logo.png"></div>
<h1>मिसळ आवडली?</h1>
<h2>Loved your misal? Tell others!</h2>
<div class="ribbon">REVIEW US ON GOOGLE</div>
<div class="card">
  <span class="corner c1"></span><span class="corner c2"></span><span class="corner c3"></span><span class="corner c4"></span>
  <img class="qr" src="assets/qr-review.png">
  <div class="stars">${STAR.repeat(5)}</div>
</div>
<div class="steps">
  ${step(1, CAMERA, 'Open camera', 'कॅमेरा उघडा')}
  ${step(2, SCAN, 'Scan the code', 'कोड स्कॅन करा')}
  ${step(3, WRITE, 'Write a review', 'रिव्ह्यू लिहा')}
</div>
<p class="thanks">धन्यवाद! Your words help our kitchen grow.</p>
</body></html>`;

fs.mkdirSync(OUT, { recursive: true });
const page = path.join(here, '.review-stand.html');
const raw = path.join(OUT, '.raw.pdf');
fs.writeFileSync(page, html);
const browser = await puppeteer.launch({ executablePath: BROWSER, args: ['--allow-file-access-from-files'] });
try {
  const tab = await browser.newPage();
  await tab.goto(pathToFileURL(page).href, { waitUntil: 'networkidle0' });
  await tab.evaluate(() => document.fonts.ready);
  await tab.pdf({ path: raw, width: '154mm', height: '216mm', printBackground: true, preferCSSPageSize: true });
} finally {
  await browser.close();
  fs.rmSync(page);
}

const finish = `
import sys, pymupdf
raw, out = sys.argv[1], sys.argv[2]
mm = 72 / 25.4
src = pymupdf.open(raw)
assert len(src) == 1, 'the design spilled onto a second page'
w, h, b = src[0].rect.width, src[0].rect.height, 3 * mm
trim = pymupdf.Rect(b, b, w - b, h - b)

one = pymupdf.open()
one.new_page(width=148 * mm, height=210 * mm).show_pdf_page(pymupdf.Rect(0, 0, 148 * mm, 210 * mm), src, 0, clip=trim)
one.save(out + '/Misal-Hub-Review-Stand-A5.pdf', garbage=4, deflate=True)

sheet = pymupdf.open()
p = sheet.new_page(width=297 * mm, height=210 * mm)
for i in range(2):
    x = 0.25 * mm + i * 148.5 * mm
    p.show_pdf_page(pymupdf.Rect(x, 0, x + 148 * mm, 210 * mm), src, 0, clip=trim)
sheet.save(out + '/Misal-Hub-Review-Stand-A4-2-per-sheet.pdf', garbage=4, deflate=True)

src[0].set_bleedbox(src[0].rect)
src[0].set_trimbox(trim)
src.save(out + '/Misal-Hub-Review-Stand-print-shop.pdf', garbage=4, deflate=True)
`;
execFileSync('python', ['-I', '-c', finish, raw, OUT], { stdio: 'inherit' });
fs.rmSync(raw);
console.log('written to', OUT);
