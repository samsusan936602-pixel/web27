const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const product = fs.readFileSync(path.join(root, 'assets', 'js', 'product.js'), 'utf8');
const shop = fs.readFileSync(path.join(root, 'assets', 'js', 'shop.js'), 'utf8');

assert.match(product, /p\.gallery/);
assert.match(product, /variantItems/);
assert.doesNotMatch(product, /sourceName/);
assert.doesNotMatch(product, /sourceUrl/);
assert.doesNotMatch(product, /View original product information/);
assert.doesNotMatch(product, />Source<\/td>/);
assert.doesNotMatch(product, /newly sourced item/i);
assert.match(product, /Detailed product specifications/);
assert.match(product, /This item has not received a customer review yet/);
assert.doesNotMatch(product, /p\.scenes/);
assert.doesNotMatch(product, /Marisol V\./);
assert.doesNotMatch(product, /Ships from Colorado/);
assert.doesNotMatch(product, /Maker-tested quality/);
assert.doesNotMatch(shop, /\bSCS_PRODUCTS\b/);

console.log('product-source-rendering.test.js: ok');
