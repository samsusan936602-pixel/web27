# Static SEO baseline design

## Goal

Make SoapCraft Studio's public, static pages easier to index and share without changing its product catalog, API contract, checkout behavior, or visual design.

## Scope

- Add page-specific, factual `meta[name="description"]`, canonical, Open Graph, and Twitter metadata to each of the 20 static HTML pages.
- Add a root `sitemap.xml` that contains only public indexable pages.
- Add a root `robots.txt` that points crawlers to that sitemap and prevents indexing of account and transactional pages.
- Add automated tests for metadata completeness, canonical URLs, sitemap membership, and robots exclusions.

## URL policy

- The production canonical origin is `https://soapcraftstudio.com`.
- Each static document has one canonical URL using its root-relative public path; `index.html` canonicalizes to `/`.
- Public pages use absolute canonical and social URLs as search engines require. Site navigation and all other internal asset/page references remain relative, preserving the project constraint.
- `product.html` and `article.html` stay indexable only as their generic route pages. Their query-string detail states are not enumerated in the sitemap, since the static deployment does not currently expose stable per-product or per-article document URLs.

## Indexing policy

The sitemap includes the homepage, shop, generic product and article routes, Learn, community/resources, about, contact, and the root-level policy pages. It excludes login, registration, account, cart, and checkout.

`robots.txt` permits crawling by default, disallows the five account/transactional routes, and advertises the sitemap. It does not attempt to block query parameters, which must be handled by canonical URLs.

## Metadata policy

- Titles already present remain the source of the document title.
- Descriptions are unique, concise, and limited to verifiable site facts. They do not add reviews, sales figures, customer stories, delivery guarantees, or unsupported claims.
- Open Graph uses `website` for static pages, mirrors title and description, supplies the canonical URL, site name, and a single existing real scene image. Twitter uses `summary_large_image` and mirrors the same factual content.
- No Open Graph image is introduced for pages without a suitable existing asset; the shared image path must be verified before implementation.

## Implementation boundaries

- This work changes HTML document heads plus root `sitemap.xml`, root `robots.txt`, and dedicated test files only.
- It does not alter `assets/js/api.js`, page data flow, `data/products.js`, generated product assets, or source-image provenance.
- Policy documents remain in the root directory.

## Verification

Tests will first fail against the missing artifacts, then assert:

1. Every static page has a description, canonical, Open Graph, and Twitter metadata.
2. Canonical URLs use the configured production origin and the homepage canonical is `/`.
3. Sitemap contains every agreed public page and excludes account/transactional pages.
4. Robots points to the sitemap and disallows the agreed non-indexable routes.

The complete existing JS/Python test suites and syntax checks will run after implementation. HTTP checks will confirm every HTML page plus both new root artifacts are served successfully.
