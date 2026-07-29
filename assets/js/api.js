/* ============================================================
   SoapCraft Studio — API Client + Mock Adapter
   ------------------------------------------------------------
   All data flows through this single layer.
   • Today: mock adapter persists to localStorage (no backend).
   • When the real backend ships: set SCS_CONFIG.BASE_URL and
     every method below switches to fetch() against the REST API.
     Page code never changes.
   ------------------------------------------------------------
   REST contract (ready for backend):
     POST   /auth/register   {name,email,password}   -> {user,token}
     POST   /auth/login      {email,password}        -> {user,token}
     GET    /auth/me         (Bearer)                -> {user}
     GET    /products?cat=&q=&sort=&page=            -> {items,total}
     GET    /products/:slug                          -> {product}
     GET    /cart            (session)               -> {lines,totals}
     POST   /cart/add        {productId,variantId,qty}
     PATCH  /cart/:lineId    {qty}
     DELETE /cart/:lineId
     POST   /orders          {address,shipping,payment} -> {order}
     GET    /orders          (Bearer)                -> {orders}
   ============================================================ */
window.SCS_CONFIG = {
  BASE_URL: null, // e.g. 'https://api.soapcraftstudio.com/v1'
  FREE_SHIP_THRESHOLD: 75,
  SHIPPING_FLAT: 6.95,
  TAX_RATE: 0.029, // Colorado state sales tax (placeholder estimate)
  PROMOS: { MAKER10: 0.10, FIRSTBATCH: 0.15, STUDIO5: 0.05 },
};

window.SCS = (function () {
  const LS = {
    read(k, fb) { try { const v = localStorage.getItem('scs_' + k); return v ? JSON.parse(v) : fb; } catch { return fb; } },
    write(k, v) { localStorage.setItem('scs_' + k, JSON.stringify(v)); },
    del(k) { localStorage.removeItem('scs_' + k); },
  };

  /* ---------- low-level request (switches mock/http) ---------- */
  async function request(path, { method = 'GET', body, auth } = {}) {
    if (!SCS_CONFIG.BASE_URL) return mockRequest(path, { method, body, auth });
    const res = await fetch(SCS_CONFIG.BASE_URL + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(auth && LS.read('token') ? { Authorization: 'Bearer ' + LS.read('token') } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message || 'Request failed');
    return res.json();
  }

  /* ---------- mock adapter ---------- */
  function mockRequest(path, { method, body }) {
    const [route, param] = path.replace(/^\//, '').split('/');
    switch (`${method} ${route}`) {
      case 'POST auth': {
        if (param === 'register') {
          const users = LS.read('users', []);
          if (users.some(u => u.email === body.email.toLowerCase())) throw new Error('An account with this email already exists.');
          const user = { id: 'u_' + Date.now(), name: body.name, email: body.email.toLowerCase(), pass: btoa(body.password), created: new Date().toISOString(), addresses: [] };
          users.push(user); LS.write('users', users);
          const token = 'tok_' + Math.random().toString(36).slice(2);
          LS.write('token', token); LS.write('session', user.id);
          return { user: pubUser(user), token };
        }
        if (param === 'login') {
          const users = LS.read('users', []);
          const user = users.find(u => u.email === body.email.toLowerCase());
          if (!user || user.pass !== btoa(body.password)) throw new Error('Incorrect email or password.');
          const token = 'tok_' + Math.random().toString(36).slice(2);
          LS.write('token', token); LS.write('session', user.id);
          return { user: pubUser(user), token };
        }
        if (param === 'logout') { LS.del('token'); LS.del('session'); return { ok: true }; }
        break;
      }
      case 'GET auth': {
        if (param === 'me') { const u = currentUserRaw(); if (!u) throw new Error('Not signed in'); return { user: pubUser(u) }; }
        break;
      }
      case 'POST orders': {
        const order = {
          id: 'SCS-' + String(Date.now()).slice(-8),
          created: new Date().toISOString(),
          status: 'Processing',
          email: body.email, address: body.address, shipping: body.shipping, payment: body.payment,
          lines: LS.read('cart', []), totals: body.totals, promo: body.promo || null,
        };
        const orders = LS.read('orders', []); orders.unshift(order); LS.write('orders', orders);
        LS.write('cart', []); LS.write('promo', null);
        return { order };
      }
      case 'GET orders': {
        const u = currentUserRaw();
        const all = LS.read('orders', []);
        return { orders: u ? all.filter(o => o.email === u.email) : all };
      }
      case 'PATCH user': {
        const u = currentUserRaw(); if (!u) throw new Error('Not signed in');
        const users = LS.read('users', []);
        const i = users.findIndex(x => x.id === u.id);
        users[i] = { ...users[i], ...body };
        LS.write('users', users);
        return { user: pubUser(users[i]) };
      }
    }
    throw new Error('Mock route not implemented: ' + method + ' ' + path);
  }
  function currentUserRaw() {
    const id = LS.read('session', null);
    if (!id) return null;
    return LS.read('users', []).find(u => u.id === id) || null;
  }
  function pubUser(u) { const { pass, ...rest } = u; return rest; }

  /* ---------- products (static catalog) ---------- */
  const catalog = () => (window.SCS_PRODUCTS || []);
  const categoryCatalog = () => (window.SCS_CATEGORIES || []);
  const articleCatalog = () => (window.SCS_ARTICLES || []);
  function resolveVariant(product, choice) {
    if (!product) return null;
    const items = product.variantItems || [];
    if (!items.length) {
      const label = typeof choice === 'string' && choice
        ? choice
        : product.variants?.options?.[0] || 'Standard';
      return {
        sourceId: label,
        title: label,
        options: { [product.variants?.name || 'Option']: label },
        sku: product.sku,
        price: product.price,
        compareAt: product.compareAt || null,
        available: product.stock > 0,
      };
    }
    const key = typeof choice === 'object'
      ? choice?.sourceId || choice?.sku
      : choice;
    const match = key == null ? null : items.find(item =>
      String(item.sourceId) === String(key)
      || item.sku === key
      || item.title === key
      || Object.values(item.options || {}).includes(key)
    );
    return match || items.find(item => item.available) || items[0];
  }
  const variantLabel = variant => {
    const values = Object.values(variant?.options || {});
    return values.length ? values.join(' / ') : variant?.title || 'Standard';
  };

  const products = {
    all: () => catalog(),
    bySlug: slug => catalog().find(p => p.slug === slug),
    byId: id => catalog().find(p => p.id === +id),
    resolveVariant,
    byCategory: cat => catalog().filter(p => p.category === cat),
    bestSellers: (n = 5) => {
      const bs = catalog().filter(p => p.badge === 'Best Seller');
      const byCat = {};
      bs.forEach(p => (byCat[p.category] = byCat[p.category] || []).push(p));
      const out = [], cats = Object.keys(byCat);
      let i = 0;
      while (out.length < n && cats.some(c => byCat[c].length)) {
        const c = cats[i % cats.length];
        if (byCat[c].length) out.push(byCat[c].shift());
        i++;
      }
      return out.length ? out : catalog().filter(p => p.compareAt).slice(0, n);
    },
    search(q) {
      q = q.trim().toLowerCase();
      if (!q) return [];
      return catalog().filter(p =>
        p.title.toLowerCase().includes(q) || p.category.includes(q) || p.sub.toLowerCase().includes(q) || p.seo.includes(q)
      ).slice(0, 24);
    },
    query({ cat, sub, min, max, minRating, inStock, sort, page = 1, perPage = 12, q } = {}) {
      let items = catalog();
      if (q) { const s = q.toLowerCase(); items = items.filter(p => p.title.toLowerCase().includes(s) || p.sub.toLowerCase().includes(s)); }
      if (cat) items = items.filter(p => p.category === cat);
      if (sub && sub.length) items = items.filter(p => sub.includes(p.sub));
      if (min != null) items = items.filter(p => p.price >= min);
      if (max != null) items = items.filter(p => p.price <= max);
      if (minRating) items = items.filter(p => p.rating >= minRating);
      if (inStock) items = items.filter(p => p.stock > 0);
      const sorters = {
        featured: (a, b) => (b.badge === 'Best Seller') - (a.badge === 'Best Seller') || b.reviews - a.reviews,
        'price-asc': (a, b) => a.price - b.price,
        'price-desc': (a, b) => b.price - a.price,
        rating: (a, b) => b.rating - a.rating,
        newest: (a, b) => b.id - a.id,
      };
      items = [...items].sort(sorters[sort] || sorters.featured);
      const total = items.length;
      const pages = Math.max(1, Math.ceil(total / perPage));
      page = Math.min(page, pages);
      return { items: items.slice((page - 1) * perPage, page * perPage), total, pages, page };
    },
  };

  const categories = {
    all: () => categoryCatalog().map(category => {
      const matches = catalog().filter(product => product.category === category.id);
      return {
        ...category,
        count: matches.length,
        subs: [...new Set(matches.map(product => product.sub).filter(Boolean))],
      };
    }),
    byId: id => categories.all().find(category => category.id === id),
  };
  const catName = id => categories.byId(id)?.name || id;

  const articles = {
    all: () => articleCatalog(),
    bySlug: slug => articleCatalog().find(article => article.slug === slug),
  };

  /* ---------- cart (localStorage; mirrors POST /cart contract) ---------- */
  const cart = {
    lines: () => LS.read('cart', []),
    count: () => LS.read('cart', []).reduce((s, l) => s + l.qty, 0),
    add(productId, variant, qty = 1) {
      const p = products.byId(productId); if (!p) return;
      const resolved = resolveVariant(p, variant); if (!resolved || !resolved.available) return;
      const label = variantLabel(resolved);
      const lines = LS.read('cart', []);
      const key = l => l.productId === p.id && String(l.variantId || l.variant) === String(resolved.sourceId);
      const found = lines.find(key);
      if (found) found.qty = Math.min(99, found.qty + qty);
      else lines.push({
        lineId: 'l_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        productId: p.id,
        slug: p.slug,
        title: p.title,
        image: p.image,
        price: Number(resolved.price),
        variant: label,
        variantId: resolved.sourceId,
        variantSku: resolved.sku,
        variantOptions: { ...(resolved.options || {}) },
        processingTime: p.processingTime,
        qty,
        category: p.category,
      });
      LS.write('cart', lines);
      document.dispatchEvent(new CustomEvent('scs:cart'));
      return lines;
    },
    update(lineId, qty) {
      let lines = LS.read('cart', []);
      if (qty <= 0) lines = lines.filter(l => l.lineId !== lineId);
      else lines = lines.map(l => l.lineId === lineId ? { ...l, qty: Math.min(99, qty) } : l);
      LS.write('cart', lines);
      document.dispatchEvent(new CustomEvent('scs:cart'));
    },
    remove(lineId) { LS.write('cart', LS.read('cart', []).filter(l => l.lineId !== lineId)); document.dispatchEvent(new CustomEvent('scs:cart')); },
    clear() { LS.write('cart', []); LS.write('promo', null); document.dispatchEvent(new CustomEvent('scs:cart')); },
    promo() { return LS.read('promo', null); },
    applyPromo(code) {
      code = (code || '').trim().toUpperCase();
      if (!SCS_CONFIG.PROMOS[code]) throw new Error('This code is not valid.');
      LS.write('promo', { code, rate: SCS_CONFIG.PROMOS[code] });
      return SCS_CONFIG.PROMOS[code];
    },
    clearPromo() { LS.write('promo', null); },
    totals({ state = '' } = {}) {
      const sub = LS.read('cart', []).reduce((s, l) => s + l.price * l.qty, 0);
      const promo = LS.read('promo', null);
      const discount = promo ? sub * promo.rate : 0;
      const shipping = sub - discount >= SCS_CONFIG.FREE_SHIP_THRESHOLD || sub === 0 ? 0 : SCS_CONFIG.SHIPPING_FLAT;
      const tax = state === 'CO'
        ? Math.round((sub - discount) * SCS_CONFIG.TAX_RATE * 100) / 100
        : 0;
      return {
        sub,
        discount,
        shipping,
        tax,
        taxPending: !state,
        taxEstimateAvailable: state === 'CO',
        taxJurisdiction: state || null,
        total: sub - discount + shipping + tax,
        promo,
      };
    },
  };

  /* ---------- auth facade ---------- */
  const auth = {
    register: (name, email, password) => request('/auth/register', { method: 'POST', body: { name, email, password } }),
    login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
    logout: () => request('/auth/logout', { method: 'POST' }),
    me: () => { const u = currentUserRaw(); return u ? pubUser(u) : null; },
    update: patch => request('/user', { method: 'PATCH', body: patch, auth: true }),
  };

  /* ---------- orders ---------- */
  const orders = {
    create: payload => request('/orders', { method: 'POST', body: payload }),
    list: () => request('/orders'),
  };

  /* ---------- utils ---------- */
  const money = n => '$' + Number(n).toFixed(2);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function toast(msg, ok = true) {
    let zone = document.querySelector('.toast-zone');
    if (!zone) { zone = document.createElement('div'); zone.className = 'toast-zone'; document.body.appendChild(zone); }
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${ok ? '<path d="M20 6 9 17l-5-5"/>' : '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>'}</svg>${esc(msg)}`;
    zone.appendChild(t);
    setTimeout(() => { t.style.transition = 'all .4s'; t.style.opacity = '0'; t.style.transform = 'translateY(12px)'; setTimeout(() => t.remove(), 400); }, 2600);
  }
  const stars = (rating, count) => {
    let s = '';
    for (let i = 1; i <= 5; i++) s += `<svg viewBox="0 0 24 24" class="${i <= Math.round(rating) ? '' : 'dim'}"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z"/></svg>`;
    return `<span class="stars" aria-label="${rating} out of 5 stars">${s}${count != null ? `<span class="count">${rating} (${count})</span>` : ''}</span>`;
  };

  return {
    request,
    products,
    categories,
    articles,
    cart,
    auth,
    orders,
    money,
    esc,
    toast,
    stars,
    catName,
    LS,
  };
})();
