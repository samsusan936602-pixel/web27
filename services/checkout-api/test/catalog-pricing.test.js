import assert from 'node:assert/strict';
import test from 'node:test';

import { buildCart } from '../src/pricing.js';

const catalogue = [{
  id: 7,
  title: 'Wire Cutter',
  stock: 1,
  processingTime: '5–7 business days',
  variantItems: [
    { sourceId: 'small', title: 'Small', sku: 'CUT-S', price: 49.5, available: true },
    { sourceId: 'large', title: 'Large', sku: 'CUT-L', price: 79, available: false },
  ],
}];

const config = {
  currency: 'usd',
  maxLineItems: 20,
  maxQuantity: 99,
  stripeProductTaxCode: null,
};

test('uses the catalogue price rather than an attacker supplied price', () => {
  const cart = buildCart(catalogue, [{ productId: 7, variantId: 'small', quantity: 2, price: 0.01 }], config);
  assert.equal(cart.subtotalCents, 9900);
  assert.equal(cart.lineItems[0].price_data.unit_amount, 4950);
  assert.equal(cart.lineItems[0].price_data.currency, 'usd');
});

test('rejects unavailable and invalid variants', () => {
  assert.throws(
    () => buildCart(catalogue, [{ productId: 7, variantId: 'large', quantity: 1 }], config),
    /unavailable/,
  );
  assert.throws(
    () => buildCart(catalogue, [{ productId: 7, variantId: 'missing', quantity: 1 }], config),
    /not found/,
  );
});

test('sets Standard shipping either side of the $75 threshold', () => {
  assert.equal(
    buildCart(catalogue, [{ productId: 7, variantId: 'small', quantity: 1 }], config)
      .shippingOptions[0].shipping_rate_data.fixed_amount.amount,
    695,
  );
  assert.equal(
    buildCart(catalogue, [{ productId: 7, variantId: 'small', quantity: 2 }], config)
      .shippingOptions[0].shipping_rate_data.fixed_amount.amount,
    0,
  );
});

test('rejects duplicate items and quantities outside the server limit', () => {
  assert.throws(
    () => buildCart(catalogue, [
      { productId: 7, variantId: 'small', quantity: 1 },
      { productId: 7, variantId: 'small', quantity: 1 },
    ], config),
    /duplicate/,
  );
  assert.throws(
    () => buildCart(catalogue, [{ productId: 7, variantId: 'small', quantity: 100 }], config), /99/);
});
