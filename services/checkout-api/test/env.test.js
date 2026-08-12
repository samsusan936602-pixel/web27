import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';

import { readConfig } from '../src/env.js';

const required = {
  STRIPE_PUBLISHABLE_KEY: 'pk_test_example',
  STRIPE_SECRET_KEY: 'sk_test_example',
  STRIPE_WEBHOOK_SECRET: 'whsec_example',
  BREVO_API_KEY: 'brevo-example',
  BREVO_SENDER_EMAIL: 'support@nelgunnar.com',
  ORDER_NOTIFICATION_EMAIL: 'support@nelgunnar.com',
};

test('rejects a missing Stripe secret key', () => {
  const { STRIPE_SECRET_KEY, ...withoutSecret } = required;
  assert.throws(
    () => readConfig({ ...withoutSecret, PUBLIC_ORIGIN: 'https://nelgunnar.com' }),
    /STRIPE_SECRET_KEY is required/,
  );
});

test('requires HTTPS for the production public origin', () => {
  assert.throws(
    () => readConfig({ ...required, NODE_ENV: 'production', PUBLIC_ORIGIN: 'http://nelgunnar.com' }),
    /PUBLIC_ORIGIN must use HTTPS/,
  );
});

test('uses immutable USD and United States checkout rules', () => {
  const config = readConfig({ ...required, NODE_ENV: 'production', PUBLIC_ORIGIN: 'https://nelgunnar.com' });
  assert.equal(config.currency, 'usd');
  assert.deepEqual(config.allowedCountries, ['US']);
  assert.equal(config.maxLineItems, 20);
  assert.equal(config.maxQuantity, 99);
  assert.equal(config.stripePublishableKey, required.STRIPE_PUBLISHABLE_KEY);
});

test('uses an explicitly configured immutable catalogue path for deployed static sites', () => {
  const config = readConfig({
    ...required,
    PUBLIC_ORIGIN: 'https://nelgunnar.com',
    CATALOGUE_PATH: '/var/www/nelgunnar/data/products.js',
  });
  assert.equal(config.cataloguePath, path.resolve('/var/www/nelgunnar/data/products.js'));
});
