# Checkout API deployment checklist

This repository contains no payment or email credentials. Do not place secrets in Git, SCP command lines, shell history, or logs.

## Server prerequisites

1. Install Ubuntu's `nodejs` package and confirm `node --version` is at least `v22.13.0`.
2. Create the `nelgunnar-checkout` system user with no login shell.
3. Install the API at `/opt/nelgunnar-checkout-api` and use `npm ci --omit=dev` there. This path must match the systemd unit.
4. Create `/etc/nelgunnar/checkout-api.env` using `sudo install -m 600 -o root -g root /dev/null /etc/nelgunnar/checkout-api.env`. Populate it only interactively with fresh credentials and this non-secret configuration:

   ```dotenv
   NODE_ENV=production
   PORT=4242
   PUBLIC_ORIGIN=https://nelgunnar.com
   CATALOGUE_PATH=/var/www/nelgunnar/data/products.js
   DATABASE_PATH=/var/lib/nelgunnar-checkout/orders.sqlite
   ```

5. Install `nelgunnar-checkout.service` and confirm `systemctl is-active nelgunnar-checkout` returns `active`.
6. Install `nelgunnar-checkout-rate-limit.conf` under `/etc/nginx/conf.d/`, install `nelgunnar-checkout-api.conf` under `/etc/nginx/snippets/`, and install `ops/alicloud/nelgunnar.conf` as the site server block. Keep the HTTP block only for bootstrap; after the certificate is issued, use the same API include in the HTTPS server block. Run `sudo nginx -t` before `sudo systemctl reload nginx`.
7. Check `curl --fail http://127.0.0.1:4242/healthz` locally. The health endpoint must not be exposed through Nginx.

## Stripe and Brevo release order

1. Use newly rotated Stripe and Brevo keys, not values previously entered in chat.
2. Start with Stripe test credentials and a test webhook endpoint at `https://nelgunnar.com/api/stripe/webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, and `checkout.session.expired`.
3. Put the generated webhook signing secret directly in the root-owned environment file, restart the service, and complete a test-card purchase.
4. Verify one SQLite order, one customer confirmation, one merchant alert, USD amounts, US-only address collection, the $75 Standard threshold, Express, Priority, and automatic tax.
5. Complete Stripe Tax registration and product tax-code review in the Stripe Dashboard before switching to live credentials.
