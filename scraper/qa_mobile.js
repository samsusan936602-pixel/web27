async page => {
  const baseUrl = "http://127.0.0.1:8827/";
  const pages = [
    ["shop", "shop.html"],
    ["product", "product.html?slug=goliath-slab-soap-mold-with-silicone-liner-1"],
    ["cart", "cart.html"],
    ["checkout", "checkout.html"]
  ];
  const consoleErrors = [];
  const pageErrors = [];
  page.on("console", message => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", error => pageErrors.push(error.message));

  const results = [];
  for (const [name, relativeUrl] of pages) {
    const consoleStart = consoleErrors.length;
    const pageErrorStart = pageErrors.length;
    const response = await page.goto(baseUrl + relativeUrl, {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });
    await page.evaluate(async () => {
      await document.fonts.ready;
      const step = Math.max(260, Math.floor(window.innerHeight * 0.55));
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise(resolve => setTimeout(resolve, 160));
      }
      window.scrollTo(0, document.body.scrollHeight);
      await new Promise(resolve => setTimeout(resolve, 240));
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(1100);

    const dom = await page.evaluate(() => ({
      bodyTextLength: (document.body?.innerText || "").trim().length,
      bodyHeight: document.body?.scrollHeight || 0,
      horizontalOverflow: Math.max(
        document.documentElement.scrollWidth,
        document.body?.scrollWidth || 0
      ) - window.visualViewport.width,
      hiddenRevealCount: document.querySelectorAll(
        ".reveal:not(.in),.reveal-l:not(.in),.reveal-r:not(.in)," +
        ".reveal-scale:not(.in),[data-stagger]:not(.in)"
      ).length,
      brokenImages: [...document.images]
        .filter(image => image.complete && image.naturalWidth === 0)
        .map(image => image.currentSrc || image.src || image.alt || "(unknown)")
    }));
    await page.screenshot({
      path: `output/playwright/mobile-${name}.png`,
      fullPage: false
    });
    results.push({
      name,
      status: response?.status() || 0,
      consoleErrors: consoleErrors.slice(consoleStart),
      pageErrors: pageErrors.slice(pageErrorStart),
      ...dom
    });
  }

  return {
    browser: "Google Chrome mobile emulation",
    viewport: await page.viewportSize(),
    pageCount: results.length,
    failedCount: results.filter(result =>
      result.status !== 200 ||
      result.bodyTextLength === 0 ||
      result.bodyHeight === 0 ||
      result.horizontalOverflow > 1 ||
      result.hiddenRevealCount ||
      result.brokenImages.length ||
      result.consoleErrors.length ||
      result.pageErrors.length
    ).length,
    results
  };
}
