const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const cartJs = fs.readFileSync(path.join(root, 'assets', 'js', 'cart.js'), 'utf8');
const apiJs = fs.readFileSync(path.join(root, 'assets', 'js', 'api.js'), 'utf8');
const shippingHtml = fs.readFileSync(path.join(root, 'shipping.html'), 'utf8');

assert.doesNotMatch(cartJs, /Demo checkout|no charge|Promo code \(try/i);
assert.doesNotMatch(apiJs, /PROMOS:|TAX_RATE:/);
assert.match(cartJs, /Calculated in secure checkout/i);
assert.match(shippingHtml, /United States only/i);
assert.doesNotMatch(shippingHtml, /Canada|International Shipping/i);
assert.match(shippingHtml, /support@nelgunnar\.com/i);

console.log('live-checkout-copy.test.js: ok');
