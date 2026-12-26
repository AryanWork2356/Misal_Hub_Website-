/** Content and helpers shared by the four menu designs. Dishes and prices come from ../menu-data.mjs only. */
import { label, REGULAR, SHOP, SPICE } from '../menu-data.mjs';

export { label, REGULAR, SHOP };

export const img = (f, cls = '') => `<img class="${cls}" src="assets/${f}">`;
export const logo = (cls = '') => `<div class="brand ${cls}">${img('logo.png', 'logo')}</div>`;
export const money = (p) => (p == null ? '<em class="sea">Seasonal Price</em>' : `₹${p}`);
export const veg = '<span class="veg"></span>';
export const mr = (t, cls = 'mr') => `<span class="${cls}" lang="${t.includes('्') ? 'hi' : 'mr'}">${t}</span>`;
export const rows = (list, cls = '') => `<ul class="rows ${cls}">${list.map(([n, p]) => `<li><span class="n">${label(n)}</span><i></i><span class="p">${money(p)}</span></li>`).join('')}</ul>`;
export const pg = (cls, body) => `<section class="pg ${cls}"><p class="spice">🌶 ${SPICE}</p>${body}</section>`;
export const shot = (file, caption, cls = '') => `<figure class="${cls}"><div class="ph">${img(file)}</div>${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`;

export const MISAL_SHOTS = [
  ['shop-misal-pav.jpg', 'Misal Pav'], ['shop-dahi-misal-pav.jpg', 'Dahi Misal Pav'], ['shop-vada-misal-pav.jpg', 'Vada Misal Pav'], ['shop-cheese-misal-pav.jpg', 'Cheese Misal Pav'],
  ['shop-fry-misal-pav.jpg', 'Fry Misal Pav'], ['shop-cheese-fry-misal.jpg', 'Cheese Fry Misal Pav'], ['shop-special-misal-pav.jpg', 'Special Misal Pav'], ['shop-nikahara-misal-pav.jpg', 'Nikahara Misal Pav'],
];
export const CREDIT = 'Photos from Wikimedia Commons: Puri Bhaji by Ask27 (CC BY-SA 4.0), Grilled Sandwich by Quickspicerecipes (CC BY-SA 4.0); cropped.';

/** The back page is the same information in every design; each design styles it its own way. */
export function back(cls, { top = '', bottom = '' } = {}) {
  return pg(`${cls} back`, `${top}<div class="safe">
    ${logo('b-brand')}
    <p class="hello">${mr('पुन्हा भेटू!')}</p>
    <div class="offer">
      <div>
        <span class="new">Now Delivering</span>
        <h2>Get 10% OFF <em>on your first order</em></h2>
        <p><b>Same menu prices as dine-in.</b></p>
        <p>Scan to order, or visit ${SHOP.site}<br>Use code <b>MISAL10</b></p>
        <small>Mira Road &amp; Bhayandar. Delivery charge by distance, free from ₹500.</small>
      </div>
      ${img('qr-offer.png', 'qr')}
    </div>
    <div class="review">
      ${img('qr-review.png', 'qr')}
      <div>
        <span class="stars">★★★★★</span>
        <h2>Loved the misal?</h2>
        <p>Scan and leave Misal Hub a review on Google. It takes less than a minute.</p>
      </div>
    </div>
    <dl class="info">
      <div><dt>Shop Timing</dt><dd>${SHOP.timing}</dd></div>
      <div><dt>Contact On</dt><dd>${SHOP.phone}</dd></div>
      <div><dt>Address</dt><dd>${SHOP.address.join('<br>')}</dd></div>
      <div><dt>Order Online</dt><dd>${SHOP.site}</dd></div>
    </dl>
    <p class="closing">Come hungry. Leave with the taste of Maharashtra.</p>
    <p class="credits">Misal Hub menu. Photos are for illustration; your plate may look a little different.<br>${CREDIT}</p>
  </div>${bottom}`);
}

/** layout every design starts from */
export const BASE = `
@page{size:216mm 303mm;margin:0}
*{margin:0;padding:0;box-sizing:border-box}
html,body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{width:216mm;font-family:'Baloo','BalooX','BalooM'}
ul{list-style:none}
.pg{position:relative;width:216mm;height:303mm;overflow:hidden;break-after:page;isolation:isolate}
.pg:last-child{break-after:auto}
.safe{position:absolute;left:15mm;right:15mm;top:13mm;bottom:14mm;display:flex;flex-direction:column}
.brand{display:flex;justify-content:center;flex:none}
.brand .logo{display:block;width:100%}
.rows li{display:flex;align-items:baseline;gap:2.5mm}
.rows i{flex:1;min-width:4mm}
.rows .p{white-space:nowrap}
.rows .sea{font-size:.8em}
figure{display:flex;flex-direction:column;min-width:0;min-height:0;text-align:center}
figure .ph{flex:1;min-height:0;position:relative;overflow:hidden}
figure .ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.veg{display:inline-block;width:4mm;height:4mm;border:.55mm solid #2E9E41;border-radius:.6mm;position:relative;background:#fff;flex:none}
.veg::after{content:'';position:absolute;inset:.65mm;border-radius:50%;background:#2E9E41}
.back .safe{text-align:center;align-items:center;justify-content:space-between}
.back .offer,.back .review{display:flex;align-items:center;gap:8mm;width:100%;text-align:left}
.back .offer>div,.back .review>div{flex:1}
.back .qr{width:54mm;height:54mm;padding:2mm;background:#fff;flex:none}
.back .review .qr{width:45mm;height:45mm}
.back .info{display:grid;grid-template-columns:1fr 1fr;gap:2.5mm;width:100%}
.back .info dd{line-height:1.35}
.back .offer,.back .review,.back .info,.back .closing,.back .hello{flex:none}
.spice{position:absolute;top:6.3mm;left:50%;transform:translateX(-50%);z-index:40;white-space:nowrap;padding:.7mm 5mm;border-radius:20mm;border:.35mm solid #fff;background:#A32A17;color:#fff;font:600 9pt/1.45 'Baloo','BalooX';letter-spacing:.02em}
.nb{font-size:.8em}
.jn{font-family:'Baloo';font-size:8.2pt;font-weight:600;font-style:normal;letter-spacing:0;text-transform:none;white-space:nowrap;color:var(--jn,#1E7A30)}
`;
