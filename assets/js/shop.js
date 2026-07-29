/* SoapCraft Studio — shop listing (filter / sort / paginate, URL-driven) */
(function () {
  const $ = s => document.querySelector(s);
  const params = new URLSearchParams(location.search);
  const categories = SCS.categories.all();
  const state = {
    cat: params.get('cat') || '',
    q: params.get('q') || '',
    subs: new Set(),
    min: null, max: null, minRating: 0, inStock: false,
    sort: params.get('sort') || 'featured',
    page: 1, perPage: 12,
  };

  /* reuse card from home.js if absent */
  window.SCS_CARD = window.SCS_CARD || (p => `
    <article class="card product-card">
      <div class="thumb">
        ${p.badge ? `<span class="badge">${p.badge}</span>` : ''}
        <a href="product.html?slug=${p.slug}"><img src="${p.image}" alt="${SCS.esc(p.title)}" loading="lazy"></a>
        <div class="quick-add"><button class="btn btn-primary btn-block btn-sm" data-quick-add="${p.id}">Add to cart</button></div>
      </div>
      <div class="info">
        <span class="cat">${SCS.catName(p.category)}</span>
        <h3 class="title"><a href="product.html?slug=${p.slug}">${SCS.esc(p.title)}</a></h3>
        ${p.reviews > 0 ? SCS.stars(p.rating, p.reviews) : '<span class="cat">New to the catalog</span>'}
        <div class="price-row"><span class="price">${SCS.money(p.price)}</span>${p.compareAt ? `<span class="price compare">${SCS.money(p.compareAt)}</span>` : ''}</div>
      </div>
    </article>`);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-quick-add]');
    if (!b) return;
    const p = SCS.products.byId(b.dataset.quickAdd);
    const selected = SCS.products.resolveVariant(p);
    if (!selected?.available) return SCS.toast('This item is currently unavailable.', false);
    SCS.cart.add(p.id, selected.sourceId, 1);
    SCS.toast(`${p.title} added to cart`);
  });

  /* header copy */
  const cat = categories.find(c => c.id === state.cat);
  if (cat) { $('#shopTitle').textContent = cat.name; $('#shopBlurb').textContent = cat.blurb; $('#crumbCat').textContent = cat.name; document.title = cat.name + ' — SoapCraft Studio'; }
  if (state.q) { $('#shopTitle').textContent = `Results for “${state.q}”`; $('#crumbCat').textContent = 'Search'; }

  /* category chips */
  $('#catChips').innerHTML = [`<button class="chip ${!state.cat ? 'on' : ''}" data-cat="">All Supplies</button>`,
    ...categories.map(c => `<button class="chip ${state.cat === c.id ? 'on' : ''}" data-cat="${c.id}">${c.name}</button>`)].join('');
  $('#catChips').addEventListener('click', e => {
    const c = e.target.closest('[data-cat]'); if (!c) return;
    state.cat = c.dataset.cat; state.subs.clear(); state.page = 1;
    syncURL(); renderAll();
    const cc = categories.find(x => x.id === state.cat);
    $('#shopTitle').textContent = cc ? cc.name : 'Shop All Supplies';
    $('#shopBlurb').textContent = cc ? cc.blurb : 'Every tool on the workbench — kits, molds, cutters, packaging and business supplies.';
    $('#crumbCat').textContent = cc ? cc.name : 'Shop All';
    setDisclosure(categoryToggle, $('#catChips'), false);
  });

  const categoryToggle = $('#categoryToggle');
  const filterToggle = $('#filterToggle');
  const filters = $('#filters');

  function setDisclosure(button, target, open) {
    button.setAttribute('aria-expanded', String(open));
    target.classList.toggle('mobile-open', open);
  }

  categoryToggle.addEventListener('click', () => {
    setDisclosure(
      categoryToggle,
      $('#catChips'),
      categoryToggle.getAttribute('aria-expanded') !== 'true',
    );
  });

  filterToggle.addEventListener('click', () => {
    setDisclosure(
      filterToggle,
      filters,
      filterToggle.getAttribute('aria-expanded') !== 'true',
    );
  });

  function isEditorialLanding() {
    return !state.cat
      && !state.q
      && state.subs.size === 0
      && state.min == null
      && state.max == null
      && state.minRating === 0
      && !state.inStock
      && state.sort === 'featured'
      && state.page === 1;
  }

  function renderEditorialFeature() {
    const mount = $('#editorialFeature');
    if (!isEditorialLanding()) {
      mount.hidden = true;
      mount.innerHTML = '';
      return;
    }
    const product = SCS.products.all().find(item =>
      item.stock > 0 && item.image && item.category === 'kits'
    );
    if (!product) {
      mount.hidden = true;
      mount.innerHTML = '';
      return;
    }
    mount.hidden = false;
    mount.innerHTML = `
      <a class="editorial-product-media" href="product.html?slug=${product.slug}">
        <img src="${product.image}" alt="${SCS.esc(product.title)}">
      </a>
      <div class="editorial-product-copy">
        <span class="eyebrow">Selected for the workbench</span>
        <h2 class="h-3"><a href="product.html?slug=${product.slug}">${SCS.esc(product.title)}</a></h2>
        <p>One complete setup to anchor a small-batch workspace.</p>
        <div class="price-row"><span class="price">${SCS.money(product.price)}</span></div>
        <a class="btn btn-primary btn-sm" href="product.html?slug=${product.slug}">View product</a>
      </div>`;
  }

  /* filters panel */
  function renderFilters() {
    const activeCategory = categories.find(item => item.id === state.cat);
    const subs = activeCategory
      ? activeCategory.subs
      : [...new Set(SCS.products.all().map(product => product.sub))];
    $('#filters').innerHTML = `
      <h4>Category</h4>
      ${subs.map(s => `<label class="opt"><input type="checkbox" data-sub="${SCS.esc(s)}" ${state.subs.has(s) ? 'checked' : ''}> ${s}</label>`).join('')}
      <h4>Price</h4>
      ${[[null, null, 'Any price'], [0, 25, 'Under $25'], [25, 75, '$25 – $75'], [75, 150, '$75 – $150'], [150, null, '$150 & up']].map(([a, b, t], i) =>
        `<label class="opt"><input type="radio" name="pr" data-min="${a ?? ''}" data-max="${b ?? ''}" ${i === 0 && state.min == null ? 'checked' : ''}> ${t}</label>`).join('')}
      <h4>Rating</h4>
      ${[0, 4, 4.5].map(r => `<label class="opt"><input type="radio" name="rt" data-rating="${r}" ${state.minRating === r ? 'checked' : ''}> ${r === 0 ? 'Any rating' : r + ' & up'}</label>`).join('')}
      <h4>Availability</h4>
      <label class="opt"><input type="checkbox" data-stock ${state.inStock ? 'checked' : ''}> In stock only</label>`;
  }
  $('#filters').addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.sub) { t.checked ? state.subs.add(t.dataset.sub) : state.subs.delete(t.dataset.sub); }
    if (t.name === 'pr') { state.min = t.dataset.min === '' ? null : +t.dataset.min; state.max = t.dataset.max === '' ? null : +t.dataset.max; }
    if (t.name === 'rt') state.minRating = +t.dataset.rating;
    if (t.hasAttribute('data-stock')) state.inStock = t.checked;
    state.page = 1; renderGrid();
  });

  $('#sortSel').value = state.sort;
  $('#sortSel').addEventListener('change', e => { state.sort = e.target.value; state.page = 1; renderGrid(); });

  function syncURL() {
    const p = new URLSearchParams();
    if (state.cat) p.set('cat', state.cat);
    if (state.sort !== 'featured') p.set('sort', state.sort);
    history.replaceState(null, '', 'shop.html' + (p.toString() ? '?' + p : ''));
  }

  function renderGrid() {
    const r = SCS.products.query({
      cat: state.cat || undefined, sub: [...state.subs].length ? [...state.subs] : undefined,
      min: state.min, max: state.max, minRating: state.minRating, inStock: state.inStock,
      sort: state.sort, page: state.page, perPage: state.perPage, q: state.q || undefined,
    });
    $('#resultCount').textContent = `${r.total} product${r.total === 1 ? '' : 's'}`;
    $('#grid').innerHTML = r.items.length ? r.items.map(SCS_CARD).join('') :
      `<div class="empty-state" style="grid-column:1/-1"><div class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg></div><h3 class="h-3">Nothing matches those filters</h3><p class="lead" style="margin:8px auto 20px">Loosen a filter or two — the workbench is deep.</p><button class="btn btn-outline" id="clearF">Clear all filters</button></div>`;
    $('#clearF')?.addEventListener('click', () => { state.subs.clear(); state.min = state.max = null; state.minRating = 0; state.inStock = false; state.page = 1; renderFilters(); renderGrid(); });
    const pg = $('#pagination');
    pg.innerHTML = r.pages > 1 ? Array.from({ length: r.pages }, (_, i) =>
      `<button class="${i + 1 === r.page ? 'on' : ''}" data-pg="${i + 1}">${i + 1}</button>`).join('') : '';
    pg.querySelectorAll('[data-pg]').forEach(b => b.addEventListener('click', () => { state.page = +b.dataset.pg; renderGrid(); scrollTo({ top: 300, behavior: 'smooth' }); }));
    renderEditorialFeature();
    window.SCS_OBSERVE && window.SCS_OBSERVE();
  }

  function renderAll() { renderFilters(); renderGrid(); }
  renderAll();
})();
