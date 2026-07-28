/* SoapCraft Studio — homepage renderer */
(function () {
  const $ = s => document.querySelector(s);

  /* product card (shared shape with shop) */
  window.SCS_CARD = p => `
    <article class="card product-card">
      <div class="thumb">
        ${p.badge ? `<span class="badge ${p.compareAt ? 'sale' : ''}">${p.compareAt ? 'Save ' + Math.round((1 - p.price / p.compareAt) * 100) + '%' : p.badge}</span>` : p.compareAt ? `<span class="badge sale">Save ${Math.round((1 - p.price / p.compareAt) * 100)}%</span>` : ''}
        <a href="product.html?slug=${p.slug}" aria-label="${SCS.esc(p.title)}"><img src="${p.image}" alt="${SCS.esc(p.title)}" loading="lazy"></a>
        <div class="quick-add"><button class="btn btn-primary btn-block btn-sm" data-quick-add="${p.id}">Add to cart</button></div>
      </div>
      <div class="info">
        <span class="cat">${SCS.catName(p.category)}</span>
        <h3 class="title"><a href="product.html?slug=${p.slug}">${SCS.esc(p.title)}</a></h3>
        ${p.reviews > 0 ? SCS.stars(p.rating, p.reviews) : '<span class="cat">New to the catalog</span>'}
        <div class="price-row">
          <span class="price">${SCS.money(p.price)}</span>
          ${p.compareAt ? `<span class="price compare">${SCS.money(p.compareAt)}</span>` : ''}
        </div>
      </div>
    </article>`;

  /* quick add (global delegation) */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-quick-add]');
    if (!b) return;
    const p = SCS.products.byId(b.dataset.quickAdd);
    if (!p) return;
    const selected = SCS.products.resolveVariant(p);
    if (!selected?.available) return SCS.toast('This item is currently unavailable.', false);
    SCS.cart.add(p.id, selected.sourceId, 1);
    SCS.toast(`${p.title} added to cart`);
  });

  /* categories — the four doors */
  const doors = ['kits', 'molds', 'cutting', 'business'];
  $('#catGrid').innerHTML = doors.map(id => {
    const c = SCS_CATEGORIES.find(x => x.id === id);
    const representative = SCS.products.byCategory(c.id).find(product => product.image);
    return `
      <a class="cat-card" href="shop.html?cat=${c.id}">
        <img src="${representative?.image || c.image}" alt="${SCS.esc(c.name)}" loading="lazy">
        <span class="count-pill">${c.count} products</span>
        <div class="veil"></div>
        <div class="cap">
          <h3>${c.id === 'kits' ? 'Starter Kits' : c.id === 'molds' ? 'Soap Molds' : c.id === 'cutting' ? 'Cutting Tools' : 'Business Supplies'}</h3>
          <span>Shop now <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="width:15px;height:15px"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
        </div>
      </a>`;
  }).join('');

  /* representative best sellers */
  const rail = $('#bestSellers');
  const featuredCategories = ['kits', 'molds', 'cutting', 'packaging'];
  const picks = featuredCategories.map(category => {
    const candidates = SCS.products.byCategory(category).filter(product => product.stock > 0 && product.image);
    return [...candidates].sort((a, b) =>
      Number(Boolean(b.badge)) - Number(Boolean(a.badge))
      || Number(Boolean(b.compareAt)) - Number(Boolean(a.compareAt))
      || b.reviews - a.reviews
      || b.rating - a.rating
    )[0];
  }).filter(Boolean);
  rail.innerHTML = picks.map(SCS_CARD).join('');

  /* process steps */
  const STEPS = [
    ['design', 'Design', 'Sketch your bar, pick a mold'],
    ['mix', 'Mix', 'Blend oils & lye to trace'],
    ['pour', 'Pour', 'Into silicone, tap & settle'],
    ['cut', 'Cut', 'Clean wires, perfect bars'],
    ['package', 'Package', 'Boxes, labels & brand'],
    ['sell', 'Sell', 'Etsy, markets, wholesale'],
  ];
  const stepIcons = {
    design: '<path d="M4 20c1-4 2-5 5-6L19 4c.8-.8 2.2.6 1.4 1.4L10 15c-1 3-2 4-6 5z"/><path d="m13.5 6.5 4 4"/>',
    mix: '<path d="M5 8h14l-1.5 11a2.5 2.5 0 0 1-2.5 2h-6A2.5 2.5 0 0 1 6.5 19z"/><path d="M8 8c0-3 1.5-5 4-5s4 2 4 5"/>',
    pour: '<path d="M6 4h9v7a4.5 4.5 0 0 1-9 0z"/><path d="M15 5h2.5a2.5 2.5 0 0 1 0 5H15"/><path d="M9 16h3v4"/>',
    cut: '<circle cx="6.5" cy="6.5" r="2.5"/><circle cx="6.5" cy="17.5" r="2.5"/><path d="M8.8 8 20 19M8.8 16 20 5"/>',
    package: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    sell: '<path d="M4 9 6 4h12l2 5"/><path d="M4 9h16v10a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z"/><path d="M9 13h6"/>',
  };
  $('#processSteps').innerHTML = STEPS.map(([k, t, d], i) => `
    <div class="p-step" data-step="${i}">
      <div class="orb"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${stepIcons[k]}</svg></div>
      <h4>${i + 1}. ${t}</h4><p>${d}</p>
    </div>`).join('');

  const fill = $('#processFill'), steps = document.querySelectorAll('.p-step'), sec = $('#processSection');
  function driveProcess() {
    const r = sec.getBoundingClientRect();
    const prog = Math.min(1, Math.max(0, (innerHeight * 0.75 - r.top) / (r.height + innerHeight * 0.25)));
    fill.style.width = prog * 100 + '%';
    steps.forEach((s, i) => s.classList.toggle('lit', prog * STEPS.length >= i + 0.5));
  }
  addEventListener('scroll', driveProcess, { passive: true });
  driveProcess();

  /* maker stories with relevant real catalog photography */
  const makerProductTargets = [
    { category: 'cutting', match: /wire|cutter/i },
    { category: 'kits', match: /starter|kit/i },
    { category: 'molds', match: /square basic silicone mold/i },
    { category: 'packaging', match: /box|packag/i },
  ];
  const makerStories = makerProductTargets.map((target, index) => {
    const candidates = SCS.products.byCategory(target.category).filter(product => product.stock > 0 && product.image);
    const product = candidates.find(item => target.match.test(item.title)) || candidates[0];
    return product ? { ...SCS_MAKERS[index], product } : null;
  }).filter(Boolean);
  $('#makerGrid').innerHTML = makerStories.map(story => `
    <article class="maker-card">
      <div class="maker-media">
        <img src="${story.product.image}" alt="Soap making supply featured in ${SCS.esc(story.name)}'s story" loading="lazy">
      </div>
      <div class="quote">
        <p>“${SCS.esc(story.quote)}”</p>
        <div class="maker-byline">
          <b>${SCS.esc(story.name)} · ${SCS.esc(story.shop)}</b>
          <span>${SCS.esc(story.place)}</span>
        </div>
      </div>
    </article>`).join('');

  /* counters */
  const counters = document.querySelectorAll('[data-count]');
  const cio = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    cio.unobserve(en.target);
    const end = +en.target.dataset.count, t0 = performance.now();
    (function tick(t) {
      const k = Math.min(1, (t - t0) / 1400);
      en.target.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }), { threshold: 0.4 });
  counters.forEach(c => cio.observe(c));

  window.SCS_OBSERVE();
})();
