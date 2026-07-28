# SoapCraft Studio Design QA

## Comparison Target

- Source visual truth:
  - `C:/Users/app/AppData/Local/Temp/soapcraft-reference-audit-20260728/makesy-soap-nojs.png`
  - `C:/Users/app/AppData/Local/Temp/soapcraft-reference-audit-20260728/candlescience.png`
  - `C:/Users/app/AppData/Local/Temp/soapcraft-reference-audit-20260728/mountain-rose.png`
- Rendered implementation:
  - `output/playwright/redesign/home-1440x1100.png`
  - `output/playwright/redesign/home-390.png`
  - `output/playwright/redesign/shop-1440.png`
  - `output/playwright/redesign/shop-390.png`
  - `output/playwright/redesign/product-1440.png`
  - `output/playwright/redesign/product-390.png`
  - `output/playwright/redesign/cart-1440.png`
  - `output/playwright/redesign/checkout-1440.png`
  - `output/playwright/redesign/checkout-390.png`
- Browser: Google Chrome through Playwright CLI.
- State: public storefront, accepted cookie consent, populated cart for cart/checkout captures, first checkout step.
- Density normalization: CSS pixel screenshots at device scale factor 1. The three source captures and the normalized home implementation are each 1440 × 1100 px. The comparison montage scales every quadrant equally to 720 × 550 px; no unequal crop or density conversion was used.

## Full-view Comparison Evidence

- `output/playwright/redesign/reference-comparison-final.png`
  - Top-left: Makesy
  - Top-right: CandleScience
  - Bottom-left: Mountain Rose Herbs
  - Bottom-right: SoapCraft Studio implementation
- Viewport: 1440 × 1100 CSS px.
- Source pixels: 1440 × 1100 each.
- Implementation pixels: 1440 × 1100.
- The implementation intentionally combines the references instead of cloning one source: the photographic hero emphasis comes from Makesy, the supplier navigation and catalog density from CandleScience, and the natural cream/olive material treatment and restrained surfaces from Mountain Rose Herbs.

## Focused Region Evidence

- `output/playwright/redesign/core-pages-montage.png` compares the latest 1440 × 1000 home, shop, product, and checkout views at equal scale.
- `output/playwright/redesign/mobile-pages-montage.png` compares the latest 390 × 844 home, shop, product, and checkout views at equal scale.
- Individual screenshots listed above were inspected at original resolution for typography, icons, image sharpness, form alignment, product controls, and mobile clipping.

## Findings

- No actionable P0, P1, or P2 findings remain.
- [P3] Mobile shop filters occupy most of the first catalog scroll.
  - Location: `shop.html`, `.filters` at 320–430 px.
  - Evidence: the complete supplier filter set is preserved in a bounded, internally scrollable panel before the result grid.
  - Impact: products begin after one short scroll, but filters remain usable and the page has no clipping or horizontal overflow.
  - Follow-up: if a behavior change is approved later, replace the always-visible panel with an accessible “Filter products” disclosure; this was not added because the current scope excludes new filtering behavior.

## Required Fidelity Surfaces

- Fonts and typography: display serif and compact sans-serif UI roles are consistent across the header, commerce pages, forms, policies, and mobile layouts. Heading scale, line height, optical weight, wrapping, and uppercase eyebrow tracking were checked at 320, 360, 390, 768, and 1440 px.
- Spacing and layout rhythm: the 12-column container logic, section gaps, card padding, borders, restrained radii, and low-elevation surfaces remain consistent. No tested page has horizontal overflow.
- Colors and visual tokens: cream, olive, bark, warm white, line, active, success, and error treatments map consistently to the SoapCraft brand. Text and controls retain readable contrast.
- Image quality and asset fidelity: the hero uses a dedicated 1586 × 992 photorealistic WebP workshop scene with no text, logo, watermark, or fake SKU. Catalog cards and menus use the existing real product images. All rendered images loaded successfully with no distortion or broken state.
- Copy and content: product descriptions, policies, prices, SKUs, variants, materials, source links, and page copy were preserved. Only layout order and presentation classes changed.
- Icons and controls: the existing coherent line-icon family was retained; cart, account, search, menu, trust, payment, quantity, and navigation controls align correctly and expose visible focus states.
- Accessibility and responsiveness: keyboard focus styles, labels, semantic buttons, touch targets, reduced-motion handling, text wrapping, and 320–1440 px resilience were inspected. Cookie, breadcrumbs, grids, forms, buttons, and summaries do not clip.

## Interaction and Runtime Evidence

- Search overlay returned matching products.
- Category filter and ascending price sort updated the catalog correctly.
- Product variant selection, quantity increment, and add-to-cart succeeded.
- Cart quantity update and `MAKER10` promo application succeeded.
- Information, shipping, payment, and order-confirmation checkout states completed successfully.
- Cookie consent persisted after reload.
- Console errors: 0.
- Page errors: 0.
- Resource responses at 400 or above: 0.
- Browser matrix: 20 pages × 5 widths = 100 successful HTTP/layout checks; all pages returned 200 with zero broken images and zero horizontal overflow.

## Comparison History

1. Initial review
   - Earlier finding: P1 — the homepage looked like a generic template and lacked a credible product-supply setting.
   - Earlier finding: P1 — a floating promotional kit card competed with the main value proposition and read as fabricated merchandise.
   - Fixes: introduced the generated Colorado workshop hero, rebuilt the hierarchy around a solid editorial copy panel, removed the floating card from presentation, and moved catalog imagery to real imported product photos.
   - Post-fix evidence: `output/playwright/redesign/reference-comparison-final.png`.
2. Commerce refinement
   - Earlier finding: P2 — shop and product pages lacked supplier-level density and the product purchase action followed too much descriptive content.
   - Fixes: added the compact supplier catalog structure; normalized product image ratios; moved price, options, SKU, quantity, and add-to-cart into the first desktop product view; retained the complete original description in the details panel.
   - Post-fix evidence: `output/playwright/redesign/core-pages-montage.png`.
3. Responsive refinement
   - Earlier finding: P2 — horizontal reveal transforms caused transient mobile overflow; mobile filter/gallery regions were too tall; cookie actions were oversized.
   - Fixes: changed reveal motion to vertical-only, bounded the mobile filter panel, shortened the product gallery, tightened header/cookie controls, and rebalanced mobile typography.
   - Post-fix evidence: `output/playwright/redesign/mobile-pages-montage.png` and the 100-check browser matrix.

## Scoped Maker Stories QA — 2026-07-28

- Source visual truth: `C:/Users/app/AppData/Local/Temp/codex-clipboard-6f8ae1da-f193-47d7-ac88-05bc52adaca1.png`.
- Implementation screenshots:
  - `output/playwright/maker-stories-after-1274.png`
  - `output/playwright/maker-stories-after-390.png`
- Full-view comparison evidence: `output/playwright/maker-stories-before-after.png` (source above, revised implementation below).
- Viewport and density:
  - Source: 1272 × 568 px screenshot of the desktop homepage section.
  - Desktop implementation: 1226 × 913 px section capture inside a 1274 × 900 CSS viewport, device scale factor 1.
  - Mobile implementation: 362 × 1373 px section capture inside a 390 × 900 CSS viewport, device scale factor 1.
  - The comparison montage normalizes both desktop sections to 1226 px width without cropping; the increased implementation height is intentional and comes from separating readable story copy from the imagery.
- State: public homepage, maker-story content loaded, reveal animation complete, four catalog images loaded.
- Focused region evidence: the maker-story section is itself the complete scoped region; the individual desktop and mobile captures are large enough to inspect typography, image treatment, card borders, bylines, and text wrapping without a second crop.
- Earlier P1 finding: pale SVG scenes became visually blank against the section background and the dark quote overlay hid most of each image.
- Earlier P2 finding: equal four-card repetition gave all stories the same priority while variable quote lengths created unstable text and attribution baselines.
- Fixes made: replaced homepage-only story SVGs with relevant real catalog photography through `SCS.products.byCategory`; created one featured story plus three compact stories; moved all copy to solid paper panels; added separate byline dividers; retained the original quotes, names, places, and community link.
- Post-fix evidence: the desktop section has a clear primary story, fully visible product photography, and stable text panels; the 390 px version collapses without overflow and keeps all four stories readable.
- Browser evidence: 0 console errors, 0 broken images, 0 horizontal overflow at 390 and 1274 px.
- Findings: no actionable P0, P1, or P2 findings remain.

## Scoped Learn + Community Media QA — 2026-07-28

- Source visual truth:
  - `C:/Users/app/AppData/Local/Temp/codex-clipboard-68b66b0b-da80-4c36-b249-d46e70047998.png`
  - `C:/Users/app/AppData/Local/Temp/codex-clipboard-be4238ce-e3f3-433c-a772-6bb08374f67d.png`
- Implementation screenshots:
  - `output/playwright/learn-real-media-final-1274.png`
  - `output/playwright/learn-real-media-final-390.png`
  - `output/playwright/community-real-media-final-1274.png`
  - `output/playwright/community-real-media-final-390.png`
- Full-view comparison evidence:
  - `output/playwright/learn-before-after.png`
  - `output/playwright/community-before-after.png`
- Viewport and density:
  - Learn source: 1279 × 544 px; Community source: 1264 × 426 px.
  - Desktop implementation captures: 1226 × 1478 px and 1226 × 1583 px inside a 1274 × 1000 CSS viewport, device scale factor 1.
  - Mobile implementation captures: 362 × 3610 px and 362 × 3863 px inside a 390 × 900 CSS viewport, device scale factor 1.
  - Each comparison montage uses the source region at its native size and a same-height crop of the desktop implementation normalized to the source width. No unequal density conversion or browser chrome is included.
- State: public Learn library, Community stories, and article detail; real product media loaded; reveal animation complete; cookie consent UI excluded from the content-region comparison.
- Focused region evidence: each source screenshot already isolates the exact article-card or maker-story region. The normalized montages keep those regions readable at original density, so no secondary focus crop was needed.
- Required fidelity surfaces:
  - Typography: the existing display serif, compact metadata, quote italics, and body hierarchy are preserved; card copy no longer competes with image overlays.
  - Spacing and layout: both grids use stable three-column desktop, two-column tablet, and one-column mobile tracks with aligned panels and no horizontal overflow.
  - Colors and tokens: warm paper, beige image beds, olive metadata, bark text, soft dividers, restrained borders, and shadows remain within the shared SoapCraft token system.
  - Image quality: all 16 content cards and the article-detail hero use imported real catalog WebP photography with `object-fit: contain`; no SVG placeholder source, broken image, watermark, or destructive crop remains.
  - Copy and content: all original article titles, excerpts, tags, reading times, quotes, maker names, shops, and locations are unchanged.
- Comparison history:
  1. Earlier P1 — Learn and Community cards used pale decorative SVG placeholders that looked unfinished and provided no credible product context.
     - Fix: added a shared `SCS.products.byCategory` media mapper and replaced every scoped placeholder with a relevant imported catalog photograph.
  2. Earlier P2 — Community quotes were placed over dark image gradients, obscuring most of the art and producing unstable reading contrast.
     - Fix: separated imagery and copy into a consistent media panel plus solid paper quote panel with a dedicated byline divider.
  3. Earlier P2 — the first browser pass revealed two Learn guides selecting the same business image because the best semantic match was currently out of stock.
     - Fix: allowed editorial image selection from any catalog entry with a valid imported image, then added a regression assertion that all eight guide covers are distinct.
- Post-fix browser evidence: 8 Learn cards, 8 Community cards, and article-detail related media render with zero broken images, zero SVG image sources, zero horizontal overflow, and the expected 3-column desktop / 1-column mobile layouts. The Business Tips filter still returns its four matching guides without console errors.
- Findings: no actionable P0, P1, or P2 findings remain.

## Implementation Checklist

- [x] Global tokens, grid, typography, controls, forms, cards, and state styles unified.
- [x] Shared header, search, cart controls, mobile navigation, cookie banner, and footer refined.
- [x] Home, shop, product, cart, and checkout layouts rebuilt without changing business behavior.
- [x] Content, account, contact, and root policy pages aligned to the same visual system.
- [x] Real catalog imagery retained; AI used only for the non-product brand scene.
- [x] Learn, article-detail, and Community placeholder scenes replaced with API-selected real catalog photography.
- [x] 150 products and 281 variant SKUs preserved.
- [x] JavaScript syntax, SVG/XML parsing, scraper tests, API tests, browser interactions, resources, and responsive layouts verified.

## Open Questions

- None.

## Follow-up Polish

- A future behavior-focused pass could collapse the mobile supplier filters into a disclosure, but this is not required for the current visual-only scope.

final result: passed
