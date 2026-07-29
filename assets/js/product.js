/* SoapCraft Studio — source-backed product detail */
(function () {
  const $ = s => document.querySelector(s);
  const slug = new URLSearchParams(location.search).get('slug');
  const p = SCS.products.bySlug(slug);
  const rating = x => x.reviews > 0 ? SCS.stars(x.rating, x.reviews) : '<span class="cat">New to the catalog</span>';

  window.SCS_CARD = window.SCS_CARD || (x => `
    <article class="card product-card">
      <div class="thumb">
        ${x.badge ? `<span class="badge">${x.badge}</span>` : ''}
        <a href="product.html?slug=${x.slug}"><img src="${x.image}" alt="${SCS.esc(x.title)}" loading="lazy"></a>
        <div class="quick-add"><button class="btn btn-primary btn-block btn-sm" data-quick-add="${x.id}">Add to cart</button></div>
      </div>
      <div class="info">
        <span class="cat">${SCS.catName(x.category)}</span>
        <h3 class="title"><a href="product.html?slug=${x.slug}">${SCS.esc(x.title)}</a></h3>
        ${rating(x)}
        <div class="price-row"><span class="price">${SCS.money(x.price)}</span>${x.compareAt ? `<span class="price compare">${SCS.money(x.compareAt)}</span>` : ''}</div>
      </div>
    </article>`);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-quick-add]');
    if (!b) return;
    const x = SCS.products.byId(b.dataset.quickAdd);
    const selected = SCS.products.resolveVariant(x);
    if (!selected?.available) return SCS.toast('This item is currently unavailable.', false);
    SCS.cart.add(x.id, selected.sourceId, 1);
    SCS.toast(`${x.title} added to cart`);
  });

  if (!p) {
    $('#pdLayout').innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg></div><h2 class="h-2">Product not found</h2><p class="lead" style="margin:10px auto 24px">It may have sold out or moved. The workbench is full of alternatives.</p><a class="btn btn-primary" href="shop.html">Back to shop</a></div>`;
    return;
  }

  document.title = `${p.title} — SoapCraft Studio`;
  $('#crumbs').innerHTML = `<a href="index.html">Home</a><span>/</span><a href="shop.html">Shop</a><span>/</span><a href="shop.html?cat=${p.category}">${SCS.catName(p.category)}</a><span>/</span><span>${SCS.esc(p.title)}</span>`;

  const gallery = p.gallery?.length ? p.gallery : [p.image];
  const hasMultipleImages = gallery.length > 1;
  let galleryIndex = 0;
  const groups = p.variantGroups?.length ? p.variantGroups : [{ name: p.variants.name, options: p.variants.options }];
  let selectedVariant = SCS.products.resolveVariant(p);
  const selectedOptions = { ...(selectedVariant?.options || {}) };

  const optionMarkup = groups.map((group, groupIndex) => `
    <div class="variant-group">
      <div class="lbl">${SCS.esc(group.name)}: <span data-option-name="${groupIndex}" style="color:var(--olive)">${SCS.esc(selectedOptions[group.name] || group.options[0])}</span></div>
      <div class="variant-pills">${group.options.map(value => `<button class="${selectedOptions[group.name] === value ? 'on' : ''}" data-group="${groupIndex}" data-value="${SCS.esc(value)}">${SCS.esc(value)}</button>`).join('')}</div>
    </div>`).join('');

  $('#pdLayout').innerHTML = `
    <div class="pd-gallery reveal-l in">
      <div class="gallery-main"><img id="gMain" src="${gallery[0]}" alt="${SCS.esc(p.title)}"></div>
      ${hasMultipleImages ? `
        <div class="gallery-mobile-nav" aria-label="Product gallery">
          <button type="button" data-gallery-prev>Previous</button>
          <span id="galleryCount" aria-live="polite">1 / ${gallery.length}</span>
          <button type="button" data-gallery-next>Next</button>
        </div>
        <div class="gallery-thumbs">${gallery.map((image, index) => `<button class="${index === 0 ? 'on' : ''}" data-g="${index}" aria-label="View image ${index + 1}"><img src="${image}" alt="" loading="lazy"></button>`).join('')}</div>
      ` : ''}
    </div>
    <div class="pd-info pd-purchase reveal-r in">
      <span class="cat">${SCS.catName(p.category)} · ${SCS.esc(p.sub)}</span>
      <h1>${SCS.esc(p.title)}</h1>
      ${rating(p)}
      <div class="pd-price" id="priceBox"></div>
      <div id="variantGroups">${optionMarkup}</div>
      <div class="qty-row">
        <div class="qty-stepper">
          <button id="qDec" aria-label="Decrease quantity">−</button>
          <input id="qInput" value="1" inputmode="numeric" aria-label="Quantity">
          <button id="qInc" aria-label="Increase quantity">+</button>
        </div>
        <button class="btn btn-primary btn-lg btn-magnetic" id="addBtn" style="flex:1;min-width:220px">
          <span id="addLabel">Add to Cart</span> <svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 7h12l1.5 13.5a1 1 0 0 1-1 1.1H5.5a1 1 0 0 1-1-1.1z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg>
        </button>
      </div>
      <span class="stock-note" id="stockNote"><span class="dot"></span><span id="stockText"></span></span>
      <p class="processing-note"><strong>Processing:</strong> ${SCS.esc(p.processingTime || 'See product details for processing time.')}</p>
      <div class="pd-perks">
        <div class="perk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 7h11v8H3zM14 10h4l3 3v2h-7z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>Free US shipping over $75</div>
        <div class="perk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 3 4.5 6v5c0 4.6 3.2 8.4 7.5 10 4.3-1.6 7.5-5.4 7.5-10V6z"/><path d="m9 12 2 2 4-4"/></svg>7-day easy returns</div>
        <div class="perk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>Detailed product specifications</div>
        <div class="perk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M8 12h8M12 8v8"/></svg>Real product photography</div>
      </div>
    </div>
    <div class="mobile-buy-bar" aria-label="Quick purchase">
      <div class="mobile-buy-copy">
        <span class="mobile-buy-label">Current price</span>
        <strong class="mobile-buy-price" id="mobilePrice">${SCS.money(selectedVariant?.price ?? p.price)}</strong>
      </div>
      <button class="btn btn-primary" id="mobileAddBtn" type="button">Add to Cart</button>
    </div>
    <div class="pd-detail-panel">
      <div class="tabs" id="tabs">
        <button class="on" data-tab="d">Details</button>
        <button data-tab="s">Specifications</button>
        <button data-tab="r">Reviews (${p.reviews || 0})</button>
      </div>
      <div id="tabBody"></div>
    </div>`;

  function showGalleryImage(index) {
    galleryIndex = (index + gallery.length) % gallery.length;
    $('#gMain').src = gallery[galleryIndex];
    document.querySelectorAll('[data-g]').forEach(item => {
      item.classList.toggle('on', +item.dataset.g === galleryIndex);
    });
    const count = $('#galleryCount');
    if (count) count.textContent = `${galleryIndex + 1} / ${gallery.length}`;
  }

  document.querySelectorAll('[data-g]').forEach(button => {
    button.addEventListener('click', () => showGalleryImage(+button.dataset.g));
  });
  document.querySelector('[data-gallery-prev]')?.addEventListener(
    'click',
    () => showGalleryImage(galleryIndex - 1),
  );
  document.querySelector('[data-gallery-next]')?.addEventListener(
    'click',
    () => showGalleryImage(galleryIndex + 1),
  );

  function variantForOptions() {
    return (p.variantItems || []).find(item =>
      groups.every(group => item.options?.[group.name] === selectedOptions[group.name])
    ) || SCS.products.resolveVariant(p);
  }

  function renderVariant() {
    const variant = selectedVariant;
    const price = Number(variant?.price ?? p.price);
    const compareAt = Number(variant?.compareAt || 0);
    $('#priceBox').innerHTML = `
      <span class="now">${SCS.money(price)}</span>
      ${compareAt > price ? `<span class="price compare" style="font-size:1.1rem">${SCS.money(compareAt)}</span><span class="price save">Save ${Math.round((1 - price / compareAt) * 100)}%</span>` : ''}`;
    const available = Boolean(variant?.available);
    $('#addBtn').disabled = !available;
    $('#addLabel').textContent = available ? 'Add to Cart' : 'Out of Stock';
    $('#mobileAddBtn').disabled = !available;
    $('#mobileAddBtn').textContent = available ? 'Add to Cart' : 'Out of Stock';
    $('#mobilePrice').textContent = SCS.money(price);
    $('#stockNote').classList.toggle('out', !available);
    $('#stockText').textContent = available ? 'In stock' : 'This variant is out of stock';
    const skuCell = $('#activeSku');
    if (skuCell) skuCell.textContent = variant?.sku || p.sku;
  }

  $('#variantGroups').addEventListener('click', event => {
    const button = event.target.closest('[data-group]');
    if (!button) return;
    const groupIndex = +button.dataset.group;
    const group = groups[groupIndex];
    selectedOptions[group.name] = button.dataset.value;
    button.parentElement.querySelectorAll('button').forEach(item => item.classList.remove('on'));
    button.classList.add('on');
    document.querySelector(`[data-option-name="${groupIndex}"]`).textContent = button.dataset.value;
    selectedVariant = variantForOptions();
    renderVariant();
  });

  const quantity = $('#qInput');
  const setQuantity = value => quantity.value = Math.max(1, Math.min(99, value || 1));
  $('#qDec').onclick = () => setQuantity(+quantity.value - 1);
  $('#qInc').onclick = () => setQuantity(+quantity.value + 1);
  quantity.addEventListener('change', () => setQuantity(parseInt(quantity.value, 10)));
  const addSelectedToCart = () => {
    if (!selectedVariant?.available) return;
    SCS.cart.add(p.id, selectedVariant.sourceId, +quantity.value);
    SCS.toast(`${p.title} (${Object.values(selectedVariant.options || {}).join(' / ')}) × ${quantity.value} added`);
    document.querySelector('[data-open-cart]')?.click();
  };
  $('#addBtn').onclick = addSelectedToCart;
  $('#mobileAddBtn').onclick = addSelectedToCart;

  const reviewItems = p.reviewItems || [];
  const reviewBody = reviewItems.length
    ? reviewItems.map(review => `<div class="review"><b>${SCS.esc(review.title)}</b><p style="color:var(--bark-soft);margin-top:6px">${SCS.esc(review.body)}</p></div>`).join('')
    : '<div class="empty-state"><h3 class="h-3">No customer reviews yet</h3><p class="lead" style="margin:8px auto 0">This item has not received a customer review yet.</p></div>';
  const tabBodies = {
    d: `<p class="product-description">${SCS.esc(p.description)}</p>`,
    s: `<table class="spec-table">${Object.entries(p.specs || {}).map(([key, value]) => `<tr><td>${SCS.esc(key)}</td><td>${SCS.esc(value)}</td></tr>`).join('')}<tr><td>SKU</td><td id="activeSku">${SCS.esc(selectedVariant?.sku || p.sku)}</td></tr></table>`,
    r: reviewBody,
  };
  const showTab = key => {
    $('#tabBody').innerHTML = tabBodies[key];
    renderVariant();
  };
  $('#tabs').addEventListener('click', event => {
    const button = event.target.closest('[data-tab]');
    if (!button) return;
    document.querySelectorAll('[data-tab]').forEach(item => item.classList.remove('on'));
    button.classList.add('on');
    showTab(button.dataset.tab);
  });
  showTab('d');
  renderVariant();

  const related = SCS.products.byCategory(p.category).filter(item => item.id !== p.id).slice(0, 4);
  if (related.length) {
    $('#relatedSec').hidden = false;
    $('#relatedGrid').innerHTML = related.map(SCS_CARD).join('');
  }
})();
