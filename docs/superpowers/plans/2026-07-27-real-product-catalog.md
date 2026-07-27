# Real Product Catalog Replacement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the 150 generated SoapCraft Studio products with exactly 150 source-backed products, real local product imagery, real variant SKUs, and an audited frontend.

**Architecture:** Source adapters collect public Shopify and WooCommerce product data into one normalized schema. Pure catalog, selection, image, and import modules validate exact quotas before an atomic replacement of `data/products.js` and `assets/img/products/`. The frontend continues to read through `assets/js/api.js`, which resolves real variant combinations for product display and cart lines.

**Tech Stack:** Python 3.14, `requests`, BeautifulSoup, Pillow, Python `unittest`, vanilla JavaScript, Node.js test runner, Playwright CLI/headless Chromium, static HTTP server.

---

## Repository Condition

The repository is on an unborn `master` branch and every existing project file is untracked. Do not create an incomplete first commit containing only files from this feature. Preserve all existing files, use `git status --short` at checkpoints, and leave commit creation to the user after a complete baseline can be reviewed.

## File Map

- Create `scraper/catalog.py`: source-independent normalization, banned-product checks, material/spec extraction, category mapping, deterministic IDs, quota selection, and catalog validation.
- Create `scraper/sources.py`: HTTP client plus Shopify and WooCommerce public catalog adapters.
- Create `scraper/images.py`: image candidate ranking, downloading, Pillow validation, WebP conversion, and deterministic local paths.
- Create `scraper/sites/catalog-sources.json`: exact public endpoints and allowed collections for approved suppliers.
- Modify `scraper/scrape_products.py`: orchestration CLI that writes normalized candidates, downloaded images, and a scrape report.
- Modify `scraper/import_products.py`: exact-quota replacement, staging, backup, rollback, and import report.
- Modify `assets/js/api.js`: variant resolution and variant-aware cart line creation.
- Modify `assets/js/product.js`: real galleries, multi-group variants, dynamic price/SKU/availability, and honest review state.
- Modify `assets/js/shop.js`: remove direct `SCS_PRODUCTS` access.
- Create `scraper/tests/fixtures/`: minimal Shopify and WooCommerce source fixtures.
- Create `scraper/tests/test_catalog.py`, `test_sources.py`, `test_images.py`, and `test_import_products.py`: Python regression tests.
- Create `tests/js/api-products.test.js`: Node regression tests for product variants and cart data.
- Create `tools/validate-catalog.py`: final catalog/image/reference validator.
- Generate `scraper/out/raw_products.json`, `scraper/out/scrape-report.json`, `scraper/out/import-report.json`, image contact sheets, and imported WebP assets through the pipeline.
- Replace generated contents of `data/products.js` only through `scraper/import_products.py`.

### Task 1: Catalog Normalization and Safety Rules

**Files:**
- Create: `scraper/tests/test_catalog.py`
- Create: `scraper/catalog.py`

- [ ] **Step 1: Write failing normalization and exclusion tests**

Create tests that import the wished-for API and exercise real behavior:

```python
import unittest

from scraper.catalog import (
    CATEGORY_QUOTAS,
    is_banned_product,
    material_from_source,
    normalize_candidate,
)


class CatalogRulesTests(unittest.TestCase):
    def test_category_quotas_total_150(self):
        self.assertEqual(
            CATEGORY_QUOTAS,
            {
                "kits": 20,
                "molds": 30,
                "cutting": 25,
                "mixing": 25,
                "packaging": 25,
                "business": 25,
            },
        )
        self.assertEqual(sum(CATEGORY_QUOTAS.values()), 150)

    def test_rejects_raw_ingredients_and_finished_soap(self):
        for title in (
            "Lavender Fragrance Oil",
            "Shea Butter Melt & Pour Soap Base",
            "Sodium Hydroxide Lye",
            "Handmade Oatmeal Soap Bar",
        ):
            self.assertTrue(is_banned_product({"title": title, "description": ""}))

    def test_accepts_tool_only_kit(self):
        self.assertFalse(
            is_banned_product(
                {
                    "title": "Cold Process Soap Making Tool Kit",
                    "description": "Scale, thermometer, bowls, mold and cutter. Ingredients not included.",
                }
            )
        )

    def test_material_must_come_from_source_text(self):
        self.assertEqual(
            material_from_source(
                {
                    "title": "Rectangle Soap Mold",
                    "description": "Flexible food-grade silicone construction.",
                    "tags": [],
                }
            ),
            "Food-grade silicone",
        )
        self.assertIsNone(
            material_from_source(
                {"title": "Studio Tool", "description": "Useful for makers.", "tags": []}
            )
        )

    def test_normalized_candidate_keeps_source_provenance(self):
        result = normalize_candidate(
            {
                "source": {
                    "site": "Fixture Shop",
                    "url": "https://fixture.example/products/rectangle-mold",
                    "productId": "101",
                    "capturedAt": "2026-07-27T00:00:00Z",
                },
                "title": "Rectangle Silicone Soap Mold",
                "description": "Food-grade silicone. 8 x 3 x 2.5 inches.",
                "productType": "Molds",
                "tags": ["soap", "silicone"],
                "images": ["https://cdn.fixture.example/mold.jpg"],
                "variantItems": [
                    {
                        "sourceId": "201",
                        "title": "1 pc",
                        "options": {"Amount": "1 pc"},
                        "sku": "MOLD-1",
                        "price": 12.5,
                        "compareAt": None,
                        "available": True,
                    }
                ],
            }
        )
        self.assertEqual(result["material"], "Food-grade silicone")
        self.assertEqual(result["category"], "molds")
        self.assertEqual(result["source"]["productId"], "101")
        self.assertEqual(result["variantItems"][0]["sku"], "MOLD-1")


if __name__ == "__main__":
    unittest.main()
```

- [ ] **Step 2: Run the tests and verify RED**

Run:

```powershell
python -m unittest scraper.tests.test_catalog -v
```

Expected: import failure for `scraper.catalog`.

- [ ] **Step 3: Implement the minimal pure catalog module**

Implement:

```python
CATEGORY_QUOTAS = {
    "kits": 20,
    "molds": 30,
    "cutting": 25,
    "mixing": 25,
    "packaging": 25,
    "business": 25,
}

BANNED_PATTERNS = (
    r"\bsoap bar\b",
    r"\bfinished soap\b",
    r"\bsoap base\b",
    r"\blye\b",
    r"\bsodium hydroxide\b",
    r"\bfragrance\b",
    r"\bessential oil\b",
    r"\bmica\b",
    r"\bcolorant\b",
    r"\bglitter\b",
    r"\bbutter\b",
)

MATERIAL_PATTERNS = (
    (r"food[- ]grade silicone", "Food-grade silicone"),
    (r"\bsilicone\b", "Silicone"),
    (r"stainless steel", "Stainless steel"),
    (r"\bhdpe\b", "HDPE"),
    (r"\bpolypropylene\b", "Polypropylene"),
    (r"\bkraft\b", "Kraft paperboard"),
    (r"\bglassine\b", "Glassine paper"),
    (r"\bacrylic\b", "Acrylic"),
    (r"\bhardwood\b|\bbirch\b|\bwood(?:en)?\b", "Wood"),
    (r"\bnylon\b", "Nylon"),
    (r"\baluminum\b", "Aluminum"),
    (r"\bmetal\b", "Metal"),
    (r"\bplastic\b", "Plastic"),
)
```

`normalize_candidate()` must clean HTML, reject banned products, derive material only from title/description/tags, normalize variants, require a positive price and source URL, derive category by explicit keyword rules, and return `None` for incomplete records.

- [ ] **Step 4: Run the tests and verify GREEN**

Run:

```powershell
python -m unittest scraper.tests.test_catalog -v
```

Expected: all catalog tests pass.

### Task 2: Public Source Adapters

**Files:**
- Create: `scraper/tests/fixtures/shopify-products.json`
- Create: `scraper/tests/fixtures/woocommerce-products.json`
- Create: `scraper/tests/test_sources.py`
- Create: `scraper/sources.py`
- Create: `scraper/sites/catalog-sources.json`

- [ ] **Step 1: Save minimal source fixtures**

The Shopify fixture contains one product with `id`, `title`, `handle`, `body_html`, `product_type`, `tags`, `options`, `variants`, and `images`. The WooCommerce fixture contains one Store API product with `id`, `name`, `slug`, `permalink`, `sku`, `description`, `prices`, `images`, `attributes`, and `is_purchasable`.

- [ ] **Step 2: Write failing adapter tests**

```python
import json
import unittest
from pathlib import Path

from scraper.sources import normalize_shopify_product, normalize_woocommerce_product


FIXTURES = Path(__file__).parent / "fixtures"


class SourceAdapterTests(unittest.TestCase):
    def test_shopify_variants_keep_sku_price_and_options(self):
        product = json.loads((FIXTURES / "shopify-products.json").read_text("utf-8"))["products"][0]
        result = normalize_shopify_product(
            "Fixture Shopify",
            "https://fixture-shopify.example",
            product,
            "2026-07-27T00:00:00Z",
        )
        self.assertEqual(result["variantItems"][0]["sku"], "RECT-1")
        self.assertEqual(result["variantItems"][0]["options"], {"Amount": "1 pc"})
        self.assertEqual(result["source"]["url"], "https://fixture-shopify.example/products/rectangle-mold")

    def test_woocommerce_minor_units_become_dollars(self):
        product = json.loads((FIXTURES / "woocommerce-products.json").read_text("utf-8"))[0]
        result = normalize_woocommerce_product(
            "Fixture Woo",
            "https://fixture-woo.example",
            product,
            "2026-07-27T00:00:00Z",
        )
        self.assertEqual(result["variantItems"][0]["price"], 298.0)
        self.assertEqual(result["source"]["url"], product["permalink"])


if __name__ == "__main__":
    unittest.main()
```

- [ ] **Step 3: Run adapter tests and verify RED**

Run:

```powershell
python -m unittest scraper.tests.test_sources -v
```

Expected: import failure for `scraper.sources`.

- [ ] **Step 4: Implement adapters and retry behavior**

`scraper/sources.py` must expose these concrete contracts:

- `fetch_json(url, *, session=None, tries=4, delay=1.0)` returns decoded JSON or raises `SourceBlockedError`/`SourceFetchError`.
- `iter_shopify_products(source, *, session=None)` yields every unique product from configured collection or all-products endpoints.
- `iter_woocommerce_products(source, *, session=None)` paginates the Store API until the returned page is shorter than `per_page`.
- `normalize_shopify_product(site_name, base_url, product, captured_at)` returns the normalized raw record exercised by the fixture test.
- `normalize_woocommerce_product(site_name, base_url, product, captured_at)` converts minor currency units using `currency_minor_unit` and returns the same normalized raw shape.

Retry only transient network errors and `5xx` responses with exponential backoff. Raise a source-blocked exception immediately for `401`, `403`, `429`, CAPTCHA content, or login walls.

- [ ] **Step 5: Add exact approved source endpoints**

Create `scraper/sites/catalog-sources.json` with:

```json
{
  "delay": 0.6,
  "sources": [
    {
      "name": "Wholesale Supplies Plus",
      "type": "shopify",
      "baseUrl": "https://www.wholesalesuppliesplus.com",
      "collections": [
        "soap-molds",
        "equipment",
        "equipment-tools",
        "soap-packaging",
        "bags-boxes",
        "soap-making-tools"
      ]
    },
    {
      "name": "CustomCraftTools",
      "type": "shopify",
      "baseUrl": "https://customcrafttools.com",
      "allProducts": true
    },
    {
      "name": "LiluSoapTools",
      "type": "shopify",
      "baseUrl": "https://lilusoaptools.com",
      "allProducts": true
    },
    {
      "name": "SoapEquipment",
      "type": "woocommerce",
      "baseUrl": "https://soapequipment.com",
      "endpoint": "/wp-json/wc/store/v1/products"
    },
    {
      "name": "Modish",
      "type": "woocommerce",
      "baseUrl": "https://modish.co.nz",
      "endpoint": "/wp-json/wc/store/v1/products"
    }
  ]
}
```

- [ ] **Step 6: Run adapter tests and verify GREEN**

Run:

```powershell
python -m unittest scraper.tests.test_sources -v
```

Expected: all adapter tests pass without network access.

### Task 3: Image Quality Pipeline

**Files:**
- Create: `scraper/tests/test_images.py`
- Create: `scraper/images.py`

- [ ] **Step 1: Write failing image tests**

Use Pillow to create temporary `1200x1200` and `400x400` fixture images. Assert:

```python
self.assertTrue(validate_image(hd_path).accepted)
self.assertFalse(validate_image(thumbnail_path).accepted)
self.assertEqual(validate_image(thumbnail_path).reason, "below_minimum_resolution")
self.assertFalse(is_allowed_image_url("https://cdn.example/watermark-product.jpg"))
self.assertFalse(is_allowed_image_url("https://cdn.example/logo-overlay.png"))
```

Also assert `convert_to_webp()` preserves `1200x1200` dimensions and writes WebP.

- [ ] **Step 2: Run tests and verify RED**

Run:

```powershell
python -m unittest scraper.tests.test_images -v
```

Expected: import failure for `scraper.images`.

- [ ] **Step 3: Implement image validation and conversion**

Define `MIN_LONG_EDGE = 1000`, `MAX_IMAGES_PER_PRODUCT = 6`, and
`WATERMARK_HINTS = ("watermark", "logo-overlay", "sample", "thumbnail", "_thumb", "/thumb/")`.

Implement these concrete contracts:

- `rank_image_urls(urls)` removes duplicates and ranks original/non-thumbnail assets first.
- `is_allowed_image_url(url)` rejects empty, data, watermark, overlay, sample, logo, and thumbnail URLs.
- `validate_image(path)` returns an immutable result containing `accepted`, `reason`, `width`, `height`, and decoded format.
- `download_product_images(record, staging_dir, *, session=None)` saves at most six accepted source images and returns relative staged paths plus rejection reasons.
- `convert_to_webp(source_path, destination_path)` preserves source dimensions and writes RGB/RGBA WebP with `quality=88` and `method=6`.

Use `Image.open(path).verify()` followed by a second open for dimensions and conversion.

- [ ] **Step 4: Run tests and verify GREEN**

Run:

```powershell
python -m unittest scraper.tests.test_images -v
```

Expected: all image tests pass.

### Task 4: Deterministic Selection and Scrape CLI

**Files:**
- Modify: `scraper/tests/test_catalog.py`
- Modify: `scraper/scrape_products.py`
- Modify: `scraper/catalog.py`

- [ ] **Step 1: Add failing exact-quota selection tests**

Generate candidates with deterministic source IDs for all six categories, include duplicates and extra low-quality records, then assert:

```python
selected, report = select_catalog(candidates)
self.assertEqual(len(selected), 150)
self.assertEqual(
    {category: sum(p["category"] == category for p in selected) for category in CATEGORY_QUOTAS},
    CATEGORY_QUOTAS,
)
self.assertEqual(len({p["source"]["url"] for p in selected}), 150)
self.assertEqual([p["id"] for p in selected], list(range(1, 151)))
```

Add an underfilled-category case and assert `CatalogQuotaError` includes the exact missing category and count.

- [ ] **Step 2: Run selection tests and verify RED**

Run:

```powershell
python -m unittest scraper.tests.test_catalog -v
```

Expected: failure because `select_catalog` and `CatalogQuotaError` are missing.

- [ ] **Step 3: Implement deterministic selection**

Rank candidates by:

1. Complete source SKU and variant SKUs.
2. Confirmed material and at least two source specifications.
3. Available default variant.
4. Number and resolution of accepted images.
5. Stable source name, source product ID, and normalized title tie-breakers.

Select each source product once, satisfy quotas in the order declared by `CATEGORY_QUOTAS`, assign IDs `1..150`, and generate stable unique slugs.

- [ ] **Step 4: Replace the existing scraper CLI**

The CLI must support:

```powershell
python scraper/scrape_products.py --config scraper/sites/catalog-sources.json --out scraper/out
```

It loads configured adapters, normalizes and rejects candidates, downloads images into staging, applies exact selection, and writes:

- `scraper/out/raw_products.json`
- `scraper/out/scrape-report.json`
- `scraper/out/staged-images/`

It exits nonzero without touching `data/products.js` when quotas are underfilled.

- [ ] **Step 5: Run all scraper unit tests**

Run:

```powershell
python -m unittest discover -s scraper/tests -v
```

Expected: all tests pass.

### Task 5: Atomic Replacement Importer

**Files:**
- Create: `scraper/tests/test_import_products.py`
- Modify: `scraper/import_products.py`

- [ ] **Step 1: Write failing importer transaction tests**

Create a temporary project tree with an existing `data/products.js` and existing image marker. Test:

```python
result = import_catalog(raw_path, project_root, replace=True)
self.assertEqual(result["catalog_total"], 150)
self.assertFalse((project_root / "assets/img/products/old-marker.svg").exists())
self.assertTrue((project_root / "scraper/out/backup/data/products.js").exists())
```

For an invalid 149-product catalog, assert the importer raises before promotion and the original catalog and image marker remain byte-for-byte unchanged.

- [ ] **Step 2: Run importer tests and verify RED**

Run:

```powershell
python -m unittest scraper.tests.test_import_products -v
```

Expected: failure because `import_catalog` and replacement mode are missing.

- [ ] **Step 3: Implement staged promotion and rollback**

Implement these concrete contracts:

- `build_site_product(candidate, product_id, project_root)` maps one normalized source record to the complete site schema in the approved design.
- `validate_site_catalog(products, project_root)` raises a descriptive validation exception unless the catalog has exact quotas, unique identifiers, valid variants, provenance, specifications, and accepted images.
- `import_catalog(raw_path, project_root, *, replace)` refuses `replace=False`, builds staging output, validates it, backs up the old catalog/images, promotes the staged files, and returns the import report.

Write staged output beneath `scraper/out/staging/`, back up the previous `data/products.js` and `assets/img/products/`, promote with same-volume renames, and restore the backup on promotion failure. Emit `scraper/out/import-report.json` with category totals, rejection counts, checksum, and image totals.

- [ ] **Step 4: Run importer tests and full Python suite**

Run:

```powershell
python -m unittest discover -s scraper/tests -v
```

Expected: all tests pass.

### Task 6: Variant Resolution Through `api.js`

**Files:**
- Create: `tests/js/api-products.test.js`
- Modify: `assets/js/api.js`

- [ ] **Step 1: Write failing Node tests**

Load `assets/js/api.js` inside a `vm` context with fixture `window.SCS_PRODUCTS`, an in-memory `localStorage`, and a minimal `document`. Assert:

```javascript
const chosen = SCS.products.resolveVariant(product, { Amount: '5 pc', Color: 'Blue' });
assert.equal(chosen.sku, 'SOAP-5-BLUE');
assert.equal(chosen.price, 42.5);
assert.equal(chosen.available, true);

SCS.cart.add(product.id, chosen.sourceId, 2);
const line = SCS.cart.lines()[0];
assert.equal(line.variantId, chosen.sourceId);
assert.equal(line.variantSku, 'SOAP-5-BLUE');
assert.deepEqual(line.variantOptions, { Amount: '5 pc', Color: 'Blue' });
assert.equal(line.price, 42.5);
```

- [ ] **Step 2: Run the Node test and verify RED**

Run:

```powershell
node --test tests/js/api-products.test.js
```

Expected: failure because `resolveVariant` and variant-aware cart fields are missing.

- [ ] **Step 3: Implement minimal API behavior**

Add:

```javascript
resolveVariant(product, selections = {}) {
  const items = product.variantItems || [];
  return items.find(item =>
    Object.entries(selections).every(([name, value]) => item.options?.[name] === value)
  ) || items.find(item => item.available) || items[0] || {
    sourceId: product.sku,
    sku: product.sku,
    price: product.price,
    compareAt: product.compareAt,
    available: product.stock > 0,
    options: { [product.variants.name]: product.variants.options[0] },
  };
}
```

Update `cart.add()` to resolve the supplied variant ID, use the variant price, and store `variantId`, `variantSku`, `variantOptions`, and a human-readable variant label. Preserve legacy calls from product cards by resolving the default variant.

- [ ] **Step 4: Run the Node test and verify GREEN**

Run:

```powershell
node --test tests/js/api-products.test.js
```

Expected: all Node tests pass.

### Task 7: Product Page and Shop Integration

**Files:**
- Modify: `assets/js/product.js`
- Modify: `assets/js/shop.js`

- [ ] **Step 1: Capture the failing browser behavior**

Serve the current site and open a fixture imported product containing two variant groups. Verify the current page renders only `p.variants`, does not change SKU/price, and shows fixed mock reviews. Save the pre-fix screenshot to `output/playwright/product-variant-red.png`.

- [ ] **Step 2: Implement real galleries and variant controls**

Use:

```javascript
const gallery = p.gallery?.length ? p.gallery : [p.image];
const groups = p.variantGroups?.length ? p.variantGroups : [p.variants];
const selections = Object.fromEntries(groups.map(group => [group.name, group.options[0]]));
```

Render one button group per real option group. On selection, call `SCS.products.resolveVariant(p, selections)` and update displayed price, compare-at price, SKU, button disabled state, and source-backed `availability`. Pass the selected `sourceId` to `SCS.cart.add()`.

Render source reviews only if real review data exists. Otherwise show `No reviews yet for this product.` Remove the three fixed review records and unsupported “maker-tested” product claims.

- [ ] **Step 3: Remove direct catalog global access**

Change the Shop filter fallback from:

```javascript
[...new Set(SCS_PRODUCTS.map(p => p.sub))]
```

to:

```javascript
[...new Set(SCS.products.all().map(p => p.sub))]
```

- [ ] **Step 4: Run JS syntax and unit checks**

Run:

```powershell
Get-ChildItem assets/js,data,tools -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }
node --test tests/js/api-products.test.js
```

Expected: every command exits zero.

### Task 8: Scrape, Review, and Replace the Live Catalog

**Files:**
- Generate: `scraper/out/raw_products.json`
- Generate: `scraper/out/scrape-report.json`
- Generate: `scraper/out/contact-sheet-*.jpg`
- Generate: `assets/img/products/<category>/*.webp`
- Generate: `data/products.js`
- Generate: `scraper/out/import-report.json`

- [ ] **Step 1: Run the approved public-source scrape**

Run:

```powershell
python scraper/scrape_products.py --config scraper/sites/catalog-sources.json --out scraper/out
```

Expected: exit zero, at least 150 accepted candidates, and no underfilled category.

- [ ] **Step 2: Inspect the scrape report**

Confirm the report contains no banned ingredient or finished-soap products, exactly satisfiable quotas, valid source URLs, and no blocked source required for quota completion.

- [ ] **Step 3: Generate and inspect main-image contact sheets**

Generate six category contact sheets with product title and source site captions. Inspect every tile for watermarks, unrelated products, collages dominated by text, and low-resolution artifacts. Add rejected source product IDs to the source configuration deny list and rerun the scrape until every accepted main image passes.

- [ ] **Step 4: Run the replacement importer**

Run:

```powershell
python scraper/import_products.py --raw scraper/out/raw_products.json --replace
```

Expected report:

```json
{
  "catalog_total": 150,
  "per_category": {
    "kits": 20,
    "molds": 30,
    "cutting": 25,
    "mixing": 25,
    "packaging": 25,
    "business": 25
  }
}
```

- [ ] **Step 5: Confirm generated data uses only local relative images**

Run:

```powershell
rg -n '"image": "https?://' data/products.js
rg -n '[A-Za-z]:\\\\|file://' data/products.js
```

Expected: both searches return no matches.

### Task 9: Catalog and Static-Site Validation

**Files:**
- Create: `tools/validate-catalog.py`

- [ ] **Step 1: Write the validator**

The validator loads `data/products.js`, asserts exact quotas, unique IDs/slugs/SKUs/variant SKUs, required provenance/material/spec fields, banned-title absence, relative image paths, referenced file existence, Pillow decoding, and the 1,000-pixel main-image threshold.

- [ ] **Step 2: Run all non-browser validation**

Run:

```powershell
python -m unittest discover -s scraper/tests -v
node --test tests/js/api-products.test.js
python tools/validate-catalog.py
Get-ChildItem assets/js,data,tools -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }
@'
from pathlib import Path
from xml.etree import ElementTree
for path in Path("assets").rglob("*.svg"):
    ElementTree.parse(path)
print("SVG XML OK")
'@ | python -
```

Expected: all tests pass, catalog validation reports 150 valid products, all JavaScript syntax checks exit zero, and SVG parsing prints `SVG XML OK`.

### Task 10: HTTP and Headless Chrome Acceptance

**Files:**
- Generate: `output/playwright/*.png`

- [ ] **Step 1: Start the local preview server**

Run:

```powershell
python -m http.server 8827 --bind 127.0.0.1
```

- [ ] **Step 2: Verify all 20 pages return HTTP 200**

Check:

```text
index.html
shop.html
product.html
cart.html
checkout.html
login.html
register.html
account.html
learn.html
article.html
community.html
about.html
contact.html
privacy.html
terms.html
refunds.html
shipping.html
cookies.html
accessibility.html
disclaimer.html
```

Derive the first valid imported product slug with:

```powershell
$productSlug = node -e "global.window={};require('./data/products.js');process.stdout.write(window.SCS_PRODUCTS[0].slug)"
```

Use `product.html?slug=$productSlug` for the product-detail check. Expected: 20 of 20 responses are HTTP 200.

- [ ] **Step 3: Capture all desktop screenshots**

Use the Playwright CLI wrapper in headless Chromium, navigate to every page, check console errors and failed local requests, and save screenshots beneath `output/playwright/desktop/`.

- [ ] **Step 4: Capture mobile critical-flow screenshots**

At a 375-pixel viewport, capture Shop, Product, Cart, and Checkout beneath `output/playwright/mobile/`.

- [ ] **Step 5: Verify a real variant/cart flow**

Open a multi-variant product, select a non-default option, verify visible price and SKU change, add it to the cart, open the cart drawer, and verify the selected variant label and price match.

- [ ] **Step 6: Review screenshots for visual regressions**

Inspect all screenshots for blank SVG regions, missing images, watermarks, broken grids, overflow, clipped mobile navigation, and unescaped `&` text.

- [ ] **Step 7: Run one final fresh verification batch**

Repeat Task 9 validation plus the 20-page HTTP check after the browser review fixes. Completion requires fresh zero-failure output from this final run.
