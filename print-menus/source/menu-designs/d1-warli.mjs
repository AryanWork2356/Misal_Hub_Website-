/** Brown design 1: walnut brown with hand-drawn Warli art (Maharashtra's folk painting), turmeric prices. */
import { JAIN, MISAL_SHOTS, REGULAR as R, SHOP, back, img, logo, mr, pg, rows, shot, veg } from './shared.mjs';

const INK = '#F4E3C1';
/* one warli figure: two triangles for the body, a round head and stick limbs */
function dancer(x, y, s, lift, angle = 0) {
  const arm = lift ? 'M-9 -13 L-17 -23 M9 -13 L17 -9' : 'M-9 -13 L-17 -9 M9 -13 L17 -23';
  const leg = lift ? 'M-4 12 L-10 25 M4 12 L7 25' : 'M-4 12 L-7 25 M4 12 L10 25';
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})"><circle cy="-21" r="4.6"/><path d="M-9 -15H9L0 -2ZM0 -2L8 12H-8Z"/><path d="${arm} ${leg}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/></g>`;
}
const frieze = (cls) => `<svg class="frieze ${cls}" viewBox="0 0 744 56" fill="${INK}">${Array.from({ length: 18 }, (_, i) => dancer(22 + i * 41, 29, 1, i % 2)).join('')}<path d="M0 55H744" stroke="${INK}" stroke-width="1.4"/></svg>`;
/* the tarpa dance: figures in a circle */
const circle = `<svg class="ring" viewBox="-200 -200 400 400" fill="${INK}"><circle r="152" fill="none" stroke="${INK}" stroke-width="1.6" stroke-dasharray="1.5 6"/><circle r="196" fill="none" stroke="${INK}" stroke-width="1"/>${Array.from({ length: 24 }, (_, i) => {
  const a = (i * 15 * Math.PI) / 180;
  return dancer((172 * Math.sin(a)).toFixed(1), (-172 * Math.cos(a)).toFixed(1), 0.82, i % 2, i * 15);
}).join('')}</svg>`;
const teeth = '<i class="teeth t"></i><i class="teeth b"></i>';

const head = (marathi, title) => `${logo('mini')}<header class="head">${mr(marathi, 'mr big')}<h2>${title}</h2></header>`;
const sub = (marathi, title) => `<div class="sub"><h3>${title}</h3>${mr(marathi)}</div>`;
const page = (body, cls = '') => pg(`warli ${cls}`, `${teeth}<div class="safe">${body}</div>${frieze('foot')}`);

const cover = (jain) => pg('warli cover', `${teeth}<div class="safe">
  ${logo('top')}
  <h1>${jain ? mr('जैन मेनू') : mr('मेनू')}</h1>
  <p class="en">${jain ? `${veg} JAIN MENU` : 'MENU · TASTE OF MAHARASHTRA'}</p>
  <div class="dance">${circle}<div class="centre">${img(jain ? 'usal.jpg' : 'shop-misal-thali.jpg')}</div></div>
  <p class="note">${jain ? JAIN.note : 'Authentic Maharashtrian Flavour'}</p>
  <div class="facts"><p><b>Shop Timing</b>${SHOP.timing}</p><p><b>Contact On</b>${SHOP.phone}</p><p><b>Order Online</b>${SHOP.site}</p></div>
  <address>${SHOP.address.join(' ')}</address>
</div>${frieze('foot')}`);

const regular = [
  cover(false),
  page(`${head('मिसळ पाव', 'Misal Pav')}
    <div class="discs">${MISAL_SHOTS.map(([f, n]) => shot(f, n)).join('')}</div>
    ${rows(R.misal, 'fill two')}`),
  page(`${head('उसळ पाव', 'Usal Pav')}
    <div class="discs duo">${shot('shop-vada-usal-pav.jpg', 'Vada Usal Pav')}${shot('shop-only-usal.jpg', 'Only Usal')}</div>
    ${rows(R.usal, 'big')}
    <div class="feast">
      <div class="f-head"><div>${mr('चुलीवरची मिसळ')}<h3>${R.chulha.name}</h3><p>${R.chulha.group}</p></div><b>₹${R.chulha.price}</b></div>
      <div class="f-body"><ul>${R.chulha.includes.map((x) => `<li>${x}</li>`).join('')}</ul><div class="pot">${img('chulha.png')}</div></div>
    </div>`),
  page(`${head('थाळी', 'Thali')}
    <div class="thalis">${R.thali.map(([n, p, inc, f]) => `<article><div class="plate">${img(f)}</div><div><h3>${n}</h3><p>${inc}</p><b>₹${p}</b></div></article>`).join('')}</div>`),
  page(`${head('कॉम्बो', 'Combo')}
    <div class="combos">${R.combo.map(([n, p, inc]) => `<article><h3>${n}</h3><p>${inc}</p><b>₹${p}</b></article>`).join('')}</div>
    <div class="side"><div>${sub('वडा पाव', 'Vada Pav')}${rows(R.vadapav)}</div><div class="disc">${img('shop-vada-pav.jpg')}</div></div>`),
  page(`${head('नाश्ता', 'Snacks')}
    <div class="discs">${shot('shop-moongdal-bhajiya.jpg', 'Moongdal Bhajiya')}${shot('sabudana-vada.png', 'Sabudana Vada', 'cutout')}${shot('sabudana.jpg', 'Sabudana Khichdi')}${shot('poha.jpg', 'Kande Pohe')}</div>
    <div class="cols">${rows(R.snacks.slice(0, 8), 'tight')}${rows(R.snacks.slice(8), 'tight')}</div>
    <div class="side">${`<div class="disc">${img('puri-bhaji.jpg')}</div>`}<div>${sub('छोले पुरी', 'Chole Puri / Puri Bhaji')}${rows(R.puri, 'tight')}</div></div>`, 'airy'),
  page(`${head('सँडविच', 'Sandwich')}
    <div class="side">${`<div>${rows(R.sandwich, 'tight')}</div>`}<div class="disc">${img('masala-grill.jpg')}</div></div>
    ${sub('थंड आणि गरम', 'Beverages')}
    <div class="cols">${rows(R.beverages.slice(0, 5), 'tight')}${rows(R.beverages.slice(5), 'tight')}</div>
    ${sub('आणखी काही', 'Extras')}
    <div class="cols">${rows(R.extras.slice(0, 4), 'tight')}${rows(R.extras.slice(4), 'tight')}</div>`, 'airy'),
  back('warli', { top: teeth, bottom: frieze('foot') }),
];

const jain = [
  cover(true),
  page(`${head('मिसळ पाव', 'Jain Misal Pav')}
    ${rows(JAIN.misal, 'big')}
    ${sub('उसळ पाव', 'Usal Pav')}${rows(JAIN.usal, 'big')}
    <figure class="wide"><div class="ph">${img('usal.jpg')}</div></figure>`),
  page(`${head('नाश्ता', 'Jain Snacks')}
    <div class="discs three">${shot('sabudana.jpg', 'Sabudana Khichdi')}${shot('poha.jpg', 'Poha')}${shot('shop-moongdal-jain.jpg', 'Moong Dal Bhaji')}</div>
    ${rows(JAIN.snacks, 'big')}
    ${sub('सँडविच', 'Sandwich')}${rows(JAIN.sandwich, 'big')}`),
  back('warli', { jain: true, top: teeth, bottom: frieze('foot') }),
];

const css = `
.warli{background:radial-gradient(ellipse 130% 90% at 50% 25%,#5A2D16 0,#3B1B0C 55%,#2A1207 100%);color:${INK}}
.teeth{position:absolute;left:0;right:0;height:7mm;background:linear-gradient(135deg,#C1592F 50%,transparent 50%) 0 0/6mm 7mm,linear-gradient(225deg,#C1592F 50%,transparent 50%) 0 0/6mm 7mm}
.teeth.t{top:0}.teeth.b{bottom:0;transform:scaleY(-1)}
.warli .safe{bottom:25mm}
.frieze{position:absolute;left:14mm;width:188mm;height:14.2mm;opacity:.85}
.frieze.foot{bottom:8.5mm}
.warli .brand.mini{width:34mm;margin:0 auto -1mm}
.head{text-align:center;margin-bottom:3mm}
.warli .mr{font-family:'Rozha','RozhaM';color:#F2B441}
.head .mr{display:block;font-size:27pt;line-height:1.25}
.head h2{font-family:'Rozha','RozhaX';font-weight:400;font-size:15pt;letter-spacing:.34em;text-transform:uppercase;line-height:1.2;text-indent:.34em}
.warli .rows li{padding:1.9mm 0}
.warli .rows .n{font-size:13pt;font-weight:600}
.warli .rows i{border-bottom:1.1mm dotted rgba(244,227,193,.35);transform:translateY(-.7mm)}
.warli .rows .p{font-family:'Rozha','RozhaX';font-size:14.5pt;color:#F2B441}
.warli .rows.fill{flex:1;display:flex;flex-direction:column;justify-content:space-evenly;min-height:0}
.warli .rows.two{display:grid;grid-template-columns:1fr 1fr;column-gap:10mm;align-content:space-evenly}
.warli .rows.big li{padding:2.6mm 0}.warli .rows.big .n{font-size:15pt}.warli .rows.big .p{font-size:16.5pt}
.warli .rows.tight li{padding:.75mm 0}.warli .rows.tight .n{font-size:11.5pt}.warli .rows.tight .p{font-size:12pt}
.cols{display:grid;grid-template-columns:1fr 1fr;column-gap:9mm;align-items:start}
.warli .discs{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm 4mm;margin-bottom:3mm;flex:none}
.warli .discs figure .ph{flex:none;aspect-ratio:1;border-radius:50%;border:1.1mm solid ${INK};outline:.3mm solid #F2B441;outline-offset:.8mm;margin:1.6mm}
.warli .discs figcaption,.warli figcaption{font-size:8.8pt;font-weight:600;line-height:1.25;color:${INK}}
.warli .discs.duo{grid-template-columns:repeat(2,62mm);justify-content:center;gap:12mm}
.warli .discs.three{grid-template-columns:repeat(3,1fr);gap:7mm}
.warli .discs .cutout .ph{background:#F4E3C1}.warli .discs .cutout img{object-fit:contain;padding:2mm}
.warli .wide{flex:1;min-height:0;margin-top:5mm}.warli .wide .ph{border-radius:30mm 30mm 3mm 3mm;border:1mm solid ${INK}}
.sub{display:flex;align-items:baseline;justify-content:space-between;border-bottom:.5mm solid #C1592F;margin:3.5mm 0 1.5mm;padding-bottom:.5mm}
.warli h3{font-family:'Rozha','RozhaX';font-weight:400;font-size:17pt;line-height:1.3;color:${INK}}
.sub .mr{font-size:14pt}
.side{display:flex;align-items:center;gap:8mm}
.side>div:not(.disc){flex:1;min-width:0}
.warli .disc{width:52mm;height:52mm;border-radius:50%;overflow:hidden;border:1.3mm solid ${INK};outline:.3mm solid #F2B441;outline-offset:1mm;flex:none}
.warli .disc img{width:100%;height:100%;object-fit:cover}
.feast{flex:1;min-height:0;display:flex;flex-direction:column;margin-top:4mm;border:.6mm solid ${INK};outline:.3mm solid ${INK};outline-offset:1.3mm;border-radius:2mm;padding:5mm 7mm;background:rgba(0,0,0,.22)}
.f-head{display:flex;justify-content:space-between;align-items:center}
.f-head .mr{font-size:14pt}.f-head h3{font-size:27pt}.f-head p{font-size:10pt;letter-spacing:.2em;text-transform:uppercase;color:#E9A56B}
.f-head b{font-family:'Rozha','RozhaX';font-weight:400;font-size:25pt;width:34mm;height:34mm;border-radius:50%;background:#F2B441;color:#3B1B0C;display:flex;align-items:center;justify-content:center;flex:none}
.f-body{flex:1;min-height:0;display:flex;align-items:center;gap:5mm}
.f-body ul{flex:1}.f-body li{font-size:13pt;font-weight:600;padding:.9mm 0;border-bottom:.3mm dotted rgba(244,227,193,.3)}
.pot{width:74mm;height:72mm;border-radius:50%;background:radial-gradient(circle,#FFF6E2 0,#F4E3C1 60%,#E0B869 100%);display:flex;align-items:center;justify-content:center}
.pot img{max-width:90%;max-height:90%}
.thalis{flex:1;display:flex;flex-direction:column;justify-content:space-around;min-height:0}
.thalis article{display:flex;align-items:center;gap:9mm}
.thalis article:nth-child(even){flex-direction:row-reverse;text-align:right}
.thalis .plate{width:68mm;height:68mm;border-radius:50%;overflow:hidden;border:1.3mm solid ${INK};outline:.4mm solid #F2B441;outline-offset:1.2mm;flex:none}
.thalis img{width:100%;height:100%;object-fit:cover}
.thalis article>div:last-child{flex:1}
.thalis h3{font-size:21pt}.thalis p{font-size:11.5pt;line-height:1.55;margin:1mm 0 2mm}
.thalis b{font-family:'Rozha','RozhaX';font-weight:400;font-size:21pt;color:#F2B441}
.combos{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:5mm}
.combos article{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;border:.5mm solid rgba(244,227,193,.65);border-radius:14mm 2mm 14mm 2mm;padding:4mm 5mm;background:rgba(0,0,0,.2)}
.combos h3{font-size:14.5pt}.combos p{font-size:10.5pt;line-height:1.45;margin:1.5mm 0}
.combos b{font-family:'Rozha','RozhaX';font-weight:400;font-size:22pt;color:#F2B441;line-height:1.2}
.cover .safe{align-items:center;text-align:center}
.cover .brand.top{width:96mm}
.cover h1{font-weight:400;line-height:1;margin-top:1mm}
.cover h1 .mr{font-size:54pt;line-height:1.3}
.cover .en{display:flex;align-items:center;gap:3mm;font-family:'Rozha','RozhaX';font-size:13pt;letter-spacing:.3em}
.dance{flex:1;min-height:0;position:relative;width:162mm;margin:2mm 0}
.dance .ring{position:absolute;inset:0;width:100%;height:100%}
.dance .centre{position:absolute;left:50%;top:50%;width:var(--d,104mm);height:var(--d,104mm);transform:translate(-50%,-50%);border-radius:50%;overflow:hidden;border:1.4mm solid #F2B441}
.dance .centre img{width:100%;height:100%;object-fit:cover}
.cover .note{font-size:11pt;letter-spacing:.14em;text-transform:uppercase;color:#E9A56B;margin-bottom:2mm}
.facts{display:flex;width:100%;border-top:.5mm solid ${INK};border-bottom:.5mm solid ${INK};padding:1.6mm 0}
.facts p{flex:1;font-family:'Rozha','RozhaX';font-size:13.5pt;line-height:1.3}
.facts b{display:block;font-family:'Baloo';font-size:7.5pt;letter-spacing:.2em;text-transform:uppercase;color:#E9A56B}
.cover address{font-style:normal;font-size:9.5pt;margin-top:1.5mm}
.warli.back .b-brand{width:74mm}
.warli .hello .mr{font-size:21pt}
.warli .offer{margin-top:1mm;padding:5mm 7mm;background:#F4E3C1;color:#3B1B0C;border-radius:14mm 2mm 14mm 2mm}
.warli .offer .new{display:inline-block;background:#C1592F;color:#fff;font-size:8.5pt;font-weight:800;letter-spacing:.2em;text-transform:uppercase;padding:.5mm 4mm;border-radius:10mm}
.warli .offer h2{font-family:'Rozha','RozhaX';font-weight:400;font-size:24pt;line-height:1.1;margin-top:1.5mm}.warli .offer h2 em{display:block;font-style:normal;font-size:15pt;color:#A33F1C}
.warli .offer p{font-size:10.5pt;line-height:1.4;margin-top:1.5mm}.warli .offer small{font-size:8pt;display:block;margin-top:1.5mm}
.warli .review{margin-top:4mm;padding:4mm 7mm;border:.6mm solid ${INK};border-radius:2mm 14mm 2mm 14mm}
.warli .review h2{font-family:'Rozha','RozhaX';font-weight:400;font-size:19pt}.warli .review p{font-size:10.5pt;line-height:1.4}
.warli .stars{color:#F2B441;font-size:15pt;letter-spacing:.1em}
.warli .info{margin-top:4mm}.warli .info div{border:.35mm solid rgba(244,227,193,.45);border-radius:2mm;padding:1mm 3mm}
.warli .info dt{font-size:7.5pt;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:#E9A56B}.warli .info dd{font-size:10pt;font-weight:600}
.warli .closing{font-family:'Rozha','RozhaX';font-size:13pt;margin-top:3mm;color:#F2B441}
.warli .credits{font-size:6.6pt;line-height:1.4;opacity:.8}
.airy .safe{justify-content:space-between}.airy .head{margin-bottom:0}
.warli.airy .rows.tight li{padding:1.9mm 0}.warli.airy .rows.tight .n{font-size:12.5pt}.warli.airy .rows.tight .p{font-size:13.5pt}
.airy .disc{width:62mm;height:62mm}
.pot{overflow:hidden}.pot img{width:100%;height:100%;max-width:none;max-height:none;object-fit:cover;transform:scale(1.14)}
`;

export default { key: '1-Warli-Brown', title: 'Menu 1 · Warli (brown)', css, regular, jain };
