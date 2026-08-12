# Stripe embedded checkout — design

**Date:** 2026-08-12  
**Status:** Approved design; pending written-spec review  
**Scope:** Live, USD-only payments for `nelgunnar.com`, using the current static storefront catalogue and a small server-side Node API.

## Goals

- Let a customer complete a real Stripe payment directly at `/checkout.html`.
- Keep the site’s cart and right-hand order summary while Stripe securely collects email, a US delivery address, tax, and payment details.
- Sell only in USD and only ship to the United States.
- Apply the current shipping policy: Standard is free at $75 or more before tax, otherwise $6.95; Express is $12.95; Priority is $24.95.
- Enable Stripe Tax automatic calculation now.
- Persist paid orders and email both the customer and the merchant after verified payment.
- Never expose payment or email-provider secrets to the browser, Git, logs, or response bodies.

## Non-goals for this release

- A staff order-management UI, fulfillment labels, returns automation, or accounting export.
- A new product/inventory administration system.
- International shipping, non-USD currencies, or recurring payments.
- Legacy local “demo” promo codes. They are not authoritative discounts and must not alter a live payment total. Real promotions can be added later as server-owned Stripe coupons or promotion codes.

## Existing data constraints

`data/products.js` is the catalogue source. It contains 150 products and 281 variants. Each variant has an immutable source ID, availability flag, SKU, title, and USD price. It does **not** have reliable per-variant quantities; product-level `stock` values are often `1` and cannot safely be interpreted as a live fulfilment inventory system.

Therefore this release treats variant availability as the purchase gate and validates a cart quantity against an explicit server maximum of 99 per line. It does not deduct or reserve the imported `stock` values. This prevents the known data-quality issue from stopping ordinary valid sales while still rejecting unavailable variants. A later inventory project can introduce authoritative per-variant quantities, reservations, and replenishment controls without changing the payment interface.

## Architecture

```text
Browser cart
  -> POST /api/stripe/checkout-session (product ID, variant ID, quantity only)
  -> local Node/Express service on 127.0.0.1:4242
       -> catalogue loader validates current price, availability, and currency
       -> Stripe Checkout Session (embedded_page, USD, US, automatic tax)
  <- client secret
  -> Stripe Embedded Checkout mounted in /checkout.html

Stripe verified webhook
  -> POST /api/stripe/webhook
       -> SQLite order and event records
       -> Brevo merchant + customer transactional emails
       -> 2xx acknowledgement
```

Nginx continues to serve the static site and proxies only `/api/stripe/` to the loopback service. The Node process is managed by a dedicated non-login system account and a `systemd` service. Node 22 LTS is installed because the current server has no Node runtime.

## Server API

### `POST /api/stripe/checkout-session`

The public request is a bounded JSON cart:

```json
{
  "items": [
    { "productId": 42, "variantId": "source-variant-id", "quantity": 1 }
  ]
}
```

The request never includes an amount, title, shipping cost, tax amount, address, email, or Stripe key. The server strictly validates item shapes, maximum line count, unique lines, integer quantities from 1 through 99, source product IDs, and available variants. It reloads the selected variant price from the deployed catalogue and converts the known USD decimal price to integer cents.

The server creates a Stripe Checkout Session with:

- `mode: payment` and `ui_mode: embedded_page`;
- USD-only `price_data` line items generated from the validated catalogue;
- `shipping_address_collection.allowed_countries: ['US']`;
- `customer_creation: always` so Checkout collects a customer email;
- `automatic_tax.enabled: true`;
- Stripe shipping options for Standard, Express, and Priority. Standard is calculated on the server using the $75 threshold; shipping has the appropriate physical-goods shipping tax code and exclusive tax behavior;
- a fixed same-origin return URL: `/checkout-success.html?session_id={CHECKOUT_SESSION_ID}`;
- safe product and variant identifiers in metadata for traceability, never card or address data.

The API returns only a Checkout client secret. Stripe.js mounts that secret with the current `createEmbeddedCheckoutPage` API. No manual card fields remain in the site.

### `GET /api/stripe/session-status`

The confirmation page accepts a well-formed Checkout Session ID, retrieves it server-side, and returns a minimal safe status payload. An open or invalid session returns the customer to checkout. A complete and paid session displays the confirmation. The browser cannot use this endpoint to create or alter an order.

### `POST /api/stripe/webhook`

This endpoint receives the unmodified raw request body and verifies Stripe’s signature using the endpoint signing secret. It accepts the relevant checkout completion events, including asynchronous success and session expiration where applicable. It records Stripe event IDs in SQLite so retries and duplicate delivery are idempotent.

The webhook, not the success-page redirect, is the authority for a paid order. It retrieves the current Checkout Session before creating or updating a local order. It stores an opaque public order reference, Stripe object IDs, payment status, amounts, item snapshot, customer email, shipping address, selected shipping service, and notification state. No card data is stored.

## Checkout experience

- Empty carts render the existing `Your cart is empty` state and never create a session.
- A non-empty cart shows the existing right-side summary, sourced from the same local cart for pre-payment context. Its tax line reads as Stripe-calculated; Stripe Checkout is the definitive total after the address and chosen shipping service are provided.
- The existing simulated three-step address/card checkout, demo wording, and demo payment messages are removed.
- The success page clears the local cart only after Stripe reports a complete paid session. It offers a return-to-shop link and the support contact.
- The policy page is corrected to say United States shipping only; Canada and all other international shipping text is removed. Alaska and Hawaii remain eligible under the US address rule and the published Standard delivery note.

## Email notifications

After an idempotently verified paid order, the server calls Brevo’s transactional email API using a server-only key:

1. **Customer confirmation:** sent to the email collected by Stripe, from the verified `support@nelgunnar.com` sender. It includes the public order reference, line items, subtotal, shipping, tax, total, delivery address, selected shipping service, and stated processing times.
2. **Merchant alert:** sent to `support@nelgunnar.com` with the full order fulfilment details. Cloudflare Email Routing forwards this mailbox to the configured Gmail inbox.

Notification failures are recorded against the order and retried safely by the service. Order creation remains idempotent. Stripe’s own receipt setting can remain enabled in the Stripe Dashboard as an additional receipt, but the Brevo customer confirmation is the website’s branded order email.

## Security and operations

- Secrets live in a root-owned, mode-`600` environment file outside `/var/www/nelgunnar` and outside the repository. They include the Stripe secret key, Stripe webhook signing secret, Brevo key, and non-secret operational configuration.
- The publishable Stripe key may be supplied to the checkout page but is never logged. The secret key is never sent to the browser.
- Express has explicit JSON limits, a raw-body parser only for the webhook path, strict schema validation, rate limiting on session creation, no broad CORS policy, no cookies or customer authentication, custom 404/error responses, and no stack traces in client responses.
- Nginx restricts the API proxy to the required methods and supports the Stripe script through a reviewed content-security policy. Existing security headers are retained and expanded only after validating that they do not break Stripe’s embedded frame.
- `systemd` restarts the service on failure; the API health check is loopback-only. Nginx configuration is tested before reload.
- API and application logs contain request IDs and operational errors only. They never contain API keys, webhook payload bodies, payment details, or customer addresses.

## Stripe and email prerequisites

The code enables automatic tax immediately. Stripe can calculate and collect sales tax only where the merchant has completed the applicable Stripe Tax registration/configuration, which remains the merchant’s legal and Dashboard responsibility.

Before production charging, the Stripe Dashboard must have:

- an active business account for Nel Gunnar LLC and live payments enabled;
- the applicable Stripe Tax registrations and a correct product tax-code decision for the physical merchandise;
- a live webhook destination at `https://nelgunnar.com/api/stripe/webhook`, with its signing secret placed directly into the protected server environment file;
- a reviewed statement descriptor, dispute/support contact, and optional Stripe receipt setting.

Brevo must have `support@nelgunnar.com` verified as a permitted sender. Cloudflare Email Routing must keep its route from that address to Gmail.

All credentials previously pasted into chat should be rotated before they are used for production.

## Verification and acceptance criteria

### Automated and local tests

- Unit tests cover catalogue/variant validation, cents conversion, US-only session parameters, all shipping combinations around the $75 threshold, invalid carts, unavailable variants, and status payload sanitisation.
- Tests cover signature verification, event idempotency, duplicate completion, asynchronous success, failed Brevo delivery state, and no secret fields in logs or responses.
- Browser tests verify the empty-cart state, embedded checkout mount, session-creation failure state, return-page handling, and that no manual payment fields remain.

### Stripe test-mode smoke test

1. Add an available variant and enter checkout.
2. Confirm that checkout only offers US addresses and a USD total.
3. Test $74.99 and $75.00 post-discount-equivalent carts to confirm the Standard rate boundary; check Express and Priority values.
4. Complete payment with a Stripe test card.
5. Confirm the return page, local-cart clearing, SQLite order, one webhook processing record, merchant alert, and customer confirmation.
6. Replay the event and confirm no duplicate order or email.
7. Switch only after equivalent production health checks and the Dashboard prerequisites above are complete.

## Rollout and recovery

The service initially runs against test credentials. Production credentials are placed in the protected environment file only after the test-mode acceptance flow passes. A failed service can be disabled by removing the Nginx API location and restoring the current static checkout page from Git; this removes the live-payment path without affecting catalogue browsing. Existing orders and webhook records remain in SQLite for recovery.
