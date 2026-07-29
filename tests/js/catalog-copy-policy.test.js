const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..', '..');
const context = { window: {} };
vm.runInNewContext(
  fs.readFileSync(path.join(root, 'data', 'products.js'), 'utf8'),
  context,
);
const products = context.window.SCS_PRODUCTS;

const supplierPatterns = [
  /Wholesale Supplies Plus/i,
  /Voyageur Soap (?:&|and) Candle/i,
  /Nurture (?:Handmade|Soap)/i,
  /Custom ?Craft ?Tools/i,
  /Winston (?:&|and) Walter/i,
  /winni_and_walt/i,
  /Lilu ?Soap ?Tools/i,
  /Bulk Apothecary/i,
  /Soap ?Equipment/i,
  /Pure ?Nature/i,
  /Soap (?:&|and) More/i,
  /Bramble Berry/i,
  /Craftiviti/i,
  /\bVEVOR\b/i,
  /Elysian Acres Soap/i,
  /Veda ?Oils/i,
  /Nutley's Kitchen Gardens/i,
  /Be Green Bath and Body/i,
  /Eco ?Roots/i,
  /Green Gaia Essentials/i,
];
const conflictPatterns = [
  /all sales are final/i,
  /do not accept returns/i,
  /\bno returns?\b/i,
  /chargeback/i,
  /ventes sont définitives/i,
  /n['’]acceptons pas les retours/i,
];
const contactPatterns = [
  /follow us/i,
  /instagram/i,
  /facebook/i,
  /@[a-z0-9_]{3,}/i,
  /https?:\/\//i,
];
const supplierVoicePatterns = [
  /handcrafted by the two of us/i,
  /thanks,?\s*alex\s*&\s*alex/i,
  /\bour (?:store|shop)\b/i,
  /our small two-person business/i,
  /\bcontact us\b/i,
  /we['’]ll personally/i,
];

assert.equal(products.length, 150);
assert.equal(
  products.reduce((sum, product) => sum + product.variantItems.length, 0),
  281,
);
assert.equal(
  products.filter(product => product.source?.url).length,
  150,
  'internal source URLs must remain',
);

for (const product of products) {
  const visible = `${product.title} ${product.description}`;
  for (const pattern of [
    ...supplierPatterns,
    ...conflictPatterns,
    ...contactPatterns,
    ...supplierVoicePatterns,
  ]) {
    assert.doesNotMatch(
      visible,
      pattern,
      `product ${product.id} violates visible copy policy`,
    );
  }
  assert.ok(product.processingTime, `product ${product.id} needs processing time`);
}

const counts = Object.fromEntries(
  ['kits', 'molds', 'cutting', 'mixing', 'packaging', 'business']
    .map(category => [
      category,
      products.filter(product => product.category === category).length,
    ]),
);
assert.equal(counts.kits, 1, 'only the real multi-piece kit belongs in kits');
assert.ok(counts.molds >= 65, 'individual wood, silicone, and HDPE molds belong in molds');
assert.ok(counts.cutting >= 27, 'cutting stations belong with cutting tools');
assert.ok(counts.business <= 2, 'business must not be a quota bucket for molds');
assert.equal(Object.values(counts).reduce((sum, count) => sum + count, 0), 150);

console.log('catalog-copy-policy.test.js: ok');
