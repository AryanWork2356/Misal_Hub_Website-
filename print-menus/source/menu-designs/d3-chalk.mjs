/** Free design 3: a café chalkboard in a wooden frame — coloured chalk, doodles, pinned photos. */
import { JAIN, MISAL_SHOTS, REGULAR as R, SHOP, back, img, logo, mr, pg, rows, shot, veg } from './shared.mjs';

const swash = (c) => `<svg class="swash" viewBox="0 0 300 16"><path d="M4 11C60 3 130 14 200 7s80-3 96 1" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/><path d="M40 14c60-4 130-1 190-5" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/></svg>`;
const bowl = `<svg class="bowl" viewBox="0 0 200 130" fill="none" stroke="#F3F0E6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M22 58h156c-4 34-34 58-78 58S26 92 22 58z"/><path d="M36 58c4-16 22-20 32-14 6-14 30-18 40-5 12-9 30-5 34 6 10-3 20 3 22 13"/><path d="M70 120h60M76 18c-9 9 9 13 0 24M101 6c-9 10 9 15 0 27M126 18c-9 9 9 13 0 24"/><path d="M52 72c4 14 14 24 28 29" opacity=".6"/></svg>`;
const star = (x, y, c) => `<svg class="doodle" style="left:${x}mm;top:${y}mm" viewBox="0 0 40 40" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"><path d="M20 4v32M4 20h32M9 9l22 22M31 9L9 31"/></svg>`;
const Y = '#FFD166', P = '#FF8FA3', G = '#8BD9A8', B = '#8FCBF2';

const head = (marathi, title, colour) => `${logo('mini')}<header class="head" style="color:${colour}"><h2>${title}</h2>${mr(marathi)}${swash(colour)}</header>`;
const sub = (marathi, title, colour) => `<div class="sub" style="color:${colour};border-color:${colour}"><h3>${title}</h3>${mr(marathi)}</div>`;
const page = (body, cls = '') => pg(`chalk ${cls}`, `<div class="frame"></div><div class="safe">${body}</div>`);
const pin = (file, caption, cls = '') => shot(file, caption, `pin ${cls}`);

const cover = (jain) => pg('chalk cover', `<div class="frame"></div>${star(18, 62, Y)}${star(186, 88, P)}${star(22, 196, B)}<div class="safe">
  ${logo('top')}
  <p class="today">${jain ? `${veg} from our Jain kitchen` : 'fresh from our kitchen'}</p>
  <h1>${jain ? 'JAIN<br>MENU' : 'MENU'}</h1>
  ${swash(Y)}
  <p class="tag">Taste of Maharashtra</p>
  ${bowl}
  <div class="pins">
    ${pin(jain ? 'sabudana.jpg' : 'shop-misal-pav.jpg', jain ? 'Sabudana Khichdi' : 'Misal Pav', 'a')}
    ${pin(jain ? 'poha.jpg' : 'shop-misal-thali.jpg', jain ? 'Poha' : 'Misal Thali', 'b')}
    ${pin(jain ? 'shop-moongdal-jain.jpg' : 'shop-vada-pav.jpg', jain ? 'Moong Dal Bhaji' : 'Vada Pav', 'c')}
  </div>
  ${jain ? `<p class="jnote">${JAIN.note}</p>` : ''}
  <div class="facts"><p><b>Shop Timing</b>${SHOP.timing}</p><p><b>Contact On</b>${SHOP.phone}</p><p><b>Order Online</b>${SHOP.site}</p></div>
  <address>${SHOP.address.join(' ')}</address>
</div>`);

const regular = [
  cover(false),
  page(`${head('मिसळ पाव', 'Misal Pav', Y)}
    <div class="pins grid">${MISAL_SHOTS.map(([f, n]) => pin(f, n)).join('')}</div>
    ${rows(R.misal, 'fill two')}`),
  page(`${head('उसळ पाव', 'Usal Pav', G)}
    <div class="pins grid duo">${pin('shop-vada-usal-pav.jpg', 'Vada Usal Pav')}${pin('shop-only-usal.jpg', 'Only Usal')}</div>
    ${rows(R.usal, 'big')}
    <div class="feast">
      <div class="f-head"><div>${mr('चुलीवरची मिसळ')}<h3>${R.chulha.name}</h3><p>${R.chulha.group}</p></div><b>₹${R.chulha.price}</b></div>
      <div class="f-body"><ul>${R.chulha.includes.map((x) => `<li>${x}</li>`).join('')}</ul><div class="pot">${img('chulha.png')}</div></div>
    </div>`),
  page(`${head('थाळी', 'Thali', P)}
    <div class="thalis">${R.thali.map(([n, p, inc, f], i) => `<article style="--c:${[Y, P, G][i]}">${pin(f, '')}<div><h3>${n}</h3><p>${inc}</p><b>₹${p}</b></div></article>`).join('')}</div>`),
  page(`${head('कॉम्बो', 'Combo', B)}
    <div class="combos">${R.combo.map(([n, p, inc], i) => `<article style="--c:${[Y, P, G, B][i]}"><h3>${n}</h3><p>${inc}</p><b>₹${p}</b></article>`).join('')}</div>
    <div class="side"><div>${sub('वडा पाव', 'Vada Pav', Y)}${rows(R.vadapav)}</div>${pin('shop-vada-pav.jpg', 'Vada Pav', 'tall')}</div>`),
  page(`${head('नाश्ता', 'Snacks', G)}
    <div class="pins grid">${pin('shop-moongdal-bhajiya.jpg', 'Moongdal Bhajiya')}${pin('sabudana-vada.png', 'Sabudana Vada', 'cutout')}${pin('sabudana.jpg', 'Sabudana Khichdi')}${pin('poha.jpg', 'Kande Pohe')}</div>
    <div class="cols">${rows(R.snacks.slice(0, 8), 'tight')}${rows(R.snacks.slice(8), 'tight')}</div>
    <div class="side">${pin('puri-bhaji.jpg', 'Puri Bhaji', 'tall')}<div>${sub('छोले पुरी', 'Chole Puri / Puri Bhaji', P)}${rows(R.puri, 'tight')}</div></div>`, 'airy'),
  page(`${head('सँडविच', 'Sandwich', Y)}
    <div class="side"><div>${rows(R.sandwich, 'tight')}</div>${pin('masala-grill.jpg', 'Grill Sandwich', 'tall')}</div>
    ${sub('थंड आणि गरम', 'Beverages', B)}
    <div class="cols">${rows(R.beverages.slice(0, 5), 'tight')}${rows(R.beverages.slice(5), 'tight')}</div>
    ${sub('आणखी काही', 'Extras', G)}
    <div class="cols">${rows(R.extras.slice(0, 4), 'tight')}${rows(R.extras.slice(4), 'tight')}</div>`, 'airy'),
  back('chalk', { top: '<div class="frame"></div>' }),
];

const jain = [
  cover(true),
  page(`${head('मिसळ पाव', 'Jain Misal Pav', Y)}
    ${rows(JAIN.misal, 'big')}
    ${sub('उसळ पाव', 'Usal Pav', G)}${rows(JAIN.usal, 'big')}
    <div class="pins solo">${pin('usal.jpg', 'Usal Pav')}</div>`),
  page(`${head('नाश्ता', 'Jain Snacks', G)}
    <div class="pins grid three">${pin('sabudana.jpg', 'Sabudana Khichdi')}${pin('poha.jpg', 'Poha')}${pin('shop-moongdal-jain.jpg', 'Moong Dal Bhaji')}</div>
    ${rows(JAIN.snacks, 'big')}
    ${sub('सँडविच', 'Sandwich', P)}${rows(JAIN.sandwich, 'big')}`),
  back('chalk', { jain: true, top: '<div class="frame"></div>' }),
];

const css = `
.chalk{background:url(assets/tex-slate.jpg) center/cover;color:#F3F0E6}
.chalk .frame{position:absolute;inset:0;border:9mm solid;border-image:linear-gradient(135deg,#7A4A24,#B07A45 18%,#6B3E1C 40%,#A66F3B 62%,#5E3517 80%,#8B5A2E) 1;box-shadow:inset 0 0 0 .8mm #2b1609,inset 0 0 6mm rgba(0,0,0,.6);z-index:3;pointer-events:none}
.chalk .safe{left:16mm;right:16mm;top:13mm;bottom:15mm}
.chalk .brand.mini{width:36mm;margin:0 auto}
.head{text-align:center;margin-bottom:3mm;flex:none}
.head h2{display:inline-block;font-family:'Sketch';font-weight:700;font-size:35pt;text-transform:uppercase;letter-spacing:.04em;line-height:1.15}
.head .mr{font-family:'Kalam','KalamM';font-weight:700;font-size:15pt;color:#F3F0E6;margin-left:4mm}
.swash{display:block;width:96mm;height:5mm;margin:0 auto;flex:none}
.chalk .rows li{padding:1.4mm 0}
.chalk .rows .n{font-family:'Kalam','KalamX';font-weight:700;font-size:13pt}
.chalk .rows i{border-bottom:.8mm dotted rgba(243,240,230,.4);transform:translateY(-.9mm)}
.chalk .rows .p{font-family:'Caveat','CaveatX';font-size:19pt;color:#FFD166;line-height:1.15}
.chalk .rows.fill{flex:1;min-height:0}
.chalk .rows.two{display:grid;grid-template-columns:1fr 1fr;column-gap:10mm;align-content:space-evenly}
.chalk .rows.big li{padding:1.6mm 0}.chalk .rows.big .n{font-size:15pt}.chalk .rows.big .p{font-size:22pt}
.chalk .rows.tight li{padding:.2mm 0}.chalk .rows.tight .n{font-size:11.5pt}.chalk .rows.tight .p{font-size:16pt}
.cols{display:grid;grid-template-columns:1fr 1fr;column-gap:9mm;align-items:start}
.sub{display:flex;align-items:baseline;justify-content:space-between;border-bottom:.7mm dashed;margin:3mm 0 1mm}
.sub h3{font-family:'Sketch';font-weight:700;font-size:19pt;text-transform:uppercase;line-height:1.3}
.sub .mr{font-family:'Kalam','KalamM';font-weight:700;font-size:13pt;color:#F3F0E6}
.pin{position:relative;background:#F7F4EC;padding:1.8mm 1.8mm 1mm;box-shadow:0 1.5mm 3.5mm rgba(0,0,0,.55);color:#222}
.pin::before{content:'';position:absolute;left:50%;top:-1.8mm;width:4.6mm;height:4.6mm;margin-left:-2.3mm;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff9a9a,#c0182a 60%,#7c0d18);box-shadow:0 .8mm 1mm rgba(0,0,0,.5);z-index:2}
.pin figcaption{font-family:'Kalam','KalamX';font-weight:700;font-size:9pt;line-height:1.4}
.pin.cutout .ph{background:radial-gradient(circle,#8a4a24,#3b1b0c)}.pin.cutout img{object-fit:contain}
.pins.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:4.5mm 4mm;margin:1mm 0 3.5mm;flex:none}
.pins.grid .pin .ph{flex:none;aspect-ratio:1/.9}
.pins.grid .pin:nth-child(odd){transform:rotate(-2deg)}.pins.grid .pin:nth-child(even){transform:rotate(1.8deg)}
.pins.grid.duo{grid-template-columns:repeat(2,68mm);justify-content:center;gap:14mm}
.pins.grid.three{grid-template-columns:repeat(3,1fr);gap:7mm}
.pins.solo{flex:1;min-height:0;display:flex;margin:4mm 16mm 0}.pins.solo .pin{flex:1;transform:rotate(-1.5deg)}
.side{display:flex;align-items:center;gap:7mm;flex:none}
.side>div{flex:1;min-width:0}
.side .pin.tall{width:52mm;height:56mm;flex:none;transform:rotate(3deg)}
.feast{flex:1;min-height:0;display:flex;flex-direction:column;margin-top:3mm;border:1mm dashed #F3F0E6;border-radius:6mm;padding:4mm 7mm}
.f-head{display:flex;justify-content:space-between;align-items:center}
.f-head .mr{font-family:'Kalam','KalamM';font-weight:700;font-size:13pt;color:#8BD9A8}.f-head h3{font-family:'Sketch';font-weight:700;font-size:30pt;text-transform:uppercase;line-height:1.1;color:#FFD166}.f-head p{font-family:'Kalam';font-size:11pt;color:#FF8FA3}
.f-head b{font-family:'Caveat','CaveatX';font-weight:400;font-size:40pt;color:#FFD166;border:1mm solid #FFD166;border-radius:50%;width:36mm;height:36mm;display:flex;align-items:center;justify-content:center;transform:rotate(-8deg);flex:none}
.f-body{flex:1;min-height:0;display:flex;align-items:center;gap:5mm}
.f-body ul{flex:1}.f-body li{font-family:'Kalam','KalamX';font-size:13pt;padding:.4mm 0}
.f-body li::before{content:'✦ ';color:#FF8FA3}
.pot{width:76mm;height:72mm;display:flex;align-items:center;justify-content:center;border-radius:50%;background:radial-gradient(circle,#F7F4EC 0,#E7DFCB 70%,#cbbf9f 100%)}
.pot img{max-width:88%;max-height:88%}
.thalis{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:space-around}
.thalis article{display:flex;align-items:center;gap:9mm}
.thalis article:nth-child(even){flex-direction:row-reverse;text-align:right}
.thalis .pin{width:74mm;height:66mm;flex:none;transform:rotate(-2.5deg)}
.thalis article:nth-child(even) .pin{transform:rotate(2.5deg)}
.thalis article>div:last-child{flex:1}
.thalis h3{font-family:'Sketch';font-weight:700;font-size:23pt;text-transform:uppercase;line-height:1.15;color:var(--c)}
.thalis p{font-family:'Kalam','KalamX';font-size:12pt;line-height:1.5;margin:1.5mm 0}
.thalis b{font-family:'Caveat','CaveatX';font-weight:400;font-size:36pt;line-height:1;color:var(--c)}
.combos{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin-bottom:1mm}
.combos article{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;border:.8mm dashed var(--c);border-radius:5mm;padding:3mm 5mm}
.combos h3{font-family:'Sketch';font-weight:700;font-size:16pt;text-transform:uppercase;line-height:1.2;color:var(--c)}
.combos p{font-family:'Kalam','KalamX';font-size:10.5pt;line-height:1.45;margin:1.5mm 0}
.combos b{font-family:'Caveat','CaveatX';font-weight:400;font-size:32pt;line-height:1;color:var(--c)}
.doodle{position:absolute;width:13mm;height:13mm}
.cover .safe{align-items:center;text-align:center}
.cover .brand.top{width:100mm}
.cover .today{display:flex;align-items:center;gap:2.5mm;font-family:'Kalam';font-weight:700;font-size:15pt;color:#8BD9A8;margin-top:3mm}
.cover h1{font-family:'Sketch';font-weight:700;font-size:70pt;letter-spacing:.08em;line-height:1}
.cover .tag{font-family:'Caveat';font-size:26pt;color:#FFD166;line-height:1.2}
.cover .bowl{width:62mm;height:40mm;margin:2mm auto 0;flex:none}
.cover .pins{flex:1;min-height:0;position:relative;width:100%;margin:4mm 0 2mm}
.cover .pins .pin{position:absolute}
.cover .pins .pin figcaption{font-size:11pt}
.cover .pins .a{left:0;top:6mm;width:62mm;height:calc(100% - 14mm);transform:rotate(-5deg)}
.cover .pins .b{left:60mm;top:0;width:66mm;height:calc(100% - 4mm);transform:rotate(2deg);z-index:2}
.cover .pins .c{right:0;top:8mm;width:60mm;height:calc(100% - 14mm);transform:rotate(5deg)}
.cover .jnote{font-family:'Kalam';font-weight:700;font-size:11.5pt;color:#8BD9A8}
.facts{display:flex;width:100%;border:.8mm dashed #F3F0E6;border-radius:4mm;padding:1.6mm 0;margin-top:2mm}
.facts p{flex:1;font-family:'Kalam';font-weight:700;font-size:13.5pt;line-height:1.3}
.facts b{display:block;font-family:'Baloo';font-size:7.5pt;letter-spacing:.2em;text-transform:uppercase;color:#FFD166}
.cover address{font-style:normal;font-size:9.5pt;margin-top:1.5mm}
.chalk.back .b-brand{width:78mm}
.chalk .hello .mr{font-family:'Kalam','KalamM';font-weight:700;font-size:22pt;color:#FFD166}
.chalk .offer{padding:4mm 7mm;border:1mm dashed #FFD166;border-radius:6mm}
.chalk .offer .new{font-family:'Kalam';font-weight:700;font-size:12pt;color:#8BD9A8;text-transform:uppercase;letter-spacing:.16em}
.chalk .offer h2{font-family:'Sketch';font-weight:700;font-size:27pt;line-height:1.1;color:#FFD166}.chalk .offer h2 em{display:block;font-style:normal;font-size:16pt;color:#F3F0E6}
.chalk .offer p{font-size:10.5pt;line-height:1.4;margin-top:1.5mm}.chalk .offer small{display:block;font-size:8pt;margin-top:1.5mm}
.chalk .review{margin-top:4mm;padding:4mm 7mm;border:1mm dashed #FF8FA3;border-radius:6mm}
.chalk .review h2{font-family:'Sketch';font-weight:700;font-size:20pt;color:#FF8FA3}.chalk .review p{font-size:10.5pt;line-height:1.4}
.chalk .stars{color:#FFD166;font-size:15pt;letter-spacing:.1em}
.chalk .info{margin-top:4mm}.chalk .info div{border:.4mm solid rgba(243,240,230,.4);border-radius:3mm;padding:1mm 3mm}
.chalk .info dt{font-size:7.5pt;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:#8FCBF2}.chalk .info dd{font-size:10pt;font-weight:600}
.chalk .closing{font-family:'Caveat';font-size:19pt;margin-top:2mm;color:#8BD9A8}
.chalk .credits{font-size:6.6pt;line-height:1.4;opacity:.8}
.airy .safe{justify-content:space-between}
.chalk.airy .rows.tight li{padding:1.45mm 0}.chalk.airy .rows.tight .n{font-size:12.5pt}.chalk.airy .rows.tight .p{font-size:17pt}
.airy .pins.grid .pin .ph{aspect-ratio:1/1.08}.airy .side .pin.tall{width:60mm;height:68mm}
.pot{overflow:hidden}.pot img{width:100%;height:100%;max-width:none;max-height:none;object-fit:cover;transform:scale(1.14)}
.chalk h2,.chalk h3{-webkit-text-stroke:.22mm currentColor}
`;

export default { key: '3-Chalkboard', title: 'Menu 3 · Chalkboard (my own style)', css, regular, jain };
