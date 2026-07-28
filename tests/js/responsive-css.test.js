const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(
  path.join(__dirname, '..', '..', 'assets', 'css', 'main.css'),
  'utf8',
);

assert.match(
  css,
  /\.shop-layout\s*>\s*\*\s*\{[^}]*min-width\s*:\s*0\s*;/s,
  'shop layout children must be allowed to shrink on narrow viewports',
);
assert.match(
  css,
  /\.pagination\s*\{[^}]*flex-wrap\s*:\s*wrap\s*;/s,
  'pagination must wrap instead of widening the mobile shop layout',
);
assert.match(
  css,
  /\.shop-results\s*\{[^}]*min-width\s*:\s*0\s*;/s,
  'shop results must be shrinkable',
);
assert.match(
  css,
  /@media \(max-width:\s*430px\)[\s\S]*\.product-card[\s\S]*grid-template-columns:/,
  'small-screen product cards must use the editorial row layout',
);

console.log('responsive-css.test.js: ok');
