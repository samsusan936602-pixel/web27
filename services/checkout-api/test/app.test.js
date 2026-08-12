import assert from 'node:assert/strict';
import test from 'node:test';

import { createApp } from '../src/app.js';
import { createStore } from '../src/store.js';
import { withServer } from './helpers.js';

const config = {
  publicOrigin: 'https://nelgunnar.com',
  stripePublishableKey: 'pk_test_example',
  stripeWebhookSecret: 'whsec_example',
  currency: 'usd',
  allowedCountries: ['US'],
  maxLineItems: 20,
  maxQuantity: 99,
  stripeProductTaxCode: null,
};

const catalogue = [{
  id: 7,
  title: 'Wire Cutter',
  processingTime: '5–7 business days',
  variantItems: [{ sourceId: 'small', title: 'Small', sku: 'CUT-S', price: 49.5, available: true }],
}];

function paidSession() {
  return {
    id: 'cs_test_paid',
    status: 'complete',
    payment_status: 'paid',
    payment_intent: 'pi_test_paid',
    customer_details: { email: 'buyer@example.com', name: 'Buyer Name' },
    shipping_cost: { shipping_rate: 'shr_standard', amount_subtotal: 695, amount_tax: 0, amount_total: 695 },
    total_details: { amount_shipping: 695, amount_tax: 0 },
    amount_subtotal: 4950,
    amount_total: 5645,
    shipping_details: {
      name: 'Buyer Name',
      address: { line1: '123 Maker Lane', city: 'Boulder', state: 'CO', postal_code: '80301', country: 'US' },
    },
  };
}

function fakeStripe({ event } = {}) {
  const created = [];
  const stripe = {
    checkout: {
      sessions: {
        create: async value => {
          created.push(value);
          return { id: 'cs_test_new', client_secret: 'cs_test_secret' };
        },
        retrieve: async () => paidSession(),
        listLineItems: async () => ({ data: [{ description: 'Wire Cutter — Small', quantity: 1, amount_subtotal: 4950, amount_total: 4950 }] }),
      },
    },
    webhooks: {
      constructEvent: () => event || { id: 'evt_test_paid', type: 'checkout.session.completed', data: { object: { id: 'cs_test_paid' } } },
    },
  };
  return { stripe, created };
}

function createTestApp(overrides = {}) {
  const store = overrides.store || createStore(':memory:');
  const fake = overrides.fake || fakeStripe();
  const sent = [];
  const app = createApp({
    config,
    catalogue,
    store,
    stripe: fake.stripe,
    mailer: {
      customerConfirmation: async order => sent.push(['customer', order]),
      merchantAlert: async order => sent.push(['merchant', order]),
    },
    notificationIntervalMs: 0,
    logger: { error() {} },
  });
  return { app, store, created: fake.created, sent };
}

test('creates an embedded USD session from IDs only', async () => {
  const { app, created, store } = createTestApp();
  await withServer(app, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/stripe/checkout-session`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ items: [{ productId: 7, variantId: 'small', quantity: 1, price: 1 }] }),
    });
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { clientSecret: 'cs_test_secret' });
  });
  assert.equal(created[0].ui_mode, 'embedded_page');
  assert.equal(created[0].automatic_tax.enabled, true);
  assert.deepEqual(created[0].adaptive_pricing, { enabled: false });
  assert.deepEqual(created[0].shipping_address_collection.allowed_countries, ['US']);
  assert.equal(created[0].line_items[0].price_data.unit_amount, 4950);
  store.close();
});

test('returns only the Stripe publishable key from public configuration', async () => {
  const { app, store } = createTestApp();
  await withServer(app, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/stripe/config`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { publishableKey: config.stripePublishableKey });
  });
  store.close();
});

test('rejects unsigned webhooks before any store write', async () => {
  const { stripe } = fakeStripe();
  stripe.webhooks.constructEvent = () => { throw new Error('bad signature'); };
  const { app, store } = createTestApp({ fake: { stripe, created: [] } });
  await withServer(app, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/stripe/webhook`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'stripe-signature': 'bad' },
      body: '{}',
    });
    assert.equal(response.status, 400);
  });
  assert.equal(store.listOrders().length, 0);
  store.close();
});

test('does not disclose an upstream Stripe error from the webhook route', async () => {
  const { stripe, created } = fakeStripe();
  stripe.checkout.sessions.retrieve = async () => { throw new Error('Stripe upstream detail: buyer@example.com'); };
  const { app, store } = createTestApp({ fake: { stripe, created } });
  await withServer(app, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/stripe/webhook`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'stripe-signature': 'verified' },
      body: '{}',
    });
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { message: 'Webhook processing failed' });
  });
  store.close();
});

test('records a verified paid order only once and queues two notifications', async () => {
  const { app, store, sent } = createTestApp();
  await withServer(app, async baseUrl => {
    const request = () => fetch(`${baseUrl}/api/stripe/webhook`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'stripe-signature': 'verified' },
      body: '{}',
    });
    assert.equal((await request()).status, 200);
    assert.equal((await request()).status, 200);
  });
  assert.equal(store.listOrders().length, 1);
  assert.equal(sent.length, 2);
  store.close();
});
