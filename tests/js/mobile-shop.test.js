const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(root, 'shop.html'), 'utf8');
const js = fs.readFileSync(path.join(root, 'assets/js/shop.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'assets/css/main.css'), 'utf8');

for (const id of [
  'categoryToggle',
  'filterToggle',
  'editorialFeature',
  'filters',
]) {
  assert.match(html, new RegExp(`id="${id}"`));
}
assert.match(html, /aria-expanded="false"/);
assert.match(js, /function renderEditorialFeature\(/);
assert.match(js, /SCS\.products\.all\(\)/);
assert.match(js, /state\.page === 1/);
assert.match(js, /state\.subs\.size === 0/);
assert.match(js, /classList\.toggle\('mobile-open'/);
assert.doesNotMatch(js, /\bSCS_PRODUCTS\b/);
assert.doesNotMatch(js, /localStorage/);
assert.match(
  css,
  /@media \(max-width: 600px\)[\s\S]*\.category-chips\.mobile-open[\s\S]*display:\s*grid/,
);
assert.match(
  css,
  /@media \(max-width: 600px\)[\s\S]*\.editorial-product-card/,
);
assert.doesNotMatch(
  css,
  /@media \(max-width: 600px\)[\s\S]*\.category-chips[\s\S]{0,240}overflow-x:\s*(?:auto|scroll)/,
);

console.log('mobile-shop.test.js: ok');
