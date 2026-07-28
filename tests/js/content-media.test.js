const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const mediaPath = path.join(root, 'assets', 'js', 'content-media.js');
const media = fs.existsSync(mediaPath) ? fs.readFileSync(mediaPath, 'utf8') : '';
const learn = fs.readFileSync(path.join(root, 'learn.html'), 'utf8');
const article = fs.readFileSync(path.join(root, 'article.html'), 'utf8');
const community = fs.readFileSync(path.join(root, 'community.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'assets', 'css', 'main.css'), 'utf8');

assert.ok(fs.existsSync(mediaPath), 'shared content media mapper should exist');
assert.match(media, /SCS\.products\.byCategory\(target\.category\)/, 'content imagery should use the API product abstraction');
assert.match(media, /articleProduct/, 'content media mapper should expose article cover selection');
assert.match(media, /makerProduct/, 'content media mapper should expose maker story selection');

for (const [name, html] of [['learn', learn], ['article', article], ['community', community]]) {
  assert.match(html, /assets\/js\/content-media\.js/, `${name} should load the shared content media mapper`);
}

assert.doesNotMatch(learn, /\$\{a\.img\}/, 'learn cards should not render article placeholder SVGs');
assert.doesNotMatch(article, /\$\{(?:a|x)\.img\}/, 'article pages should not render article placeholder SVGs');
assert.doesNotMatch(community, /\$\{m\.img\}/, 'community cards should not render maker placeholder SVGs');

assert.match(
  css,
  /\.community-maker-grid\s+\.maker-card\s+\.quote\s*\{[^}]*position:\s*static[^}]*background:\s*var\(--paper\)[^}]*color:\s*var\(--bark\)/s,
  'community quotes should sit on readable solid panels rather than image overlays',
);
assert.match(
  css,
  /\.article-card\s+\.thumb\s+img\s*\{[^}]*object-fit:\s*contain/s,
  'learn covers should show complete product photography without destructive cropping',
);

global.window = global;
require(path.join(root, 'data', 'products.js'));
global.SCS = {
  products: {
    all: () => global.SCS_PRODUCTS,
    byCategory: category => global.SCS_PRODUCTS.filter(product => product.category === category),
  },
};
eval(media);
const articleSlugs = [
  'how-to-make-soap-at-home',
  'choosing-your-first-soap-mold',
  'clean-cuts-every-time',
  'pricing-handmade-soap-for-etsy',
  'packaging-that-sells',
  'first-farmers-market-checklist',
  'curing-and-storing-bars',
  'from-hobby-to-llc',
];
const articleImages = articleSlugs.map(slug => SCS_CONTENT_MEDIA.articleProduct({ slug }).image);
assert.equal(
  new Set(articleImages).size,
  articleImages.length,
  'each learning guide should have a distinct representative catalog image',
);

console.log('content-media.test.js: ok');
