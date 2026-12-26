/** Brown design 2: kraft paper scrapbook — taped photo prints, handwritten prices, rubber stamps. */
import { JAIN, MISAL_SHOTS, REGULAR as R, SHOP, back, img, logo, mr, pg, rows, shot, veg } from './shared.mjs';

const head = (marathi, title) => `<header class="head">${logo('chip')}<div><h2>${title}</h2>${mr(marathi, 'mr script')}</div></header>`;
const card = (marathi, title, body, cls = '') => `<div class="card ${cls}">${title ? `<div class="sub"><h3>${title}</h3>${mr(marathi)}</div>` : ''}${body}</div>`;
const page = (body, cls = '') => pg(`kraft ${cls}`, `<div class="safe">${body}<p class="line">${SHOP.site} · ${SHOP.phone}</p></div>`);
const print = (file, caption, cls = '') => shot(file, caption, `print ${cls}`);

const cover = (jain) => pg('kraft cover', `<div class="safe">
  ${logo('chip big')}
  <p class="kicker">${jain ? `${veg} Jain kitchen` : 'गरमागरम · ताजी · झणझणीत'}</p>
  <h1>${jain ? 'Jain Menu' : 'Menu'}</h1>
  <p class="tag">Taste of Maharashtra</p>
  <div class="pile">
    ${print(jain ? 'sabudana.jpg' : 'shop-misal-thali.jpg', jain ? 'Sabudana Khichdi' : 'Misal Thali', 'p1')}
    ${print(jain ? 'poha.jpg' : 'shop-misal-pav.jpg', jain ? 'Poha' : 'Misal Pav', 'p2')}
    ${print(jain ? 'shop-moongdal-jain.jpg' : 'shop-vada-pav.jpg', jain ? 'Moong Dal Bhaji' : 'Vada Pav', 'p3')}
    <div class="stamp"><span>AUTHENTIC</span><b lang="mr">अस्सल</b><span>MARATHI</span></div>
  </div>
  ${jain ? `<p class="jnote">${JAIN.note}</p>` : ''}
  <div class="ticket"><p><b>Shop Timing</b>${SHOP.timing}</p><p><b>Contact On</b>${SHOP.phone}</p><p><b>Order Online</b>${SHOP.site}</p></div>
  <address>${SHOP.address.join(' ')}</address>
</div>`);

const regular = [
  cover(false),
  page(`${head('मिसळ पाव', 'Misal Pav')}
    <div class="wall">${MISAL_SHOTS.map(([f, n]) => print(f, n)).join('')}</div>
    ${card('', '', rows(R.misal, 'two'), 'grow')}`),
  page(`${head('उसळ पाव', 'Usal Pav')}
    <div class="wall duo">${print('shop-vada-usal-pav.jpg', 'Vada Usal Pav')}${print('shop-only-usal.jpg', 'Only Usal')}</div>
    ${card('', '', rows(R.usal, 'big'))}
    <div class="card feast grow">
      <div class="f-head"><div>${mr('चुलीवरची मिसळ')}<h3>${R.chulha.name}</h3><p>${R.chulha.group}</p></div><div class="stamp price">₹${R.chulha.price}</div></div>
      <div class="f-body"><ul>${R.chulha.includes.map((x) => `<li>${x}</li>`).join('')}</ul><div class="pot">${img('chulha.png')}</div></div>
    </div>`),
  page(`${head('थाळी', 'Thali')}
    <div class="thalis">${R.thali.map(([n, p, inc, f]) => `<article class="card">${print(f, '')}<div><h3>${n}</h3><p>${inc}</p><b>₹${p}</b></div></article>`).join('')}</div>`),
  page(`${head('कॉम्बो', 'Combo')}
    <div class="combos">${R.combo.map(([n, p, inc]) => `<article class="card"><h3>${n}</h3><p>${inc}</p><b>₹${p}</b></article>`).join('')}</div>
    <div class="side">${card('वडा पाव', 'Vada Pav', rows(R.vadapav))}${print('shop-vada-pav.jpg', 'Vada Pav', 'tall')}</div>`),
  page(`${head('नाश्ता', 'Snacks')}
    <div class="wall">${print('shop-moongdal-bhajiya.jpg', 'Moongdal Bhajiya')}${print('sabudana-vada.png', 'Sabudana Vada', 'cutout')}${print('sabudana.jpg', 'Sabudana Khichdi')}${print('poha.jpg', 'Kande Pohe')}</div>
    ${card('', '', `<div class="cols">${rows(R.snacks.slice(0, 8), 'tight')}${rows(R.snacks.slice(8), 'tight')}</div>`)}
    <div class="side">${print('puri-bhaji.jpg', 'Puri Bhaji', 'tall')}${card('छोले पुरी', 'Chole Puri / Puri Bhaji', rows(R.puri, 'tight'))}</div>`, 'airy'),
  page(`${head('सँडविच', 'Sandwich')}
    <div class="side">${card('', '', rows(R.sandwich, 'tight'))}${print('masala-grill.jpg', 'Grill Sandwich', 'tall')}</div>
    ${card('थंड आणि गरम', 'Beverages', `<div class="cols">${rows(R.beverages.slice(0, 5), 'tight')}${rows(R.beverages.slice(5), 'tight')}</div>`)}
    ${card('आणखी काही', 'Extras', `<div class="cols">${rows(R.extras.slice(0, 4), 'tight')}${rows(R.extras.slice(4), 'tight')}</div>`)}`, 'airy'),
  back('kraft'),
];

const jain = [
  cover(true),
  page(`${head('मिसळ पाव', 'Jain Misal Pav')}
    ${card('', '', rows(JAIN.misal, 'big'))}
    ${card('उसळ पाव', 'Usal Pav', rows(JAIN.usal, 'big'))}
    <div class="wall solo">${print('usal.jpg', 'Usal Pav')}</div>`),
  page(`${head('नाश्ता', 'Jain Snacks')}
    <div class="wall three">${print('sabudana.jpg', 'Sabudana Khichdi')}${print('poha.jpg', 'Poha')}${print('shop-moongdal-jain.jpg', 'Moong Dal Bhaji')}</div>
    ${card('', '', rows(JAIN.snacks, 'big'))}
    ${card('सँडविच', 'Sandwich', rows(JAIN.sandwich, 'big'))}`),
  back('kraft', { jain: true }),
];

const css = `
.kraft{background:url(assets/tex-kraft.jpg) center/cover;color:#2E1A0E}
.kraft h1,.kraft h2,.kraft h3{font-family:'DMSerif','DMSerifX';font-weight:400}
.kraft .brand.chip{background:#2E1A0E;border-radius:3mm;padding:2mm 3mm;width:52mm;box-shadow:0 1mm 2.5mm rgba(46,26,14,.45);transform:rotate(-2deg)}
.head{display:flex;align-items:center;justify-content:space-between;gap:6mm;margin-bottom:4mm;flex:none}
.head>div{text-align:right}
.head h2{font-size:33pt;line-height:1.05}
.head .mr{display:block;font-family:'Kalam','KalamM';font-weight:700;font-size:17pt;color:#9E3318;line-height:1.3}
.kraft .line{margin-top:auto;padding-top:1.5mm;text-align:center;font-family:'Kalam','KalamX';font-size:10pt;font-weight:700;flex:none}
.card{position:relative;background:#FBF3E0;border-radius:1.5mm;padding:3mm 6mm;box-shadow:0 1mm 3mm rgba(60,30,10,.35);margin-bottom:3.5mm;flex:none}
.card.grow{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center}
.kraft .rows li{padding:1.3mm 0}
.kraft .rows .n{font-family:'DMSerif','DMSerifX';font-size:13pt}
.kraft .rows i{border-bottom:.45mm dashed rgba(46,26,14,.4);transform:translateY(-1mm)}
.kraft .rows .p{font-family:'Kalam','KalamX';font-weight:700;font-size:15pt;color:#9E3318;line-height:1.25}
.kraft .rows.two{display:grid;grid-template-columns:1fr 1fr;column-gap:9mm;align-content:space-evenly;flex:1}
.kraft .rows.two .n{font-size:12.5pt}
.kraft .rows.big li{padding:2mm 0}.kraft .rows.big .n{font-size:15pt}.kraft .rows.big .p{font-size:17pt}
.kraft .rows.tight li{padding:.35mm 0}.kraft .rows.tight .n{font-size:11.5pt}.kraft .rows.tight .p{font-size:12.5pt}
.cols{display:grid;grid-template-columns:1fr 1fr;column-gap:8mm;align-items:start}
.sub{display:flex;align-items:baseline;justify-content:space-between;border-bottom:.6mm double #2E1A0E;margin-bottom:1mm}
.sub h3{font-size:16pt}.sub .mr{font-family:'Kalam','KalamM';font-weight:700;font-size:12pt;color:#9E3318}
.print{position:relative;background:#FFFDF8;padding:2mm 2mm 1mm;box-shadow:0 1.2mm 3mm rgba(60,30,10,.4)}
.print::before{content:'';position:absolute;left:50%;top:-2.4mm;width:17mm;height:5mm;margin-left:-8.5mm;background:rgba(245,222,160,.82);transform:rotate(-3deg);z-index:2}
.print figcaption{font-family:'Kalam','KalamX';font-weight:700;font-size:9pt;line-height:1.4}
.print.cutout .ph{background:radial-gradient(circle,#8a4a24,#3b1b0c)}.print.cutout img{object-fit:contain}
.wall{display:grid;grid-template-columns:repeat(4,1fr);gap:5mm 4mm;margin:1mm 0 4.5mm;flex:none}
.wall .print .ph{flex:none;aspect-ratio:1/.92}
.wall .print:nth-child(odd){transform:rotate(-2deg)}.wall .print:nth-child(even){transform:rotate(1.6deg)}
.wall.duo{grid-template-columns:repeat(2,70mm);justify-content:center;gap:14mm}
.wall.three{grid-template-columns:repeat(3,1fr);gap:7mm}
.wall.solo{grid-template-columns:1fr;flex:1;min-height:0;margin:3mm 14mm 0}.wall.solo .print .ph{flex:1;aspect-ratio:auto}
.side{display:flex;align-items:center;gap:7mm;flex:none}
.side .card{flex:1;min-width:0}
.print.tall{width:54mm;height:60mm;flex:none;transform:rotate(3deg);margin-bottom:3mm}
.stamp{display:flex;flex-direction:column;align-items:center;justify-content:center;width:34mm;height:34mm;border-radius:50%;border:1mm solid #9E3318;outline:.4mm solid #9E3318;outline-offset:1mm;color:#9E3318;font-weight:800;font-size:8pt;letter-spacing:.16em;line-height:1.2;transform:rotate(-12deg);background:rgba(251,243,224,.92)}
.stamp b{font-family:'Kalam','KalamM';font-size:17pt;letter-spacing:0;line-height:1.3}
.stamp.price{font-family:'DMSerif','DMSerifX';font-weight:400;font-size:23pt;letter-spacing:0;flex:none}
.feast{flex:1;min-height:0;display:flex;flex-direction:column}
.f-head{display:flex;justify-content:space-between;align-items:center}
.f-head .mr{font-family:'Kalam','KalamM';font-weight:700;font-size:13pt;color:#9E3318}.f-head h3{font-size:28pt;line-height:1.1}.f-head p{font-size:9.5pt;font-weight:800;letter-spacing:.2em;text-transform:uppercase}
.f-body{flex:1;min-height:0;display:flex;align-items:center;gap:5mm}
.f-body ul{flex:1}.f-body li{font-family:'Kalam','KalamX';font-size:13pt;border-bottom:.3mm dashed rgba(46,26,14,.35);padding:.5mm 0}
.f-body li::before{content:'✓ ';color:#9E3318;font-weight:700}
.pot{width:76mm;height:72mm;display:flex;align-items:center;justify-content:center}.pot img{max-width:100%;max-height:100%}
.thalis{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:space-between}
.thalis article{display:flex;align-items:center;gap:8mm;padding:4mm 6mm;height:72mm}
.thalis article:nth-child(even){flex-direction:row-reverse;text-align:right}
.thalis .print{width:72mm;height:62mm;flex:none;transform:rotate(-2.5deg)}
.thalis article:nth-child(even) .print{transform:rotate(2.5deg)}
.thalis article>div:last-child{flex:1}
.thalis h3{font-size:21pt;line-height:1.1}.thalis p{font-family:'Kalam','KalamX';font-size:11.5pt;line-height:1.5;margin:1.5mm 0}
.thalis b{font-family:'DMSerif','DMSerifX';font-weight:400;font-size:22pt;color:#9E3318}
.combos{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin-bottom:5mm}
.combos .card{margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.combos .card:nth-child(1),.combos .card:nth-child(4){transform:rotate(-1.2deg)}.combos .card:nth-child(2),.combos .card:nth-child(3){transform:rotate(1.2deg)}
.combos h3{font-size:14.5pt;line-height:1.2}.combos p{font-family:'Kalam','KalamX';font-size:10.5pt;line-height:1.45;margin:2mm 0}
.combos b{font-family:'DMSerif','DMSerifX';font-weight:400;font-size:23pt;color:#9E3318;line-height:1.1}
.cover .safe{align-items:center;text-align:center}
.cover .brand.chip.big{width:100mm;padding:3.5mm 6mm}
.cover .kicker{display:flex;align-items:center;gap:2.5mm;font-family:'Kalam','KalamM','KalamX';font-weight:700;font-size:14pt;color:#9E3318;margin-top:3mm}
.cover h1{font-size:66pt;line-height:1}
.cover .tag{font-family:'DMSerif';font-style:italic;font-size:18pt}
.pile{flex:1;min-height:0;position:relative;width:100%;margin:5mm 0 3mm}
.pile .print{position:absolute;padding:3mm 3mm 1.5mm}
.pile .print figcaption{font-size:12pt}
.pile .p1{left:4mm;top:2mm;width:112mm;height:98mm;transform:rotate(-5deg)}
.pile .p2{right:1mm;top:14mm;width:80mm;height:72mm;transform:rotate(6deg)}
.pile .p3{right:22mm;bottom:0;width:66mm;height:58mm;transform:rotate(-4deg)}
.pile .stamp{position:absolute;left:18mm;bottom:1mm;z-index:3}
.cover .jnote{font-family:'Kalam';font-weight:700;font-size:11.5pt;margin-bottom:2mm}
.ticket{display:flex;width:100%;background:#2E1A0E;color:#FBF3E0;border-radius:2mm;padding:2mm 0}
.ticket p{flex:1;font-family:'DMSerif';font-size:14pt;line-height:1.25;border-right:.4mm dashed rgba(251,243,224,.5)}
.ticket p:last-child{border-right:0}
.ticket b{display:block;font-family:'Baloo';font-size:7.5pt;letter-spacing:.2em;text-transform:uppercase;color:#E9C588}
.cover address{font-style:normal;font-size:9.5pt;font-weight:600;margin-top:2mm}
.kraft.back .b-brand{width:80mm;background:#2E1A0E;border-radius:3mm;padding:3mm 5mm;transform:rotate(-1.5deg)}
.kraft .hello .mr{font-family:'Kalam','KalamM';font-weight:700;font-size:21pt;color:#9E3318}
.kraft .offer{padding:5mm 7mm;background:#FBF3E0;box-shadow:0 1mm 3mm rgba(60,30,10,.35);transform:rotate(-.8deg)}
.kraft .offer .new{display:inline-block;border:.6mm solid #9E3318;color:#9E3318;font-size:8.5pt;font-weight:800;letter-spacing:.2em;text-transform:uppercase;padding:.3mm 3mm;transform:rotate(-3deg)}
.kraft .offer h2{font-size:25pt;line-height:1.05;margin-top:2mm}.kraft .offer h2 em{display:block;font-size:16pt;color:#9E3318}
.kraft .offer p{font-size:10.5pt;line-height:1.4;margin-top:1.5mm}.kraft .offer small{display:block;font-size:8pt;margin-top:1.5mm}
.kraft .review{margin-top:5mm;padding:4mm 7mm;background:#2E1A0E;color:#FBF3E0;transform:rotate(.8deg)}
.kraft .review h2{font-size:19pt}.kraft .review p{font-size:10.5pt;line-height:1.4}
.kraft .stars{color:#F2B441;font-size:15pt;letter-spacing:.1em}
.kraft .info{margin-top:5mm}.kraft .info div{background:rgba(251,243,224,.85);padding:1mm 3mm}
.kraft .info dt{font-size:7.5pt;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:#9E3318}.kraft .info dd{font-size:10pt;font-weight:600}
.kraft .closing{font-family:'DMSerif';font-style:italic;font-size:14pt;margin-top:3mm}
.kraft .credits{font-size:6.6pt;line-height:1.4}
.airy .safe{justify-content:space-between}.airy .line{margin-top:0}
.kraft.airy .rows.tight li{padding:1.55mm 0}.kraft.airy .rows.tight .n{font-size:12.5pt}.kraft.airy .rows.tight .p{font-size:14pt}
.airy .wall .print .ph{aspect-ratio:1/1.05}.airy .print.tall{width:62mm;height:70mm}
`;

export default { key: '2-Kraft-Brown', title: 'Menu 2 · Kraft Paper (brown)', css, regular, jain };
