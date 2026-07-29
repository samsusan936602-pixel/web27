/* ============================================================
   SoapCraft Studio — Shared chrome (header / footer / drawers)
   Injected into every page that includes this script.
   ============================================================ */
(function () {
  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5"/>',
    bag: '<path d="M6 7h12l1.5 13.5a1 1 0 0 1-1 1.1H5.5a1 1 0 0 1-1-1.1z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    truck: '<path d="M3 7h11v8H3zM14 10h4l3 3v2h-7z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    shield: '<path d="M12 3 4.5 6v5c0 4.6 3.2 8.4 7.5 10 4.3-1.6 7.5-5.4 7.5-10V6z"/><path d="m9 12 2 2 4-4"/>',
    leaf: '<path d="M4 20C4 10 10 4 20 4c0 10-6 16-16 16z"/><path d="M4 20c4-6 8-10 12-12"/>',
    box: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    star: '<path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z"/>',
    pin: '<path d="M12 21s-7-5.3-7-11a7 7 0 0 1 14 0c0 5.7-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    home: '<path d="m4 11 8-7 8 7v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 20z"/><path d="M9.5 21v-7h5v7"/>',
    pkg: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/>',
    logout: '<path d="M9 21H5.5A1.5 1.5 0 0 1 4 19.5v-15A1.5 1.5 0 0 1 5.5 3H9"/><path d="m15 16 4-4-4-4M19 12H9"/>',
    heart: '<path d="M12 20.5C7 16.5 3 13.3 3 9.3 3 6.4 5.2 4.5 7.7 4.5c1.7 0 3.3.9 4.3 2.4 1-1.5 2.6-2.4 4.3-2.4 2.5 0 4.7 1.9 4.7 4.8 0 4-4 7.2-9 11.2z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    ruler: '<rect x="2.5" y="9" width="19" height="6.5" rx="1.5"/><path d="M6.5 9v3M10.5 9v3M14.5 9v3M18 9v3"/>',
  };
  const icon = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  window.SCS_ICON = icon;

  /* ---------- payment brand SVGs ---------- */
  const PAY = {
    visa: `<svg viewBox="0 0 48 30" role="img" aria-label="Visa"><rect width="48" height="30" rx="4" fill="#1A1F71"/><text x="24" y="20" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="800" font-style="italic" fill="#fff">VISA</text></svg>`,
    mc: `<svg viewBox="0 0 48 30" role="img" aria-label="Mastercard"><rect width="48" height="30" rx="4" fill="#F4F1EC"/><circle cx="20" cy="15" r="8" fill="#EB001B"/><circle cx="29" cy="15" r="8" fill="#F79E1B" fill-opacity="0.9"/></svg>`,
    amex: `<svg viewBox="0 0 48 30" role="img" aria-label="American Express"><rect width="48" height="30" rx="4" fill="#2E77BC"/><text x="24" y="19" text-anchor="middle" font-family="Arial, sans-serif" font-size="8.5" font-weight="800" fill="#fff">AMEX</text></svg>`,
    paypal: `<svg viewBox="0 0 48 30" role="img" aria-label="PayPal"><rect width="48" height="30" rx="4" fill="#F4F1EC"/><text x="14" y="19" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" font-weight="800" font-style="italic" fill="#003087">Pay</text><text x="33" y="19" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" font-weight="800" font-style="italic" fill="#009CDE">Pal</text></svg>`,
    applepay: `<svg viewBox="0 0 48 30" role="img" aria-label="Apple Pay"><rect width="48" height="30" rx="4" fill="#000"/><text x="24" y="19" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" font-weight="700" fill="#fff">&#63743; Pay</text></svg>`,
    shoppay: `<svg viewBox="0 0 48 30" role="img" aria-label="Shop Pay"><rect width="48" height="30" rx="4" fill="#5A31F4"/><text x="24" y="18" text-anchor="middle" font-family="Arial, sans-serif" font-size="7.5" font-weight="800" fill="#fff">shop Pay</text></svg>`,
    gpay: `<svg viewBox="0 0 48 30" role="img" aria-label="Google Pay"><rect width="48" height="30" rx="4" fill="#F4F1EC"/><text x="15" y="19" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" font-weight="800" fill="#4285F4">G</text><text x="31" y="19" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" font-weight="700" fill="#5F6368">Pay</text></svg>`,
  };
  window.SCS_PAY = PAY;

  const CATS = SCS.categories.all();
  const page = document.body.dataset.page || '';
  const megaFeatureProduct = SCS.products.byCategory('molds').find(product => /slab/i.test(product.title))
    || SCS.products.byCategory('molds')[0];

  /* ---------- header ---------- */
  const megaCols = [
    { title: 'Shop Supplies', links: CATS.slice(0, 4).map(c => ({ t: c.name, h: `shop.html?cat=${c.id}` })) },
    { title: 'More Ways To Shop', links: [...CATS.slice(4).map(c => ({ t: c.name, h: `shop.html?cat=${c.id}` })), { t: 'Best Sellers', h: 'shop.html?sort=featured' }, { t: 'New Arrivals', h: 'shop.html?sort=newest' }] },
  ];
  const headerHTML = `
  <div class="topbar">Free US shipping on orders over <strong>$75</strong> &nbsp;·&nbsp; 7-day easy returns &nbsp;·&nbsp; Ships from Colorado</div>
  <header class="site-header" id="siteHeader">
    <div class="container header-inner">
      <a class="logo" href="index.html" aria-label="SoapCraft Studio home">
        <svg class="mark" viewBox="0 0 40 40" fill="none"><rect x="6" y="14" width="28" height="18" rx="5" fill="#6B7F4E"/><rect x="6" y="14" width="28" height="6" rx="3" fill="#8A9B6E"/><path d="M14 14c0-5 3-8 6-8s6 3 6 8" stroke="#B08968" stroke-width="2.6" stroke-linecap="round"/><circle cx="26" cy="23" r="3" fill="#D9A441"/></svg>
        SoapCraft <em>Studio</em>
      </a>
      <nav aria-label="Main"><ul class="main-nav">
        <li><a class="nav-link ${page === 'home' ? 'active' : ''}" href="index.html">Home</a></li>
        <li class="has-mega">
          <a class="nav-link ${page === 'shop' ? 'active' : ''}" href="shop.html">Shop ${icon('chev', 'caret')}</a>
          <div class="mega" role="menu">
            ${megaCols.map(col => `<div><h5>${col.title}</h5><ul>${col.links.map(l => `<li><a href="${l.h}">${l.t}</a></li>`).join('')}</ul></div>`).join('')}
            <div class="feature">
              <img src="${megaFeatureProduct?.image || 'assets/img/scenes/molds-1.svg'}" alt="Soap making mold" loading="lazy">
              <b>Looking for the right mold?</b>
              <span style="font-size:.85rem;color:var(--bark-soft)">Browse silicone, wood and HDPE molds in the catalog.</span>
              <a class="link-arrow" href="shop.html?cat=molds">Shop molds ${icon('arrow')}</a>
            </div>
          </div>
        </li>
        <li><a class="nav-link" href="shop.html?cat=mixing">Mixing</a></li>
        <li><a class="nav-link" href="shop.html?cat=molds">Molds</a></li>
        <li><a class="nav-link" href="learn.html">Learn</a></li>
        <li><a class="nav-link ${page === 'community' ? 'active' : ''}" href="community.html">Community</a></li>
        <li><a class="nav-link ${page === 'about' ? 'active' : ''}" href="about.html">About</a></li>
      </ul></nav>
      <div class="header-actions">
        <button class="icon-btn" data-open-search aria-label="Search">${icon('search')}</button>
        <a class="icon-btn" href="account.html" aria-label="Account" id="accountBtn">${icon('user')}</a>
        <button class="icon-btn" data-open-cart aria-label="Cart">${icon('bag')}<span class="cart-count" id="cartCount" hidden>0</span></button>
        <button class="icon-btn hamburger" data-open-menu aria-label="Menu">${icon('menu')}</button>
      </div>
    </div>
  </header>
  <div class="mobile-nav" id="mobileNav" role="dialog" aria-modal="true" aria-label="Mobile navigation" aria-hidden="true" hidden inert>
    <div class="close-row">
      <a class="logo" href="index.html">SoapCraft <em>Studio</em></a>
      <button class="icon-btn" data-close-menu aria-label="Close">${icon('x')}</button>
    </div>
    <a class="m-link" href="index.html">Home</a>
    <a class="m-link" href="shop.html">Shop All</a>
    <div class="sub">${CATS.map(c => `<a href="shop.html?cat=${c.id}">${c.name}</a>`).join('')}</div>
    <a class="m-link" href="learn.html">Learn</a>
    <a class="m-link" href="community.html">Community</a>
    <a class="m-link" href="about.html">About</a>
    <a class="m-link" href="account.html">Account</a>
  </div>`;

  /* ---------- footer ---------- */
  const footerHTML = `
  <footer class="site-footer">
    <div class="footer-word" aria-hidden="true">SoapCraft</div>
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <a class="logo" href="index.html">SoapCraft <em>Studio</em></a>
          <p>Professional tools, molds &amp; supplies for handmade soap creators — from first batch to small business.</p>
          <form class="newsletter-row" id="newsletterForm">
            <input type="email" required placeholder="Email for maker tips &amp; drops" aria-label="Email address">
            <button class="btn btn-light btn-sm" type="submit">Join</button>
          </form>
        </div>
        <div>
          <h5>Shop</h5>
          <ul>${CATS.map(c => `<li><a href="shop.html?cat=${c.id}">${c.name}</a></li>`).join('')}<li><a href="shop.html">Shop All</a></li></ul>
        </div>
        <div>
          <h5>Learn</h5>
          <ul>
            <li><a href="learn.html">Soap Making Guide</a></li>
            <li><a href="learn.html">Tutorials</a></li>
            <li><a href="learn.html">Business Tips</a></li>
            <li><a href="community.html">Maker Resources</a></li>
            <li><a href="about.html">About Us</a></li>
            <li><a href="contact.html">Contact</a></li>
          </ul>
        </div>
        <div>
          <h5>Account</h5>
          <ul>
            <li><a href="account.html">Sign In</a></li>
            <li><a href="register.html">Create Account</a></li>
            <li><a href="account.html">Order History</a></li>
            <li><a href="cart.html">Shopping Cart</a></li>
            <li><a href="checkout.html">Checkout</a></li>
          </ul>
        </div>
        <div>
          <h5>Policies</h5>
          <ul>
            <li><a href="privacy.html">Privacy Policy</a></li>
            <li><a href="terms.html">Terms of Service</a></li>
            <li><a href="refunds.html">Refund &amp; Return Policy</a></li>
            <li><a href="shipping.html">Shipping Policy</a></li>
            <li><a href="cookies.html">Cookie Policy</a></li>
            <li><a href="accessibility.html">Accessibility</a></li>
            <li><a href="disclaimer.html">Disclaimer</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getFullYear()} SoapCraft Studio LLC · Colorado, USA · Craft supplies for soap makers</span>
        <div class="payment-icons" aria-label="Accepted payment methods">${PAY.visa}${PAY.mc}${PAY.amex}${PAY.paypal}${PAY.applepay}${PAY.shoppay}</div>
        <div class="footer-legal"><a href="privacy.html">Privacy</a><a href="terms.html">Terms</a><a href="refunds.html">7-Day Returns</a></div>
      </div>
    </div>
  </footer>`;

  /* ---------- overlays ---------- */
  const overlayHTML = `
  <div class="drawer-veil" id="drawerVeil" hidden inert></div>
  <aside class="cart-drawer" id="cartDrawer" role="dialog" aria-modal="true" aria-label="Shopping cart" aria-hidden="true" hidden inert>
    <div class="head"><h3 class="h-3">Your Cart</h3><button class="icon-btn" data-close-cart aria-label="Close cart">${icon('x')}</button></div>
    <div class="body" id="cartDrawerBody"></div>
    <div class="foot" id="cartDrawerFoot"></div>
  </aside>
  <div class="search-overlay" id="searchOverlay" role="dialog" aria-modal="true" aria-label="Product search" aria-hidden="true" hidden inert>
    <div class="search-box">
      <div class="input-row">
        ${icon('search')}
        <input id="searchInput" type="search" placeholder="Search molds, cutters, kits..." aria-label="Search products" autocomplete="off">
        <button class="close-x" data-close-search aria-label="Close search">${icon('x')}</button>
      </div>
      <div class="search-tags" id="searchTags"></div>
      <div class="search-results" id="searchResults"></div>
    </div>
  </div>
  <div class="cookie-banner" id="cookieBanner" role="region" aria-label="Cookie consent" aria-hidden="true" hidden>
    <h4>We bake with cookies (the digital kind)</h4>
    <p>We use cookies to run the shop, remember your cart, and understand what makers love. See our <a href="cookies.html" style="text-decoration:underline">Cookie Policy</a>.</p>
    <div class="row">
      <button class="btn btn-primary btn-sm" id="cookieAccept">Accept all</button>
      <button class="btn btn-outline btn-sm" id="cookieDecline">Essential only</button>
    </div>
  </div>
  <div class="toast-zone" aria-live="polite"></div>`;

  /* ---------- mount ---------- */
  const hdrSlot = document.getElementById('chrome-header');
  const ftrSlot = document.getElementById('chrome-footer');
  if (hdrSlot) hdrSlot.innerHTML = headerHTML; else document.body.insertAdjacentHTML('afterbegin', headerHTML);
  if (ftrSlot) ftrSlot.innerHTML = footerHTML; else document.body.insertAdjacentHTML('beforeend', footerHTML);
  document.body.insertAdjacentHTML('beforeend', overlayHTML);

  /* ---------- behaviors ---------- */
  const $ = s => document.querySelector(s);
  const header = $('#siteHeader');
  addEventListener('scroll', () => header.classList.toggle('scrolled', scrollY > 8), { passive: true });

  let activeModal = null;
  let returnFocus = null;
  const hideTimers = new WeakMap();
  function focusableElements(container) {
    return [...container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )].filter(element => !element.hidden && !element.closest('[hidden]'));
  }
  function openModal(element, trigger, focusTarget) {
    if (activeModal && activeModal !== element) {
      closeModal(activeModal, false);
    }
    clearTimeout(hideTimers.get(element));
    returnFocus = trigger || document.activeElement;
    element.hidden = false;
    element.inert = false;
    element.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => element.classList.add('open'));
    activeModal = element;
    document.body.classList.add('overlay-open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => {
      const target = focusTarget?.() || focusableElements(element)[0];
      target?.focus();
    }, 30);
  }
  function closeModal(element, restoreFocus = true) {
    if (!element || element.hidden) return;
    element.classList.remove('open');
    element.inert = true;
    element.setAttribute('aria-hidden', 'true');
    const timer = setTimeout(() => {
      element.hidden = true;
    }, 450);
    hideTimers.set(element, timer);
    if (activeModal === element) {
      activeModal = null;
      document.body.classList.remove('overlay-open');
      document.body.style.overflow = '';
      if (restoreFocus) returnFocus?.focus();
      returnFocus = null;
    }
  }

  // mobile nav
  const mnav = $('#mobileNav');
  const openMenu = event => openModal(
    mnav,
    event.currentTarget,
    () => mnav.querySelector('[data-close-menu]'),
  );
  const closeMenu = () => closeModal(mnav);
  document.querySelector('[data-open-menu]')?.addEventListener('click', openMenu);
  document.querySelector('[data-close-menu]')?.addEventListener('click', closeMenu);

  // account button state
  const me = SCS.auth.me();
  if (me) $('#accountBtn')?.setAttribute('title', `Signed in as ${me.name}`);

  /* cart drawer */
  const drawer = $('#cartDrawer'), veil = $('#drawerVeil');
  const processingFor = line => (
    SCS.products.byId(line.productId)?.processingTime
    || line.processingTime
    || 'See the product page for processing time.'
  );
  function renderDrawer() {
    const lines = SCS.cart.lines();
    const body = $('#cartDrawerBody'), foot = $('#cartDrawerFoot');
    const badge = $('#cartCount');
    const n = SCS.cart.count();
    badge.hidden = n === 0; badge.textContent = n;
    if (!lines.length) {
      body.innerHTML = `<div class="empty-state"><div class="ico">${icon('bag')}</div><h3 class="h-3">Your cart is empty</h3><p class="lead" style="margin:10px 0 22px">Every great batch starts with the right tools.</p><a class="btn btn-primary" href="shop.html">Start crafting ${icon('arrow', 'arrow')}</a></div>`;
      foot.innerHTML = '';
      return;
    }
    body.innerHTML = lines.map(l => `
      <div class="cart-line">
        <a href="product.html?slug=${encodeURIComponent(l.slug || '')}"><img src="${l.image}" alt="${SCS.esc(l.title)}" loading="lazy"></a>
        <div>
          <div class="t">${SCS.esc(l.title)}</div>
          <div class="v">${SCS.esc(l.variant || '')} · ${SCS.money(l.price)}</div>
          <div class="line-processing">${SCS.esc(processingFor(l))}</div>
          <div class="qty-stepper" style="margin-top:8px;transform:scale(.85);transform-origin:left">
            <button type="button" data-dec="${l.lineId}" aria-label="Decrease quantity for ${SCS.esc(l.title)}">−</button>
            <input value="${l.qty}" readonly aria-label="Quantity for ${SCS.esc(l.title)}">
            <button type="button" data-inc="${l.lineId}" aria-label="Increase quantity for ${SCS.esc(l.title)}">+</button>
          </div>
        </div>
        <div class="line-total" style="text-align:right">
          <div class="price">${SCS.money(l.price * l.qty)}</div>
          <button type="button" class="rm" data-rm="${l.lineId}" aria-label="Remove ${SCS.esc(l.title)} from cart">Remove</button>
        </div>
      </div>`).join('');
    const t = SCS.cart.totals();
    const away = Math.max(0, SCS_CONFIG.FREE_SHIP_THRESHOLD - (t.sub - t.discount));
    foot.innerHTML = `
      ${away > 0 ? `<div class="free-ship-note">You're <b>${SCS.money(away)}</b> away from free US shipping</div><div class="free-ship-bar"><i style="width:${Math.min(100, (t.sub / SCS_CONFIG.FREE_SHIP_THRESHOLD) * 100)}%"></i></div>` : `<div class="free-ship-note" style="color:var(--olive);font-weight:800">Free US shipping unlocked</div>`}
      <div class="sum-row total" style="margin:12px 0"><span>Subtotal</span><span>${SCS.money(t.sub)}</span></div>
      <a class="btn btn-primary btn-block" href="checkout.html">Checkout ${icon('arrow', 'arrow')}</a>
      <a class="btn btn-ghost btn-block" href="cart.html">View cart</a>`;
  }
  function openDrawer(event) {
    renderDrawer();
    veil.hidden = false;
    veil.inert = false;
    requestAnimationFrame(() => veil.classList.add('open'));
    openModal(
      drawer,
      event?.currentTarget || document.activeElement,
      () => drawer.querySelector('[data-close-cart]'),
    );
  }
  function closeDrawer() {
    veil.classList.remove('open');
    veil.inert = true;
    setTimeout(() => {
      veil.hidden = true;
    }, 350);
    closeModal(drawer);
  }
  document.querySelectorAll('[data-open-cart]').forEach(b => b.addEventListener('click', openDrawer));
  document.querySelector('[data-close-cart]')?.addEventListener('click', closeDrawer);
  veil.addEventListener('click', closeDrawer);
  drawer.addEventListener('click', e => {
    const inc = e.target.closest('[data-inc]'), dec = e.target.closest('[data-dec]'), rm = e.target.closest('[data-rm]');
    if (inc) { const l = SCS.cart.lines().find(x => x.lineId === inc.dataset.inc); SCS.cart.update(inc.dataset.inc, l.qty + 1); }
    if (dec) { const l = SCS.cart.lines().find(x => x.lineId === dec.dataset.dec); SCS.cart.update(dec.dataset.dec, l.qty - 1); }
    if (rm) { SCS.cart.remove(rm.dataset.rm); SCS.toast('Removed from cart'); }
  });
  document.addEventListener('scs:cart', renderDrawer);
  renderDrawer();

  /* search */
  const so = $('#searchOverlay'), si = $('#searchInput'), sr = $('#searchResults');
  $('#searchTags').innerHTML = ['soap making kit', 'wire cutter', 'loaf mold', 'kraft box', 'labels', 'display stand'].map(t => `<button class="chip" data-tag="${t}">${t}</button>`).join('');
  function runSearch(q) {
    const hits = SCS.products.search(q);
    sr.innerHTML = !q.trim() ? '' : hits.length
      ? hits.map(p => `<a class="search-hit" href="product.html?slug=${p.slug}"><img src="${p.image}" alt="" loading="lazy"><span><span class="c">${SCS.catName(p.category)}</span><br><span class="t">${SCS.esc(p.title)}</span></span><span class="p">${SCS.money(p.price)}</span></a>`).join('')
      : `<p style="padding:24px 8px;color:var(--bark-soft)">No matches for “${SCS.esc(q)}”. Try “mold”, “cutter”, or “kit”.</p>`;
  }
  const openSearch = event => openModal(
    so,
    event.currentTarget,
    () => si,
  );
  const closeSearch = () => closeModal(so);
  document.querySelectorAll('[data-open-search]').forEach(b => b.addEventListener('click', openSearch));
  document.querySelector('[data-close-search]')?.addEventListener('click', closeSearch);
  so.addEventListener('click', e => { if (e.target === so) closeSearch(); });
  si.addEventListener('input', () => runSearch(si.value));
  si.addEventListener('keydown', e => { if (e.key === 'Enter' && si.value.trim()) { location.href = 'shop.html?q=' + encodeURIComponent(si.value.trim()); } });
  $('#searchTags').addEventListener('click', e => { const c = e.target.closest('[data-tag]'); if (c) { si.value = c.dataset.tag; runSearch(si.value); } });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (activeModal === so) closeSearch();
      else if (activeModal === drawer) closeDrawer();
      else if (activeModal === mnav) closeMenu();
      return;
    }
    if (e.key !== 'Tab' || !activeModal) return;
    const focusable = focusableElements(activeModal);
    if (!focusable.length) {
      e.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  /* newsletter */
  $('#newsletterForm')?.addEventListener('submit', e => { e.preventDefault(); e.target.reset(); SCS.toast('Welcome to the maker list — check your inbox!'); });

  /* cookie banner */
  const cb = $('#cookieBanner');
  if (!SCS.LS.read('cookie_consent', null)) {
    setTimeout(() => {
      cb.hidden = false;
      cb.setAttribute('aria-hidden', 'false');
      document.body.classList.add('cookie-visible');
      requestAnimationFrame(() => cb.classList.add('show'));
    }, 1800);
  }
  const setConsent = v => {
    SCS.LS.write('cookie_consent', { v, at: new Date().toISOString() });
    cb.classList.remove('show');
    cb.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('cookie-visible');
    cb.hidden = true;
    document.querySelector('.site-header .logo')?.focus();
    SCS.toast(v === 'all' ? 'Cookie preferences saved' : 'Essential cookies only — saved');
  };
  $('#cookieAccept')?.addEventListener('click', () => setConsent('all'));
  $('#cookieDecline')?.addEventListener('click', () => setConsent('essential'));

  /* reveal animations */
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  const observeReveals = () => document.querySelectorAll('.reveal,.reveal-l,.reveal-r,.reveal-scale,[data-stagger]').forEach(el => io.observe(el));
  observeReveals();
  window.SCS_OBSERVE = observeReveals;

  /* magnetic buttons (desktop only) */
  if (matchMedia('(pointer:fine)').matches) {
    document.addEventListener('mousemove', e => {
      const m = e.target.closest('.btn-magnetic');
      if (!m) return;
      const r = m.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      if (Math.hypot(dx, dy) < 90) m.style.transform = `translate(${dx * 0.18}px, ${dy * 0.24}px)`;
    });
    document.addEventListener('mouseout', e => { const m = e.target.closest('.btn-magnetic'); if (m) m.style.transform = ''; });
  }
})();
