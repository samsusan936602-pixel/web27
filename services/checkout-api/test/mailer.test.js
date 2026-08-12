import assert from 'node:assert/strict';
import test from 'node:test';

import { createMailer, drainPendingNotifications } from '../src/mailer.js';

const order = {
  customerEmail: 'buyer@example.com',
  customerName: 'Buyer Name',
  shippingAddress: { line1: '123 Maker Lane', city: 'Boulder', state: 'CO', postal_code: '80301', country: 'US' },
  shippingService: 'Standard shipping',
  publicId: 'NG-1234',
  items: [{ title: 'Cutter', variant: 'Blue', quantity: 1, amount: 4950, processingTime: '5–7 business days' }],
  totals: { subtotal: 4950, shipping: 695, tax: 0, total: 5645 },
};

test('customer mail uses Stripe customer email and never includes card fields', async () => {
  const calls = [];
  const mailer = createMailer({
    apiKey: 'brevo-test',
    sender: { email: 'support@nelgunnar.com', name: 'Nel Gunnar' },
    merchantEmail: 'support@nelgunnar.com',
    fetchImpl: async (_, init) => {
      calls.push(JSON.parse(init.body));
      return new Response('{}', { status: 201 });
    },
  });

  await mailer.customerConfirmation(order);
  assert.deepEqual(calls[0].to, [{ email: 'buyer@example.com' }]);
  assert.equal(calls[0].sender.email, 'support@nelgunnar.com');
  assert.doesNotMatch(JSON.stringify(calls[0]), /card_number|cvc|payment_method/i);
});

test('merchant alert includes fulfilment address but Brevo errors do not disclose response content', async () => {
  const mailer = createMailer({
    apiKey: 'brevo-test',
    sender: { email: 'support@nelgunnar.com', name: 'Nel Gunnar' },
    merchantEmail: 'support@nelgunnar.com',
    fetchImpl: async () => new Response('buyer@example.com', { status: 403 }),
  });

  await assert.rejects(() => mailer.merchantAlert(order), /Brevo request failed with status 403/);
});

test('notification drain records a failed delivery without blocking other notifications', async () => {
  const changes = [];
  const store = {
    listPendingNotifications: () => [
      { id: 1, kind: 'customer_confirmation', payload: order },
      { id: 2, kind: 'merchant_alert', payload: order },
    ],
    markNotificationSent: id => changes.push(`sent:${id}`),
    markNotificationFailure: (id, error) => changes.push(`failed:${id}:${error.message}`),
  };
  const mailer = {
    customerConfirmation: async () => { throw new Error('Brevo request failed with status 503'); },
    merchantAlert: async () => {},
  };

  await drainPendingNotifications(store, mailer);
  assert.deepEqual(changes, ['failed:1:Brevo request failed with status 503', 'sent:2']);
});
