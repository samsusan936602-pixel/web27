const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const checkoutHtml = fs.readFileSync(path.join(root, 'checkout.html'), 'utf8');
const checkoutJs = fs.readFileSync(path.join(root, 'assets', 'js', 'checkout.js'), 'utf8');
const successHtml = fs.readFileSync(path.join(root, 'checkout-success.html'), 'utf8');
const successJs = fs.readFileSync(path.join(root, 'assets', 'js', 'checkout-success.js'), 'utf8');

assert.match(checkoutHtml, /https:\/\/js\.stripe\.com\/dahlia\/stripe\.js/);
assert.match(checkoutHtml, /assets\/js\/checkout\.js\?v=20260812-stripe-checkout-2/);
assert.match(checkoutJs, /createEmbeddedCheckoutPage/);
assert.match(checkoutJs, /id="stripeEmbeddedCheckout" aria-live="polite"><\/div>/);
assert.match(checkoutJs, /\/api\/stripe\/checkout-session/);
assert.match(checkoutJs, /\/api\/stripe\/config/);
assert.doesNotMatch(checkoutHtml, /Demo checkout/i);
assert.doesNotMatch(checkoutJs, /ccnum|cccvc|Place Order ·/i);
assert.match(successHtml, /checkout-success\.js/);
assert.match(successJs, /\/api\/stripe\/session-status/);
assert.match(checkoutJs, /Your cart is empty/);
assert.match(checkoutJs, /src="\$\{SCS\.esc\(line\.image\)\}"/);
assert.match(checkoutJs, /Qty \$\{SCS\.esc\(line\.qty\)\}/);

console.log('stripe-checkout-contract.test.js: ok');
