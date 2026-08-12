/* Nel Gunnar — live Stripe Embedded Checkout */
(function () {
  const root = document.getElementById('coRoot');

  const processingFor = line => (
    SCS.products.byId(line.productId)?.processingTime
    || line.processingTime
    || 'See the product page for processing time.'
  );

  const checkoutItems = lines => lines.map(line => ({
    productId: line.productId,
    variantId: line.variantId,
    quantity: line.qty,
  }));

  function emptyCart() {
    root.innerHTML = `
      <div class="empty-state">
        <div class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 7h12l1.5 13.5a1 1 0 0 1-1 1.1H5.5a1 1 0 0 1-1-1.1z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg></div>
        <h2 class="h-2">Your cart is empty</h2>
        <p class="lead" style="margin:10px auto 26px">Every great batch starts with the right tools.</p>
        <a class="btn btn-primary btn-lg" href="shop.html">Start Crafting</a>
      </div>`;
  }

  function summary(lines) {
    const subtotal = lines.reduce((total, line) => total + Number(line.price) * Number(line.qty), 0);
    const standardShipping = subtotal >= SCS_CONFIG.FREE_SHIP_THRESHOLD ? 'FREE standard shipping' : 'Standard from $6.95';
    return `
      <aside class="summary-card checkout-summary" aria-label="Order summary">
        <h2 class="h-3">Order Summary</h2>
        <div class="checkout-summary-lines">
          ${lines.map(line => `
            <div class="checkout-summary-line">
              <img src="${SCS.esc(line.image)}" alt="" width="52" height="52">
              <div>
                <b>${SCS.esc(line.title)}</b>
                <span>${SCS.esc(line.variant || 'Standard')} · Qty ${SCS.esc(line.qty)}</span>
                <small>${SCS.esc(processingFor(line))}</small>
              </div>
              <strong>${SCS.money(Number(line.price) * Number(line.qty))}</strong>
            </div>`).join('')}
        </div>
        <div class="sum-row"><span>Subtotal</span><span>${SCS.money(subtotal)}</span></div>
        <div class="sum-row"><span>Shipping</span><span>${standardShipping}</span></div>
        <div class="sum-row"><span>Tax</span><span>Calculated in secure checkout</span></div>
        <p class="checkout-summary-note">Choose Standard, Express, or Priority in secure checkout. Delivery begins after each item’s processing time.</p>
        <div class="trust-row"><span>Secure payment by Stripe</span><span>US shipping only</span></div>
      </aside>`;
  }

  function renderError(message) {
    const alert = root.querySelector('#stripeCheckoutError');
    if (alert) {
      alert.hidden = false;
      alert.textContent = message;
    }
  }

  async function mountCheckout(lines) {
    try {
      const configResponse = await fetch('/api/stripe/config', { headers: { Accept: 'application/json' } });
      const config = await configResponse.json().catch(() => ({}));
      if (!configResponse.ok || !config.publishableKey || typeof window.Stripe !== 'function') {
        throw new Error('Checkout is temporarily unavailable. Please try again shortly.');
      }

      const stripe = window.Stripe(config.publishableKey);
      const items = checkoutItems(lines);
      const fetchClientSecret = async () => {
        const response = await fetch('/api/stripe/checkout-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ items }),
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok || !body.clientSecret) {
          throw new Error(body.message || 'Checkout could not start. Please try again.');
        }
        return body.clientSecret;
      };

      const checkout = await stripe.createEmbeddedCheckoutPage({ fetchClientSecret });
      checkout.mount('#stripeEmbeddedCheckout');
      root.querySelector('#stripeCheckoutLoading')?.remove();
    } catch (error) {
      renderError(error?.message || 'Checkout could not start. Please try again.');
    }
  }

  function render() {
    const lines = SCS.cart.lines();
    if (!lines.length) return emptyCart();
    root.innerHTML = `
      <div class="co-cols checkout-live-cols">
        <section class="panel checkout-live-panel" aria-label="Secure payment">
          <div class="checkout-live-intro">
            <h2 class="h-2">Payment &amp; delivery</h2>
            <p>Stripe securely collects your email, US delivery address, shipping choice, tax, and payment details.</p>
          </div>
          <div id="stripeCheckoutError" class="checkout-error" role="alert" hidden></div>
          <div id="stripeCheckoutLoading" class="veil-loading"><div class="spinner"></div></div>
          <div id="stripeEmbeddedCheckout" aria-live="polite"></div>
        </section>
        ${summary(lines)}
      </div>`;
    void mountCheckout(lines);
  }

  render();
})();
