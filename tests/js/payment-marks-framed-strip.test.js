const assert = require('node:assert/strict');
const fs = require('node:fs');

const css = fs.readFileSync('assets/css/main.css', 'utf8');

assert.match(
  css,
  /\.payment-icons\s*\{[^}]*gap:\s*8px[^}]*padding:\s*11px 13px[^}]*border:\s*1px solid rgba\(250,246,239,0\.16\)[^}]*border-radius:\s*10px/s,
);
assert.match(css, /\.payment-icons svg\s*\{[^}]*height:\s*24px[^}]*opacity:\s*0\.94/s);
assert.match(css, /\.payment-icons svg:hover\s*\{[^}]*opacity:\s*1[^}]*transform:\s*none/s);
assert.match(css, /\.payment-icons\s*\{[^}]*flex-wrap:\s*wrap/s);

console.log('payment-marks-framed-strip.test.js: ok');
