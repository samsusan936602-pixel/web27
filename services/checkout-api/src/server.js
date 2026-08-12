import Stripe from 'stripe';

import { createApp } from './app.js';
import { loadCatalogue } from './catalog.js';
import { readConfig } from './env.js';
import { createMailer } from './mailer.js';
import { createStore } from './store.js';

const config = readConfig();
const store = createStore(config.databasePath);
const app = createApp({
  config,
  catalogue: loadCatalogue(config.cataloguePath),
  store,
  stripe: new Stripe(config.stripeSecretKey),
  mailer: createMailer({
    apiKey: config.brevoApiKey,
    sender: config.brevoSender,
    merchantEmail: config.orderNotificationEmail,
  }),
});

const server = app.listen(config.port, '127.0.0.1', () => {
  console.info(`checkout API listening on 127.0.0.1:${config.port}`);
});

function shutdown() {
  server.close(() => {
    store.close();
    process.exit(0);
  });
}

process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
