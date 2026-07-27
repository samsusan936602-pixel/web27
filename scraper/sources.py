"""Public catalog adapters used by the SoapCraft Studio scraper."""

from __future__ import annotations

import json
import html as html_module
import re
import time
from datetime import datetime, timezone
from typing import Any, Iterator
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

from scraper.catalog import clean_text


HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"
    ),
    "Accept": "application/json,text/plain;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}
BLOCKED_MARKERS = (
    "robot or human",
    "verify you are human",
    "access denied",
    "cf-chl-",
)


class SourceError(RuntimeError):
    """Base source failure."""


class SourceBlockedError(SourceError):
    """The source denied automated public access."""


class SourceFetchError(SourceError):
    """The source failed after bounded retries."""


def _looks_blocked(status_code: int, text: str) -> bool:
    lowered = text[:8000].lower()
    if status_code in (401, 403, 429):
        return True
    if any(marker in lowered for marker in BLOCKED_MARKERS):
        return True
    # Large storefront pages commonly load reCAPTCHA for checkout or forms.
    # Treat it as a block only when the response itself is a short challenge.
    return "captcha" in lowered and len(text) < 50000


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace(
        "+00:00", "Z"
    )


def fetch_json(
    url: str,
    *,
    session: requests.Session | None = None,
    tries: int = 4,
    delay: float = 1.0,
) -> Any:
    client = session or requests.Session()
    last_error: Exception | None = None
    for attempt in range(tries):
        try:
            response = client.get(url, headers=HEADERS, timeout=35)
            if _looks_blocked(response.status_code, response.text):
                raise SourceBlockedError(
                    f"source blocked request ({response.status_code}): {url}"
                )
            if response.status_code == 200:
                try:
                    return response.json()
                except ValueError as exc:
                    raise SourceFetchError(f"non-JSON response: {url}") from exc
            if response.status_code < 500:
                raise SourceFetchError(
                    f"source returned {response.status_code}: {url}"
                )
            last_error = SourceFetchError(
                f"source returned {response.status_code}: {url}"
            )
        except SourceBlockedError:
            raise
        except (requests.RequestException, SourceFetchError) as exc:
            last_error = exc
        if attempt + 1 < tries:
            time.sleep(delay * (2**attempt))
    raise SourceFetchError(f"failed after {tries} attempts: {url}") from last_error


def fetch_html(
    url: str,
    *,
    session: requests.Session | None = None,
    tries: int = 3,
    delay: float = 0.8,
) -> str:
    client = session or requests.Session()
    last_error: Exception | None = None
    for attempt in range(tries):
        try:
            response = client.get(url, headers=HEADERS, timeout=35)
            if _looks_blocked(response.status_code, response.text):
                raise SourceBlockedError(
                    f"source blocked request ({response.status_code}): {url}"
                )
            if response.status_code == 200:
                return response.text
            if response.status_code < 500:
                raise SourceFetchError(
                    f"source returned {response.status_code}: {url}"
                )
            last_error = SourceFetchError(
                f"source returned {response.status_code}: {url}"
            )
        except SourceBlockedError:
            raise
        except (requests.RequestException, SourceFetchError) as exc:
            last_error = exc
        if attempt + 1 < tries:
            time.sleep(delay * (2**attempt))
    raise SourceFetchError(f"failed after {tries} attempts: {url}") from last_error


def enrich_record_from_html(
    record: dict[str, Any], html_text: str
) -> dict[str, Any]:
    enriched = dict(record)
    soup = BeautifulSoup(html_text, "html.parser")
    sections = soup.select(
        ".woocommerce-product-details__short-description, "
        ".woocommerce-Tabs-panel--description, "
        ".product-description, #product-description, "
        "[itemprop='description'], main article .content-block"
    )
    detail_text = clean_text(" ".join(section.get_text(" ") for section in sections))
    original_description = clean_text(record.get("description"))
    enriched["description"] = clean_text(
        f"{original_description} {detail_text}"
    )

    specs = dict(record.get("specs") or {})
    for row in soup.select(
        "table.woocommerce-product-attributes tr, "
        "table.shop_attributes tr, table.specifications tr, table.specs tr"
    ):
        label = row.select_one(
            "th, .woocommerce-product-attributes-item__label, .spec-key"
        )
        value = row.select_one(
            "td, .woocommerce-product-attributes-item__value, .spec-value"
        )
        if label and value:
            key = clean_text(label.get_text(" "))
            text = clean_text(value.get_text(" "))
            if key and text:
                specs[key.rstrip(":")] = text
    enriched["specs"] = specs
    return enriched


def _shopify_endpoints(source: dict[str, Any], page: int) -> list[str]:
    base_url = source["baseUrl"].rstrip("/")
    if source.get("allProducts"):
        return [f"{base_url}/products.json?limit=250&page={page}"]
    return [
        f"{base_url}/collections/{handle}/products.json?limit=250&page={page}"
        for handle in source.get("collections", [])
    ]


def iter_shopify_products(
    source: dict[str, Any],
    *,
    session: requests.Session | None = None,
) -> Iterator[dict[str, Any]]:
    seen: set[str] = set()
    delay = float(source.get("delay", 0.0))
    base_url = source["baseUrl"].rstrip("/")
    for handle in source.get("productHandles") or []:
        endpoint = f"{base_url}/products/{handle}.json"
        payload = fetch_json(
            endpoint, session=session, delay=max(delay, 0.4)
        )
        product = payload.get("product") if isinstance(payload, dict) else None
        product_id = str(product.get("id") or "") if product else ""
        if product_id and product_id not in seen:
            seen.add(product_id)
            yield product
        if delay:
            time.sleep(delay)
    for endpoint_template in _shopify_endpoints(source, 1):
        page = 1
        while True:
            endpoint = endpoint_template.replace("page=1", f"page={page}")
            payload = fetch_json(endpoint, session=session, delay=max(delay, 0.4))
            products = payload.get("products", []) if isinstance(payload, dict) else []
            for product in products:
                product_id = str(product.get("id") or "")
                if product_id and product_id not in seen:
                    seen.add(product_id)
                    yield product
            if len(products) < 250:
                break
            page += 1
            if delay:
                time.sleep(delay)


def iter_woocommerce_products(
    source: dict[str, Any],
    *,
    session: requests.Session | None = None,
) -> Iterator[dict[str, Any]]:
    base_url = source["baseUrl"].rstrip("/")
    endpoint = source.get("endpoint", "/wp-json/wc/store/v1/products")
    page = 1
    seen: set[str] = set()
    delay = float(source.get("delay", 0.0))
    while True:
        separator = "&" if "?" in endpoint else "?"
        url = (
            f"{base_url}{endpoint}{separator}per_page=100&page={page}"
            "&orderby=id&order=asc"
        )
        payload = fetch_json(url, session=session, delay=max(delay, 0.4))
        products = payload if isinstance(payload, list) else []
        for product in products:
            product_id = str(product.get("id") or "")
            if product_id and product_id not in seen:
                seen.add(product_id)
                yield product
        if len(products) < 100:
            break
        page += 1
        if delay:
            time.sleep(delay)


def iter_generic_products(
    source: dict[str, Any],
    *,
    session: requests.Session | None = None,
) -> Iterator[dict[str, Any]]:
    """Yield explicitly configured public product pages without crawling a site."""
    delay = float(source.get("delay", 0.0))
    for url in source.get("productUrls") or []:
        html_text = fetch_html(
            str(url), session=session, delay=max(delay, 0.4)
        )
        slug = urlparse(str(url)).path.rstrip("/").split("/")[-1]
        yield {
            "id": slug or str(url),
            "url": str(url),
            "html": html_text,
        }
        if delay:
            time.sleep(delay)


def _shopify_options(
    product: dict[str, Any], variant: dict[str, Any]
) -> dict[str, str]:
    options: dict[str, str] = {}
    definitions = product.get("options") or []
    for index, definition in enumerate(definitions, start=1):
        name = clean_text(definition.get("name")) or f"Option {index}"
        value = clean_text(variant.get(f"option{index}"))
        if value and value.lower() != "default title":
            options[name] = value
    return options or {"Option": "Standard"}


def normalize_shopify_product(
    site_name: str,
    base_url: str,
    product: dict[str, Any],
    captured_at: str,
) -> dict[str, Any]:
    handle = clean_text(product.get("handle"))
    product_url = f"{base_url.rstrip('/')}/products/{handle}"
    variants = []
    for variant in product.get("variants") or []:
        variants.append(
            {
                "sourceId": str(variant.get("id") or ""),
                "title": clean_text(variant.get("title")) or "Standard",
                "options": _shopify_options(product, variant),
                "sku": clean_text(variant.get("sku")),
                "price": variant.get("price"),
                "compareAt": variant.get("compare_at_price"),
                "available": bool(variant.get("available", True)),
            }
        )
    images = [
        clean_text(image.get("src") if isinstance(image, dict) else image)
        for image in (product.get("images") or [])
    ]
    return {
        "source": {
            "site": site_name,
            "url": product_url,
            "productId": str(product.get("id") or ""),
            "capturedAt": captured_at,
        },
        "title": clean_text(product.get("title")),
        "description": clean_text(
            product.get("body_html") or product.get("description")
        ),
        "productType": clean_text(product.get("product_type")),
        "tags": list(product.get("tags") or []),
        "images": [url for url in images if url],
        "variantItems": variants,
        "specs": {},
    }


def _woo_price(prices: dict[str, Any], key: str) -> float | None:
    raw = prices.get(key)
    if raw in (None, ""):
        return None
    try:
        minor = int(prices.get("currency_minor_unit", 2))
        return round(float(raw) / (10**minor), minor)
    except (TypeError, ValueError):
        return None


def _woo_default_options(product: dict[str, Any]) -> dict[str, str]:
    options: dict[str, str] = {}
    for attribute in product.get("attributes") or []:
        terms = attribute.get("terms") or []
        if not terms:
            continue
        name = clean_text(attribute.get("name"))
        value = clean_text(terms[0].get("name"))
        if name and value:
            options[name] = value
    return options or {"Option": "Standard"}


def normalize_woocommerce_product(
    site_name: str,
    base_url: str,
    product: dict[str, Any],
    captured_at: str,
) -> dict[str, Any]:
    prices = product.get("prices") or {}
    price = _woo_price(prices, "price")
    compare_at = _woo_price(prices, "regular_price")
    if compare_at is not None and price is not None and compare_at <= price:
        compare_at = None
    images = [
        clean_text(image.get("src"))
        for image in (product.get("images") or [])
        if image.get("src")
    ]
    categories = [
        clean_text(category.get("name"))
        for category in (product.get("categories") or [])
        if category.get("name")
    ]
    product_url = clean_text(product.get("permalink")) or urljoin(
        f"{base_url.rstrip('/')}/", f"product/{clean_text(product.get('slug'))}/"
    )
    return {
        "source": {
            "site": site_name,
            "url": product_url,
            "productId": str(product.get("id") or ""),
            "capturedAt": captured_at,
        },
        "title": clean_text(product.get("name")),
        "description": clean_text(
            " ".join(
                (
                    str(product.get("short_description") or ""),
                    str(product.get("description") or ""),
                )
            )
        ),
        "productType": ", ".join(categories) or clean_text(product.get("type")),
        "tags": categories,
        "images": images,
        "variantItems": [
            {
                "sourceId": str(product.get("id") or ""),
                "title": " / ".join(_woo_default_options(product).values()),
                "options": _woo_default_options(product),
                "sku": clean_text(product.get("sku")),
                "price": price,
                "compareAt": compare_at,
                "available": bool(
                    product.get("is_purchasable", True)
                    and product.get("is_in_stock", True)
                ),
            }
        ],
        "specs": {},
    }


def _json_ld_product(value: Any) -> dict[str, Any] | None:
    if isinstance(value, list):
        for item in value:
            found = _json_ld_product(item)
            if found:
                return found
        return None
    if not isinstance(value, dict):
        return None
    node_type = value.get("@type")
    types = node_type if isinstance(node_type, list) else [node_type]
    if any(str(kind).casefold() == "product" for kind in types):
        return value
    for key in ("@graph", "mainEntity", "itemListElement"):
        found = _json_ld_product(value.get(key))
        if found:
            return found
    return None


def _generic_images(value: Any) -> list[str]:
    items = value if isinstance(value, list) else [value]
    images: list[str] = []
    for item in items:
        if isinstance(item, dict):
            url = item.get("contentUrl") or item.get("url")
        else:
            url = item
        text = clean_text(url)
        if text and text not in images:
            images.append(text)
    return images


def _generic_offer(value: Any) -> dict[str, Any]:
    if isinstance(value, list):
        return next((item for item in value if isinstance(item, dict)), {})
    return value if isinstance(value, dict) else {}


def _embedded_original_images(html_text: str) -> list[str]:
    matches = re.findall(
        r"https?:(?:\\?/){2}[^\"'<>\s]+original_img[^\"'<>\s]+",
        html_text,
        re.IGNORECASE,
    )
    images = []
    for match in matches:
        url = html_module.unescape(match).replace("\\/", "/").rstrip("\\")
        if url not in images:
            images.append(url)
    return images


def _bigcommerce_microdata_product(
    soup: BeautifulSoup,
    product: dict[str, Any],
    site_name: str,
    captured_at: str,
) -> dict[str, Any] | None:
    title_node = soup.select_one("h1.productView-title[itemprop='name']")
    price_node = soup.select_one("[itemprop='price'][content]")
    if not title_node or not price_node:
        return None

    title = clean_text(title_node.get_text(" "))
    sku_node = soup.select_one("[itemprop='sku']")
    sku = clean_text(
        sku_node.get("content") if sku_node and sku_node.get("content") else
        sku_node.get_text(" ") if sku_node else ""
    )
    product_id = clean_text(product.get("id")) or sku
    description_node = soup.select_one(
        ".productView-description[itemprop='description'], "
        ".productView-description"
    )
    description = clean_text(
        description_node.get_text(" ") if description_node else ""
    )

    images: list[str] = []
    for node in soup.select("[data-image-gallery-zoom-image-url]"):
        url = clean_text(node.get("data-image-gallery-zoom-image-url"))
        if url and url not in images:
            images.append(url)
    if not images:
        for node in soup.select(".productView-images img[data-src]"):
            url = clean_text(node.get("data-src"))
            url = re.sub(r"/stencil/\d+x\d+/", "/stencil/1280x1280/", url)
            if url and not url.endswith("/img/loading.svg") and url not in images:
                images.append(url)

    variant_items: list[dict[str, Any]] = []
    for group in soup.select("[data-product-attribute]"):
        group_label = group.select_one(
            ".form-label--alternate, .form-label--inlineSmall"
        )
        option_name = clean_text(
            group_label.get_text(" ") if group_label else "Option"
        ).replace("Required", "").rstrip(": ").strip() or "Option"
        for option in group.select("input[type='radio'][id]"):
            label = group.select_one(f"label[for='{option.get('id')}']")
            label_text = clean_text(label.get_text(" ") if label else "")
            match = re.search(r"\$\s*([0-9]+(?:\.[0-9]{1,2})?)", label_text)
            if not label_text or not match:
                continue
            source_id = clean_text(option.get("value")) or str(len(variant_items) + 1)
            option_value = re.sub(
                r"\s*-\s*\$\s*[0-9]+(?:\.[0-9]{1,2})?\s*$",
                "",
                label_text,
            )
            variant_items.append(
                {
                    "sourceId": source_id,
                    "title": option_value,
                    "options": {option_name: option_value},
                    "sku": f"{sku}-{source_id}" if sku else "",
                    "price": float(match.group(1)),
                    "compareAt": None,
                    "available": True,
                }
            )

    if not variant_items:
        try:
            price = float(price_node.get("content"))
        except (TypeError, ValueError):
            return None
        variant_items = [
            {
                "sourceId": sku or product_id,
                "title": "Standard",
                "options": {"Option": "Standard"},
                "sku": sku,
                "price": price,
                "compareAt": None,
                "available": True,
            }
        ]

    return {
        "source": {
            "site": site_name,
            "url": clean_text(product.get("url")),
            "productId": product_id,
            "capturedAt": captured_at,
        },
        "title": title,
        "description": description,
        "productType": "Product",
        "tags": [],
        "images": images,
        "variantItems": variant_items,
        "specs": {},
    }


def normalize_generic_product(
    site_name: str,
    base_url: str,
    product: dict[str, Any],
    captured_at: str,
) -> dict[str, Any]:
    """Normalize a public product page using its schema.org Product record."""
    del base_url
    soup = BeautifulSoup(str(product.get("html") or ""), "html.parser")
    structured: dict[str, Any] | None = None
    for script in soup.select("script[type='application/ld+json']"):
        try:
            structured = _json_ld_product(json.loads(script.get_text()))
        except (TypeError, ValueError, json.JSONDecodeError):
            continue
        if structured:
            break
    if not structured:
        fallback = _bigcommerce_microdata_product(
            soup,
            product,
            site_name,
            captured_at,
        )
        if fallback:
            return fallback
        raise SourceFetchError(
            f"no schema.org Product data: {product.get('url')}"
        )

    offer = _generic_offer(structured.get("offers"))
    price_raw = offer.get("price") or offer.get("lowPrice")
    try:
        price = float(price_raw) if price_raw not in (None, "") else None
    except (TypeError, ValueError):
        price = None
    availability = clean_text(offer.get("availability")).casefold()
    available = not any(
        marker in availability
        for marker in ("outofstock", "soldout", "discontinued")
    )

    specs: dict[str, str] = {}
    material = clean_text(structured.get("material"))
    if material:
        specs["Material"] = material
    properties = structured.get("additionalProperty") or []
    if isinstance(properties, dict):
        properties = [properties]
    for item in properties:
        if not isinstance(item, dict):
            continue
        name = clean_text(item.get("name"))
        value = clean_text(item.get("value"))
        if name and value:
            specs[name] = value
    for item in soup.select(".bb-specifications .attribute-values"):
        text = clean_text(item.get_text(" "))
        if ":" not in text:
            continue
        name, value = (clean_text(part) for part in text.split(":", 1))
        if name and value:
            specs[name] = value

    sku = clean_text(
        structured.get("sku")
        or structured.get("mpn")
        or structured.get("productID")
    )
    product_id = clean_text(product.get("id")) or sku
    title = clean_text(structured.get("name"))
    return {
        "source": {
            "site": site_name,
            "url": clean_text(product.get("url")),
            "productId": product_id,
            "capturedAt": captured_at,
        },
        "title": title,
        "description": clean_text(structured.get("description")),
        "productType": clean_text(
            structured.get("category") or structured.get("@type")
        ),
        "tags": [],
        "images": list(
            dict.fromkeys(
                _embedded_original_images(str(product.get("html") or ""))
                + _generic_images(structured.get("image"))
            )
        ),
        "variantItems": [
            {
                "sourceId": sku or product_id,
                "title": "Standard",
                "options": {"Option": "Standard"},
                "sku": sku,
                "price": price,
                "compareAt": None,
                "available": available,
            }
        ],
        "specs": specs,
    }
