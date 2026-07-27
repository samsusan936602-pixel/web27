# Real Product Catalog Replacement Design

**Date:** 2026-07-27

**Status:** Approved in conversation

## Goal

Replace all 150 generated placeholder products in SoapCraft Studio with 150 real, source-backed products while preserving the existing six-category catalog shape and the site's static frontend plus `assets/js/api.js` abstraction.

## Scope

The replacement catalog must contain exactly:

| Category | Count |
|---|---:|
| Kits | 20 |
| Molds | 30 |
| Cutting | 25 |
| Mixing | 25 |
| Packaging | 25 |
| Business | 25 |
| **Total** | **150** |

Products may be sourced from Wholesale Supplies Plus, Amazon, AliExpress, or another publicly accessible product retailer. Wholesale Supplies Plus is the primary source because it exposes consistent Shopify catalog data and has broad coverage of soap-making molds, equipment, and packaging. Marketplace or specialist-retailer pages supplement tool-only kits and any business-supply gaps.

The catalog must exclude finished soap, soap bases, lye, oils, butters, fragrances, essential oils, colorants, mica, glitter, chemical additives, and other raw ingredients. Kits must contain tools, molds, packaging, or business equipment only.

Company details, policies, checkout policy copy, and the REST contract remain outside this change.

## Source and Selection Strategy

The source mix is:

- Wholesale Supplies Plus for molds, cutting tools, mixing tools, packaging, business equipment, and any qualifying tool-only sets.
- Amazon, AliExpress, or another public specialist retailer only to fill qualifying tool-only kit or business-supply gaps.

Selection is deterministic. Candidates are normalized, rejected by explicit banned-product rules, mapped to a site category, ranked by data completeness and image quality, deduplicated, then selected until every category quota is met. Re-running against unchanged source responses produces the same catalog ordering and identifiers.

The scraper does not bypass CAPTCHAs, authentication walls, access controls, or repeated `403`/`429` responses. A blocked source is recorded and replaced with another publicly accessible source.

## Scraper Architecture

`scraper/scrape_products.py` gains source adapters behind a common normalized record:

1. A `shopify` adapter reads collection and product JSON endpoints, then enriches records from the public product page and JSON-LD.
2. A `generic` adapter reads configured listing/detail selectors and JSON-LD. It may use Playwright for pages that require client-side rendering.

Site configuration declares source type, category inputs, selectors or collection handles, delays, and source-specific filters. Source adapters return records without writing site catalog files.

The normalized raw record includes:

```json
{
  "source": {
    "site": "Wholesale Supplies Plus",
    "url": "https://www.wholesalesuppliesplus.com/products/example",
    "productId": "7975036682274",
    "capturedAt": "2026-07-27T00:00:00Z"
  },
  "category": "molds",
  "title": "Example Silicone Soap Mold",
  "description": "Source-backed product description.",
  "material": "Silicone",
  "specs": {
    "Material": "Silicone",
    "Dimensions": "Source-provided dimensions"
  },
  "variantGroups": [
    {
      "name": "Amount",
      "options": ["1 pc", "5 pc"]
    }
  ],
  "variantItems": [
    {
      "sourceId": "variant-source-id",
      "title": "1 pc",
      "options": {"Amount": "1 pc"},
      "sku": "SOURCE-SKU-1",
      "price": 9.62,
      "compareAt": 11.32,
      "available": true
    }
  ],
  "images": [
    "https://source-cdn.example/original-product-image.jpg"
  ]
}
```

Missing source SKUs use a stable source-prefixed identifier derived from the source product or variant ID. Random SKUs, prices, inventory counts, ratings, review counts, and specifications are prohibited.

## Image Pipeline

The scraper downloads source images instead of hotlinking them. It prefers original Shopify CDN assets, the largest `srcset` candidate, structured product media, and `og:image`, in that order.

Each accepted main image must:

- Decode successfully with Pillow.
- Be JPEG, PNG, or WebP.
- Have a longest edge of at least 1,000 pixels.
- Exclude known watermark, overlay, thumbnail, logo, and sample URL patterns.
- Pass a visual contact-sheet review for embedded watermarks, unrelated products, and obvious source-page graphics.

Accepted images retain their original pixel dimensions and are converted to WebP at quality 88. Each product imports one main image and up to five additional product images. Files are named deterministically from category, product slug, and image index and written through the importer to `assets/img/products/<category>/`.

Product gallery data uses only matching real product images. Existing category scene SVGs remain available as general site artwork but are not mixed into imported product galleries.

## Catalog Import Transaction

`scraper/import_products.py` receives an explicit replacement mode and never appends the real catalog to the placeholders.

The importer:

1. Reads normalized raw records.
2. Applies banned-product, completeness, deduplication, category, variant, and image rules.
3. Selects the exact category quotas.
4. Builds staged images and a staged `data/products.js`.
5. Runs full catalog validation.
6. Writes `scraper/out/import-report.json`.
7. Backs up the current catalog and generated product image tree beneath `scraper/out/backup/`.
8. Promotes the staged catalog and images only after every validation passes.

Any exception before promotion leaves the current catalog and product images unchanged. A promotion exception restores the backup before returning a failure.

All paths written into product data are relative paths such as `assets/img/products/molds/example-1.webp`.

## Site Product Schema

Every imported site product retains the existing card-compatible fields and adds source-backed variant and provenance data:

```json
{
  "id": 1,
  "sku": "SOURCE-SKU-1",
  "slug": "example-silicone-soap-mold",
  "title": "Example Silicone Soap Mold",
  "category": "molds",
  "sub": "Loaf Molds",
  "price": 9.62,
  "compareAt": 11.32,
  "rating": 0,
  "reviews": 0,
  "stock": 1,
  "availability": "In stock",
  "badge": null,
  "image": "assets/img/products/molds/example-silicone-soap-mold-1.webp",
  "gallery": [
    "assets/img/products/molds/example-silicone-soap-mold-1.webp",
    "assets/img/products/molds/example-silicone-soap-mold-2.webp"
  ],
  "variants": {
    "name": "Amount",
    "options": ["1 pc", "5 pc"]
  },
  "variantGroups": [
    {
      "name": "Amount",
      "options": ["1 pc", "5 pc"]
    }
  ],
  "variantItems": [
    {
      "sourceId": "variant-source-id",
      "title": "1 pc",
      "options": {"Amount": "1 pc"},
      "sku": "SOURCE-SKU-1",
      "price": 9.62,
      "compareAt": 11.32,
      "available": true
    }
  ],
  "specs": {
    "Material": "Silicone",
    "Dimensions": "Source-provided dimensions"
  },
  "description": "Source-backed product description.",
  "seo": "silicone soap mold",
  "source": {
    "site": "Wholesale Supplies Plus",
    "url": "https://www.wholesalesuppliesplus.com/products/example",
    "productId": "7975036682274",
    "capturedAt": "2026-07-27T00:00:00Z"
  }
}
```

`stock` remains a compatibility flag: `1` means the source reported the default variant available and `0` means unavailable. The UI displays `availability` and does not translate `1` into a false “only one left” message.

Source ratings and review counts are used only when the source exposes both. Otherwise both values are zero and the UI displays an unrated state.

## Frontend and API Data Flow

`assets/js/api.js` remains the single data abstraction. It adds helpers to:

- Resolve a `variantItem` from selected option values.
- Return display price, compare-at price, SKU, and availability for the selection.
- Add a cart line using the resolved source variant ID and SKU.

`assets/js/product.js` renders all real variant groups, updates price/SKU/availability when options change, uses the imported gallery, and stores the resolved variant in the cart. It removes the three fixed mock reviews and renders an honest empty state when no source review data is available.

`assets/js/shop.js` replaces its residual direct `SCS_PRODUCTS` access with `SCS.products.all()`. Page code does not read or write `localStorage`; persistence remains encapsulated inside `assets/js/api.js`.

Policy pages remain in the repository root and all asset references remain relative.

## Error Handling and Reporting

The pipeline rejects:

- Missing or invalid source URL.
- Missing title, positive price, material, specification, SKU, or qualifying main image.
- Finished products, ingredients, or prohibited chemical/raw-material terms.
- Duplicate source product IDs, SKUs, normalized titles, or slugs.
- Images that fail decoding, minimum resolution, type, or watermark-hint checks.
- Categories that do not meet their exact quota.
- Variant combinations with missing SKU, invalid price, or inconsistent option names.

`scraper/out/import-report.json` records source totals, accepted and rejected counts, rejection reasons, duplicate groups, image failures, per-category counts, and the promoted catalog checksum.

## Testing and Acceptance

Automated tests cover source normalization, category mapping, banned-product rules, SKU and slug stability, variant resolution, image validation, quota selection, and rollback behavior. New behavior follows red-green-refactor.

Final verification requires:

1. Exactly 150 products and category counts `20/30/25/25/25/25`.
2. Unique product IDs, slugs, product SKUs, and variant SKUs.
3. Required source metadata, price, material/specification, valid variants, and local gallery images for every product.
4. Relative paths only, with every referenced image present and decodable.
5. Main images at the required resolution and visually reviewed using generated contact sheets.
6. `node --check` passing for all JavaScript files under `assets/js/`, `data/`, and `tools/`.
7. XML parsing passing for all remaining SVG files.
8. All 20 root HTML pages returning HTTP 200 from the local preview server.
9. Headless Chrome opening and screenshotting all 20 pages with no console errors or failed local resources.
10. Additional mobile screenshots for Shop, Product, Cart, and Checkout.
11. Browser verification that selecting variants updates price, SKU, and availability and that the correct variant is stored through the API cart abstraction.

Browser artifacts go to `output/playwright/`; scraper reports, backups, staged data, and image contact sheets go to `scraper/out/`.
