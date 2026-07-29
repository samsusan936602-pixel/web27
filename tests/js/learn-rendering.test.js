const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const article = fs.readFileSync(path.join(root, 'article.html'), 'utf8');
const learn = fs.readFileSync(path.join(root, 'learn.html'), 'utf8');

assert.match(article, /a\.sections\.map/);
assert.match(article, /section\.paragraphs\.map/);
assert.match(article, /section\.bullets/);
assert.match(article, /a\.checklist\.map/);
assert.match(article, /a\.notice\.label/);
assert.match(article, /Article unavailable/);
assert.doesNotMatch(article, /Every maker hits the same fork in the road/);
assert.doesNotMatch(article, /community of 12,000\+ makers/);
assert.match(learn, /id="startFeature"/);
assert.match(learn, /Start here/);
assert.match(learn, /SCS_CONTENT_MEDIA\.articleProduct/);
assert.doesNotMatch(learn, /\$\{a\.img\}/);
assert.match(learn, /SCS\.articles\.all\(\)/);
assert.match(article, /SCS\.articles\.bySlug\(slug\)/);
assert.doesNotMatch(learn, /\bSCS_ARTICLES\b/);
assert.doesNotMatch(article, /\bSCS_ARTICLES\b/);

console.log('learn-rendering.test.js: ok');
