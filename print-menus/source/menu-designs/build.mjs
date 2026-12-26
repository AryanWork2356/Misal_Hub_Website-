/**
 * Builds the four menu designs, each with its regular (8 pages) and Jain (4 pages) menu.
 *   PUPPETEER_DIR=<folder with puppeteer-core> node print-menus/source/menu-designs/build.mjs [1 2 3 4]
 * then  python print-menus/source/menu-designs/finish.py
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BASE } from './shared.mjs';
import d1 from './d1-warli.mjs';
import d2 from './d2-kraft.mjs';
import d3 from './d3-chalk.mjs';
import d4 from './d4-fresh.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.resolve(here, '..');
const puppeteer = createRequire(path.join(process.env.PUPPETEER_DIR || path.resolve(source, '../..'), 'package.json'))('puppeteer-core');
const BROWSER = process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

const face = (family, file, weight, style = 'normal') => `@font-face{font-family:'${family}';font-weight:${weight};font-style:${style};src:url(fonts/${file}.woff2) format('woff2')}`;
/* each family is split in files: <name>, <name>X (₹ and other symbols), <name>M (Devanagari) */
const family = (name, stem, weights, { ext = true, deva = false, italic = false } = {}) => weights.flatMap((w) => (italic ? ['normal', 'italic'] : ['normal']).flatMap((st) => [
  face(name, `${stem}-latin-${w}-${st}`, w, st),
  ...(ext ? [face(`${name}X`, `${stem}-latin-ext-${w}-${st}`, w, st)] : []),
  ...(deva ? [face(`${name}M`, `${stem}-devanagari-${w}-${st}`, w, st)] : []),
]));
const FONTS = [
  ...family('Baloo', 'baloo-2', [600, 800]), ...[600, 800].map((w) => face('BalooM', `baloo-2-devanagari-${w}-normal`, w)),
  ...family('Anton', 'anton', [400]), ...family('Rozha', 'rozha-one', [400], { deva: true }),
  ...family('Kalam', 'kalam', [400, 700], { deva: true }), ...family('DMSerif', 'dm-serif-display', [400], { italic: true }),
  ...family('Sketch', 'cabin-sketch', [700], { ext: false }), ...family('Caveat', 'caveat-brush', [400]),
].join('');

const only = process.argv.slice(2);
const designs = [d1, d2, d3, d4].filter((d) => !only.length || only.includes(d.key[0]));
const browser = await puppeteer.launch({ executablePath: BROWSER, headless: true, args: ['--allow-file-access-from-files'] });
try {
  for (const d of designs) {
    for (const [kind, pages] of [['Regular', d.regular], ['Jain', d.jain]]) {
      const file = path.join(source, `design-${d.key}-${kind}.html`);
      fs.writeFileSync(file, `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${d.title}</title><style>${FONTS}${BASE}${d.css}</style></head><body>${pages.join('\n')}</body></html>`);
      const tab = await browser.newPage();
      await tab.setViewport({ width: 816, height: 1145 });
      await tab.goto(pathToFileURL(file).href, { waitUntil: 'networkidle0' });
      const missing = await tab.evaluate(async () => {
        await Promise.all([...document.fonts].map((f) => f.load()));
        await document.fonts.ready;
        return [...document.images].filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src'));
      });
      if (missing.length) console.log('MISSING PICTURES', d.key, [...new Set(missing)]);
      /* text must stay 8 mm inside the cut line, and no column may be taller than its room */
      const faults = await tab.evaluate(() => [...document.querySelectorAll('.pg')].flatMap((page, i) => {
        const box = page.getBoundingClientRect(), mm = box.width / 216;
        const out = [...page.querySelectorAll('li, h1, h2, h3, p, dt, dd, figcaption, address, footer span, .qr, .logo')].filter((e) => {
          const r = e.getBoundingClientRect();
          return r.left < box.left + 10 * mm || r.right > box.right - 10 * mm || r.bottom > box.bottom - 6 * mm || r.top < box.top + 6 * mm;
        }).map((e) => `p${i + 1} outside: "${e.textContent.trim().slice(0, 30) || e.className}"`);
        const tall = [...page.querySelectorAll('.safe, .body, .feast, .f-body, .combos article, .thalis, .thalis .txt, .card')]
          .filter((e) => e.scrollHeight > e.clientHeight + 4)
          .map((e) => `p${i + 1} too tall by ${Math.round((e.scrollHeight - e.clientHeight) / mm)}mm: ${e.className}`);
        return [...out, ...tall];
      }));
      console.log(d.key, kind, faults.length ? `\n  ${[...new Set(faults)].slice(0, 14).join('\n  ')}` : 'fits');
      await tab.pdf({ path: path.join(source, `design-${d.key}-${kind}.raw.pdf`), width: '216mm', height: '303mm', printBackground: true, preferCSSPageSize: true });
      await tab.close();
      fs.rmSync(file);
    }
  }
} finally {
  await browser.close();
}
