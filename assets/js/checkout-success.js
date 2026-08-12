/* Nel Gunnar — Stripe Checkout return page */
(function () {
  const root = document.getElementById('checkoutSuccessRoot');
  const sessionId = new URLSearchParams(window.location.search).get('session_id');

  function showMessage({ title, body, email, orderId, primaryLabel = 'Continue Shopping', primaryHref = 'shop.html' }) {
    root.innerHTML = `
      <div class="order-ok">
        <div class="check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg></div>
        <span class="eyebrow center">${orderId ? 'Order confirmed' : 'Checkout update'}</span>
        <h1 class="h-1" style="margin:12px 0">${title}</h1>
        <p class="lead" id="checkoutSuccessCopy" style="margin:0 auto 28px"></p>
        <a class="btn btn-primary btn-lg" href="${primaryHref}">${primaryLabel}</a>
      </div>`;
    const copy = root.querySelector('#checkoutSuccessCopy');
    copy.textContent = body;
    if (email) copy.append(` A confirmation is being sent to ${email}.`);
    if (orderId) copy.append(` Order ${orderId}.`);
  }

  async function loadStatus() {
    if (!sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
      window.location.replace('checkout.html');
      return;
    }
    try {
      const response = await fetch(`/api/stripe/session-status?session_id=${encodeURIComponent(sessionId)}`, { headers: { Accept: 'application/json' } });
      const status = await response.json().catch(() => ({}));
      if (!response.ok || status.status === 'open') {
        window.location.replace('checkout.html');
        return;
      }
      if (status.status === 'complete' && status.paymentStatus === 'paid') {
        SCS.cart.clear();
        showMessage({
          title: 'Thank you for your order.',
          body: 'Your payment was received and your order is now being prepared.',
          email: status.customerEmail,
          orderId: status.publicOrderId,
        });
        return;
      }
      showMessage({
        title: 'Your payment is still processing.',
        body: 'We will send an email confirmation as soon as payment is complete.',
        primaryLabel: 'Return to Shop',
      });
    } catch {
      showMessage({
        title: 'We could not confirm this checkout yet.',
        body: 'Please check your email before trying again, or contact support@nelgunnar.com.',
        primaryLabel: 'Return to Checkout',
        primaryHref: 'checkout.html',
      });
    }
  }

  void loadStatus();
})();
