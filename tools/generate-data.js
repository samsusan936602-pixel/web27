/* SoapCraft Studio - catalog & image generator
 * Generates data/products.js, categories.js, makers.js, articles.js
 * and all SVG product / scene imagery under assets/img/.
 * Deterministic (seeded) so re-runs produce identical output.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const IMG_P = path.join(ROOT, 'assets', 'img', 'products');
const IMG_S = path.join(ROOT, 'assets', 'img', 'scenes');
const DATA = path.join(ROOT, 'data');
for (const d of [IMG_P, IMG_S, DATA]) fs.mkdirSync(d, { recursive: true });

/* ---------- seeded PRNG ---------- */
let seed = 20260724;
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const pick = a => a[Math.floor(rnd() * a.length)];
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));

/* ---------- palette ---------- */
const C = {
  cream: '#FAF6EF', beige: '#EFE7D9', olive: '#6B7F4E', bark: '#2E2A24',
  wood: '#B08968', sage: '#A8B89A', honey: '#D9A441', kraft: '#C9A87C',
  silicone: ['#E8C4B8', '#C9B8D9', '#B8D4C0', '#B8CCD9', '#F0D9A0', '#D9A08A', '#A8B89A', '#D9A0A8'],
  soap: ['#F0E0C8', '#E8C4B8', '#D9C9A8', '#C9D4B8', '#E5D5B8', '#D9B8A0', '#C4B8D9', '#B8D4C0'],
};

/* ---------- SVG helpers ---------- */
const rr = (x, y, w, h, r, fill, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${o}/>`;
const circle = (cx, cy, r, fill, o = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${o}/>`;
const ell = (cx, cy, rx, ry, fill, o = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${o}/>`;
const ln = (x1, y1, x2, y2, stroke, w, o = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" ${o}/>`;
const txt = (x, y, s, size, fill, o = '') => `<text x="${x}" y="${y}" font-family="Georgia, serif" font-size="${size}" fill="${fill}" ${o}>${String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;

function frame(inner, bg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
<rect width="800" height="800" fill="${bg}"/>
<ellipse cx="400" cy="640" rx="300" ry="46" fill="#00000010"/>
${inner}
</svg>`;
}
const woodTable = `<rect x="0" y="600" width="800" height="200" fill="${C.wood}" opacity="0.55"/><rect x="0" y="600" width="800" height="14" fill="${C.bark}" opacity="0.12"/>`;

function soapBar(x, y, w, h, color, label) {
  return `<g>${rr(x, y + 8, w, h, 18, '#00000012')}${rr(x, y, w, h, 18, color)}
  ${rr(x + 10, y + 10, w - 20, 14, 7, '#ffffff55')}
  ${label ? txt(x + w / 2, y + h / 2 + 8, label, 22, C.bark, 'text-anchor="middle" opacity="0.45" font-style="italic"') : ''}</g>`;
}
function leafSprig(x, y, s, col) {
  let g = `<g transform="translate(${x},${y}) scale(${s})">`;
  g += ln(0, 60, 0, 0, col, 5);
  for (let i = 0; i < 4; i++) { const yy = 12 + i * 12; g += ell(-12, yy, 13, 6, col, `transform="rotate(-28 -12 ${yy})"`); g += ell(12, yy - 6, 13, 6, col, `transform="rotate(28 12 ${yy - 6})"`); }
  return g + '</g>';
}

/* ---------- archetype illustrations ---------- */
const A = {
  kitBox(p) {
    const soap1 = pick(C.soap), soap2 = pick(C.soap);
    let g = woodTable;
    g += rr(180, 340, 440, 280, 22, C.kraft); rr(180, 340, 440, 280, 22, 'none', `stroke="${C.bark}" stroke-opacity="0.15" stroke-width="3"`);
    g += rr(180, 320, 440, 60, 20, '#B8946A');
    g += txt(400, 505, 'SOAPCRAFT', 34, C.bark, 'text-anchor="middle" opacity="0.5" letter-spacing="6"');
    g += txt(400, 545, p.tag || 'STARTER KIT', 20, C.bark, 'text-anchor="middle" opacity="0.4" letter-spacing="4"');
    g += soapBar(240, 220, 150, 90, soap1);
    g += soapBar(420, 200, 150, 90, soap2);
    g += rr(300, 130, 200, 60, 12, pick(C.silicone));
    g += leafSprig(640, 240, 1.2, C.olive);
    return frame(g, pick([C.cream, C.beige]));
  },
  moldTray(p) {
    const col = p.color || pick(C.silicone);
    let g = woodTable;
    g += rr(150, 230, 500, 340, 34, col);
    g += rr(150, 230, 500, 340, 34, 'none', `stroke="#00000018" stroke-width="4"`);
    const shape = p.cavity || 'rect';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      const x = 210 + c * 140, y = 285 + r * 135;
      if (shape === 'rect') g += rr(x, y, 110, 90, 14, '#0000001c') + rr(x + 6, y + 6, 98, 78, 10, '#ffffff2e');
      if (shape === 'oval') g += ell(x + 55, y + 45, 58, 42, '#0000001c') + ell(x + 58, y + 42, 50, 36, '#ffffff2e');
      if (shape === 'round') g += circle(x + 55, y + 45, 46, '#0000001c') + circle(x + 58, y + 42, 39, '#ffffff2e');
      if (shape === 'flower') { let f = ''; for (let k = 0; k < 6; k++) f += ell(x + 55 + 34 * Math.cos(k * Math.PI / 3), y + 45 + 34 * Math.sin(k * Math.PI / 3), 24, 15, '#0000001c', `transform="rotate(${k * 60} ${x + 55 + 34 * Math.cos(k * Math.PI / 3)} ${y + 45 + 34 * Math.sin(k * Math.PI / 3)})"`); g += f + circle(x + 55, y + 45, 22, '#0000001c'); }
      if (shape === 'hex') { let pts = []; for (let k = 0; k < 6; k++) pts.push(`${x + 55 + 48 * Math.cos(k * Math.PI / 3 - Math.PI / 6)},${y + 45 + 48 * Math.sin(k * Math.PI / 3 - Math.PI / 6)}`); g += `<polygon points="${pts.join(' ')}" fill="#0000001c"/>`; }
    }
    g += soapBar(590, 130, 140, 84, pick(C.soap));
    g += leafSprig(120, 140, 1.1, C.olive);
    return frame(g, pick([C.cream, C.beige]));
  },
  loafMold(p) {
    let g = woodTable;
    g += rr(170, 250, 460, 300, 16, C.wood);
    g += rr(170, 250, 460, 300, 16, 'none', `stroke="#00000022" stroke-width="4"`);
    for (let i = 1; i < 5; i++) g += ln(170 + i * 92, 250, 170 + i * 92, 550, '#00000015', 4);
    g += rr(200, 280, 400, 240, 12, pick(C.silicone));
    g += rr(200, 280, 400, 240, 12, 'none', `stroke="#00000018" stroke-width="3"`);
    g += soapBar(220, 300, 360, 200, pick(C.soap), p.tag);
    g += rr(140, 250, 30, 300, 8, '#8A6A48'); g += rr(630, 250, 30, 300, 8, '#8A6A48');
    g += leafSprig(690, 160, 1.2, C.olive);
    return frame(g, C.cream);
  },
  wireCutter(p) {
    let g = woodTable;
    g += rr(180, 200, 440, 40, 10, C.bark);
    g += rr(180, 200, 40, 380, 10, C.bark); g += rr(580, 200, 40, 380, 10, C.bark);
    for (let i = 0; i < 6; i++) g += ln(250 + i * 60, 240, 250 + i * 60, 575, '#9AA5A0', 3);
    g += rr(150, 560, 500, 36, 10, C.wood);
    g += soapBar(300, 430, 200, 120, pick(C.soap));
    g += circle(400, 180, 26, C.honey);
    return frame(g, C.beige);
  },
  knife(p) {
    let g = woodTable;
    g += rr(180, 420, 460, 60, 30, '#D8DCE0');
    g += `<polygon points="640,420 720,450 640,480" fill="#D8DCE0"/>`;
    g += rr(60, 415, 140, 70, 20, C.wood);
    g += circle(100, 450, 8, C.bark); g += circle(160, 450, 8, C.bark);
    g += soapBar(300, 520, 200, 100, pick(C.soap));
    g += leafSprig(680, 220, 1.2, C.olive);
    return frame(g, C.cream);
  },
  ruler(p) {
    let g = woodTable;
    g += rr(120, 340, 560, 100, 10, C.wood);
    for (let i = 0; i <= 20; i++) g += ln(146 + i * 26, 340, 146 + i * 26, 340 + (i % 5 === 0 ? 40 : 20), C.bark, 3, 'opacity="0.6"');
    g += soapBar(270, 470, 260, 120, pick(C.soap));
    g += rr(190, 220, 420, 34, 8, C.sage);
    return frame(g, C.beige);
  },
  bowl(p) {
    const col = pick(C.silicone);
    let g = woodTable;
    g += `<path d="M220 320 Q400 300 580 320 L560 520 Q400 580 240 520 Z" fill="${col}"/>`;
    g += `<path d="M220 320 Q400 300 580 320 L573 380 Q400 360 227 380 Z" fill="#ffffff40"/>`;
    g += rr(480, 150, 26, 260, 13, C.wood, `transform="rotate(24 493 280)"`);
    g += ell(545, 165, 40, 56, C.wood, `transform="rotate(24 545 165)"`);
    g += soapBar(220, 540, 150, 80, pick(C.soap));
    return frame(g, C.cream);
  },
  thermo(p) {
    let g = woodTable;
    g += rr(320, 110, 140, 300, 30, C.bark);
    g += rr(342, 145, 96, 105, 12, '#DCE8DA');
    g += txt(390, 215, '145°F', 34, C.bark, 'text-anchor="middle"');
    g += circle(390, 330, 18, C.honey);
    g += rr(381, 410, 18, 220, 9, '#C8CCD0');
    g += `<path d="M180 560 Q400 510 620 560 L608 610 Q400 570 192 610 Z" fill="${pick(C.soap)}"/>`;
    return frame(g, C.beige);
  },
  kraftBox(p) {
    let g = woodTable;
    g += rr(200, 240, 400, 320, 16, C.kraft);
    g += rr(200, 240, 400, 320, 16, 'none', `stroke="#0000001e" stroke-width="3"`);
    if (p.window) { g += rr(280, 320, 240, 150, 12, '#FDFBF6'); g += rr(280, 320, 240, 150, 12, 'none', `stroke="${C.bark}" stroke-opacity="0.25" stroke-width="3"`); g += soapBar(310, 352, 180, 84, pick(C.soap)); }
    else g += txt(400, 430, 'HANDMADE', 30, C.bark, 'text-anchor="middle" opacity="0.45" letter-spacing="4"');
    g += rr(200, 214, 400, 52, 14, '#B8946A');
    g += `<path d="M400 240 L400 560" stroke="${C.olive}" stroke-width="12" opacity="0.6"/>`;
    g += leafSprig(640, 190, 1.3, C.olive);
    return frame(g, pick([C.cream, C.beige]));
  },
  labels(p) {
    let g = woodTable;
    for (let i = 0; i < 3; i++) {
      const x = 160 + i * 180, y = 260 + (i % 2) * 70;
      g += rr(x, y, 150, 200, 12, '#FDFBF6');
      g += rr(x, y, 150, 200, 12, 'none', `stroke="${C.bark}" stroke-opacity="0.2" stroke-width="3"`);
      g += txt(x + 75, y + 70, 'PURE', 22, C.olive, 'text-anchor="middle" letter-spacing="2"');
      g += txt(x + 75, y + 110, pick(['Lavender', 'Oat Milk', 'Honey', 'Sage']), 17, C.bark, 'text-anchor="middle" opacity="0.6" font-style="italic"');
      g += ln(x + 30, y + 150, x + 120, y + 150, C.wood, 3);
    }
    g += soapBar(310, 140, 180, 100, pick(C.soap));
    return frame(g, C.cream);
  },
  giftBag(p) {
    let g = woodTable;
    g += `<path d="M270 260 L530 260 L560 560 L240 560 Z" fill="${pick(['#C9A87C', '#A8B89A', '#E8C4B8'])}"/>`;
    g += `<path d="M270 260 L530 260 L560 560 L240 560 Z" fill="none" stroke="#00000018" stroke-width="4"/>`;
    g += `<path d="M330 260 Q400 150 470 260" fill="none" stroke="${C.bark}" stroke-width="10" opacity="0.5"/>`;
    g += soapBar(330, 340, 140, 80, pick(C.soap));
    g += circle(400, 500, 26, C.honey); g += txt(400, 508, 'TY', 18, C.bark, 'text-anchor="middle"');
    return frame(g, C.beige);
  },
  stand(p) {
    let g = woodTable;
    for (let t = 0; t < 3; t++) {
      const y = 240 + t * 140, w = 500 - t * 90;
      g += rr(400 - w / 2, y, w, 26, 8, C.wood);
      for (let i = 0; i < 4 - t; i++) g += soapBar(400 - w / 2 + 26 + i * ((w - 80) / (3 - t)), y - 86, 84, 68, pick(C.soap));
    }
    g += rr(180, 590, 440, 32, 8, '#8A6A48');
    return frame(g, C.cream);
  },
  organizer(p) {
    let g = woodTable;
    g += rr(190, 200, 420, 400, 14, C.wood);
    for (let r = 0; r < 3; r++) g += rr(210, 220 + r * 125, 380, 100, 8, '#FDFBF6');
    const items = [pick(C.soap), pick(C.silicone), C.kraft, pick(C.soap), C.sage, pick(C.silicone)];
    items.forEach((col, i) => { const x = 230 + (i % 3) * 125, y = 240 + Math.floor(i / 3) * 125; g += rr(x, y, 85, 62, 10, col); });
    g += txt(400, 640, 'BATCH No. 042', 22, C.bark, 'text-anchor="middle" opacity="0.4" letter-spacing="3"');
    return frame(g, C.beige);
  },
  parcel(p) {
    let g = woodTable;
    g += rr(200, 280, 400, 280, 12, C.kraft);
    g += `<path d="M200 280 L400 190 L600 280" fill="#B8946A"/>`;
    g += `<path d="M400 190 L400 560" stroke="#FDFBF6" stroke-width="30" opacity="0.8"/>`;
    g += rr(280, 360, 240, 96, 10, '#FDFBF6'); g += txt(400, 420, 'FRAGILE', 28, C.bark, 'text-anchor="middle" opacity="0.5" letter-spacing="4"');
    g += leafSprig(640, 170, 1.4, C.olive);
    return frame(g, C.cream);
  },
};

/* ---------- wide hero scene (1600x900, left calm / right workbench) ---------- */
function heroScene() {
  const s1 = pick(C.soap), s2 = pick(C.soap), s3 = pick(C.soap);
  let g = `<rect width="1600" height="900" fill="#F3EBDC"/>`;
  g += `<ellipse cx="1250" cy="180" rx="420" ry="300" fill="#EFE0C8" opacity="0.65"/>`;
  g += `<ellipse cx="1450" cy="750" rx="380" ry="260" fill="${C.sage}" opacity="0.28"/>`;
  g += `<circle cx="1180" cy="170" r="88" fill="#F0D9A0" opacity="0.85"/><circle cx="1180" cy="170" r="66" fill="#F7E9C8"/>`;
  g += `<rect x="700" y="610" width="900" height="290" fill="${C.wood}"/><rect x="700" y="610" width="900" height="18" fill="#00000014"/>`;
  for (let i = 0; i < 5; i++) g += ln(760 + i * 180, 640, 760 + i * 180, 900, '#00000010', 4);
  g += rr(830, 380, 330, 230, 16, C.wood) + rr(852, 400, 286, 190, 10, '#C9B8D9');
  g += soapBar(868, 418, 254, 156, s1, 'Sage & Oat');
  g += soapBar(1210, 520, 210, 96, s2) + soapBar(1240, 448, 190, 88, s3) + soapBar(1265, 382, 170, 80, '#F0E0C8');
  g += rr(1330, 240, 200, 30, 8, C.bark) + rr(1330, 240, 26, 200, 8, C.bark) + rr(1504, 240, 26, 200, 8, C.bark);
  for (let i = 0; i < 4; i++) g += ln(1380 + i * 40, 270, 1380 + i * 40, 436, '#9AA5A0', 2.6);
  g += rr(760, 630, 250, 180, 12, C.kraft) + rr(800, 670, 170, 100, 10, '#FDFBF6') + soapBar(826, 692, 118, 56, s3);
  g += rr(1160, 660, 26, 170, 12, C.bark, 'transform="rotate(18 1173 745)"') + rr(1152, 650, 42, 60, 12, '#DCE8DA', 'transform="rotate(18 1173 680)"');
  g += leafSprig(1470, 420, 1.9, C.olive) + leafSprig(760, 300, 1.5, C.sage) + leafSprig(1120, 240, 1.2, C.olive);
  g += `<g transform="rotate(-8 1020 200)">${rr(960, 150, 130, 90, 10, '#FDFBF6')}${rr(960, 150, 130, 90, 10, 'none', `stroke="${C.bark}" stroke-opacity="0.2" stroke-width="3"`)}${circle(982, 176, 8, C.honey)}${txt(1025, 206, 'HAND', 20, C.olive, 'text-anchor="middle" letter-spacing="2"')}${txt(1025, 228, 'MADE', 16, C.bark, 'text-anchor="middle" opacity="0.55" letter-spacing="3"')}</g>`;
  for (let i = 0; i < 40; i++) g += circle(720 + (i * 53) % 860, 60 + (i * 97) % 800, 2.2, '#00000008');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">${g}</svg>`;
}

/* ---------- category / scene images ---------- */
function sceneImg(kind) {
  let g = woodTable;
  if (kind === 'hero') {
    g = `<rect width="800" height="800" fill="${C.beige}"/>`;
    g += `<rect x="0" y="560" width="800" height="240" fill="${C.wood}"/><rect x="0" y="560" width="800" height="16" fill="#00000018"/>`;
    g += rr(90, 300, 300, 200, 18, C.wood) + rr(110, 320, 260, 160, 12, pick(C.silicone));
    g += soapBar(130, 340, 200, 120, '#E8C4B8', 'Lavender');
    g += `<path d="M480 240 L640 240 L660 560 L460 560 Z" fill="#FDFBF6" opacity="0.9"/>`;
    g += `<path d="M560 240 L560 560" stroke="${C.olive}" stroke-width="8" opacity="0.5"/>`;
    g += `<path d="M470 300 Q560 340 650 300" stroke="${C.honey}" stroke-width="6" fill="none" opacity="0.7"/>`;
    g += leafSprig(700, 200, 1.6, C.olive) + leafSprig(60, 180, 1.3, C.sage);
    g += circle(240, 140, 60, '#F0D9A0') + circle(240, 140, 46, C.cream);
  } else if (kind === 'maker') {
    const i = ri(0, 5);
    g += soapBar(260, 330, 280, 150, C.soap[i], pick(['Sage', 'Rose', 'Oat', 'Honey']));
    g += rr(220, 500, 360, 26, 10, C.bark);
    g += leafSprig(180, 300, 1.3, C.olive) + leafSprig(620, 260, 1.5, C.sage);
  } else if (kind === 'article') {
    g += rr(250, 200, 300, 380, 12, '#FDFBF6') + rr(250, 200, 300, 380, 12, 'none', `stroke="${C.bark}" stroke-opacity="0.15" stroke-width="3"`);
    for (let i = 0; i < 6; i++) g += ln(290, 280 + i * 48, 510, 280 + i * 48, C.sage, 5, 'opacity="0.6"');
    g += soapBar(300, 560, 200, 100, pick(C.soap));
    g += leafSprig(600, 220, 1.4, C.olive);
  } else {
    g += soapBar(230, 320, 340, 170, pick(C.soap));
    g += rr(200, 520, 400, 30, 8, C.wood);
    g += leafSprig(620, 220, 1.4, C.olive);
  }
  return frame(g, pick([C.cream, C.beige]));
}

/* ---------- catalog definition ---------- */
const CATS = [
  { id: 'kits', name: 'Soap Making Starter Kits', blurb: 'Everything you need for your first batch — and your first business.', archetypes: ['kitBox'], price: [59, 299], subs: ['Beginner Kits', 'Studio Kits', 'Business Kits'] },
  { id: 'molds', name: 'Silicone Soap Molds', blurb: 'Shape, loaf and designer molds in food-grade silicone.', archetypes: ['moldTray', 'loafMold'], price: [10, 150], subs: ['Shape Molds', 'Loaf Molds', 'Designer Molds'] },
  { id: 'cutting', name: 'Soap Cutting Tools', blurb: 'Wire cutters, slicers and guides for a perfect bar, every time.', archetypes: ['wireCutter', 'knife', 'ruler'], price: [15, 150], subs: ['Wire Cutters', 'Knives & Slicers', 'Guides & Rulers'] },
  { id: 'mixing', name: 'Mixing & Production Tools', blurb: 'Bowls, spatulas, thermometers and timers for precise batches.', archetypes: ['bowl', 'thermo'], price: [15, 80], subs: ['Mixing', 'Temperature', 'Stirring'] },
  { id: 'packaging', name: 'Packaging Supplies', blurb: 'Kraft boxes, labels and gift packaging that make bars sell-ready.', archetypes: ['kraftBox', 'labels', 'giftBag'], price: [20, 150], subs: ['Soap Boxes', 'Labels & Stickers', 'Gift Packaging'] },
  { id: 'business', name: 'Soap Business Supplies', blurb: 'Organization, market display and shipping for small batch brands.', archetypes: ['stand', 'organizer', 'parcel'], price: [30, 200], subs: ['Organization', 'Market Display', 'Shipping'] },
];
const COUNT = { kits: 20, molds: 30, cutting: 25, mixing: 25, packaging: 25, business: 25 }; // 150

const NAME = {
  kits: [
    ['Beginner Cold Process Soap Kit', 'BEGINNER KIT'], ['Complete Soap Studio Kit', 'STUDIO KIT'], ['Small Business Starter Kit', 'BUSINESS KIT'],
    ['Goat Milk Soap Starter Set', 'STARTER SET'], ['Shea Butter Discovery Kit', 'DISCOVERY KIT'], ['Weekend Crafter Soap Kit', 'CRAFTER KIT'],
    ['Farmhouse First Batch Kit', 'FIRST BATCH'], ['Botanical Soap Making Set', 'BOTANICAL SET'], ['Essential Maker Starter Kit', 'MAKER KIT'],
    ['Loaf & Pour Starter Bundle', 'STARTER BUNDLE'],
  ],
  molds: [
    ['Wildflower Bloom Silicone Mold', 'flower'], ['Honeycomb Geometric Mold', 'hex'], ['Classic Rectangle Bar Mold', 'rect'],
    ['Oval Botanical Mold', 'oval'], ['Full Moon Round Mold', 'round'], ['Rose Garden Silicone Mold', 'flower'],
    ['Sage Leaf Imprint Mold', 'flower'], ['Artisan Loaf Mold with Wooden Box', 'loaf'], ['Tall Skinny Loaf Mold', 'loaf'],
    ['Layered Landscape Design Mold', 'rect'], ['Sea Shell Embeds Mold', 'oval'], ['Sunflower Field Mold', 'flower'],
    ['Minimalist Square Bar Mold', 'rect'], ['Citrus Slice Round Mold', 'round'], ['Mountain Ridge Designer Mold', 'hex'],
  ],
  cutting: [
    ['Adjustable Wire Soap Cutter', null], ['Single Bar Wire Cutter', null], ['Pro Multi-Wire Loaf Cutter', null],
    ['Stainless Crinkle Soap Knife', null], ['Straight Edge Artisan Slicer', null], ['Wavy Blade Soap Cutter', null],
    ['Hardwood Cutting Guide', null], ['Soap Thickness Measuring Ruler', null], ['Bar Size Cutting Template', null],
    ['Bench-Mount Loaf Slicer', null],
  ],
  mixing: [
    ['Heavy Duty Silicone Spatula Set', null], ['Pouring Mixing Bowl 2L', null], ['Nested Measuring Cup Set', null],
    ['Digital Soap Thermometer', null], ['Infrared Temperature Gun', null], ['Dual Display Kitchen Timer', null],
    ['Handmade Wooden Mixing Sticks (50)', null], ['Mini Whisk for Trace Control', null], ['Stainless Steel Blend Pot', null],
    ['Heat-Resistant Mixing Pitcher', null],
  ],
  packaging: [
    ['Kraft Soap Box with Window (50)', 'window'], ['Classic Kraft Tuck Box (100)', null], ['White Window Display Box (50)', 'window'],
    ['Botanical Soap Label Roll (250)', null], ['Ingredient Label Sheets (100)', null], ['Custom Brand Sticker Pack', null],
    ['Handmade With Love Tag Set', null], ['Cotton Drawstring Gift Bags (25)', null], ['Wrapping Paper Botanical Roll', null],
    ['Market Display Gift Box Set', null],
  ],
  business: [
    ['Three-Tier Market Display Stand', null], ['Wooden Soap Display Tray', null], ['Batch Production Organizer Shelf', null],
    ['Soap Maker Recipe Notebook', null], ['Inventory Label System Kit', null], ['Curing Rack Stackable Set', null],
    ['Farmers Market Table Kit', null], ['Small Parcel Shipping Box (25)', null], ['Protective Packaging Inserts', null],
    ['Wholesale Order Starter Pack', null],
  ],
};
const ADJ = ['Artisan', 'Studio', 'Farmhouse', 'Homestead', 'Heritage', 'Botanical', 'Workshop', 'Craft House', 'Golden Hour', 'Willow Creek', 'Maple & Sage', 'Terra'];
const BADGES = ['Best Seller', 'New', 'Maker Favorite', null, null, null];

const VARIANTS = {
  kits: { name: 'Edition', options: ['Standard', 'Plus', 'Deluxe'] },
  molds: { name: 'Pack', options: ['Single', '2-Pack', '4-Pack'] },
  cutting: { name: 'Size', options: ['Standard', 'Wide'] },
  mixing: { name: 'Option', options: ['Single', 'Set of 3'] },
  packaging: { name: 'Quantity', options: ['25 pcs', '50 pcs', '100 pcs'] },
  business: { name: 'Option', options: ['Standard', 'Pro'] },
};

const products = [];
let pid = 0;
for (const cat of CATS) {
  const pool = NAME[cat.id];
  const n = COUNT[cat.id];
  for (let i = 0; i < n; i++) {
    pid++;
    const base = pool[i % pool.length];
    let title = base[0];
    if (i >= pool.length) title = `${pick(ADJ)} ${base[0]}`;
    const price = Math.round((cat.price[0] + rnd() * (cat.price[1] - cat.price[0])) * 2) / 2 - 0.01;
    const hasCompare = rnd() > 0.55;
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + pid;
    const arch = pick(cat.archetypes);
    const params = { tag: base[1] && typeof base[1] === 'string' && arch === 'kitBox' ? base[1] : undefined };
    if (arch === 'moldTray') params.cavity = ['flower', 'hex', 'rect', 'oval', 'round'].includes(base[1]) ? base[1] : pick(['rect', 'oval', 'round', 'flower', 'hex']);
    if (arch === 'kraftBox') params.window = base[1] === 'window' || rnd() > 0.5;
    const svg = A[arch](params);
    const catDir = path.join(IMG_P, cat.id);
    fs.mkdirSync(catDir, { recursive: true });
    fs.writeFileSync(path.join(catDir, slug + '.svg'), svg);
    products.push({
      id: pid,
      sku: `SCS-${cat.id.slice(0, 3).toUpperCase()}-${String(pid).padStart(4, '0')}`,
      slug,
      title,
      category: cat.id,
      sub: pick(cat.subs),
      price: +price.toFixed(2),
      compareAt: hasCompare ? +(price * (1.15 + rnd() * 0.25)).toFixed(2) : null,
      rating: +(3.8 + rnd() * 1.2).toFixed(1),
      reviews: ri(12, 480),
      stock: ri(0, 120),
      badge: rnd() > 0.78 ? pick(BADGES) : null,
      image: `assets/img/products/${cat.id}/${slug}.svg`,
      scenes: [`assets/img/scenes/${cat.id}-1.svg`, `assets/img/scenes/${cat.id}-2.svg`],
      variants: VARIANTS[cat.id],
      specs: {
        'Material': cat.id === 'molds' ? 'Food-grade platinum silicone' : cat.id === 'packaging' ? 'Recycled kraft paper' : cat.id === 'cutting' ? 'Hardwood & stainless steel' : 'Craft-grade materials',
        'Made for': 'Cold process, hot process & melt-and-pour',
        'Ships from': 'Colorado, USA',
        'Care': cat.id === 'cutting' || cat.id === 'mixing' ? 'Hand wash, dry thoroughly' : 'Store dry, away from direct sun',
      },
      description: `${title} — built for makers who take their craft seriously. Designed in our Colorado workshop, tested across hundreds of batches, and made to carry you from your very first pour to your first wholesale order. Pairs beautifully with the rest of the SoapCraft Studio line.`,
      seo: pick(['soap making kit', 'best soap molds', 'soap cutter tool', 'soap packaging supplies', 'etsy soap business', 'how to make soap']),
    });
  }
}

/* scene images: 2 per category + hero + makers + articles */
const CAT_SCENE_PARAMS = {
  kits: { tag: 'STARTER KIT' },
  molds: { cavity: 'flower' },
  cutting: {},
  mixing: {},
  packaging: { window: true },
  business: {},
};
for (const cat of CATS) {
  fs.writeFileSync(path.join(IMG_S, `${cat.id}-1.svg`), A[cat.archetypes[0]](CAT_SCENE_PARAMS[cat.id] || {}));
  fs.writeFileSync(path.join(IMG_S, `${cat.id}-2.svg`), A[cat.archetypes[cat.archetypes.length - 1]]({}));
}
fs.writeFileSync(path.join(IMG_S, 'hero.svg'), heroScene());
for (let i = 1; i <= 8; i++) fs.writeFileSync(path.join(IMG_S, `maker-${i}.svg`), sceneImg('maker'));
/* article covers vary by topic: guide=notebook, tutorials=tools, business=stand */
const ART_ARCH = ['article', 'article', 'knife', 'organizer', 'kraftBox', 'stand', 'ruler', 'parcel'];
for (let i = 1; i <= 8; i++) {
  const arch = ART_ARCH[i - 1];
  fs.writeFileSync(path.join(IMG_S, `article-${i}.svg`), arch === 'article' ? sceneImg('article') : A[arch]({ window: i % 2 === 0 }));
}

/* ---------- makers / articles ---------- */
const makers = [
  { name: 'Marisol V.', shop: 'Cactus Bloom Soap Co.', place: 'Austin, TX', quote: 'I cut my first perfect loaf with the adjustable wire cutter and cried a little. My Etsy shop hit 1,000 sales eight months later.', img: 'assets/img/scenes/maker-1.svg' },
  { name: 'Deb H.', shop: 'Prairie Suds', place: 'Ames, IA', quote: 'The starter kit paid for itself at my first farmers market. The packaging boxes make my bars look like a real brand.', img: 'assets/img/scenes/maker-2.svg' },
  { name: 'Yuki T.', shop: 'Forest & Lye', place: 'Portland, OR', quote: 'Their loaf molds release clean every single time. I have thrown away every other mold I owned.', img: 'assets/img/scenes/maker-3.svg' },
  { name: 'Angela R.', shop: 'Sweet Magnolia Soapworks', place: 'Savannah, GA', quote: 'From hobby kitchen to wholesale accounts in one year — the business supplies section is genuinely a roadmap.', img: 'assets/img/scenes/maker-4.svg' },
  { name: 'Bethany K.', shop: 'Willow Creek Bars', place: 'Bozeman, MT', quote: 'Homestead life means everything must earn its place. These tools do. Daily.', img: 'assets/img/scenes/maker-5.svg' },
  { name: 'Priya N.', shop: 'Golden Hour Soap Lab', place: 'Madison, WI', quote: 'The label rolls and window boxes transformed my craft fair table. People assume I have a design team.', img: 'assets/img/scenes/maker-6.svg' },
  { name: 'Ruth E.', shop: 'Heritage Homestead Co.', place: 'Lancaster, PA', quote: 'I taught soap making to my three daughters with one studio kit. Now it is a family business.', img: 'assets/img/scenes/maker-7.svg' },
  { name: 'Camille D.', shop: 'Atelier du Sud', place: 'New Orleans, LA', quote: 'Clean cuts, honest tools, fast shipping from Colorado. My repeat customers notice the difference.', img: 'assets/img/scenes/maker-8.svg' },
];
const articles = [
  { slug: 'how-to-make-soap-at-home', title: 'How to Make Soap at Home: The Complete Beginner Path', tag: 'Soap Making Guide', mins: 12, img: 'assets/img/scenes/article-1.svg', excerpt: 'Cold process, hot process, or melt-and-pour — pick your path, gather your tools, and pour your first batch this weekend.' },
  { slug: 'choosing-your-first-soap-mold', title: 'Choosing Your First Soap Mold: Shape, Loaf, or Designer?', tag: 'Soap Making Guide', mins: 7, img: 'assets/img/scenes/article-2.svg', excerpt: 'The mold you choose decides your bar size, your curing time, and honestly, your whole aesthetic. Here is how to choose well.' },
  { slug: 'clean-cuts-every-time', title: 'Clean Cuts Every Time: Wire Cutters vs Knives', tag: 'Tutorials', mins: 6, img: 'assets/img/scenes/article-3.svg', excerpt: 'Drag marks and crumbly edges are a tool problem, not a talent problem. A guide to cutting like a production shop.' },
  { slug: 'pricing-handmade-soap-for-etsy', title: 'Pricing Handmade Soap for Etsy Without Undervaluing Yourself', tag: 'Business Tips', mins: 9, img: 'assets/img/scenes/article-4.svg', excerpt: 'Materials, time, packaging, fees — the real math behind a bar that sells and a business that lasts.' },
  { slug: 'packaging-that-sells', title: 'Packaging That Sells: Kraft, Windows, and Labels That Convert', tag: 'Business Tips', mins: 8, img: 'assets/img/scenes/article-5.svg', excerpt: 'Shoppers judge the box before the bar. The packaging system that turns browsers into repeat customers.' },
  { slug: 'first-farmers-market-checklist', title: 'Your First Farmers Market: The Complete Table Checklist', tag: 'Business Tips', mins: 10, img: 'assets/img/scenes/article-6.svg', excerpt: 'Displays, signage, stock counts, and the one thing most new vendors forget. Walk in prepared.' },
  { slug: 'curing-and-storing-bars', title: 'Curing and Storing Bars: Racks, Airflow, and Patience', tag: 'Tutorials', mins: 5, img: 'assets/img/scenes/article-7.svg', excerpt: 'Four to six weeks feels long until you set up a proper curing rack system. Then it runs itself.' },
  { slug: 'from-hobby-to-llc', title: 'From Hobby Kitchen to Small Batch Brand', tag: 'Business Tips', mins: 11, img: 'assets/img/scenes/article-8.svg', excerpt: 'When to formalize, what to buy first, and how to keep the joy while the orders grow.' },
];

/* ---------- write data files ---------- */
const w = (f, name, data) => fs.writeFileSync(path.join(DATA, f), `window.${name} = ${JSON.stringify(data, null, 1)};\n`);
w('products.js', 'SCS_PRODUCTS', products);
w('categories.js', 'SCS_CATEGORIES', CATS.map(c => ({ ...c, image: `assets/img/scenes/${c.id}-1.svg`, count: COUNT[c.id] })));
w('makers.js', 'SCS_MAKERS', makers);
w('articles.js', 'SCS_ARTICLES', articles);

console.log(`Generated ${products.length} products across ${CATS.length} categories.`);
CATS.forEach(c => console.log(`  ${c.id}: ${COUNT[c.id]} SKUs`));
console.log('Scene/maker/article/hero SVGs written.');
