#!/usr/bin/env python3
"""Atomically replace the SoapCraft Studio catalog with selected real products."""

from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
import tempfile
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from scraper.catalog import CATEGORY_QUOTAS, clean_text, slugify
from scraper.content_policy import (
    find_copy_violations,
    sanitize_product_description,
    sanitize_product_title,
)


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_RAW = PROJECT_ROOT / "scraper" / "out" / "raw_products.json"
DEFAULT_PRODUCTS = PROJECT_ROOT / "data" / "products.js"
DEFAULT_IMAGES = PROJECT_ROOT / "assets" / "img" / "products"
DEFAULT_BACKUPS = PROJECT_ROOT / "scraper" / "out" / "backup"

SUBCATEGORIES = {
    "kits": ("Beginner Kits", "Studio Kits", "Business Kits"),
    "molds": ("Shape Molds", "Loaf Molds", "Designer Molds"),
    "cutting": ("Wire Cutters", "Knives & Slicers", "Guides & Rulers"),
    "mixing": ("Mixing", "Temperature", "Stirring"),
    "packaging": ("Soap Boxes", "Labels & Stickers", "Gift Packaging"),
    "business": ("Organization", "Market Display", "Shipping"),
}


def _subcategory(category: str, title: str, index: int) -> str:
    text = title.casefold()
    rules = {
        "kits": (
            (r"beginner|starter|basic", 0),
            (r"business|commercial|professional|production", 2),
        ),
        "molds": (
            (r"cavity|round|oval|flower|heart|shape", 0),
            (r"loaf|slab|wood", 1),
        ),
        "cutting": (
            (r"wire|multi.bar", 0),
            (r"guide|ruler|mitre|box", 2),
        ),
        "mixing": (
            (r"therm|temperature", 1),
            (r"spatula|whisk|stir|spoon", 2),
        ),
        "packaging": (
            (r"label|sticker|band", 1),
            (r"gift|bag|wrap|ribbon|pouch", 2),
        ),
        "business": (
            (r"display|stand|rack|shelf", 1),
            (r"ship|mailer|carton", 2),
        ),
    }
    import re

    for pattern, option in rules[category]:
        if re.search(pattern, text):
            return SUBCATEGORIES[category][option]
    return SUBCATEGORIES[category][index % len(SUBCATEGORIES[category])]


def _relative_asset(path: Path, project_root: Path) -> str:
    return path.relative_to(project_root).as_posix()


def _validate_raw(records: list[dict[str, Any]]) -> None:
    if len(records) != sum(CATEGORY_QUOTAS.values()):
        raise ValueError(f"expected 150 selected records, received {len(records)}")
    counts = Counter(clean_text(record.get("category")) for record in records)
    if dict(counts) != CATEGORY_QUOTAS:
        raise ValueError(
            f"selected category quotas differ: {dict(sorted(counts.items()))}"
        )
    seen_sources: set[str] = set()
    for record in records:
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
        category = clean_text(record["category"])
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


def _backup_existing(
    products_path: Path, images_dir: Path, backup_root: Path
) -> Path:
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    backup = backup_root / stamp
    backup.mkdir(parents=True, exist_ok=False)
    if products_path.exists():
        shutil.copy2(products_path, backup / "products.js")
    if images_dir.exists():
        shutil.copytree(images_dir, backup / "product-images")
    return backup


def _atomic_commit(
    staged_products: Path,
    staged_images: Path,
    products_path: Path,
    images_dir: Path,
) -> None:
    old_products = products_path.with_name(products_path.name + ".pre-import")
    old_images = images_dir.with_name(images_dir.name + ".pre-import")
    if old_products.exists() or old_images.exists():
        raise RuntimeError("stale pre-import rollback target exists")

    products_moved = False
    images_moved = False
    try:
        if products_path.exists():
            os.replace(products_path, old_products)
            products_moved = True
        if images_dir.exists():
            os.replace(images_dir, old_images)
            images_moved = True
        products_path.parent.mkdir(parents=True, exist_ok=True)
        images_dir.parent.mkdir(parents=True, exist_ok=True)
        os.replace(staged_products, products_path)
        os.replace(staged_images, images_dir)
    except Exception:
        if products_path.exists():
            products_path.unlink()
        if images_dir.exists():
            shutil.rmtree(images_dir)
        if products_moved:
            os.replace(old_products, products_path)
        if images_moved:
            os.replace(old_images, images_dir)
        raise
    else:
        old_products.unlink(missing_ok=True)
        if old_images.exists():
            shutil.rmtree(old_images)


def import_catalog(
    *,
    raw_path: Path = DEFAULT_RAW,
    products_path: Path = DEFAULT_PRODUCTS,
    images_dir: Path = DEFAULT_IMAGES,
    backup_root: Path = DEFAULT_BACKUPS,
) -> dict[str, Any]:
    raw_path = Path(raw_path).resolve()
    products_path = Path(products_path).resolve()
    images_dir = Path(images_dir).resolve()
    backup_root = Path(backup_root).resolve()
    project_root = products_path.parent.parent.resolve()
    if not products_path.is_relative_to(project_root):
        raise ValueError("products output escaped project root")
    if not images_dir.is_relative_to(project_root):
        raise ValueError("image output escaped project root")

    records = json.loads(raw_path.read_text(encoding="utf-8"))
    if not isinstance(records, list):
        raise ValueError("raw catalog must be a JSON array")
    _validate_raw(records)
    backup = _backup_existing(products_path, images_dir, backup_root)

    temporary = Path(tempfile.mkdtemp(prefix=".catalog-import-", dir=project_root))
    try:
        staged_products = temporary / "data" / "products.js"
        staged_images = temporary / "assets" / "img" / "products"
        catalog = _build_site_catalog(
            records,
            stage_images=staged_images,
            final_images=images_dir,
            project_root=project_root,
        )
        _write_products(staged_products, catalog)
        _atomic_commit(
            staged_products, staged_images, products_path, images_dir
        )
    finally:
        if temporary.exists():
            shutil.rmtree(temporary)

    per_category = {
        category: sum(item["category"] == category for item in catalog)
        for category in CATEGORY_QUOTAS
    }
    return {
        "catalogTotal": len(catalog),
        "perCategory": per_category,
        "backup": str(backup),
        "productsPath": str(products_path),
        "imagesPath": str(images_dir),
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--raw", type=Path, default=DEFAULT_RAW)
    parser.add_argument("--products", type=Path, default=DEFAULT_PRODUCTS)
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
        images_dir=args.images,
        backup_root=args.backup_root,
    )
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
