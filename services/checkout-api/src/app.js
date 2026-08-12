import { randomUUID } from 'node:crypto';

import express from 'express';

import { buildCart } from './pricing.js';
import { drainPendingNotifications } from './mailer.js';

function publicOrderId() {
  return `NG-${randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase()}`;
}

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function toAddress(session) {
  return session.shipping_details?.address
    || session.collected_information?.shipping_details?.address
    || null;
}

function shippingName(session) {
  return session.shipping_details?.name
    || session.collected_information?.shipping_details?.name
    || session.customer_details?.name
    || null;
}

function shippingService(session) {
  const rate = session.shipping_cost?.shipping_rate;
  if (rate && typeof rate === 'object' && rate.display_name) return rate.display_name;
  return 'Selected shipping service';
}

function orderPayload(session, lineItems, publicId) {
  const amountShipping = Number(session.total_details?.amount_shipping ?? session.shipping_cost?.amount_total ?? 0);
  const amountTax = Number(session.total_details?.amount_tax ?? 0);
  const amountSubtotal = Number(session.amount_subtotal ?? 0);
  const amountTotal = Number(session.amount_total ?? amountSubtotal + amountShipping + amountTax);

  return {
    publicId,
    customerEmail: session.customer_details?.email || null,
    customerName: session.customer_details?.name || shippingName(session),
    shippingAddress: toAddress(session),
    shippingService: shippingService(session),
    items: lineItems.data.map(item => ({
      title: item.description || 'Nel Gunnar product',
      variant: '',
      quantity: Number(item.quantity || 1),
      amount: Math.round(Number(item.amount_subtotal || 0) / Number(item.quantity || 1)),
      processingTime: null,
    })),
    totals: {
      subtotal: amountSubtotal,
      shipping: amountShipping,
      tax: amountTax,
      total: amountTotal,
    },
  };
}

function startNotificationDrain(store, mailer, logger) {
  void drainPendingNotifications(store, mailer).catch(error => {
    logger.error('checkout notification drain failed', { name: error?.name || 'Error' });
  });
}

export function createApp({ config, catalogue, store, stripe, mailer, notificationIntervalMs = 300_000, logger = console }) {
  const app = express();
  app.disable('x-powered-by');
  app.use((request, response, next) => {
    response.locals.requestId = randomUUID();
    next();
  });

  app.post('/api/stripe/webhook', express.raw({ type: 'application/json', limit: '256kb' }), async (request, response, next) => {
    let event;
    try {
      event = stripe.webhooks.constructEvent(request.body, request.get('stripe-signature') || '', config.stripeWebhookSecret);
    } catch {
      return response.status(400).json({ message: 'Webhook signature verification failed' });
    }

    try {
      const isCompletion = event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded';
      if (isCompletion) {
        const sessionId = event.data?.object?.id;
        if (!sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) throw httpError(400, 'Invalid Checkout Session');
        const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ['shipping_cost.shipping_rate'] });
        if (session.payment_status === 'paid') {
          const lineItems = await stripe.checkout.sessions.listLineItems(session.id, { limit: 100 });
          const publicId = publicOrderId();
          const payload = orderPayload(session, lineItems, publicId);
          const result = store.upsertPaidOrder({
            publicId,
            stripeSessionId: session.id,
            stripePaymentIntentId: typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id,
            paymentStatus: session.payment_status,
            currency: config.currency,
            amountSubtotal: payload.totals.subtotal,
            amountShipping: payload.totals.shipping,
            amountTax: payload.totals.tax,
            amountTotal: payload.totals.total,
            payload,
          });
          store.claimEvent(event.id, event.type);
          response.status(200).json({ received: true });
          if (result.created) startNotificationDrain(store, mailer, logger);
          return;
        }
      }
      store.claimEvent(event.id, event.type);
      return response.status(200).json({ received: true });
    } catch (error) {
      const status = Number.isInteger(error.status) && error.status < 500 ? error.status : 500;
      if (status >= 500) logger.error('checkout webhook processing failed', { name: error?.name || 'Error' });
      return next(httpError(status, status === 400 ? error.message : 'Webhook processing failed'));
    }
  });

  app.use(express.json({ limit: '64kb', strict: true }));

  app.get('/healthz', (_request, response) => {
    response.json({ ok: true });
  });

  app.get('/api/stripe/config', (_request, response) => {
    response.json({ publishableKey: config.stripePublishableKey });
  });

  app.post('/api/stripe/checkout-session', async (request, response, next) => {
    try {
      const cart = buildCart(catalogue, request.body?.items, config);
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        ui_mode: 'embedded_page',
        customer_creation: 'always',
        billing_address_collection: 'required',
        shipping_address_collection: { allowed_countries: config.allowedCountries },
        automatic_tax: { enabled: true },
        adaptive_pricing: { enabled: false },
        line_items: cart.lineItems,
        shipping_options: cart.shippingOptions,
        return_url: `${config.publicOrigin}/checkout-success.html?session_id={CHECKOUT_SESSION_ID}`,
        metadata: { cart_version: cart.digest },
      });
      if (!session.client_secret) throw new Error('Stripe did not return a client secret');
      response.status(201).json({ clientSecret: session.client_secret });
    } catch (error) {
      if (error.message?.startsWith('Cart') || error.message?.startsWith('Product') || error.message?.startsWith('Variant') || error.message?.startsWith('Item')) {
        return next(httpError(400, error.message));
      }
      logger.error('checkout session creation failed', { name: error?.name || 'Error' });
      return next(httpError(502, 'Checkout could not start. Please try again.'));
    }
  });

  app.get('/api/stripe/session-status', async (request, response, next) => {
    const sessionId = request.query.session_id;
    if (typeof sessionId !== 'string' || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
      return next(httpError(400, 'Invalid Checkout Session'));
    }
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      const order = store.getOrderBySession(session.id);
      response.json({
        status: session.status,
        paymentStatus: session.payment_status,
        customerEmail: session.customer_details?.email || null,
        publicOrderId: order?.publicId || null,
      });
    } catch {
      return next(httpError(404, 'Checkout Session was not found'));
    }
  });

  app.use((_request, response) => {
    response.status(404).json({ message: 'Not found' });
  });

  app.use((error, _request, response, _next) => {
    const status = Number.isInteger(error.status) ? error.status : 500;
    if (status >= 500) logger.error('checkout API request failed', { name: error?.name || 'Error' });
    response.status(status).json({ message: error.message || 'Request failed' });
  });

  if (notificationIntervalMs > 0) {
    const timer = setInterval(() => startNotificationDrain(store, mailer, logger), notificationIntervalMs);
    timer.unref();
  }
  return app;
}
