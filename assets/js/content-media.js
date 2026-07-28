/* Shared editorial image selection.
   Content pages reuse catalog photography through the public product API so
   maker stories and learning guides never fall back to decorative placeholders. */
window.SCS_CONTENT_MEDIA = (function () {
  const articleTargets = {
    'how-to-make-soap-at-home': {
      category: 'mixing',
      match: /silicone stir and pour measuring cup/i,
    },
    'choosing-your-first-soap-mold': {
      category: 'molds',
      match: /loaf mold|slab mold|silicone mold/i,
    },
    'clean-cuts-every-time': {
      category: 'cutting',
      match: /olympus/i,
    },
    'pricing-handmade-soap-for-etsy': {
      category: 'business',
      match: /scale|organizer|professional digital/i,
    },
    'packaging-that-sells': {
      category: 'packaging',
      match: /sleeve and tray/i,
    },
    'first-farmers-market-checklist': {
      category: 'packaging',
      match: /basket shred|market display|\bstand\b|rack/i,
    },
    'curing-and-storing-bars': {
      category: 'business',
      match: /4 inch stacking tray/i,
    },
    'from-hobby-to-llc': {
      category: 'business',
      match: /hdpe achiever 10lbs/i,
    },
  };

  const makerTargets = [
    { category: 'cutting', match: /olympus/i },
    { category: 'kits', match: /10 piece decorating kit/i },
    { category: 'molds', match: /square basic silicone mold/i },
    { category: 'packaging', match: /sleeve and tray/i },
    { category: 'mixing', match: /stainless steel spring whisk/i },
    { category: 'packaging', match: /oval window/i },
    { category: 'kits', match: /goliath/i },
    { category: 'cutting', match: /^stainless steel heavy gauge soap cutter$/i },
  ];

  function pick(target) {
    const categoryProducts = SCS.products.byCategory(target.category)
      .filter(product => product.image);
    return categoryProducts.find(product => target.match.test(product.title))
      || categoryProducts[target.index || 0]
      || categoryProducts[0]
      || SCS.products.all().find(product => product.image);
  }

  return {
    articleProduct(article) {
      return pick(articleTargets[article.slug] || {
        category: 'kits',
        match: /kit|mold/i,
      });
    },
    makerProduct(maker, index) {
      return pick(makerTargets[index % makerTargets.length]);
    },
  };
})();
