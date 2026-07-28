const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const js = fs.readFileSync(path.join(root, 'assets/js/product.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'assets/css/main.css'), 'utf8');

assert.match(js, /const hasMultipleImages = gallery\.length > 1/);
assert.match(js, /hasMultipleImages \?/);
assert.match(js, /data-gallery-prev/);
assert.match(js, /data-gallery-next/);
assert.match(js, /id="galleryCount"/);
assert.match(js, /function showGalleryImage\(/);
assert.match(
  css,
  /@media \(max-width: 600px\)[\s\S]*\.gallery-main[\s\S]*max-height:/,
);
assert.match(
  css,
  /@media \(max-width: 600px\)[\s\S]*\.gallery-thumbs[\s\S]*display:\s*none/,
);
assert.match(
  css,
  /@media \(max-width: 600px\)[\s\S]*\.gallery-mobile-nav[\s\S]*display:\s*flex/,
);

console.log('mobile-product.test.js: ok');
