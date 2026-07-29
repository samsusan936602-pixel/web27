const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const home = fs.readFileSync(path.join(root, 'assets', 'js', 'home.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'assets', 'css', 'main.css'), 'utf8');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

assert.match(
  home,
  /const featuredCategories\s*=\s*\['molds',\s*'cutting',\s*'mixing',\s*'packaging'\]/,
  'homepage should select four representative product categories',
);
assert.match(
  home,
  /rail\.innerHTML\s*=\s*picks\.map\(SCS_CARD\)\.join\(''\)/,
  'featured products should render as direct equal-height grid items',
);
assert.doesNotMatch(
  home,
  /scrollBy\s*\(/,
  'featured products should not use manual horizontal scrolling',
);
assert.doesNotMatch(
  index,
  /id="bs(?:Prev|Next)"/,
  'featured products should not expose carousel controls',
);
assert.match(
  css,
  /\.product-rail\s*\{[^}]*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)[^}]*overflow:\s*visible/s,
  'desktop featured products should use a fixed four-column grid without a scrollbar',
);
assert.match(
  css,
  /\.product-rail\s*\{[^}]*grid-auto-rows:\s*1fr/s,
  'featured product rows should remain equal height at responsive breakpoints',
);

console.log('home-featured-products.test.js: ok');
