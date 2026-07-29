# Static SEO baseline design

## Goal

Make SoapCraft Studio's public, static pages easier to index and share without changing its product catalog, API contract, checkout behavior, or visual design.

## Scope

- Add page-specific, factual `meta[name="description"]` plus domain-independent Open Graph and Twitter text metadata to each of the 20 static HTML pages.
- Add a root `robots.txt` that prevents indexing of account and transactional pages.
- Defer canonical URLs, Open Graph URLs/images, and `sitemap.xml` until the deployment domain is supplied.
- Add automated tests for metadata completeness, the absence of guessed deployment URLs, and robots exclusions.

## URL policy and deployment handoff

- The production domain is not yet available, so this phase intentionally emits no canonical or social URL/image metadata and no sitemap. It must not publish a guessed or placeholder origin.
- Site navigation and all internal asset/page references remain relative, preserving the project constraint.
- After the deployment domain is supplied, a follow-up SEO task will add absolute canonical and social URLs and produce `sitemap.xml` for the agreed public page set. `index.html` will canonicalize to `/`.
- `product.html` and `article.html` will remain generic routes. Their query-string detail states will not be enumerated in the sitemap until the site exposes stable per-product or per-article document URLs.

## Indexing policy

The eventual sitemap will include the homepage, shop, generic product and article routes, Learn, community/resources, about, contact, and the root-level policy pages. It will exclude login, registration, account, cart, and checkout.

`robots.txt` permits crawling by default and disallows the five account/transactional routes. Its `Sitemap` directive will be added with the final absolute URL during deployment. It does not attempt to block query parameters, which will be handled by canonical URLs in the follow-up task.

## Metadata policy

- Titles already present remain the source of the document title.
- Descriptions are unique, concise, and limited to verifiable site facts. They do not add reviews, sales figures, customer stories, delivery guarantees, or unsupported claims.
- Open Graph uses `website` for static pages and mirrors each title and description with the site name. Twitter uses `summary` and mirrors the same factual content.
- `og:url`, `og:image`, `twitter:image`, and `summary_large_image` are deferred until an absolute deployed URL can be verified.

## Implementation boundaries

- This work changes HTML document heads, root `robots.txt`, and dedicated test files only.
- It does not alter `assets/js/api.js`, page data flow, `data/products.js`, generated product assets, or source-image provenance.
- Policy documents remain in the root directory.

## Verification

Tests will first fail against the missing artifacts, then assert:

1. Every static page has a description and the agreed domain-independent Open Graph and Twitter metadata.
2. No page emits a guessed canonical, Open Graph URL, or social image URL before deployment.
3. Robots disallows the agreed non-indexable routes without advertising an unverified sitemap URL.
4. The future sitemap membership policy remains explicit and testable when the deployment domain is supplied.

The complete existing JS/Python test suites and syntax checks will run after implementation. HTTP checks will confirm every HTML page plus the new root artifact are served successfully.
