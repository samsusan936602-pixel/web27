async page => {
  const baseUrl = "http://127.0.0.1:8827/";
  const pages = [
    ["about", "about.html"],
    ["accessibility", "accessibility.html"],
    ["account", "account.html"],
    ["article", "article.html?slug=how-to-make-soap-at-home"],
    ["cart", "cart.html"],
    ["checkout", "checkout.html"],
    ["community", "community.html"],
    ["contact", "contact.html"],
    ["cookies", "cookies.html"],
    ["disclaimer", "disclaimer.html"],
    ["home", "index.html"],
    ["learn", "learn.html"],
    ["login", "login.html"],
    ["privacy", "privacy.html"],
    ["product", "product.html?slug=goliath-slab-soap-mold-with-silicone-liner-1"],
    ["refunds", "refunds.html"],
    ["register", "register.html"],
    ["shipping", "shipping.html"],
    ["shop", "shop.html"],
    ["terms", "terms.html"]
  ];

  let active = null;
  page.on("console", message => {
    if (active && message.type() === "error") {
      active.consoleErrors.push(message.text());
    }
  });
  page.on("pageerror", error => {
    if (active) active.pageErrors.push(error.message);
  });
  page.on("requestfailed", request => {
    if (active && request.url().startsWith(baseUrl)) {
      active.failedRequests.push({
        url: request.url(),
        reason: request.failure()?.errorText || "unknown"
      });
    }
  });
  page.on("response", response => {
    if (
      active &&
      response.url().startsWith(baseUrl) &&
      response.status() >= 400
    ) {
      active.badResponses.push({
        url: response.url(),
        status: response.status()
      });
    }
  });

  const results = [];
  for (const [name, relativeUrl] of pages) {
    active = {
      name,
      relativeUrl,
      consoleErrors: [],
      pageErrors: [],
      failedRequests: [],
      badResponses: []
    };

    const response = await page.goto(baseUrl + relativeUrl, {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });
    await page.evaluate(async () => {
      await document.fonts.ready;
      const step = Math.max(350, Math.floor(window.innerHeight * 0.55));
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise(resolve => setTimeout(resolve, 160));
      }
      window.scrollTo(0, document.body.scrollHeight);
      await new Promise(resolve => setTimeout(resolve, 240));
      window.scrollTo(0, 0);
      await Promise.all(
        [...document.images].map(image => {
          if (image.complete) return Promise.resolve();
          return new Promise(resolve => {
            image.addEventListener("load", resolve, { once: true });
            image.addEventListener("error", resolve, { once: true });
          });
        })
      );
    });
    await page.waitForTimeout(1100);

    const dom = await page.evaluate(() => ({
      title: document.title,
      bodyTextLength: (document.body?.innerText || "").trim().length,
      bodyHeight: document.body?.scrollHeight || 0,
      imageCount: document.images.length,
      hiddenRevealCount: document.querySelectorAll(
        ".reveal:not(.in),.reveal-l:not(.in),.reveal-r:not(.in)," +
        ".reveal-scale:not(.in),[data-stagger]:not(.in)"
      ).length,
      brokenImages: [...document.images]
        .filter(image => image.complete && image.naturalWidth === 0)
        .map(image => image.currentSrc || image.src || image.alt || "(unknown)")
    }));
    await page.screenshot({
      path: `output/playwright/${name}.png`,
      fullPage: true
    });

    results.push({
      ...active,
      status: response?.status() || 0,
      ...dom
    });
  }

  active = null;
  return {
    browser: "Google Chrome",
    viewport: await page.viewportSize(),
    pageCount: results.length,
    failedCount: results.filter(result =>
      result.status !== 200 ||
      result.bodyTextLength === 0 ||
      result.bodyHeight === 0 ||
      result.hiddenRevealCount ||
      result.brokenImages.length ||
      result.consoleErrors.length ||
      result.pageErrors.length ||
      result.failedRequests.length ||
      result.badResponses.length
    ).length,
    results
  };
}
