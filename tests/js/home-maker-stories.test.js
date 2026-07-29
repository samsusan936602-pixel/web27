const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const homeHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const homeJs = fs.readFileSync(path.join(root, 'assets', 'js', 'home.js'), 'utf8');
const community = fs.readFileSync(path.join(root, 'community.html'), 'utf8');
const makers = fs.readFileSync(path.join(root, 'data', 'makers.js'), 'utf8');
const visibleClaims = `${homeHtml}\n${homeJs}\n${community}\n${makers}`;

for (const pattern of [
  /4\.9 from 12,000\+ makers/i,
  /Loved by 12,000\+ makers/i,
  /12 thousand makers supplied/i,
  /49 states shipped weekly/i,
  /Marisol V\./i,
  /Cactus Bloom Soap Co\./i,
  /real kitchens, real barns/i,
  /we feature makers every week/i,
]) {
  assert.doesNotMatch(
    visibleClaims,
    pattern,
    'unverified ratings, scale claims, and named customer stories must not render',
  );
}

assert.match(homeHtml, /150 products/i);
assert.match(homeHtml, /281 purchasable variants/i);
assert.match(homeJs, /SCS\.articles\.all\(\)/);
assert.doesNotMatch(homeJs, /SCS_MAKERS/);
assert.match(community, /SCS\.articles\.all\(\)/);

console.log('home-maker-stories.test.js: ok');
