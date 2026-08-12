import assert from 'node:assert/strict';
import test from 'node:test';

import { createStore } from '../src/store.js';

function paidOrder(overrides = {}) {
  return {
    publicId: 'NG-1234',
    stripeSessionId: 'cs_test_123',
    stripePaymentIntentId: 'pi_test_123',
    paymentStatus: 'paid',
    currency: 'usd',
    amountSubtotal: 4950,
    amountShipping: 695,
    amountTax: 0,
    amountTotal: 5645,
    payload: { customerEmail: 'buyer@example.com', items: [{ title: 'Cutter', quantity: 1 }] },
    ...overrides,
  };
}

test('records a Stripe event only once', () => {
  const store = createStore(':memory:');
  assert.equal(store.claimEvent('evt_1', 'checkout.session.completed'), true);
  assert.equal(store.claimEvent('evt_1', 'checkout.session.completed'), false);
  store.close();
});

test('creates one order and two pending notifications per paid session', () => {
  const store = createStore(':memory:');
  const first = store.upsertPaidOrder(paidOrder());
  assert.equal(first.created, true);
  assert.equal(store.listPendingNotifications().length, 2);

  const duplicate = store.upsertPaidOrder(paidOrder({ publicId: 'NG-ignored' }));
  assert.equal(duplicate.created, false);
  assert.equal(store.listOrders().length, 1);
  assert.equal(store.listPendingNotifications().length, 2);
  store.close();
});

test('records notification delivery state without persisting raw provider errors', () => {
  const store = createStore(':memory:');
  const { order } = store.upsertPaidOrder(paidOrder());
  const [notification] = store.listPendingNotifications();
  store.markNotificationFailure(notification.id, 'Brevo request failed: customer@example.com');
  const failed = store.listPendingNotifications()[0];
  assert.equal(failed.state, 'failed');
  assert.equal(failed.lastError, 'Brevo request failed');
  store.markNotificationSent(notification.id);
  assert.equal(store.listPendingNotifications().length, 1);
  assert.equal(order.publicId, 'NG-1234');
  store.close();
});
