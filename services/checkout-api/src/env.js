import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sourceDirectory = path.dirname(fileURLToPath(import.meta.url));
const requiredKeys = [
  'STRIPE_PUBLISHABLE_KEY',
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'BREVO_API_KEY',
  'BREVO_SENDER_EMAIL',
  'ORDER_NOTIFICATION_EMAIL',
];

function required(env, key) {
  const value = env[key]?.trim();
  if (!value) throw new Error(`${key} is required`);
  return value;
}

function parsePort(value) {
  const port = Number.parseInt(value || '4242', 10);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }
  return port;
}

function parseOrigin(value, isProduction) {
  const origin = required({ PUBLIC_ORIGIN: value }, 'PUBLIC_ORIGIN');
  let url;
  try {
    url = new URL(origin);
  } catch {
    throw new Error('PUBLIC_ORIGIN must be a valid absolute URL');
  }

  if (url.pathname !== '/' || url.search || url.hash) {
    throw new Error('PUBLIC_ORIGIN must not include a path, query, or hash');
  }
  if (isProduction && url.protocol !== 'https:') {
    throw new Error('PUBLIC_ORIGIN must use HTTPS in production');
  }
  if (isProduction && !['nelgunnar.com', 'www.nelgunnar.com'].includes(url.hostname)) {
    throw new Error('PUBLIC_ORIGIN must use an approved production hostname');
  }
  return url.origin;
}

export function readConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';
  const values = Object.fromEntries(requiredKeys.map(key => [key, required(env, key)]));
  const publicOrigin = parseOrigin(env.PUBLIC_ORIGIN, isProduction);
  const databasePath = env.DATABASE_PATH || path.resolve(sourceDirectory, '..', 'var', 'orders.sqlite');

  return Object.freeze({
    nodeEnv,
    isProduction,
    port: parsePort(env.PORT),
    publicOrigin,
    currency: 'usd',
    allowedCountries: Object.freeze(['US']),
    maxLineItems: 20,
    maxQuantity: 99,
    cataloguePath: path.resolve(env.CATALOGUE_PATH || path.resolve(sourceDirectory, '..', '..', '..', 'data', 'products.js')),
    databasePath: path.resolve(databasePath),
    stripePublishableKey: values.STRIPE_PUBLISHABLE_KEY,
    stripeSecretKey: values.STRIPE_SECRET_KEY,
    stripeWebhookSecret: values.STRIPE_WEBHOOK_SECRET,
    stripeProductTaxCode: env.STRIPE_PRODUCT_TAX_CODE?.trim() || null,
    brevoApiKey: values.BREVO_API_KEY,
    brevoSender: Object.freeze({
      name: env.BREVO_SENDER_NAME?.trim() || 'Nel Gunnar',
      email: values.BREVO_SENDER_EMAIL,
    }),
    orderNotificationEmail: values.ORDER_NOTIFICATION_EMAIL,
  });
}
