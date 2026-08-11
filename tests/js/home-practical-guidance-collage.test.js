const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'assets', 'css', 'main.css'), 'utf8');

assert.match(index, /<section class="section home-learning-section">/);
assert.match(
  css,
  /\.home-learning-section \.learn-article-grid\s*\{[^}]*display:\s*grid[^}]*grid-template-columns:\s*repeat\(12,\s*minmax\(0,\s*1fr\)\)/s,
);
assert.match(
  css,
  /\.home-learning-section \.article-card:nth-child\(1\)\s*\{[^}]*grid-column:\s*span 5[^}]*grid-row:\s*span 2/s,
);
assert.match(
  css,
  /\.home-learning-section \.article-card:nth-child\(4\)\s*\{[^}]*grid-column:\s*span 7/s,
);
assert.match(
  css,
  /\.home-learning-section \.article-card \.thumb img\s*\{[^}]*padding:\s*0[^}]*object-fit:\s*cover/s,
);
assert.match(
  css,
  /@media \(max-width: 960px\)[\s\S]*\.home-learning-section \.learn-article-grid[\s\S]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/,
);
assert.match(
  css,
  /@media \(max-width: 600px\)[\s\S]*\.home-learning-section \.learn-article-grid[\s\S]*grid-template-columns:\s*minmax\(0,\s*1fr\)/,
);

console.log('home-practical-guidance-collage.test.js: ok');
