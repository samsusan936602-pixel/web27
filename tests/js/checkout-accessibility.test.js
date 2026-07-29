const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const checkoutHtml = fs.readFileSync(path.join(root, 'checkout.html'), 'utf8');
const checkoutJs = fs.readFileSync(path.join(root, 'assets/js/checkout.js'), 'utf8');
const cartJs = fs.readFileSync(path.join(root, 'assets/js/cart.js'), 'utf8');
const layoutJs = fs.readFileSync(path.join(root, 'assets/js/layout.js'), 'utf8');
const contactHtml = fs.readFileSync(path.join(root, 'contact.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'assets/css/main.css'), 'utf8');

assert.equal((checkoutHtml.match(/<h1\b/gi) || []).length, 1);
assert.match(checkoutHtml, /Demo checkout/i);
assert.doesNotMatch(checkoutJs, /256-bit SSL/i);
assert.doesNotMatch(checkoutJs, /!state\.address\.state && s === 'CO'/);
assert.match(checkoutJs, /<option value="">Select a state<\/option>/);
assert.match(checkoutJs, /aria-describedby="\$\{id\}-error"/);
assert.match(checkoutJs, /aria-invalid/);
assert.match(checkoutJs, /\.field\.invalid (?:input|select)/);
assert.match(checkoutJs, /\.focus\(\)/);
assert.match(checkoutJs, /Tax calculated after address/i);
assert.doesNotMatch(cartJs, /Est\. tax \(CO\)/i);
assert.doesNotMatch(cartJs, /Ships in 1–2 days/i);

assert.match(layoutJs, /id="mobileNav"[^>]*hidden[^>]*inert/i);
assert.match(layoutJs, /id="cartDrawer"[^>]*hidden[^>]*inert/i);
assert.match(layoutJs, /id="cookieBanner"[^>]*hidden/i);
assert.match(layoutJs, /returnFocus/);
assert.match(layoutJs, /focusableElements/);
assert.match(layoutJs, /<button[^>]*class="rm"[^>]*data-rm=/i);
assert.match(layoutJs, /class="line-total"[^>]*>[\s\S]*class="rm"/i);
assert.match(css, /\.cart-line\s*>\s*\*\s*\{[^}]*min-width:\s*0/i);
assert.match(
  css,
  /@media \(max-width: 600px\)[\s\S]*\.toast\s*\{[^}]*max-width:\s*360px/i,
);

for (const id of ['cName', 'cEmail', 'cTopic', 'cMsg']) {
  assert.match(
    contactHtml,
    new RegExp(`<label[^>]*for="${id}"`, 'i'),
    `${id} must have an explicitly associated label`,
  );
}
assert.match(contactHtml, /aria-describedby="cName-error"/);
assert.match(contactHtml, /aria-invalid/);
assert.match(contactHtml, /\.focus\(\)/);

console.log('checkout-accessibility.test.js: ok');
