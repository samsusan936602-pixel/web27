"""Validate the imported storefront catalog and local reference contract."""

from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path
from urllib.parse import unquote, urlsplit

from bs4 import BeautifulSoup
from PIL import Image

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from scraper.catalog import CATALOG_SIZE, CATEGORY_IDS


ROOT = Path(__file__).resolve().parents[1]
PRODUCTS_PATH = ROOT / "data" / "products.js"
POLICY_PAGES = {
    "accessibility.html",
    "cookies.html",
    "disclaimer.html",
    "privacy.html",
    "refunds.html",
    "shipping.html",
    "terms.html",
}
EXTERNAL_SCHEMES = {"http", "https", "mailto", "tel", "data", "javascript"}


def load_products(path: Path = PRODUCTS_PATH) -> list[dict]:
    text = path.read_text(encoding="utf-8")
    match = re.fullmatch(
        r"\s*window\.SCS_PRODUCTS\s*=\s*(\[.*\])\s*;?\s*",
        text,
        re.DOTALL,
    )
    if not match:
        raise AssertionError("data/products.js does not contain SCS_PRODUCTS JSON")
    return json.loads(match.group(1))


def _validate_products(products: list[dict]) -> dict:
    assert len(products) == CATALOG_SIZE, (
        f"expected {CATALOG_SIZE} products, got {len(products)}"
    )
    counts = Counter(product["category"] for product in products)
    assert set(counts).issubset(CATEGORY_IDS), f"unknown categories: {dict(counts)}"
    assert [product["id"] for product in products] == list(range(1, 151))
    assert len({product["slug"] for product in products}) == 150
    assert len({product["source"]["url"] for product in products}) == 150

    variant_skus: list[str] = []
    image_paths: set[str] = set()
    min_edge = None
    for product in products:
        assert product["title"].strip()
        assert product["description"].strip()
        assert product["processingTime"].strip()
        assert product["material"].strip()
        assert product["specs"].get("Material") == product["material"]
        assert product["rating"] == 0 and product["reviews"] == 0
        assert product["source"]["url"].startswith(("http://", "https://"))
        assert product["source"]["site"].strip()
        assert product["source"]["productId"].strip()
        assert product["variantGroups"]
        assert product["variantItems"]
        assert product["imageMeta"]

        for variant in product["variantItems"]:
            sku = str(variant["sku"]).strip()
            assert sku, f"missing variant SKU: {product['title']}"
            assert float(variant["price"]) > 0
            assert variant["options"]
            variant_skus.append(sku)

        for image_ref in product["gallery"]:
            assert image_ref.startswith("assets/img/products/")
            assert not image_ref.startswith(("/", "\\")) and ":" not in image_ref
            assert image_ref.endswith(".webp")
            image_path = ROOT / Path(image_ref)
            assert image_path.exists(), f"missing image: {image_ref}"
            with Image.open(image_path) as image:
                width, height = image.size
                assert max(width, height) >= 1000, (
                    f"image below 1000px: {image_ref} ({width}x{height})"
                )
                min_edge = min(min_edge or max(width, height), max(width, height))
            image_paths.add(image_ref)

        assert product["image"] in product["gallery"]
        for meta in product["imageMeta"]:
            assert meta["path"] in product["gallery"]
            assert meta["sourceUrl"].startswith(("http://", "https://"))
            assert max(int(meta["width"]), int(meta["height"])) >= 1000

    assert not any(sku.startswith("SCS-") for sku in variant_skus)
    product_assets = list((ROOT / "assets" / "img" / "products").rglob("*"))
    assert not any(path.suffix.lower() == ".svg" for path in product_assets)
    assert len(image_paths) >= CATALOG_SIZE
    assert (
        len(list((ROOT / "assets" / "img" / "products").rglob("*.webp")))
        == len(image_paths)
    )
    return {
        "products": len(products),
        "categories": dict(counts),
        "variantSkus": len(variant_skus),
        "images": len(image_paths),
        "minimumLongEdge": min_edge,
    }


def _local_reference(value: str) -> str | None:
    value = value.strip()
    if not value or value.startswith(("#", "//")):
        return None
    parsed = urlsplit(value)
    if parsed.scheme.casefold() in EXTERNAL_SCHEMES:
        return None
    assert not re.match(r"^[A-Za-z]:[\\/]", value), (
        f"absolute Windows path in page reference: {value}"
    )
    assert not parsed.path.startswith(("/", "\\")), (
        f"root-absolute local page reference: {value}"
    )
    return unquote(parsed.path) or None


def _validate_pages() -> dict:
    pages = sorted(ROOT.glob("*.html"))
    assert len(pages) == 20, f"expected 20 root HTML pages, got {len(pages)}"
    assert POLICY_PAGES.issubset({page.name for page in pages})

    references = 0
    for page in pages:
        soup = BeautifulSoup(page.read_text(encoding="utf-8"), "html.parser")
        for node in soup.select("[src], [href]"):
            attribute = "src" if node.has_attr("src") else "href"
            local = _local_reference(str(node.get(attribute) or ""))
            if not local:
                continue
            references += 1
            target = (page.parent / local).resolve()
            assert ROOT.resolve() in (target, *target.parents), (
                f"reference escaped project: {page.name} -> {local}"
            )
            assert target.exists(), f"broken local reference: {page.name} -> {local}"

    direct_storage = []
    for path in [*pages, *(ROOT / "assets" / "js").glob("*.js")]:
        if path.name == "api.js":
            continue
        if "localStorage" in path.read_text(encoding="utf-8"):
            direct_storage.append(path.relative_to(ROOT).as_posix())
    assert not direct_storage, (
        "localStorage used outside assets/js/api.js: "
        + ", ".join(direct_storage)
    )
    return {
        "pages": len(pages),
        "policyPagesAtRoot": len(POLICY_PAGES),
        "localReferences": references,
    }


def validate() -> dict:
    return {
        "catalog": _validate_products(load_products()),
        "site": _validate_pages(),
    }


def main() -> int:
    print(json.dumps(validate(), ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
