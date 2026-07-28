const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const home = fs.readFileSync(path.join(root, 'assets', 'js', 'home.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'assets', 'css', 'main.css'), 'utf8');

assert.match(
  home,
  /const makerProductTargets\s*=\s*\[[\s\S]*category:\s*'cutting'[\s\S]*category:\s*'kits'[\s\S]*category:\s*'molds'[\s\S]*category:\s*'packaging'/,
  'homepage maker stories should use four relevant catalog categories',
);
assert.match(
  home,
  /SCS\.products\.byCategory\(target\.category\)/,
  'maker story imagery should come through the catalog API abstraction',
);
assert.match(
  home,
  /<img src="\$\{story\.product\.image\}"/,
  'homepage maker stories should use real imported catalog photography',
);
assert.match(
  css,
  /\.home-maker-grid\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1\.15fr\)\s+minmax\(360px,\s*\.85fr\)/s,
  'maker stories should use an editorial featured-plus-list layout',
);
assert.match(
  css,
  /\.home-maker-grid\s+\.maker-card:first-child\s*\{[^}]*grid-row:\s*span 3/s,
  'the first maker story should anchor the section as the featured story',
);
assert.match(
  css,
  /\.home-maker-grid\s+\.maker-card\s+\.quote\s*\{[^}]*position:\s*static[^}]*background:\s*var\(--paper\)[^}]*color:\s*var\(--bark\)/s,
  'story copy should sit on a readable solid panel instead of covering the image',
);

console.log('home-maker-stories.test.js: ok');
