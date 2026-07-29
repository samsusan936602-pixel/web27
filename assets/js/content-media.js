/* Shared editorial image selection.
   Learning pages reuse relevant catalog photography through the public API. */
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
      category: 'packaging',
      match: /kraft brown soap boxes with rectangle window/i,
    },
    'packaging-that-sells': {
      category: 'packaging',
      match: /sleeve and tray/i,
    },
    'first-farmers-market-checklist': {
      category: 'packaging',
      match: /soap box - oval window/i,
    },
    'curing-and-storing-bars': {
      category: 'business',
      match: /4 inch stacking tray/i,
    },
    'from-hobby-to-llc': {
      category: 'business',
      match: /164 quart pot tipper/i,
    },
  };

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
        category: 'mixing',
        match: /measuring cup|pitcher/i,
      });
    },
  };
})();
