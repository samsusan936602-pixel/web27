#!/usr/bin/env python3
"""Atomically replace the SoapCraft Studio catalog with selected real products."""

from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from scraper.catalog import (
    CATALOG_SIZE,
    CATEGORY_IDS,
    category_from_source,
    clean_text,
    processing_time_from_source,
    slugify,
)
from scraper.content_policy import (
    find_copy_violations,
    sanitize_product_description,
    sanitize_product_title,
)


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_RAW = PROJECT_ROOT / "scraper" / "out" / "raw_products.json"
DEFAULT_PRODUCTS = PROJECT_ROOT / "data" / "products.js"
DEFAULT_CATEGORIES = PROJECT_ROOT / "data" / "categories.js"
DEFAULT_IMAGES = PROJECT_ROOT / "assets" / "img" / "products"
DEFAULT_BACKUPS = PROJECT_ROOT / "scraper" / "out" / "backup"

SUBCATEGORIES = {
    "kits": ("Decorating Kits", "Tool Kits"),
    "molds": ("Shape Molds", "Loaf & Slab Molds", "Texture & Column Molds"),
    "cutting": ("Wire Cutters", "Knives & Slicers", "Finishing Tools"),
    "mixing": ("Mixing & Stirring", "Temperature", "Measuring & Pouring"),
    "packaging": ("Soap Boxes", "Labels & Bands", "Bags & Fill"),
    "business": ("Production Organization", "Curing & Storage"),
}

CATEGORY_PRESENTATION = {
    "kits": {
        "name": "Soap Making Kits",
        "blurb": "Multi-piece tool and decorating sets sold together.",
    },
    "molds": {
        "name": "Soap Molds",
        "blurb": "Silicone, wood and HDPE molds for bars, loaves and slabs.",
    },
    "cutting": {
        "name": "Soap Cutting Tools",
        "blurb": "Wire cutters, slicers and finishing tools for consistent bars.",
    },
    "mixing": {
        "name": "Mixing & Batch Tools",
        "blurb": "Mixing, measuring, pouring and temperature tools.",
    },
    "packaging": {
        "name": "Packaging Supplies",
        "blurb": "Boxes, bands, bags and fill for finished soap bars.",
    },
    "business": {
        "name": "Commercial Production",
        "blurb": "Production organization, curing and storage equipment.",
    },
}


def _subcategory(category: str, title: str, index: int) -> str:
    del index
    text = title.casefold()
    rules = {
        "kits": (
            (r"decorat", 0),
        ),
        "molds": (
            (r"cavity|round|oval|flower|heart|shape", 0),
            (r"texture|column|mat", 2),
            (r"loaf|slab|wood|hdpe|tall|skinny|premium|basic", 1),
        ),
        "cutting": (
            (r"wire|multi.bar", 0),
            (r"bevel|planer|trim|file", 2),
        ),
        "mixing": (
            (r"therm|temperature", 1),
            (r"pot|pitcher|beaker|cup|ladle|scoop|measur|pour", 2),
        ),
        "packaging": (
            (r"\bbox", 0),
            (r"label|sticker|band", 1),
            (r"gift|bag|wrap|ribbon|pouch|fill|shred", 2),
        ),
        "business": (
            (r"tray|rack|shelf|curing|storage", 1),
        ),
    }
    import re

    for pattern, option in rules[category]:
        if re.search(pattern, text):
            return SUBCATEGORIES[category][option]
    return SUBCATEGORIES[category][-1]


def _relative_asset(path: Path, project_root: Path) -> str:
    return path.relative_to(project_root).as_posix()


def _validate_raw(records: list[dict[str, Any]]) -> None:
    if len(records) != CATALOG_SIZE:
        raise ValueError(
            f"expected {CATALOG_SIZE} selected records, received {len(records)}"
        )
    seen_sources: set[str] = set()
    for record in records:
        category = category_from_source(record)
        if category not in CATEGORY_IDS:
            raise ValueError(
                f"{record.get('title')}: unsupported catalog category {category!r}"
            )
        source = record.get("source") or {}
        source_url = clean_text(source.get("url"))
        if not source_url or source_url in seen_sources:
            raise ValueError(f"duplicate or missing source URL: {source_url!r}")
        seen_sources.add(source_url)
        if not clean_text(record.get("title")):
            raise ValueError("selected product has no title")
        if not record.get("variantItems"):
            raise ValueError(f"{record.get('title')}: no usable variants")
        local_images = [Path(path) for path in record.get("localImages") or []]
        if not local_images or any(not path.is_file() for path in local_images):
            raise ValueError(f"{record.get('title')}: staged image is missing")


def _build_site_catalog(
    records: list[dict[str, Any]],
    *,
    stage_images: Path,
    final_images: Path,
    project_root: Path,
) -> list[dict[str, Any]]:
    catalog: list[dict[str, Any]] = []
    for index, record in enumerate(records, start=1):
        category = category_from_source(record)
        if category not in CATEGORY_IDS:
            raise ValueError(
                f"{record.get('title')}: unable to determine product category"
            )
        source = dict(record.get("source") or {})
        source_site = clean_text(source.get("site"))
        title = sanitize_product_title(
            clean_text(record["title"]),
            source_site,
        )
        base_slug = clean_text(record.get("slug")) or slugify(title)
        slug = f"{base_slug}-{index}"
        destination_dir = stage_images / category
        destination_dir.mkdir(parents=True, exist_ok=True)

        gallery: list[str] = []
        image_meta: list[dict[str, Any]] = []
        source_meta = {
            str(Path(item.get("path", "")).resolve()): item
            for item in (record.get("imageMeta") or [])
        }
        for image_index, raw_path in enumerate(record["localImages"], start=1):
            source_path = Path(raw_path)
            destination = destination_dir / f"{slug}-{image_index}.webp"
            shutil.copy2(source_path, destination)
            final_path = final_images / category / destination.name
            relative = _relative_asset(final_path, project_root)
            gallery.append(relative)
            meta = source_meta.get(str(source_path.resolve()), {})
            image_meta.append(
                {
                    "path": relative,
                    "sourceUrl": clean_text(meta.get("sourceUrl")),
                    "width": int(meta.get("width") or 0),
                    "height": int(meta.get("height") or 0),
                }
            )

        variants = [dict(item) for item in record["variantItems"]]
        default = next(
            (item for item in variants if item.get("available")), variants[0]
        )
        groups = [dict(group) for group in (record.get("variantGroups") or [])]
        if not groups:
            groups = [{"name": "Option", "options": ["Standard"]}]
        price = round(float(default["price"]), 2)
        compare_at = default.get("compareAt")
        compare_at = (
            round(float(compare_at), 2)
            if compare_at and float(compare_at) > price
            else None
        )
        available = any(item.get("available") for item in variants)
        sku = clean_text(default.get("sku"))
        specs = {
            clean_text(key): clean_text(value)
            for key, value in (record.get("specs") or {}).items()
            if clean_text(key) and clean_text(value)
        }
        material = clean_text(record.get("material"))
        description = sanitize_product_description(
            clean_text(record.get("description")),
            source_site,
            title=title,
            material=material,
            specs=specs,
        )
        violations = find_copy_violations(title, description, source_site)
        if violations:
            raise ValueError(
                f"{title}: buyer-visible copy violates policy: "
                + ", ".join(violations)
            )

        catalog.append(
            {
                "id": index,
                "sku": sku,
                "slug": slug,
                "title": title,
                "category": category,
                "sub": _subcategory(category, title, index),
                "price": price,
                "compareAt": compare_at,
                "rating": 0,
                "reviews": 0,
                "stock": 1 if available else 0,
                "availability": "In stock" if available else "Out of stock",
                "badge": None,
                "image": gallery[0],
                "gallery": gallery,
                "imageMeta": image_meta,
                "variants": {
                    "name": clean_text(groups[0].get("name")) or "Option",
                    "options": list(groups[0].get("options") or ["Standard"]),
                },
                "variantGroups": groups,
                "variantItems": variants,
                "specs": specs,
                "material": material,
                "description": description,
                "processingTime": processing_time_from_source(record),
                "seo": clean_text(
                    f"{title} soap making {category} {record.get('material', '')}"
                ),
                "source": source,
            }
        )
    return catalog


def _write_products(path: Path, catalog: list[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(catalog, ensure_ascii=False, indent=2)
    path.write_text(f"window.SCS_PRODUCTS = {payload};\n", encoding="utf-8")


def _read_categories(path: Path) -> list[dict[str, Any]]:
    prefix = "window.SCS_CATEGORIES = "
    source = path.read_text(encoding="utf-8").strip()
    if not source.startswith(prefix) or not source.endswith(";"):
        raise ValueError(f"{path}: unsupported category catalog wrapper")
    categories = json.loads(source[len(prefix):-1])
    if not isinstance(categories, list):
        raise ValueError(f"{path}: categories payload must be an array")
    return categories


def _build_site_categories(
    existing: list[dict[str, Any]],
    catalog: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    source = {clean_text(item.get("id")): dict(item) for item in existing}
    categories: list[dict[str, Any]] = []
    for category_id in CATEGORY_IDS:
        products = [item for item in catalog if item["category"] == category_id]
        item = source.get(category_id, {"id": category_id})
        presentation = CATEGORY_PRESENTATION[category_id]
        item.update(presentation)
        item["subs"] = [
            subcategory
            for subcategory in SUBCATEGORIES[category_id]
            if any(product["sub"] == subcategory for product in products)
        ]
        item["count"] = len(products)
        prices = [float(product["price"]) for product in products]
        item["price"] = (
            [round(min(prices), 2), round(max(prices), 2)]
            if prices
            else [0, 0]
        )
        categories.append(item)
    return categories


def _write_categories(path: Path, categories: list[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(categories, ensure_ascii=False, indent=2)
    path.write_text(f"window.SCS_CATEGORIES = {payload};\n", encoding="utf-8")


def _backup_existing(
    products_path: Path,
    categories_path: Path,
    images_dir: Path,
    backup_root: Path,
) -> Path:
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    backup = backup_root / stamp
    backup.mkdir(parents=True, exist_ok=False)
    if products_path.exists():
        shutil.copy2(products_path, backup / "products.js")
    if categories_path.exists():
        shutil.copy2(categories_path, backup / "categories.js")
    if images_dir.exists():
        shutil.copytree(images_dir, backup / "product-images")
    return backup


def _atomic_commit(
    staged_products: Path,
    staged_categories: Path,
    staged_images: Path,
    products_path: Path,
    categories_path: Path,
    images_dir: Path,
) -> None:
    old_products = products_path.with_name(products_path.name + ".pre-import")
    old_categories = categories_path.with_name(
        categories_path.name + ".pre-import"
    )
    old_images = images_dir.with_name(images_dir.name + ".pre-import")
    if old_products.exists() or old_categories.exists() or old_images.exists():
        raise RuntimeError("stale pre-import rollback target exists")

    products_moved = False
    categories_moved = False
    images_moved = False
    try:
        if products_path.exists():
            os.replace(products_path, old_products)
            products_moved = True
        if categories_path.exists():
            os.replace(categories_path, old_categories)
            categories_moved = True
        if images_dir.exists():
            os.replace(images_dir, old_images)
            images_moved = True
        products_path.parent.mkdir(parents=True, exist_ok=True)
        categories_path.parent.mkdir(parents=True, exist_ok=True)
        images_dir.parent.mkdir(parents=True, exist_ok=True)
        os.replace(staged_products, products_path)
        os.replace(staged_categories, categories_path)
        os.replace(staged_images, images_dir)
    except Exception:
        if products_path.exists():
            products_path.unlink()
        if categories_path.exists():
            categories_path.unlink()
        if images_dir.exists():
            shutil.rmtree(images_dir)
        if products_moved:
            os.replace(old_products, products_path)
        if categories_moved:
            os.replace(old_categories, categories_path)
        if images_moved:
            os.replace(old_images, images_dir)
        raise
    else:
        old_products.unlink(missing_ok=True)
        old_categories.unlink(missing_ok=True)
        if old_images.exists():
            shutil.rmtree(old_images)


def import_catalog(
    *,
    raw_path: Path = DEFAULT_RAW,
    products_path: Path = DEFAULT_PRODUCTS,
    categories_path: Path = DEFAULT_CATEGORIES,
    images_dir: Path = DEFAULT_IMAGES,
    backup_root: Path = DEFAULT_BACKUPS,
) -> dict[str, Any]:
    raw_path = Path(raw_path).resolve()
    products_path = Path(products_path).resolve()
    categories_path = Path(categories_path).resolve()
    images_dir = Path(images_dir).resolve()
    backup_root = Path(backup_root).resolve()
    project_root = products_path.parent.parent.resolve()
    if not products_path.is_relative_to(project_root):
        raise ValueError("products output escaped project root")
    if not categories_path.is_relative_to(project_root):
        raise ValueError("categories output escaped project root")
    if not images_dir.is_relative_to(project_root):
        raise ValueError("image output escaped project root")

    records = json.loads(raw_path.read_text(encoding="utf-8"))
    if not isinstance(records, list):
        raise ValueError("raw catalog must be a JSON array")
    _validate_raw(records)
    existing_categories = _read_categories(categories_path)
    backup = _backup_existing(
        products_path,
        categories_path,
        images_dir,
        backup_root,
    )

    temporary = Path(tempfile.mkdtemp(prefix=".catalog-import-", dir=project_root))
    try:
        staged_products = temporary / "data" / "products.js"
        staged_categories = temporary / "data" / "categories.js"
        staged_images = temporary / "assets" / "img" / "products"
        catalog = _build_site_catalog(
            records,
            stage_images=staged_images,
            final_images=images_dir,
            project_root=project_root,
        )
        _write_products(staged_products, catalog)
        categories = _build_site_categories(existing_categories, catalog)
        _write_categories(staged_categories, categories)
        _atomic_commit(
            staged_products,
            staged_categories,
            staged_images,
            products_path,
            categories_path,
            images_dir,
        )
    finally:
        if temporary.exists():
            shutil.rmtree(temporary)

    per_category = {
        category: sum(item["category"] == category for item in catalog)
        for category in CATEGORY_IDS
    }
    return {
        "catalogTotal": len(catalog),
        "perCategory": per_category,
        "backup": str(backup),
        "productsPath": str(products_path),
        "categoriesPath": str(categories_path),
        "imagesPath": str(images_dir),
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--raw", type=Path, default=DEFAULT_RAW)
    parser.add_argument("--products", type=Path, default=DEFAULT_PRODUCTS)
    parser.add_argument("--categories", type=Path, default=DEFAULT_CATEGORIES)
    parser.add_argument("--images", type=Path, default=DEFAULT_IMAGES)
    parser.add_argument("--backup-root", type=Path, default=DEFAULT_BACKUPS)
    parser.add_argument(
        "--replace",
        action="store_true",
        help="required acknowledgement that the existing 150-SKU catalog is replaced",
    )
    args = parser.parse_args()
    if not args.replace:
        parser.error("--replace is required for a full catalog replacement")
    report = import_catalog(
        raw_path=args.raw,
        products_path=args.products,
        categories_path=args.categories,
        images_dir=args.images,
        backup_root=args.backup_root,
    )
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
