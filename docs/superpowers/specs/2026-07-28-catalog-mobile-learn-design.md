# SoapCraft Catalog, Mobile, and Learn Design Specification

Date: 2026-07-28  
Status: Approved in conversation  
Scope: Product-copy policy, mobile shopping experience, and Learn content only

## 1. Goal

Make SoapCraft Studio consistent with its own seven-day return policy, remove third-party branding from every buyer-visible product surface, improve the mobile catalog and product-detail flow using the selected editorial direction, and replace the eight generic Learn article bodies with useful topic-specific content.

The work must preserve the existing catalog size, variants, prices, SKUs, materials, product photography, source URLs, policies, routes, and shopping behavior.

## 2. Scope Boundaries

### Included

- Clean all 150 current product titles and descriptions.
- Prevent future scraper imports from reintroducing conflicting policy text or third-party branding.
- Remove buyer-visible supplier names and source links from product details and specifications.
- Preserve source URLs and source metadata inside `data/products.js` for internal traceability.
- Redesign the mobile Shop and Product layouts using the selected editorial direction.
- Create eight distinct English Learn articles and a data-driven article renderer.
- Refine the Learn landing page for a compact mobile reading path.
- Add automated data, content, syntax, HTTP, interaction, and responsive checks.

### Excluded

- Address, telephone, and company-contact replacement.
- Real payment, tax, email, Newsletter, or contact-form integrations.
- Community testimonials and maker-story changes.
- Review import and homepage social-proof changes.
- Desktop-wide redesign outside the small changes required to support the new responsive behavior.
- Product prices, variants, SKU values, material, origin, stock, photography, source URLs, or policy-page changes.

## 3. Product Copy Policy

### 3.1 Buyer-visible requirements

No buyer-visible product title, description, specification row, review empty state, perk, or source attribution may contain:

- A supplier, marketplace, manufacturer, or competing brand name.
- A supplier social account, website, email address, or promotional invitation.
- “All sales are final,” “no returns,” “we do not accept returns,” cancellation penalties, chargebacks, or equivalent English or French wording.
- A supplier-specific return, import, cancellation, or customer-service policy.

Product origin is allowed and must not be removed. Material, measurements, capacities, care instructions, safety instructions, compatible tools, SKUs, variant names, prices, and availability must remain.

SoapCraft Studio’s existing seven-day return policy remains the only buyer-facing return policy.

### 3.2 Internal traceability

The `source` object and its original URL remain in each product record. They are not rendered in `product.js`. Internal source preservation is verified separately from the visible-copy scan.

### 3.3 Cleaning architecture

Create a focused Python module in `scraper/content_policy.py` with deterministic functions:

- `sanitize_product_title(title, source_site)`
- `sanitize_product_description(description, source_site)`
- `find_copy_violations(title, description, source_site)`

The sanitizer will:

1. Normalize whitespace.
2. Remove exact supplier names and known aliases derived from `source.site`.
3. Remove complete sentences or paragraphs containing supplier social, website, contact, or promotional references.
4. Remove complete policy clauses covering final-sale, no-return, cancellation-fee, chargeback, and supplier import-policy language in English and French.
5. Repair punctuation and spacing after removals.
6. Fall back to a neutral, factual description assembled from title, material, and specifications only if cleaning leaves insufficient useful content.

The sanitizer must not use broad token deletion that could accidentally remove origins, dimensions, model names, materials, or safety instructions.

`scraper/import_products.py` will call the sanitizer for every future import. A separate atomic migration script will apply the same sanitizer to the current `data/products.js` without touching product images or unrelated fields. The script will create a recoverable backup before replacing the catalog file.

### 3.4 Product-page presentation

`assets/js/product.js` will stop rendering:

- “View original product information from …”
- The Source specification row.
- Supplier-derived wording in the empty review state.

The existing “Source-backed specifications” perk will become a neutral statement such as “Detailed product specifications.” Source metadata remains available only in the data layer.

## 4. Mobile Shopping Design

The selected visual direction is **C — Editorial Mobile Shop**.

### 4.1 Shop landing

At widths of 600px and below:

- Use a compact editorial hero rather than the current tall page hero.
- On the unfiltered All Supplies page, page one, show one deterministic in-stock representative product with real product photography.
- Hide the representative feature when a category, query, filter, sort override, or later page is active.
- Keep the complete 150-product catalog below the editorial feature.

The representative product is selected through the existing `SCS.products` API surface. Pages must not access storage directly or duplicate catalog data in HTML.

### 4.2 Categories, filters, and sorting

- Replace the horizontally clipped category strip with a full-width “Browse categories” disclosure.
- Expanded categories use a wrapped grid with no horizontal scrolling.
- Put Filter and Sort into a compact toolbar above results.
- Filters are closed by default on mobile and open in an accessible disclosure region.
- Existing category, price, rating, availability, sorting, pagination, query, and URL behavior remain intact.
- Opening or closing controls must not reset active selections.

### 4.3 Mobile product cards

- Use a single-column editorial card at 430px and below.
- Use a balanced image-to-copy ratio, stable image aspect ratio, and aligned title/price/status content.
- Keep one clear product link and existing quick-add behavior.
- Avoid draggable product rails or horizontally clipped product cards.

### 4.4 Product detail

- Cap the main image height so the title, price, and start of the purchase controls arrive sooner.
- If a product has one image, do not render a redundant thumbnail.
- If a product has multiple images, use explicit previous/next controls and a visible image count; do not depend on a draggable thumbnail rail.
- Keep title, price, variants, quantity, stock status, and Add to Cart immediately after the gallery.
- Preserve the existing variant resolution and cart calls through `SCS.products` and `SCS.cart`.
- Do not add new purchase behavior or change cart semantics.

### 4.5 Responsive constraints

The revised Shop and Product layouts must be checked at 320, 360, 390, 600, 768, and 1440px. There must be no horizontal overflow, clipped buttons, inaccessible controls, distorted imagery, or hidden purchase information.

## 5. Learn Content Design

### 5.1 Article data model

Keep the eight existing slugs, titles, categories, and URLs. Extend each article in `data/articles.js` with structured content:

- `intro`
- `sections[]`, each with a heading, paragraphs, and optional bullets
- `checklist[]`
- `notice`, with a label and body
- `relatedCategory`
- An accurate `mins` value based on the final word count

`article.html` renders these fields with escaped text and semantic headings. It must not embed one generic body for all articles.

`tools/generate-data.js` must contain the same enriched article definitions so a future data generation run does not restore placeholder content.

### 5.2 Article topics

1. **How to Make Soap at Home**  
   Compare melt-and-pour, cold process, and hot process; explain workspace setup, PPE, lye safety, tool separation, and a safe first-project path. Do not provide an ambiguous lye formula.

2. **Choosing Your First Soap Mold**  
   Explain cavity, loaf, slab, silicone, wood-support, HDPE, capacity, bar dimensions, lining, release, and batch-size decisions.

3. **Clean Cuts Every Time**  
   Compare knives, single-wire cutters, and multi-bar cutters; cover timing, loaf temperature, wire tension, measuring, cleaning, and troubleshooting drag marks.

4. **Pricing Handmade Soap for Etsy**  
   Cover direct material cost, packaging, labor, overhead, platform fees, waste allowance, wholesale margin, minimum viable price, and a repeatable costing worksheet. Avoid promising sales results.

5. **Packaging That Sells**  
   Compare bands, boxes, windows, labels, ingredient visibility, batch identification, moisture considerations, shipping protection, and small test runs. Avoid unsupported conversion claims.

6. **Your First Farmers Market**  
   Provide inventory, display, price signage, payment, weather, sanitation, packing, restock, and post-market review checklists.

7. **Curing and Storing Bars**  
   Explain airflow, spacing, rack materials, rotation, batch labels, humidity, weight checks, finished-stock storage, and common warning signs.

8. **From Hobby Kitchen to Small Batch Brand**  
   Cover batch records, separate finances, insurance questions, local rules, labeling review, repeatable production, capacity, and the point at which professional legal or accounting guidance is appropriate. Include a clear non-legal-advice notice.

Each article must contain unique, practical prose and at least 550 English words. Unverified claims about 12,000 makers, ratings, Colorado workshop use, sales performance, or customer outcomes are prohibited.

### 5.3 Learn landing

- Keep the current topic filters.
- On mobile, compress the page hero.
- Present the beginner article as a clear “Start here” feature.
- Render the remaining articles in a stable list or single-column grid.
- Continue using real catalog photography selected through `SCS_CONTENT_MEDIA`.
- Ensure every cover image semantically matches its article topic.

## 6. Data Flow and Compatibility

- Product and article pages continue to load data from the existing JavaScript data files.
- Product access and cart mutations continue through `assets/js/api.js`; no page may access `localStorage` directly.
- The REST contract in `assets/js/api.js` remains unchanged.
- All internal file references remain relative.
- Policy pages remain in the project root.
- Product photography and image files are not edited manually.
- Existing URLs, query parameters, filters, variants, cart operations, and checkout flow remain compatible.

## 7. Error Handling

- If sanitization removes too much description content, build a neutral factual fallback from retained product facts and report the product ID in the migration summary.
- If a source site is unknown, scan the source-site value itself plus the global policy patterns; do not fail the full catalog solely because the site is new.
- If an article slug has incomplete structured content, render a controlled “Article unavailable” state instead of substituting another article’s body.
- If the editorial feature cannot find an in-stock product with an image, omit the feature and render the catalog normally.
- Gallery controls are omitted when only one valid image exists.

## 8. Verification

### Product data

- Catalog total remains 150.
- Variant total remains 281.
- Prices, SKUs, materials, origins, variants, stock, source URLs, and image paths remain unchanged.
- Buyer-visible title and description scan returns zero third-party-brand violations.
- Return-policy conflict scan returns zero violations.
- Internal source URL count remains unchanged.
- Importer sanitizer unit tests cover English and French policy clauses, supplier aliases, social handles, fallback descriptions, and origin preservation.

### Learn

- Exactly eight article slugs remain.
- All eight normalized body hashes are unique.
- Each article contains at least 550 English words.
- Every article has headings, a checklist, a notice, and a related category.
- All eight article URLs render the matching title and body.

### Browser and interaction

- All 20 root HTML pages return HTTP 200.
- All JavaScript files pass syntax checks.
- SVG/XML validation remains clean.
- No console errors, resource 404s, or broken images.
- Shop search, category selection, filtering, sorting, pagination, quick add, product variants, quantity, Add to Cart, cart update/removal, Cookie banner, and checkout regression checks pass.
- Headless Chrome screenshots are inspected at 1440, 768, 390, 360, and 320px, with focused coverage of Shop, Product, Learn, and all eight article routes.
- No tested page has horizontal overflow.

## 9. Delivery Order

1. Add and test the reusable product-copy sanitizer.
2. Integrate it into future imports and migrate the current 150-product catalog.
3. Remove buyer-visible source branding from the product page.
4. Implement the editorial mobile Shop structure.
5. Refine the mobile Product gallery and purchase sequence.
6. Add the eight structured article bodies and update the renderer.
7. Refine the Learn landing page.
8. Run data, syntax, HTTP, interaction, accessibility, and screenshot verification.

