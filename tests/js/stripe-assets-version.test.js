const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const expected = 'main.css?v=20260812-stripe-checkout';
const pages = fs.readdirSync(root).filter(name => name.endsWith('.html'));

for (const page of pages) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  assert.match(html, new RegExp(expected.replace(/[.?]/g, '\\$&')), `${page} must request the Stripe checkout stylesheet version`);
}

console.log('stripe-assets-version.test.js: ok');
