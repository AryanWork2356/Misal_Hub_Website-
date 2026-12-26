/** Free design 4: bold food magazine — white pages, huge photos, giant type, chilli red and turmeric. */
import { JAIN, MISAL_SHOTS, REGULAR as R, SHOP, back, img, logo, mr, pg, rows, shot, veg } from './shared.mjs';

/* every page opens on a large photo with the logo at the top of it and a giant title */
const hero = (file, marathi, title, cls = '') => `<div class="hero ${cls}">${img(file)}<div class="shade"></div>${logo('tab')}<div class="words">${mr(marathi)}<h2>${title}</h2></div></div>`;
const sub = (marathi, title) => `<div class="sub"><h3>${title}</h3>${mr(marathi)}</div>`;
const page = (top, body, cls = '') => pg(`fresh ${cls}`, `${top}<div class="body">${body}</div><footer><span>${SHOP.site}</span><span>${SHOP.phone}</span></footer>`);

const cover = (jain) => pg('fresh cover', `<div class="full">${img(jain ? 'usal.jpg' : 'hero.jpg')}<div class="shade"></div></div>
<div class="safe">
  ${logo('top')}
  <p class="kicker">${jain ? `${veg} Jain kitchen` : 'Taste of Maharashtra'}</p>
  <h1>${jain ? 'JAIN<br>MENU' : 'THE<br>MISAL<br>MENU'}</h1>
  <div class="push"></div>
  ${jain ? `<p class="jnote">${JAIN.note}</p>` : ''}
  <div class="facts"><p><b>Shop Timing</b>${SHOP.timing}</p><p><b>Contact On</b>${SHOP.phone}</p><p><b>Order Online</b>${SHOP.site}</p></div>
  <address>${SHOP.address.join(' ')}</address>
</div>`);

const tiles = (list, cls = '') => `<div class="tiles ${cls}">${list.map(([f, n, c]) => shot(f, n, c ?? '')).join('')}</div>`;

const regular = [
  cover(false),
  page(hero('shop-misal-pav.jpg', 'मिसळ पाव', 'MISAL PAV'),
    `${tiles(MISAL_SHOTS.slice(1, 8).filter(([, n]) => n !== 'Only Fry Misal'), 'six')}
     ${rows(R.misal, 'fill two')}`),
  page(hero('shop-vada-usal-pav.jpg', 'उसळ पाव', 'USAL PAV'),
    `${rows(R.usal, 'big')}
     <div class="feast">
       <div class="f-head"><div>${mr('चुलीवरची मिसळ')}<h3>${R.chulha.name}</h3><p>${R.chulha.group}</p></div><b>₹${R.chulha.price}</b></div>
       <div class="f-body"><ul>${R.chulha.includes.map((x) => `<li>${x}</li>`).join('')}</ul><div class="pot">${img('chulha.png')}</div></div>
     </div>`),
  pg('fresh thali-page', `<div class="bar">${logo('tab')}<div class="words">${mr('थाळी')}<h2>THALI</h2></div></div>
    <div class="thalis">${R.thali.map(([n, p, inc, f]) => `<article>${img(f)}<div class="veil"></div><div class="txt"><h3>${n}</h3><p>${inc}</p></div><b>₹${p}</b></article>`).join('')}</div>
    <footer><span>${SHOP.site}</span><span>${SHOP.phone}</span></footer>`),
  page(hero('shop-vada-pav.jpg', 'कॉम्बो · वडा पाव', 'COMBOS', 'short'),
    `<div class="combos">${R.combo.map(([n, p, inc]) => `<article><h3>${n}</h3><p>${inc}</p><b>₹${p}</b></article>`).join('')}</div>
     ${sub('वडा पाव', 'Vada Pav')}${rows(R.vadapav, 'two')}`),
  page(hero('shop-moongdal-bhajiya.jpg', 'नाश्ता', 'SNACKS', 'short'),
    `${tiles([['sabudana-vada.png', 'Sabudana Vada', 'cutout'], ['sabudana.jpg', 'Sabudana Khichdi'], ['poha.jpg', 'Kande Pohe'], ['puri-bhaji.jpg', 'Puri Bhaji']], 'four')}
     <div class="cols">${rows(R.snacks.slice(0, 8), 'tight')}${rows(R.snacks.slice(8), 'tight')}</div>
     ${sub('छोले पुरी', 'Chole Puri / Puri Bhaji')}<div class="cols">${rows(R.puri.slice(0, 3), 'tight')}${rows(R.puri.slice(3), 'tight')}</div>`, 'airy'),
  page(hero('masala-grill.jpg', 'सँडविच', 'SANDWICH', 'short half'),
    `<div class="cols">${rows(R.sandwich.slice(0, 4), 'tight')}${rows(R.sandwich.slice(4), 'tight')}</div>
     ${sub('थंड आणि गरम', 'Beverages')}<div class="cols">${rows(R.beverages.slice(0, 5), 'tight')}${rows(R.beverages.slice(5), 'tight')}</div>
     ${sub('आणखी काही', 'Extras')}<div class="cols">${rows(R.extras.slice(0, 4), 'tight')}${rows(R.extras.slice(4), 'tight')}</div>`, 'airy'),
  back('fresh'),
];

const jain = [
  cover(true),
  page(hero('usal.jpg', 'मिसळ पाव', 'JAIN MISAL'),
    `${rows(JAIN.misal, 'big')}
     ${sub('उसळ पाव', 'Usal Pav')}${rows(JAIN.usal, 'big')}`),
  page(hero('poha.jpg', 'नाश्ता', 'JAIN SNACKS', 'short'),
    `${tiles([['sabudana.jpg', 'Sabudana Khichdi'], ['shop-moongdal-jain.jpg', 'Moong Dal Bhaji']], 'two')}
     ${rows(JAIN.snacks, 'big')}
     ${sub('सँडविच', 'Sandwich')}${rows(JAIN.sandwich, 'big')}`),
  back('fresh', { jain: true }),
];

const INK = '#17110F', RED = '#D62518', SUN = '#FFB703';
const css = `
.fresh{background:#FFFCF5;color:${INK}}
.fresh h1,.fresh h2,.fresh .rows .p{font-family:'Anton','AntonX';font-weight:400}
.fresh .brand.tab{position:absolute;left:12mm;top:0;width:50mm;background:${INK};padding:9mm 4mm 3mm;border-radius:0 0 4mm 4mm;z-index:2}
.hero{position:relative;height:102mm;flex:none;overflow:hidden}
.hero.short{height:76mm}
.hero>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hero .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,4,2,.2) 0,rgba(10,4,2,0) 45%,rgba(10,4,2,.82) 100%)}
.words{position:absolute;left:14mm;right:14mm;bottom:3mm;color:#fff}
.words .mr{display:inline-block;font-family:'BalooM','Baloo';font-weight:800;font-size:14pt;background:${SUN};color:${INK};padding:0 3mm;line-height:1.45}
.words h2{font-size:58pt;line-height:1.08;letter-spacing:.01em}
.body{position:absolute;left:14mm;right:14mm;top:107mm;bottom:21mm;display:flex;flex-direction:column}
.hero.short+.body{top:80mm}
.fresh footer{position:absolute;left:0;right:0;bottom:0;height:15mm;background:${INK};color:#fff;display:flex;justify-content:space-between;align-items:flex-start;padding:1.6mm 15mm 0;font-size:10pt;font-weight:800;letter-spacing:.14em;text-transform:uppercase;border-top:1.4mm solid ${RED}}
.fresh .rows li{padding:1.3mm 0;border-bottom:.3mm solid rgba(23,17,15,.16);align-items:center}
.fresh .rows .n{font-size:12pt;font-weight:800}
.fresh .rows i{border:0}
.fresh .rows .p{font-size:15pt;color:${RED};line-height:1.25}
.fresh .rows.fill{flex:1;min-height:0}
.fresh .rows.two{display:grid;grid-template-columns:1fr 1fr;column-gap:10mm;align-content:space-evenly}
.fresh .rows.big li{padding:1.7mm 0}.fresh .rows.big .n{font-size:15pt}.fresh .rows.big .p{font-size:19pt}
.fresh .rows.tight li{padding:.15mm 0}.fresh .rows.tight .n{font-size:11pt}.fresh .rows.tight .p{font-size:13pt}
.cols{display:grid;grid-template-columns:1fr 1fr;column-gap:10mm;align-items:start}
.sub{display:flex;align-items:center;gap:4mm;margin:3.5mm 0 1mm}
.sub h3{font-family:'Anton','AntonX';font-weight:400;font-size:15pt;text-transform:uppercase;letter-spacing:.06em;background:${RED};color:#fff;padding:0 4mm;line-height:1.55}
.sub .mr{font-family:'BalooM';font-weight:800;font-size:13pt;color:${RED}}
.tiles{display:grid;gap:3mm;flex:none;margin-bottom:2mm}
.tiles.six{grid-template-columns:repeat(6,1fr)}
.tiles.four{grid-template-columns:repeat(4,1fr)}
.tiles.two{grid-template-columns:repeat(2,1fr)}
.tiles figure .ph{flex:none;height:27mm;border-radius:2.5mm}
.tiles.four figure .ph{height:30mm}.tiles.two figure .ph{height:36mm}
.tiles .cutout .ph{background:${SUN}}.tiles .cutout img{object-fit:contain;padding:1mm}
.tiles figcaption{font-size:7.6pt;font-weight:800;line-height:1.2;margin-top:1mm}
.feast{flex:1;min-height:0;display:flex;flex-direction:column;margin-top:4mm;background:${INK};color:#fff;border-radius:5mm;padding:5mm 7mm}
.f-head{display:flex;justify-content:space-between;align-items:center}
.f-head .mr{font-family:'BalooM';font-weight:800;font-size:13pt;color:${SUN}}.f-head h3{font-family:'Anton';font-weight:400;font-size:30pt;text-transform:uppercase;line-height:1.15}.f-head p{font-size:9.5pt;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:${SUN}}
.f-head b{font-family:'Anton','AntonX';font-weight:400;font-size:30pt;background:${RED};border-radius:50%;width:36mm;height:36mm;display:flex;align-items:center;justify-content:center;flex:none}
.f-body{flex:1;min-height:0;display:flex;align-items:center;gap:6mm}
.f-body ul{flex:1}.f-body li{font-size:12.5pt;font-weight:600;padding:1mm 0;border-bottom:.3mm solid rgba(255,255,255,.18)}
.pot{width:74mm;height:72mm;border-radius:4mm;background:#fff;display:flex;align-items:center;justify-content:center}.pot img{max-width:92%;max-height:92%}
.thali-page{background:${INK}}
.bar{position:relative;height:42mm;background:${RED}}
.bar .words{left:auto;text-align:right;bottom:1mm}
.thalis{position:absolute;left:0;right:0;top:42mm;bottom:15mm;display:flex;flex-direction:column;gap:1.6mm;padding-top:1.6mm}
.thalis article{position:relative;flex:1;min-height:0;overflow:hidden;color:#fff;background:#17110F}
.thalis article>img{position:absolute;right:0;top:0;width:112mm;height:100%;object-fit:cover;object-position:50% 58%}
.thalis article:nth-child(even)>img{right:auto;left:0}.thalis article:nth-child(even) .txt{left:auto;right:11mm;text-align:right}.thalis article:nth-child(even) b{right:auto;left:10mm}
.thalis .veil{position:absolute;top:0;bottom:0;left:104mm;width:24mm;background:linear-gradient(90deg,#17110F,rgba(23,17,15,0))}
.thalis article:nth-child(even) .veil{left:auto;right:104mm;transform:scaleX(-1)}
.thalis .txt{position:absolute;left:14mm;top:0;bottom:0;width:88mm;display:flex;flex-direction:column;justify-content:center}
.thalis h3{font-family:'Anton';font-weight:400;font-size:24pt;text-transform:uppercase;line-height:1.15}
.thalis p{font-size:11pt;line-height:1.45;margin-top:1.5mm}
.thalis b{position:absolute;right:10mm;bottom:5mm;font-family:'Anton','AntonX';font-weight:400;font-size:28pt;background:${SUN};color:${INK};padding:0 5mm;border-radius:2mm;line-height:1.4}
.combos{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:3.5mm}
.combos article{position:relative;display:flex;flex-direction:column;justify-content:center;border-radius:4mm;padding:3mm 5mm;background:#FFF1D0}
.combos article:nth-child(2),.combos article:nth-child(3){background:${INK};color:#fff}
.combos h3{font-family:'Anton';font-weight:400;font-size:15pt;text-transform:uppercase;line-height:1.2}
.combos p{font-size:9.6pt;font-weight:600;line-height:1.35;margin:1.5mm 0}
.combos b{font-family:'Anton','AntonX';font-weight:400;font-size:25pt;color:${RED};line-height:1.15}
.combos article:nth-child(2) b,.combos article:nth-child(3) b{color:${SUN}}
.cover{background:${INK};color:#fff}
.cover .full{position:absolute;inset:0}
.cover .full img{width:100%;height:100%;object-fit:cover;object-position:50% 68%}
.cover .full .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(12,5,2,.94) 0,rgba(12,5,2,.6) 30%,rgba(12,5,2,0) 55%,rgba(12,5,2,0) 74%,rgba(12,5,2,.92) 100%)}
.cover .safe{align-items:flex-start}
.cover .brand.top{width:92mm;align-self:center}
.cover .kicker{display:flex;align-items:center;gap:2.5mm;margin-top:6mm;font-size:12pt;font-weight:800;letter-spacing:.3em;text-transform:uppercase;background:${RED};padding:.5mm 4mm}
.cover h1{font-size:76pt;line-height:1.02;margin-top:2mm;text-shadow:0 1mm 4mm rgba(0,0,0,.6)}
.cover .push{flex:1}
.cover .jnote{font-size:12pt;font-weight:800;margin-bottom:2mm}
.facts{display:flex;width:100%;border-top:1.4mm solid ${RED};padding-top:2mm}
.facts p{flex:1;font-family:'Anton';font-size:15pt;line-height:1.3}
.facts b{display:block;font-family:'Baloo';font-weight:800;font-size:7.5pt;letter-spacing:.2em;text-transform:uppercase;color:${SUN}}
.cover address{font-style:normal;font-size:9.5pt;margin-top:1.5mm}
.fresh.back{background:${RED};color:#fff}
.fresh.back .b-brand{width:82mm;background:${INK};padding:3mm 5mm;border-radius:4mm}
.fresh .hello .mr{font-family:'BalooM';font-weight:800;font-size:22pt;color:${SUN}}
.fresh .offer{padding:5mm 7mm;background:${SUN};color:${INK};border-radius:5mm}
.fresh .offer .new{display:inline-block;background:${INK};color:#fff;font-size:8.5pt;font-weight:800;letter-spacing:.2em;text-transform:uppercase;padding:.5mm 4mm}
.fresh .offer h2{font-size:30pt;line-height:1.15;margin-top:1.5mm}.fresh .offer h2 em{display:block;font-style:normal;font-size:17pt;color:#8d0f06}
.fresh .offer p{font-size:10.5pt;line-height:1.4}.fresh .offer small{display:block;font-size:8pt;font-weight:600;margin-top:1.5mm}
.fresh .review{margin-top:4mm;padding:4mm 7mm;background:#FFFCF5;color:${INK};border-radius:5mm}
.fresh .review h2{font-size:21pt;line-height:1.25}.fresh .review p{font-size:10.5pt;line-height:1.4}
.fresh .stars{color:#E89C00;font-size:15pt;letter-spacing:.1em}
.fresh .info{margin-top:4mm}.fresh .info div{background:rgba(0,0,0,.22);border-radius:2mm;padding:1mm 3mm}
.fresh .info dt{font-size:7.5pt;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:${SUN}}.fresh .info dd{font-size:10pt;font-weight:600}
.fresh .closing{font-family:'Anton';font-size:13pt;letter-spacing:.04em;margin-top:3mm}
.fresh .credits{font-size:6.6pt;line-height:1.4}
.airy .body{justify-content:space-between}
.fresh.airy .rows.tight li{padding:1.5mm 0}.fresh.airy .rows.tight .n{font-size:12pt}.fresh.airy .rows.tight .p{font-size:15pt}
.airy .tiles.four figure .ph{height:40mm}
.hero.half{background:#17110F}.hero.half>img{left:auto;width:118mm}.hero.half .shade{background:linear-gradient(90deg,#17110F 0,#17110F 45%,rgba(23,17,15,0) 72%)}
`;

export default { key: '4-Bold-Magazine', title: 'Menu 4 · Bold Magazine (my own style)', css, regular, jain };
