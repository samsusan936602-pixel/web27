/* SoapCraft Studio — cart page */
(function () {
  const root = document.getElementById('cartRoot');
  const processingFor = line => (
    SCS.products.byId(line.productId)?.processingTime
    || line.processingTime
    || 'See the product page for processing time.'
  );

  function render() {
    const lines = SCS.cart.lines();
    if (!lines.length) {
      root.innerHTML = `
        <div class="empty-state">
          <div class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 7h12l1.5 13.5a1 1 0 0 1-1 1.1H5.5a1 1 0 0 1-1-1.1z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg></div>
          <h2 class="h-2">Your cart is empty</h2>
          <p class="lead" style="margin:10px auto 26px">Every great batch starts with the right tools.</p>
          <a class="btn btn-primary btn-lg btn-magnetic" href="shop.html">Start Crafting</a>
        </div>`;
      return;
    }
    const t = SCS.cart.totals();
    const away = Math.max(0, SCS_CONFIG.FREE_SHIP_THRESHOLD - (t.sub - t.discount));
    root.innerHTML = `
      <div style="display:grid;grid-template-columns:1.6fr 1fr;gap:40px;align-items:start" class="cart-cols">
        <div>
          ${away > 0 ? `<div class="free-ship-note" style="margin-bottom:8px">You're <b>${SCS.money(away)}</b> away from <b>free US shipping</b></div><div class="free-ship-bar" style="margin-bottom:24px"><i style="width:${Math.min(100, (t.sub / SCS_CONFIG.FREE_SHIP_THRESHOLD) * 100)}%"></i></div>` : `<div class="free-ship-note" style="color:var(--olive);font-weight:800;margin-bottom:24px">✓ Free US shipping unlocked</div>`}
          ${lines.map(l => `
            <div class="cart-line">
              <a href="product.html?slug=${l.slug}"><img src="${l.image}" alt="${SCS.esc(l.title)}"></a>
              <div>
                <div class="t"><a href="product.html?slug=${l.slug}">${SCS.esc(l.title)}</a></div>
                <div class="v">${SCS.esc(l.variant || '')} · ${SCS.money(l.price)} each</div>
                <div class="line-processing">${SCS.esc(processingFor(l))}</div>
                <div class="qty-stepper" style="margin-top:10px;transform:scale(.88);transform-origin:left">
                  <button type="button" data-dec="${l.lineId}" aria-label="Decrease quantity for ${SCS.esc(l.title)}">−</button><input value="${l.qty}" readonly aria-label="Quantity for ${SCS.esc(l.title)}"><button type="button" data-inc="${l.lineId}" aria-label="Increase quantity for ${SCS.esc(l.title)}">+</button>
                </div>
                <button type="button" class="rm" data-rm="${l.lineId}" aria-label="Remove ${SCS.esc(l.title)} from cart">Remove</button>
              </div>
              <div class="line-total price" style="text-align:right">${SCS.money(l.price * l.qty)}</div>
            </div>`).join('')}
          <a class="link-arrow" href="shop.html" style="margin-top:20px">Continue shopping <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="width:16px;height:16px"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
        </div>
        <aside class="summary-card">
          <h3 class="h-3">Order Summary</h3>
          <div class="promo-row">
            <input id="promoInput" placeholder="Promo code (try MAKER10)" value="${t.promo ? t.promo.code : ''}">
            <button class="btn btn-outline btn-sm" id="promoBtn">Apply</button>
          </div>
          <div class="sum-row"><span>Subtotal</span><span>${SCS.money(t.sub)}</span></div>
          ${t.discount ? `<div class="sum-row" style="color:var(--olive)"><span>Discount (${t.promo.code})</span><span>−${SCS.money(t.discount)}</span></div>` : ''}
          <div class="sum-row"><span>Shipping</span><span>${t.shipping === 0 ? 'FREE' : SCS.money(t.shipping)}</span></div>
          <div class="sum-row"><span>Tax calculated at checkout</span><span>—</span></div>
          <div class="sum-row total"><span>Total</span><span>${SCS.money(t.total)}</span></div>
          <a class="btn btn-primary btn-block btn-lg" href="checkout.html" style="margin-top:18px">Proceed to Checkout <svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
          <div class="trust-row">
            <span>Demo checkout — no charge</span>
            <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7h11v8H3zM14 10h4l3 3v2h-7z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>Processing time shown per item</span>
            <span>7-day returns</span>
          </div>
          <div class="payment-icons" style="justify-content:center;margin-top:14px">${SCS_PAY.visa}${SCS_PAY.mc}${SCS_PAY.amex}${SCS_PAY.paypal}${SCS_PAY.applepay}</div>
        </aside>
      </div>
      <style>@media(max-width:900px){.cart-cols{grid-template-columns:1fr!important}}</style>`;

    root.querySelectorAll('[data-inc]').forEach(b => b.onclick = () => { const l = SCS.cart.lines().find(x => x.lineId === b.dataset.inc); SCS.cart.update(b.dataset.inc, l.qty + 1); render(); });
    root.querySelectorAll('[data-dec]').forEach(b => b.onclick = () => { const l = SCS.cart.lines().find(x => x.lineId === b.dataset.dec); SCS.cart.update(b.dataset.dec, l.qty - 1); render(); });
    root.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { SCS.cart.remove(b.dataset.rm); SCS.toast('Removed from cart'); render(); });
    document.getElementById('promoBtn').onclick = () => {
      const v = document.getElementById('promoInput').value;
      if (!v.trim()) { SCS.cart.clearPromo(); render(); return; }
      try { SCS.cart.applyPromo(v); SCS.toast('Promo applied'); } catch (e) { SCS.toast(e.message, false); }
      render();
    };
  }
  render();
})();
