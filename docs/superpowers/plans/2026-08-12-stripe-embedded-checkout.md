# Stripe Embedded Checkout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the simulated checkout with live USD Stripe Embedded Checkout, persist paid orders locally, and send verified order notifications through Brevo.

**Architecture:** A Node 22 Express service listens only on loopback and is exposed only through Nginx under `/api/stripe/`. The service independently loads the static catalogue, creates Stripe Checkout Sessions from validated product/variant IDs, verifies Stripe webhooks, persists orders and notification state in SQLite, and sends transactional mail using Brevo. The static checkout page mounts Stripe’s embedded UI and retains a read-only site order summary.

**Tech Stack:** Static HTML/vanilla JavaScript, Node 22 LTS, Express 5, Stripe Node SDK (latest), Zod, `node:sqlite`, native `fetch`, Brevo Transactional Email API, Nginx, systemd, Node built-in test runner, existing Playwright suite.

---

## File structure

- Create: `services/checkout-api/package.json` — isolated production API dependencies and scripts.
- Create: `services/checkout-api/src/env.js` — strict environment parsing with no secret defaults.
- Create: `services/checkout-api/src/catalog.js` — safe `data/products.js` loader and variant resolution.
- Create: `services/checkout-api/src/pricing.js` — cents conversion, canonical cart construction, and shipping options.
- Create: `services/checkout-api/src/store.js` — SQLite schema, idempotent event/order records, and notification queue state.
- Create: `services/checkout-api/src/mailer.js` — Brevo order email rendering and delivery.
- Create: `services/checkout-api/src/app.js` — routes, Stripe integration, webhook verification, errors, and internal queue processing.
- Create: `services/checkout-api/src/server.js` — process entrypoint and graceful shutdown.
- Create: `services/checkout-api/test/catalog-pricing.test.js` — catalogue and pricing unit tests.
- Create: `services/checkout-api/test/store.test.js` — SQLite idempotency and notification-state tests.
- Create: `services/checkout-api/test/helpers.js` — ephemeral HTTP-server test helper.
- Create: `services/checkout-api/test/app.test.js` — session/status/webhook route tests using fake Stripe and Brevo clients.
- Create: `services/checkout-api/.env.example` — variable names only; no values or credentials.
- Create: `ops/nelgunnar-checkout.service` — hardened systemd service template.
- Create: `ops/nginx/nelgunnar-checkout-rate-limit.conf` — Nginx `http`-context rate-limit zone.
- Create: `ops/nginx/nelgunnar-checkout-api.conf` — reviewed API proxy fragment for the existing HTTPS server block.
- Modify: `checkout.html` — live checkout shell and Stripe.js loader.
- Modify: `assets/js/checkout.js` — embedded mount, summary, empty state, and error handling.
- Create: `checkout-success.html` — post-payment confirmation shell.
- Create: `assets/js/checkout-success.js` — safe session status fetch and cart clearing only after payment.
- Modify: `assets/js/cart.js` — remove demo language and local promotional discount UI from the live path.
- Modify: `assets/js/api.js` — remove mock tax/promo behaviour from checkout totals while preserving cart data APIs.
- Modify: `shipping.html` — US-only policy and support contact.
- Modify: `assets/css/main.css` — responsive embedded checkout and confirmation styles only if existing utilities are insufficient.
- Modify: `tests/js/checkout-accessibility.test.js` — assert the live checkout contract.
- Create: `tests/js/stripe-checkout-contract.test.js` — static-page contract assertions.

## Task 1: Establish the isolated API package and secure configuration boundary

**Files:**
- Create: `services/checkout-api/package.json`
- Create: `services/checkout-api/.env.example`
- Create: `services/checkout-api/src/env.js`
- Create: `services/checkout-api/test/env.test.js`

- [ ] **Step 1: Write failing environment tests**

```js
import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../src/env.js';

test('rejects a missing Stripe secret key', () => {
  assert.throws(
    () => readConfig({ PUBLIC_ORIGIN: 'https://nelgunnar.com' }),
    /STRIPE_SECRET_KEY/,
  );
});

test('accepts only an https public origin outside local development', () => {
  const base = {
    STRIPE_PUBLISHABLE_KEY: 'pk_test_example',
    STRIPE_SECRET_KEY: 'sk_test_example',
    STRIPE_WEBHOOK_SECRET: 'whsec_example',
    BREVO_API_KEY: 'example',
    BREVO_SENDER_EMAIL: 'support@nelgunnar.com',
    ORDER_NOTIFICATION_EMAIL: 'support@nelgunnar.com',
  };
  assert.throws(() => readConfig({ ...base, PUBLIC_ORIGIN: 'http://nelgunnar.com' }), /HTTPS/);
  assert.equal(readConfig({ ...base, PUBLIC_ORIGIN: 'https://nelgunnar.com' }).currency, 'usd');
});
```

- [ ] **Step 2: Run the new test and verify it fails**

Run: `npm --prefix services/checkout-api test -- test/env.test.js`  
Expected: FAIL because the package and `readConfig` do not exist.

- [ ] **Step 3: Create the package and explicit configuration parser**

Create `services/checkout-api/package.json` with Node 22+ enforcement and only the required dependencies:

```json
{
  "name": "nelgunnar-checkout-api",
  "private": true,
  "type": "module",
  "engines": { "node": ">=22.13.0" },
  "scripts": { "start": "node src/server.js", "test": "node --test" },
  "dependencies": { "express": "^5.2.1", "stripe": "^22.5.0", "zod": "^4.4.3" }
}
```

Implement `readConfig(env)` in `src/env.js`. It must require non-empty Stripe/Brevo variables, require `https://nelgunnar.com` in production, set immutable `currency: 'usd'`, `allowedCountries: ['US']`, `maxLineItems: 20`, `maxQuantity: 99`, and return the resolved absolute catalogue path. It exposes the publishable key only as `stripePublishableKey`; it never includes a secret credential in a thrown error.

Create `.env.example` containing variable names only:

```dotenv
NODE_ENV=production
PORT=4242
PUBLIC_ORIGIN=https://nelgunnar.com
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PRODUCT_TAX_CODE=
BREVO_API_KEY=
BREVO_SENDER_NAME=Nel Gunnar
BREVO_SENDER_EMAIL=support@nelgunnar.com
ORDER_NOTIFICATION_EMAIL=support@nelgunnar.com
DATABASE_PATH=/var/lib/nelgunnar-checkout/orders.sqlite
```

- [ ] **Step 4: Install dependencies and run the test**

Run: `npm --prefix services/checkout-api install && npm --prefix services/checkout-api test -- test/env.test.js`  
Expected: PASS.

- [ ] **Step 5: Commit the isolated configuration boundary**

```bash
git add services/checkout-api/package.json services/checkout-api/package-lock.json \
  services/checkout-api/.env.example services/checkout-api/src/env.js \
  services/checkout-api/test/env.test.js
git commit -m "feat: scaffold secure checkout API"
```

## Task 2: Build and test canonical catalogue and shipping pricing

**Files:**
- Create: `services/checkout-api/src/catalog.js`
- Create: `services/checkout-api/src/pricing.js`
- Create: `services/checkout-api/test/catalog-pricing.test.js`

- [ ] **Step 1: Write failing catalogue and shipping tests**

```js
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCart } from '../src/pricing.js';

const catalogue = [{
  id: 7, title: 'Wire Cutter', stock: 1, processingTime: '5–7 days',
  variantItems: [
    { sourceId: 'small', title: 'Small', sku: 'CUT-S', price: 49.5, available: true },
    { sourceId: 'large', title: 'Large', sku: 'CUT-L', price: 79, available: false },
  ],
}];

test('uses the catalogue price rather than an attacker supplied price', () => {
  const cart = buildCart(catalogue, [{ productId: 7, variantId: 'small', quantity: 2, price: 0.01 }]);
  assert.equal(cart.subtotalCents, 9900);
  assert.equal(cart.lineItems[0].price_data.unit_amount, 4950);
});

test('rejects unavailable and invalid variants', () => {
  assert.throws(() => buildCart(catalogue, [{ productId: 7, variantId: 'large', quantity: 1 }]), /unavailable/);
  assert.throws(() => buildCart(catalogue, [{ productId: 7, variantId: 'missing', quantity: 1 }]), /not found/);
});

test('sets the Standard shipping price either side of $75', () => {
  assert.equal(buildCart(catalogue, [{ productId: 7, variantId: 'small', quantity: 1 }]).shippingOptions[0].shipping_rate_data.fixed_amount.amount, 695);
  assert.equal(buildCart(catalogue, [{ productId: 7, variantId: 'small', quantity: 2 }]).shippingOptions[0].shipping_rate_data.fixed_amount.amount, 0);
});
```

- [ ] **Step 2: Run the failing pricing tests**

Run: `npm --prefix services/checkout-api test -- test/catalog-pricing.test.js`  
Expected: FAIL because `buildCart` is absent.

- [ ] **Step 3: Implement the safe catalogue loader and pricing functions**

`catalog.js` evaluates only the known local `data/products.js` in a locked-down `vm` context exposing `{ window: {} }`, asserts an array result, and returns a deep-frozen plain data snapshot. It never evaluates browser input or accepts a file path from a request.

`pricing.js` must export `buildCart(catalogue, rawItems, config)`. It Zod-validates an array of 1–20 unique `{ productId: positive integer, variantId: non-empty string, quantity: integer 1..99 }` entries, selects `variantItems` strictly by `sourceId`, and returns Stripe `line_items` using only canonical catalogue values:

```js
const physicalPriceData = (product, variant) => ({
  currency: 'usd',
  unit_amount: Math.round(variant.price * 100),
  tax_behavior: 'exclusive',
  product_data: {
    name: product.title,
    description: variant.title,
    metadata: { product_id: String(product.id), variant_id: String(variant.sourceId) },
  },
});

const shippingRate = (displayName, amount, minimum, maximum) => ({
  shipping_rate_data: {
    type: 'fixed_amount',
    display_name: displayName,
    fixed_amount: { amount, currency: 'usd' },
    tax_behavior: 'exclusive',
    tax_code: 'txcd_92010001',
    delivery_estimate: {
      minimum: { unit: 'business_day', value: minimum },
      maximum: { unit: 'business_day', value: maximum },
    },
  },
});
```

The options are Standard (`0` or `695`, 3–5 business days), Express (`1295`, 2–2), and Priority (`2495`, 1–1). If `STRIPE_PRODUCT_TAX_CODE` is configured, add it to each `product_data`; otherwise rely on the Stripe Tax Dashboard’s configured default. Do not add a client-supplied promo code or discount.

- [ ] **Step 4: Run catalogue/pricing tests**

Run: `npm --prefix services/checkout-api test -- test/catalog-pricing.test.js`  
Expected: PASS, including a test for a 20-line maximum, duplicate line rejection, and decimal-to-cents rounding.

- [ ] **Step 5: Commit canonical pricing**

```bash
git add services/checkout-api/src/catalog.js services/checkout-api/src/pricing.js \
  services/checkout-api/test/catalog-pricing.test.js
git commit -m "feat: validate catalog carts on the server"
```

## Task 3: Add durable SQLite order and notification state

**Files:**
- Create: `services/checkout-api/src/store.js`
- Create: `services/checkout-api/test/store.test.js`

- [ ] **Step 1: Write failing idempotency tests**

```js
import assert from 'node:assert/strict';
import test from 'node:test';
import { createStore } from '../src/store.js';

test('records a Stripe event only once', () => {
  const store = createStore(':memory:');
  assert.equal(store.claimEvent('evt_1', 'checkout.session.completed'), true);
  assert.equal(store.claimEvent('evt_1', 'checkout.session.completed'), false);
});

test('creates one order and two pending notifications per paid session', () => {
  const store = createStore(':memory:');
  const order = store.upsertPaidOrder({ stripeSessionId: 'cs_1', publicId: 'NG-1234', amountTotal: 1234, currency: 'usd', payload: {} });
  assert.equal(order.created, true);
  assert.equal(store.listPendingNotifications().length, 2);
  assert.equal(store.upsertPaidOrder({ stripeSessionId: 'cs_1', publicId: 'NG-ignored', amountTotal: 1234, currency: 'usd', payload: {} }).created, false);
});
```

- [ ] **Step 2: Run the failing persistence test**

Run: `npm --prefix services/checkout-api test -- test/store.test.js`  
Expected: FAIL because the store module does not exist.

- [ ] **Step 3: Implement the minimal SQLite store**

Use `node:sqlite` and create the following schema on startup:

```sql
CREATE TABLE IF NOT EXISTS stripe_events (
  stripe_event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  received_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY,
  public_id TEXT NOT NULL UNIQUE,
  stripe_session_id TEXT NOT NULL UNIQUE,
  stripe_payment_intent_id TEXT,
  payment_status TEXT NOT NULL,
  currency TEXT NOT NULL CHECK (currency = 'usd'),
  amount_subtotal INTEGER NOT NULL,
  amount_shipping INTEGER NOT NULL,
  amount_tax INTEGER NOT NULL,
  amount_total INTEGER NOT NULL,
  order_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  paid_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  kind TEXT NOT NULL CHECK (kind IN ('customer_confirmation', 'merchant_alert')),
  state TEXT NOT NULL CHECK (state IN ('pending', 'sent', 'failed')) DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  sent_at TEXT,
  UNIQUE(order_id, kind)
);
```

`claimEvent` uses `INSERT OR IGNORE`; `upsertPaidOrder` uses the session ID uniqueness constraint and inserts exactly two notification rows in one transaction. `markNotificationSent` and `markNotificationFailure` change only the corresponding row and save concise, non-PII error text. Store the database under the systemd state directory, not web root.

- [ ] **Step 4: Run store tests**

Run: `npm --prefix services/checkout-api test -- test/store.test.js`  
Expected: PASS.

- [ ] **Step 5: Commit durable order state**

```bash
git add services/checkout-api/src/store.js services/checkout-api/test/store.test.js
git commit -m "feat: persist Stripe orders idempotently"
```

## Task 4: Implement order email rendering and Brevo delivery

**Files:**
- Create: `services/checkout-api/src/mailer.js`
- Create: `services/checkout-api/test/mailer.test.js`

- [ ] **Step 1: Write failing mail tests**

```js
import assert from 'node:assert/strict';
import test from 'node:test';
import { createMailer } from '../src/mailer.js';

test('customer mail uses Stripe customer email and never includes card fields', async () => {
  const calls = [];
  const mailer = createMailer({ apiKey: 'brevo-test', sender: { email: 'support@nelgunnar.com', name: 'Nel Gunnar' }, merchantEmail: 'support@nelgunnar.com', fetchImpl: async (_, init) => { calls.push(JSON.parse(init.body)); return new Response('{}', { status: 201 }); } });
  await mailer.customerConfirmation({ customerEmail: 'buyer@example.com', publicId: 'NG-1234', items: [{ title: 'Cutter', variant: 'Blue', quantity: 1, amount: 4950 }], totals: { subtotal: 4950, shipping: 695, tax: 0, total: 5645 } });
  assert.deepEqual(calls[0].to, [{ email: 'buyer@example.com' }]);
  assert.doesNotMatch(JSON.stringify(calls[0]), /card_number|cvc|payment_method/i);
});
```

- [ ] **Step 2: Run the failing mail test**

Run: `npm --prefix services/checkout-api test -- test/mailer.test.js`  
Expected: FAIL because the mailer module does not exist.

- [ ] **Step 3: Implement Brevo mail delivery**

Implement `createMailer` with native `fetch` to `https://api.brevo.com/v3/smtp/email`. It must send `api-key` only as an outbound request header, use `support@nelgunnar.com` as the verified sender from environment, HTML-escape all catalogue/customer text, and give the customer and merchant distinct subject lines. The merchant message contains the shipping address and fulfilment details; the customer message contains only their own order details. Any non-2xx response throws an error containing only Brevo’s HTTP status.

Add `drainPendingNotifications(store, mailer)` to send pending/failed records, mark sent only after a 2xx response, and retry no more than three times per record in a single run.

- [ ] **Step 4: Run mail tests**

Run: `npm --prefix services/checkout-api test -- test/mailer.test.js`  
Expected: PASS, including an error/retry-state test.

- [ ] **Step 5: Commit transactional mail**

```bash
git add services/checkout-api/src/mailer.js services/checkout-api/test/mailer.test.js
git commit -m "feat: send verified checkout order emails"
```

## Task 5: Create Stripe Session, status, and verified webhook endpoints

**Files:**
- Create: `services/checkout-api/src/app.js`
- Create: `services/checkout-api/src/server.js`
- Create: `services/checkout-api/test/helpers.js`
- Create: `services/checkout-api/test/app.test.js`

- [ ] **Step 1: Write failing API route tests using injected fakes**

```js
import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { withServer } from './helpers.js';

test('creates an embedded USD session from IDs only', async () => {
  const seen = [];
  const app = createApp({ config, catalogue, store, stripe: { checkout: { sessions: { create: async value => { seen.push(value); return { client_secret: 'cs_test_secret' }; } } } } });
  await withServer(app, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/stripe/checkout-session`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ items: [{ productId: 7, variantId: 'small', quantity: 1, price: 1 }] }),
    });
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { clientSecret: 'cs_test_secret' });
  });
  assert.equal(seen[0].ui_mode, 'embedded_page');
  assert.equal(seen[0].automatic_tax.enabled, true);
  assert.deepEqual(seen[0].shipping_address_collection.allowed_countries, ['US']);
});

test('rejects unsigned webhooks before any store write', async () => {
  const app = createApp({ config, catalogue, store, stripe: { webhooks: { constructEvent: () => { throw new Error('bad signature'); } } } });
  await withServer(app, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/stripe/webhook`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'stripe-signature': 'bad' }, body: '{}',
    });
    assert.equal(response.status, 400);
  });
  assert.equal(store.listOrders().length, 0);
});

test('returns only the Stripe publishable key from public configuration', async () => {
  const app = createApp({ config, catalogue, store, stripe });
  await withServer(app, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/stripe/config`);
    assert.deepEqual(await response.json(), { publishableKey: config.stripePublishableKey });
  });
});
```

- [ ] **Step 2: Run the failing API tests**

Run: `npm --prefix services/checkout-api test -- test/app.test.js`  
Expected: FAIL because `createApp` does not exist.

- [ ] **Step 3: Create the ephemeral HTTP test helper and implement the API with the exact session contract**

Create `test/helpers.js` so every route test uses the same real HTTP boundary:

```js
import { once } from 'node:events';

export async function withServer(app, callback) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  try {
    await callback(`http://127.0.0.1:${port}`);
  } finally {
    server.close();
    await once(server, 'close');
  }
}
```

Configure the app in this order: disable `x-powered-by`; `POST /api/stripe/webhook` with `express.raw({ type: 'application/json', limit: '256kb' })`; then `express.json({ limit: '64kb', strict: true })`; routes; JSON 404; JSON error handler with request ID and no stack trace.

The session route must call `buildCart` and then `stripe.checkout.sessions.create` with this shape:

```js
{
  mode: 'payment',
  ui_mode: 'embedded_page',
  customer_creation: 'always',
  billing_address_collection: 'required',
  shipping_address_collection: { allowed_countries: ['US'] },
  automatic_tax: { enabled: true },
  line_items: cart.lineItems,
  shipping_options: cart.shippingOptions,
  return_url: `${config.publicOrigin}/checkout-success.html?session_id={CHECKOUT_SESSION_ID}`,
  metadata: { cart_version: cart.digest },
}
```

Return HTTP 201 with `{ clientSecret }` only. Nginx applies the bounded session-creation rate limit in Task 8; the application never trusts a browser-supplied client-IP header.

`GET /api/stripe/config` returns exactly `{ publishableKey: config.stripePublishableKey }`; it never returns the Stripe secret key or provider configuration. `GET /api/stripe/session-status` accepts only `/^cs_[A-Za-z0-9_]+$/`, retrieves the session, and returns only `{ status, paymentStatus, customerEmail, publicOrderId }`. It never returns billing/shipping fields.

`GET /healthz` is loopback-only and returns `{ ok: true }` with no configuration fields. `server.js` binds Express to `127.0.0.1` only.

The webhook uses `stripe.webhooks.constructEvent(rawBody, signature, config.stripeWebhookSecret)`. For `checkout.session.completed` and `checkout.session.async_payment_succeeded`, retrieve the Session and call `stripe.checkout.sessions.listLineItems(session.id, { limit: 100 })`; create an order only when `payment_status === 'paid'`. Generate its opaque `publicId` with `crypto.randomUUID()` and queue its notifications. For `checkout.session.expired`, record the event but do not create an order. Return 200 for accepted duplicate events. Start a timer that runs `drainPendingNotifications` at boot and every five minutes; unref the timer so it cannot block shutdown.

- [ ] **Step 4: Run API tests**

Run: `npm --prefix services/checkout-api test -- test/app.test.js`  
Expected: PASS for valid checkout, invalid cart, US-only params, automatic tax, raw signature rejection, duplicate event, paid-only fulfilment, and safe status output.

- [ ] **Step 5: Commit Stripe routes**

```bash
git add services/checkout-api/src/app.js services/checkout-api/src/server.js \
  services/checkout-api/test/helpers.js services/checkout-api/test/app.test.js
git commit -m "feat: add Stripe embedded checkout API"
```

## Task 6: Replace the demo checkout with Stripe Embedded Checkout

**Files:**
- Modify: `checkout.html`
- Modify: `assets/js/checkout.js`
- Create: `checkout-success.html`
- Create: `assets/js/checkout-success.js`
- Modify: `assets/css/main.css`
- Modify: `tests/js/checkout-accessibility.test.js`
- Create: `tests/js/stripe-checkout-contract.test.js`

- [ ] **Step 1: Write failing static-contract tests**

```js
assert.match(checkoutHtml, /https:\/\/js\.stripe\.com\/dahlia\/stripe\.js/);
assert.match(checkoutJs, /createEmbeddedCheckoutPage/);
assert.match(checkoutJs, /\/api\/stripe\/checkout-session/);
assert.doesNotMatch(checkoutHtml, /Demo checkout/i);
assert.doesNotMatch(checkoutJs, /ccnum|cccvc|Place Order ·/i);
assert.match(successHtml, /checkout-success\.js/);
assert.match(successJs, /\/api\/stripe\/session-status/);
```

- [ ] **Step 2: Run the static contract test and verify failure**

Run: `node tests/js/stripe-checkout-contract.test.js`  
Expected: FAIL because the live Stripe checkout contract is absent.

- [ ] **Step 3: Implement the checkout shell and mount flow**

`checkout.html` must remove the demo notice and include the current Stripe.js script immediately before `checkout.js`:

```html
<script src="https://js.stripe.com/dahlia/stripe.js"></script>
<script src="assets/js/checkout.js"></script>
```

In `checkout.js`, retain the empty-cart markup with exact text `Your cart is empty`; otherwise render a two-column layout containing the existing item-only order summary and `<div id="stripeEmbeddedCheckout"></div>`. Build the API body solely from `SCS.cart.lines()`:

```js
const toCheckoutItems = () => SCS.cart.lines().map(line => ({
  productId: line.productId,
  variantId: line.variantId,
  quantity: line.qty,
}));

const fetchClientSecret = async () => {
  const response = await fetch('/api/stripe/checkout-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: toCheckoutItems() }),
  });
  const body = await response.json();
  if (!response.ok || !body.clientSecret) throw new Error(body.message || 'Checkout could not start. Please try again.');
  return body.clientSecret;
};
const configResponse = await fetch('/api/stripe/config');
const { publishableKey } = await configResponse.json();
if (!configResponse.ok || !publishableKey) throw new Error('Checkout configuration is unavailable.');
const checkout = await Stripe(publishableKey).createEmbeddedCheckoutPage({ fetchClientSecret });
checkout.mount('#stripeEmbeddedCheckout');
```

Obtain the publishable key from the non-secret `/api/stripe/config` response instead of committing it to HTML; cache it only in memory. Render tax as “Calculated in secure checkout”, show Standard as “Calculated in secure checkout” because the customer selects the authoritative service inside Stripe, and retain processing times. Remove all local card/address/step state.

`checkout-success.html` and its script must validate the returned session ID, fetch safe status, redirect open/invalid sessions to `checkout.html`, and only then call `SCS.cart.clear()`. It must use `textContent` for the customer email and order reference.

Add CSS for a stable `#stripeEmbeddedCheckout` minimum height, error panel, and mobile order where summary follows the embedded form. Do not style Stripe’s iframe internals.

- [ ] **Step 4: Run static accessibility and contract tests**

Run: `node tests/js/checkout-accessibility.test.js; node tests/js/stripe-checkout-contract.test.js`  
Expected: PASS.

- [ ] **Step 5: Commit the real checkout UI**

```bash
git add checkout.html checkout-success.html assets/js/checkout.js \
  assets/js/checkout-success.js assets/css/main.css \
  tests/js/checkout-accessibility.test.js tests/js/stripe-checkout-contract.test.js
git commit -m "feat: mount Stripe embedded checkout"
```

## Task 7: Remove conflicting demo pricing and make policies truthful

**Files:**
- Modify: `assets/js/api.js`
- Modify: `assets/js/cart.js`
- Modify: `shipping.html`
- Create: `tests/js/live-checkout-copy.test.js`

- [ ] **Step 1: Write failing copy and policy tests**

```js
assert.doesNotMatch(cartJs, /Demo checkout|no charge|Promo code \(try/i);
assert.doesNotMatch(apiJs, /PROMOS:|TAX_RATE:/);
assert.match(shippingHtml, /United States only/i);
assert.doesNotMatch(shippingHtml, /Canada|International Shipping/i);
assert.match(cartJs, /Calculated in secure checkout/i);
```

- [ ] **Step 2: Run the failing test**

Run: `node tests/js/live-checkout-copy.test.js`  
Expected: FAIL while local mock promotions, demo text, and Canada policy remain.

- [ ] **Step 3: Remove only live-payment-conflicting behaviour**

Remove the `PROMOS` and Colorado placeholder tax configuration and all promo input/display from cart checkout surfaces. Change the cart tax line to `Calculated in secure checkout`. Keep product browsing, local cart storage, processing-time copy, and the $75 shipping-progress message. Remove every `SCS.orders.create` reference from live checkout; leave the isolated mock order facade untouched for existing account-page rendering.

Update `shipping.html` to retain exactly the three US services and remove Canada/international/duties claims. Replace legacy brand contact details with `support@nelgunnar.com`; do not invent an address or delivery guarantee.

- [ ] **Step 4: Run the policy test and whole existing suite**

Run: `node tests/js/live-checkout-copy.test.js; Get-ChildItem tests/js/*.test.js | ForEach-Object { node $_.FullName }`  
Expected: all tests pass; update obsolete assertions in `checkout-accessibility.test.js` as part of Task 6 rather than weakening them.

- [ ] **Step 5: Commit truthful live-checkout copy**

```bash
git add assets/js/api.js assets/js/cart.js shipping.html tests/js/live-checkout-copy.test.js
git commit -m "fix: align checkout copy with live Stripe payments"
```

## Task 8: Package and deploy the API safely on the server

**Files:**
- Create: `ops/nelgunnar-checkout.service`
- Create: `ops/nginx/nelgunnar-checkout-rate-limit.conf`
- Create: `ops/nginx/nelgunnar-checkout-api.conf`
- Create: `ops/README-checkout-deploy.md`

- [ ] **Step 1: Add a deployment validation checklist**

Create `ops/README-checkout-deploy.md` with these non-secret assertions: Node is at least 22.13; service health is loopback-only; environment file is root-owned mode 600; Nginx syntax is tested before reload; production webhook endpoint uses HTTPS; Stripe test mode passes before live credentials are configured.

- [ ] **Step 2: Create the systemd unit and Nginx proxy fragment**

Use this systemd hardening baseline in `ops/nelgunnar-checkout.service`:

```ini
[Service]
Type=simple
User=nelgunnar-checkout
Group=nelgunnar-checkout
WorkingDirectory=/opt/nelgunnar-checkout-api
EnvironmentFile=/etc/nelgunnar/checkout-api.env
ExecStart=/usr/bin/node src/server.js
Restart=on-failure
RestartSec=3
StateDirectory=nelgunnar-checkout
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/var/lib/nelgunnar-checkout
UMask=0077
```

Install `ops/nginx/nelgunnar-checkout-rate-limit.conf` as `/etc/nginx/conf.d/nelgunnar-checkout-rate-limit.conf`, where Nginx reads it in the `http` context:

```nginx
limit_req_zone $binary_remote_addr zone=checkout_create:10m rate=10r/m;
```

Insert `ops/nginx/nelgunnar-checkout-api.conf` inside the existing `server { ... }` block for `nelgunnar.com`; it proxies only API methods:

```nginx
location = /api/stripe/checkout-session {
    limit_req zone=checkout_create burst=5 nodelay;
    limit_except POST { deny all; }
    client_max_body_size 64k;
    proxy_pass http://127.0.0.1:4242;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Checkout-Remote-Addr $remote_addr;
}
location = /api/stripe/session-status {
    limit_except GET { deny all; }
    proxy_pass http://127.0.0.1:4242;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
}
location = /api/stripe/config {
    limit_except GET { deny all; }
    proxy_pass http://127.0.0.1:4242;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
}
location = /api/stripe/webhook {
    limit_except POST { deny all; }
    client_max_body_size 256k;
    proxy_pass http://127.0.0.1:4242;
    proxy_set_header Host $host;
}
```

Add this Content-Security-Policy after confirming the static site’s existing local assets still render: `default-src 'self'; base-uri 'self'; object-src 'none'; form-action 'self'; frame-ancestors 'self'; connect-src 'self' https://checkout.stripe.com; frame-src https://checkout.stripe.com; script-src 'self' https://js.stripe.com https://checkout.stripe.com; img-src 'self' data: https://*.stripe.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:`. Validate the actual embedded checkout before leaving it enabled.

- [ ] **Step 3: Install the server runtime and deploy code without credentials**

On the Ubuntu host, install Node 22 LTS from a signed package source, verify `node --version` is `v22.13.0` or newer, create the system user, copy the API directory to `/opt/nelgunnar-checkout-api`, run `npm ci --omit=dev`, and install the unit and Nginx fragment. Create `/etc/nelgunnar/checkout-api.env` only with a root shell and `umask 077`; never transmit its contents through Git, SCP, chat, or shell output.

Run:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now nelgunnar-checkout
sudo systemctl status nelgunnar-checkout --no-pager
sudo nginx -t
sudo systemctl reload nginx
curl --fail http://127.0.0.1:4242/healthz
```

Expected: `healthz` returns a small non-secret JSON payload and Nginx reloads cleanly.

- [ ] **Step 4: Test staging credentials and register the production webhook after verification**

Use Stripe test credentials in the protected environment file. Configure a Stripe test webhook for `https://nelgunnar.com/api/stripe/webhook` with `checkout.session.completed`, `checkout.session.async_payment_succeeded`, and `checkout.session.expired`. Put the generated signing secret directly in the same protected file, restart the service, and perform Task 9 before using live credentials.

- [ ] **Step 5: Commit deployment artefacts**

```bash
git add ops/nelgunnar-checkout.service ops/nginx/nelgunnar-checkout-rate-limit.conf \
  ops/nginx/nelgunnar-checkout-api.conf ops/README-checkout-deploy.md
git commit -m "ops: deploy hardened Stripe checkout API"
```

## Task 9: End-to-end test, production activation, and post-deploy verification

**Files:**
- Modify: `docs/superpowers/specs/2026-08-12-stripe-embedded-checkout-design.md` only if a tested implementation detail differs from the approved design.

- [ ] **Step 1: Run all local quality gates**

Run:

```bash
npm --prefix services/checkout-api test
Get-ChildItem tests/js/*.test.js | ForEach-Object { node $_.FullName }
git diff --check
```

Expected: all API and static tests pass with no whitespace errors.

- [ ] **Step 2: Perform Stripe test-mode browser smoke tests**

Use an available real variant and verify: the checkout mounts; only United States shipping addresses are accepted; the cart’s local amount cannot change the server-created amount; Standard is $6.95 below $75 and free at/above $75; Express is $12.95; Priority is $24.95; tax is enabled; a Stripe test card completes; the success page clears the cart; exactly one SQLite order exists; customer and merchant test emails each arrive once; replaying the webhook does not duplicate either record or message.

- [ ] **Step 3: Activate live payment only after dashboard prerequisites are complete**

Confirm in Stripe Dashboard that the company identity, payout account, statement descriptor, Stripe Tax registrations, tax-code decision/default, and live webhook destination are complete. Rotate every credential that was previously entered in chat. Replace only the protected server environment values with the fresh live Stripe/Brevo keys and live webhook signing secret, then restart the service.

- [ ] **Step 4: Run production health checks without a real charge**

Run:

```bash
curl -I https://nelgunnar.com/checkout.html
curl -I https://nelgunnar.com/checkout-success.html
curl -I https://nelgunnar.com/assets/js/checkout.js
curl -sS https://nelgunnar.com/api/stripe/session-status
sudo systemctl is-active nelgunnar-checkout
```

Expected: static files return 200, malformed status requests return a safe 400/404 JSON response, and the service is `active`. Inspect Nginx and service logs for errors without printing their sensitive contents.

- [ ] **Step 5: Commit any tested spec correction and report the required Stripe Dashboard handoff**

```bash
git add docs/superpowers/specs/2026-08-12-stripe-embedded-checkout-design.md
git commit -m "docs: record Stripe checkout verification" 
```

Only make this commit if the approved spec changes. Final handoff lists the exact Dashboard actions the merchant must complete and confirms that no secrets were committed.

## Plan self-review

- **Spec coverage:** Tasks 1–5 implement server validation, Stripe sessions, automatic tax, US-only shipping, SQLite orders, webhook verification, and Brevo notifications. Tasks 6–7 implement the embedded UI, empty cart, right-side summary, return flow, removal of demo data, and truthful US-only policies. Tasks 8–9 cover Nginx/systemd hardening, test-mode verification, live activation, and recovery checks.
- **No placeholder scan:** The plan defines every new file, endpoint, schema, shipping amount, system service field, command, and test assertion. It uses no deferred implementation markers.
- **Type consistency:** Cart requests use `productId`, `variantId`, and `quantity` across frontend, pricing, and session API. Responses use `clientSecret`, while Stripe receives `client_secret` internally. The required `/api/stripe/checkout-session`, `/api/stripe/session-status`, and `/api/stripe/webhook` paths are consistent across all tasks.
