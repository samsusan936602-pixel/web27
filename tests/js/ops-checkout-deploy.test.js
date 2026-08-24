const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const unit = fs.readFileSync(path.join(root, 'ops', 'nelgunnar-checkout.service'), 'utf8');
const rateLimit = fs.readFileSync(path.join(root, 'ops', 'nginx', 'nelgunnar-checkout-rate-limit.conf'), 'utf8');
const proxy = fs.readFileSync(path.join(root, 'ops', 'nginx', 'nelgunnar-checkout-api.conf'), 'utf8');

assert.match(unit, /User=nelgunnar-checkout/);
assert.match(unit, /EnvironmentFile=\/etc\/nelgunnar\/checkout-api\.env/);
assert.match(unit, /WorkingDirectory=\/opt\/nelgunnar-checkout-api/);
assert.match(unit, /StateDirectory=nelgunnar-checkout/);
assert.match(unit, /ProtectSystem=strict/);
assert.match(unit, /ReadWritePaths=\/var\/lib\/nelgunnar-checkout/);
assert.match(rateLimit, /limit_req_zone \$binary_remote_addr zone=checkout_create:10m rate=10r\/m/);
for (const route of ['/api/stripe/checkout-session', '/api/stripe/session-status', '/api/stripe/config', '/api/stripe/webhook']) {
  assert.match(proxy, new RegExp(`location = ${route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
}
assert.match(proxy, /proxy_pass http:\/\/127\.0\.0\.1:4242/);
assert.match(proxy, /https:\/\/js\.stripe\.com/);
assert.match(proxy, /https:\/\/checkout\.stripe\.com/);
assert.match(proxy, /frame-src https:\/\/js\.stripe\.com https:\/\/checkout\.stripe\.com/);
assert.match(proxy, /https:\/\/fonts\.googleapis\.com/);
assert.match(proxy, /https:\/\/fonts\.gstatic\.com/);

console.log('ops-checkout-deploy.test.js: ok');
