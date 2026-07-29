/* SoapCraft Studio — 3-step checkout (frontend-complete, API-ready) */
(function () {
  const root = document.getElementById('coRoot');
  const me = SCS.auth.me();
  const state = {
    step: 1,
    email: me?.email || '',
    address: { name: me?.name || '', street: '', city: '', state: '', zip: '', country: 'United States' },
    shipping: 'standard',
    payment: 'card',
    card: { number: '', exp: '', cvc: '' },
  };
  const SHIP = {
    standard: { label: 'Standard transit (3–5 business days after processing)', price: 0, note: 'Free over $75, otherwise $6.95' },
    express: { label: 'Express transit (2 business days after processing)', price: 12.95 },
    priority: { label: 'Priority transit (next business day after processing)', price: 24.95 },
  };

  function totals() {
    const t = SCS.cart.totals({ state: state.address.state });
    const shipExtra = SHIP[state.shipping].price;
    const base = t.sub - t.discount;
    const shipping = shipExtra || (base >= SCS_CONFIG.FREE_SHIP_THRESHOLD ? 0 : SCS_CONFIG.SHIPPING_FLAT);
    return { ...t, shipping, total: base + shipping + t.tax };
  }

  function taxRow(t) {
    if (t.taxPending) {
      return '<div class="sum-row"><span>Tax calculated after address</span><span>—</span></div>';
    }
    if (!t.taxEstimateAvailable) {
      return '<div class="sum-row"><span>Tax finalized by live checkout</span><span>—</span></div>';
    }
    return `<div class="sum-row"><span>Estimated tax (CO)</span><span>${SCS.money(t.tax)}</span></div>`;
  }

  const processingFor = line => (
    SCS.products.byId(line.productId)?.processingTime
    || line.processingTime
    || 'See the product page for processing time.'
  );

  const STEPS = ['Information', 'Shipping', 'Payment'];
  const stepsBar = () => `
    <div class="steps">
      ${STEPS.map((s, i) => `
        <div class="step ${state.step === i + 1 ? 'on' : ''} ${state.step > i + 1 ? 'done' : ''}">
          <span class="n">${state.step > i + 1 ? '✓' : i + 1}</span><span class="lbl-txt">${s}</span>
        </div>${i < 2 ? '<span class="sep"></span>' : ''}`).join('')}
    </div>`;

  function field(id, label, val, opts = {}) {
    return `<div class="field" data-f="${id}">
      <label for="${id}">${label}${opts.req === false ? ' (optional)' : ''}</label>
      <input id="${id}" type="${opts.type || 'text'}" value="${SCS.esc(val || '')}" placeholder="${opts.ph || ''}" autocomplete="${opts.ac || 'on'}" aria-describedby="${id}-error">
      <span class="err" id="${id}-error">${opts.err || 'This field is required'}</span>
    </div>`;
  }

  function summary() {
    const t = totals();
    const lines = SCS.cart.lines();
    return `
      <aside class="summary-card">
        <h3 class="h-3">Order Summary</h3>
        <div style="max-height:260px;overflow-y:auto;margin-bottom:12px">
          ${lines.map(l => `<div style="display:flex;gap:12px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line-soft)">
            <img src="${l.image}" style="width:52px;height:52px;border-radius:8px;object-fit:cover;background:var(--beige)" alt="">
            <div style="flex:1"><b style="font-size:.9rem">${SCS.esc(l.title)}</b><br><span style="font-size:.8rem;color:var(--bark-soft)">${SCS.esc(l.variant)} × ${l.qty}</span><br><span class="line-processing">${SCS.esc(processingFor(l))}</span></div>
            <b style="font-size:.9rem">${SCS.money(l.price * l.qty)}</b></div>`).join('')}
        </div>
        <div class="sum-row"><span>Subtotal</span><span>${SCS.money(t.sub)}</span></div>
        ${t.discount ? `<div class="sum-row" style="color:var(--olive)"><span>Discount (${t.promo.code})</span><span>−${SCS.money(t.discount)}</span></div>` : ''}
        <div class="sum-row"><span>Shipping</span><span>${t.shipping === 0 ? 'FREE' : SCS.money(t.shipping)}</span></div>
        ${taxRow(t)}
        <div class="sum-row total"><span>Total</span><span>${SCS.money(t.total)}</span></div>
        <div class="trust-row"><span>Demo — no charge is made</span><span>7-day returns</span></div>
        <div class="payment-icons" style="justify-content:center;margin-top:14px">${SCS_PAY.visa}${SCS_PAY.mc}${SCS_PAY.amex}${SCS_PAY.paypal}${SCS_PAY.applepay}${SCS_PAY.shoppay}</div>
      </aside>`;
  }

  function render() {
    if (!SCS.cart.lines().length && state.step !== 4) {
      root.innerHTML = `<div class="empty-state"><div class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 7h12l1.5 13.5a1 1 0 0 1-1 1.1H5.5a1 1 0 0 1-1-1.1z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg></div><h2 class="h-2">Your cart is empty</h2><p class="lead" style="margin:10px auto 26px">Add some supplies before checking out.</p><a class="btn btn-primary" href="shop.html">Back to shop</a></div>`;
      return;
    }

    if (state.step === 4) { renderDone(); return; }

    let body = '';
    if (state.step === 1) {
      body = `
        <h2 class="h-2" style="margin-bottom:22px">Contact &amp; Shipping Address</h2>
        ${field('email', 'Email address', state.email, { type: 'email', ph: 'you@example.com', ac: 'email', err: 'Enter a valid email address' })}
        ${field('name', 'Full name', state.address.name, { ac: 'name' })}
        ${field('street', 'Street address', state.address.street, { ac: 'street-address', ph: '123 Workshop Lane' })}
        <div class="form-row">
          ${field('city', 'City', state.address.city, { ac: 'address-level2' })}
          <div class="form-row">
            <div class="field" data-f="state"><label for="state">State</label>
              <select id="state" aria-describedby="state-error"><option value="">Select a state</option>${['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'].map(s => `<option value="${s}" ${state.address.state === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
              <span class="err" id="state-error">Select a state</span>
            </div>
            ${field('zip', 'ZIP code', state.address.zip, { ac: 'postal-code', ph: '80202', err: 'Enter a valid ZIP' })}
          </div>
        </div>
        ${field('country', 'Country', state.address.country, {})}
        <button class="btn btn-primary btn-lg btn-magnetic" data-next>Continue to Shipping <svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>`;
    } else if (state.step === 2) {
      body = `
        <h2 class="h-2" style="margin-bottom:22px">Shipping Method</h2>
        <p class="processing-note">Carrier transit begins after each item's processing time shown in the order summary.</p>
        <div class="pay-methods">
          ${Object.entries(SHIP).map(([k, s]) => `
            <label class="pay-method ${state.shipping === k ? 'on' : ''}">
              <input type="radio" name="ship" value="${k}" ${state.shipping === k ? 'checked' : ''}>
              <span><b>${s.label}</b>${s.note ? `<br><small style="color:var(--bark-soft)">${s.note}</small>` : ''}</span>
              <b style="margin-left:auto">${s.price === 0 ? (totals().sub - totals().discount >= SCS_CONFIG.FREE_SHIP_THRESHOLD ? 'FREE' : SCS.money(SCS_CONFIG.SHIPPING_FLAT)) : SCS.money(s.price)}</b>
            </label>`).join('')}
        </div>
        <div style="display:flex;gap:12px;margin-top:26px;flex-wrap:wrap">
          <button class="btn btn-outline" data-back>Back</button>
          <button class="btn btn-primary btn-lg btn-magnetic" data-next>Continue to Payment <svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
        </div>`;
    } else {
      body = `
        <h2 class="h-2" style="margin-bottom:22px">Payment</h2>
        <div class="pay-methods">
          <label class="pay-method ${state.payment === 'card' ? 'on' : ''}">
            <input type="radio" name="pay" value="card" ${state.payment === 'card' ? 'checked' : ''}>
            <span><b>Credit / Debit Card</b></span>
            <span class="icons">${SCS_PAY.visa}${SCS_PAY.mc}${SCS_PAY.amex}</span>
          </label>
          <label class="pay-method ${state.payment === 'paypal' ? 'on' : ''}">
            <input type="radio" name="pay" value="paypal" ${state.payment === 'paypal' ? 'checked' : ''}>
            <span><b>PayPal</b></span><span class="icons">${SCS_PAY.paypal}</span>
          </label>
          <label class="pay-method ${state.payment === 'applepay' ? 'on' : ''}">
            <input type="radio" name="pay" value="applepay" ${state.payment === 'applepay' ? 'checked' : ''}>
            <span><b>Apple Pay</b></span><span class="icons">${SCS_PAY.applepay}</span>
          </label>
          <label class="pay-method ${state.payment === 'shoppay' ? 'on' : ''}">
            <input type="radio" name="pay" value="shoppay" ${state.payment === 'shoppay' ? 'checked' : ''}>
            <span><b>Shop Pay</b></span><span class="icons">${SCS_PAY.shoppay}</span>
          </label>
        </div>
        <div id="cardBox" style="margin-top:22px;${state.payment !== 'card' ? 'display:none' : ''}">
          ${field('ccnum', 'Card number', state.card.number, { ph: '4242 4242 4242 4242', ac: 'cc-number', err: 'Enter a valid 16-digit card number' })}
          <div class="form-row">
            ${field('ccexp', 'Expiry (MM/YY)', state.card.exp, { ph: '08/28', ac: 'cc-exp', err: 'MM/YY' })}
            ${field('cccvc', 'CVC', state.card.cvc, { ph: '123', ac: 'cc-csc', err: '3–4 digits' })}
          </div>
        </div>
        <div style="display:flex;gap:12px;margin-top:26px;flex-wrap:wrap">
          <button class="btn btn-outline" data-back>Back</button>
          <button class="btn btn-primary btn-lg btn-magnetic" data-place>Place Order · ${SCS.money(totals().total)}</button>
        </div>
        <p style="font-size:.82rem;color:var(--bark-soft);margin-top:16px">By placing this order you agree to our <a href="terms.html" style="text-decoration:underline">Terms of Service</a> and <a href="privacy.html" style="text-decoration:underline">Privacy Policy</a>. Demo checkout — no real charge is made.</p>`;
    }

    root.innerHTML = `
      ${stepsBar()}
      <div style="display:grid;grid-template-columns:1.5fr 1fr;gap:48px;align-items:start" class="co-cols">
        <div class="panel">${body}</div>
        ${summary()}
      </div>
      <style>@media(max-width:900px){.co-cols{grid-template-columns:1fr!important}}</style>`;

    /* wire */
    root.querySelectorAll('input[name="ship"]').forEach(r => r.addEventListener('change', () => { state.shipping = r.value; render(); }));
    root.querySelectorAll('input[name="pay"]').forEach(r => r.addEventListener('change', () => {
      state.payment = r.value;
      root.querySelectorAll('.pay-method').forEach(m => m.classList.toggle('on', m.contains(r)));
      const cb = root.querySelector('#cardBox'); if (cb) cb.style.display = state.payment === 'card' ? '' : 'none';
    }));
    root.querySelector('[data-back]')?.addEventListener('click', () => { state.step--; render(); });
    root.querySelector('[data-next]')?.addEventListener('click', () => { if (validateStep()) { state.step++; render(); scrollTo({ top: 0, behavior: 'smooth' }); } });
    root.querySelector('[data-place]')?.addEventListener('click', placeOrder);
  }

  function mark(id, ok) {
    const fieldRoot = root.querySelector(`[data-f="${id}"]`);
    const control = fieldRoot?.querySelector('input, select, textarea');
    fieldRoot?.classList.toggle('invalid', !ok);
    if (control) control.setAttribute('aria-invalid', String(!ok));
    return ok;
  }
  function focusFirstError() {
    root.querySelector('.field.invalid input, .field.invalid select, .field.invalid textarea')?.focus();
  }
  function validateStep() {
    if (state.step === 1) {
      const g = id => root.querySelector('#' + id)?.value.trim() || '';
      state.email = g('email'); state.address = { name: g('name'), street: g('street'), city: g('city'), state: root.querySelector('#state').value, zip: g('zip'), country: g('country') };
      let ok = true;
      ok = mark('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email)) && ok;
      ok = mark('name', state.address.name.length > 1) && ok;
      ok = mark('street', state.address.street.length > 3) && ok;
      ok = mark('city', state.address.city.length > 1) && ok;
      ok = mark('state', Boolean(state.address.state)) && ok;
      ok = mark('zip', /^\d{5}(-\d{4})?$/.test(state.address.zip)) && ok;
      if (!ok) focusFirstError();
      return ok;
    }
    if (state.step === 3 && state.payment === 'card') {
      const g = id => root.querySelector('#' + id)?.value.trim() || '';
      state.card = { number: g('ccnum'), exp: g('ccexp'), cvc: g('cccvc') };
      let ok = true;
      ok = mark('ccnum', /^\d[\d\s]{14,18}$/.test(state.card.number)) && ok;
      ok = mark('ccexp', /^(0[1-9]|1[0-2])\/\d{2}$/.test(state.card.exp)) && ok;
      ok = mark('cccvc', /^\d{3,4}$/.test(state.card.cvc)) && ok;
      if (!ok) focusFirstError();
      return ok;
    }
    return true;
  }

  async function placeOrder() {
    if (!validateStep()) return;
    const btn = root.querySelector('[data-place]');
    btn.disabled = true; btn.textContent = 'Processing…';
    try {
      const t = totals();
      const { order } = await SCS.orders.create({
        email: state.email, address: state.address, shipping: state.shipping,
        payment: { method: state.payment, last4: state.payment === 'card' ? state.card.number.replace(/\s/g, '').slice(-4) : null },
        totals: t, promo: t.promo?.code || null,
      });
      state.order = order; state.step = 4; render(); scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      SCS.toast(e.message || 'Payment failed — try again', false);
      btn.disabled = false; btn.textContent = 'Place Order';
    }
  }

  function renderDone() {
    const o = state.order;
    root.innerHTML = `
      <div class="order-ok">
        <div class="check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></div>
        <span class="eyebrow center">Order confirmed</span>
        <h2 class="h-1" style="margin:12px 0">Thank You, Maker.</h2>
        <p class="lead" style="margin:0 auto 8px">Order <b>${o.id}</b> is being packed in our Colorado workshop.<br>A confirmation email is on its way to <b>${SCS.esc(o.email)}</b>.</p>
        <p class="hand" style="font-size:1.9rem;margin:18px 0 30px">happy pouring!</p>
        <div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap">
          <a class="btn btn-primary btn-lg" href="shop.html">Keep Shopping</a>
          <a class="btn btn-outline btn-lg" href="account.html">Track Order</a>
        </div>
      </div>`;
  }

  render();
})();
