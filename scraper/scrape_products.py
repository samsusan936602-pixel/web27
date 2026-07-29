#!/usr/bin/env python3
"""Collect, validate, and stage a complete SoapCraft Studio product catalog."""

from __future__ import annotations

import argparse
import json
import math
import shutil
import sys
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any, Callable, Iterable

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from scraper.catalog import (
    CATALOG_SIZE,
    CATEGORY_IDS,
    CatalogSizeError,
    category_from_source,
    is_banned_product,
    is_catalog_relevant,
    material_from_source,
    normalize_candidate,
    select_catalog,
)
from scraper.images import download_product_images
from scraper.sources import (
    SourceError,
    enrich_record_from_html,
    fetch_html,
    iter_generic_products,
    iter_shopify_products,
    iter_woocommerce_products,
    normalize_generic_product,
    normalize_shopify_product,
    normalize_woocommerce_product,
    utc_now,
)


Adapter = Callable[[dict[str, Any]], Iterable[dict[str, Any]]]
DEFAULT_ADAPTERS: dict[str, Adapter] = {
    "generic": iter_generic_products,
    "shopify": iter_shopify_products,
    "woocommerce": iter_woocommerce_products,
}


def _adapter_record(
    source: dict[str, Any],
    product: dict[str, Any],
    captured_at: str,
) -> dict[str, Any]:
    if source["type"] == "shopify":
        return normalize_shopify_product(
            source["name"], source["baseUrl"], product, captured_at
        )
    if source["type"] == "woocommerce":
        return normalize_woocommerce_product(
            source["name"], source["baseUrl"], product, captured_at
        )
    if source["type"] == "generic":
        return normalize_generic_product(
            source["name"], source["baseUrl"], product, captured_at
        )
    raise ValueError(f"unsupported source type: {source['type']}")


def collect_source_candidates(
    config: dict[str, Any],
    *,
    adapters: dict[str, Adapter] | None = None,
    captured_at: str | None = None,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    adapters = adapters or DEFAULT_ADAPTERS
    captured_at = captured_at or utc_now()
    denied = set(config.get("denyProductIds") or [])
    candidates: list[dict[str, Any]] = []
    report: dict[str, Any] = {"capturedAt": captured_at, "sources": {}}

    for configured_source in config.get("sources") or []:
        source = dict(configured_source)
        source.setdefault("delay", config.get("delay", 0.6))
        source_report = {
            "fetched": 0,
            "accepted": 0,
            "denied": 0,
            "rejected": 0,
            "error": None,
        }
        report["sources"][source["name"]] = source_report
        adapter = adapters.get(source.get("type"))
        if adapter is None:
            source_report["error"] = f"unsupported source type: {source.get('type')}"
            continue
        try:
            for product in adapter(source):
                source_report["fetched"] += 1
                product_id = str(product.get("id") or "")
                deny_key = f"{source['name']}:{product_id}"
                if deny_key in denied:
                    source_report["denied"] += 1
                    continue
                raw_record = _adapter_record(source, product, captured_at)
                if (
                    source.get("enrichProductPages")
                    and category_from_source(raw_record)
                    and not is_banned_product(raw_record)
                    and material_from_source(raw_record) is None
                ):
                    raw_record = enrich_record_from_html(
                        raw_record, fetch_html(raw_record["source"]["url"])
                    )
                category_override = (
                    source.get("categoryOverrides") or {}
                ).get(product_id)
                if category_override:
                    raw_record["category"] = category_override
                normalized = normalize_candidate(raw_record)
                if normalized is None:
                    source_report["rejected"] += 1
                    continue
                candidates.append(normalized)
                source_report["accepted"] += 1
        except SourceError as exc:
            source_report["error"] = str(exc)

    report["normalizedCandidates"] = len(candidates)
    report["normalizedPerCategory"] = dict(
        sorted(Counter(record["category"] for record in candidates).items())
    )
    return candidates, report


def shortlist_candidates(
    candidates: list[dict[str, Any]], extra_per_category: int = 20
) -> list[dict[str, Any]]:
    """Bound image downloads using observed categories, not fixed quotas."""
    shortlisted: list[dict[str, Any]] = []
    active_categories = [
        category
        for category in CATEGORY_IDS
        if any(item["category"] == category for item in candidates)
    ]
    base_per_category = math.ceil(
        CATALOG_SIZE / max(1, len(active_categories))
    )
    for category in active_categories:
        pool = sorted(
            (item for item in candidates if item["category"] == category),
            key=lambda item: (
                -len(item.get("specs") or {}),
                -len(item.get("images") or []),
                item["source"]["site"].casefold(),
                item["source"]["productId"],
                item["title"].casefold(),
            ),
        )
        shortlisted.extend(pool[: base_per_category + extra_per_category])
    return shortlisted


def download_shortlist(
    candidates: list[dict[str, Any]],
    staging_dir: Path,
    *,
    max_workers: int = 8,
    max_images_per_product: int = 4,
    downloader: Callable[..., dict[str, Any]] = download_product_images,
) -> list[dict[str, Any]]:
    """Download independent candidate images concurrently while preserving order."""
    def download_one(candidate: dict[str, Any]) -> dict[str, Any]:
        try:
            return downloader(
                candidate,
                staging_dir,
                max_images=max_images_per_product,
            )
        except Exception as exc:
            failed = dict(candidate)
            failed["localImages"] = []
            failed["imageMeta"] = []
            failed["imageRejections"] = [
                {"url": "", "reason": f"pipeline_error:{type(exc).__name__}"}
            ]
            return failed

    with ThreadPoolExecutor(max_workers=max(1, max_workers)) as executor:
        return list(executor.map(download_one, candidates))


def merge_candidates(
    existing: list[dict[str, Any]],
    incoming: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """Append newly normalized sources without changing earlier source records."""
    merged = list(existing)
    seen = {
        str((item.get("source") or {}).get("url") or "").casefold()
        for item in existing
    }
    for item in incoming:
        source_url = str((item.get("source") or {}).get("url") or "").casefold()
        if source_url and source_url not in seen:
            merged.append(item)
            seen.add(source_url)
    return merged


def filter_denied_candidates(
    candidates: list[dict[str, Any]],
    denied: set[str],
    denied_source_categories: set[str] | None = None,
) -> list[dict[str, Any]]:
    denied_source_categories = denied_source_categories or set()
    return [
        item
        for item in candidates
        if (
            f"{(item.get('source') or {}).get('site', '')}:"
            f"{(item.get('source') or {}).get('productId', '')}"
        )
        not in denied
        and (
            f"{(item.get('source') or {}).get('site', '')}:"
            f"{item.get('category', '')}"
        )
        not in denied_source_categories
    ]


def refresh_candidate_materials(
    candidates: list[dict[str, Any]],
    category_overrides: dict[str, str] | None = None,
) -> list[dict[str, Any]]:
    category_overrides = category_overrides or {}
    refreshed = []
    for item in candidates:
        updated = dict(item)
        source = updated.get("source") or {}
        override_key = f"{source.get('site', '')}:{source.get('productId', '')}"
        inferred = category_from_source({**updated, "category": ""})
        category = (
            inferred
            or category_overrides.get(override_key)
            or updated.get("category")
        )
        if not category or not is_catalog_relevant(updated, category):
            continue
        updated["category"] = category
        material = material_from_source(updated)
        if material:
            updated["material"] = material
            updated["specs"] = {
                **(updated.get("specs") or {}),
                "Material": material,
            }
        refreshed.append(updated)
    return refreshed


def _write_json(path: Path, value: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(value, ensure_ascii=False, indent=2), encoding="utf-8"
    )


def run_scrape(
    config_path: Path,
    out_dir: Path,
    *,
    metadata_only: bool,
    reuse_metadata: bool = False,
    append_metadata: bool = False,
) -> int:
    config = json.loads(config_path.read_text(encoding="utf-8"))
    out_dir.mkdir(parents=True, exist_ok=True)
    candidate_cache = out_dir / "normalized-candidates.json"
    if reuse_metadata:
        candidates = json.loads(candidate_cache.read_text(encoding="utf-8"))
        report = {
            "capturedAt": utc_now(),
            "sources": {"metadata cache": {"fetched": len(candidates), "error": None}},
            "normalizedCandidates": len(candidates),
            "normalizedPerCategory": dict(
                sorted(Counter(item["category"] for item in candidates).items())
            ),
            "reusedMetadata": True,
        }
    else:
        candidates, report = collect_source_candidates(config)
        if append_metadata and candidate_cache.exists():
            existing = json.loads(candidate_cache.read_text(encoding="utf-8"))
            report["newNormalizedCandidates"] = len(candidates)
            candidates = merge_candidates(existing, candidates)
            report["appendedToExistingCandidates"] = len(existing)
            report["normalizedCandidates"] = len(candidates)
            report["normalizedPerCategory"] = dict(
                sorted(Counter(item["category"] for item in candidates).items())
            )
        _write_json(candidate_cache, candidates)

    candidates = filter_denied_candidates(
        candidates,
        set(config.get("denyProductIds") or []),
        set(config.get("denySourceCategories") or []),
    )
    candidates = refresh_candidate_materials(
        candidates,
        config.get("categoryOverrides") or {},
    )
    report["normalizedCandidates"] = len(candidates)
    report["normalizedPerCategory"] = dict(
        sorted(Counter(item["category"] for item in candidates).items())
    )

    if metadata_only:
        _write_json(out_dir / "scrape-report.json", report)
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return 0

    staging_dir = (out_dir / "staged-images").resolve()
    expected_parent = out_dir.resolve()
    if staging_dir.parent != expected_parent:
        raise RuntimeError("staging image directory escaped scraper output")
    if staging_dir.exists() and not reuse_metadata:
        shutil.rmtree(staging_dir)
    staging_dir.mkdir(parents=True, exist_ok=True)

    shortlisted = shortlist_candidates(
        candidates,
        extra_per_category=int(config.get("shortlistExtraPerCategory", 20)),
    )
    with_images = []
    downloaded = download_shortlist(
        shortlisted,
        staging_dir,
        max_workers=int(config.get("imageWorkers", 8)),
        max_images_per_product=int(config.get("maxImagesPerProduct", 4)),
    )
    for index, enriched in enumerate(downloaded, start=1):
        candidate = shortlisted[index - 1]
        if enriched.get("localImages"):
            with_images.append(enriched)
        print(
            f"[{index:03}/{len(shortlisted):03}] "
            f"{candidate['category']:<10} {candidate['title'][:64]} "
            f"images={len(enriched.get('localImages') or [])}"
        )

    report["shortlisted"] = len(shortlisted)
    report["withAcceptedImages"] = len(with_images)
    report["imageAcceptedPerCategory"] = dict(
        sorted(Counter(record["category"] for record in with_images).items())
    )
    try:
        selected, selection_report = select_catalog(with_images)
    except CatalogSizeError as exc:
        report["selectionError"] = {"missingTotal": exc.missing}
        _write_json(out_dir / "scrape-report.json", report)
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return 2

    report["selection"] = selection_report
    _write_json(out_dir / "raw_products.json", selected)
    _write_json(out_dir / "scrape-report.json", report)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    print(f"Selected catalog: {len(selected)} products")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--config",
        required=True,
        type=Path,
        help="catalog source configuration JSON",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=Path(__file__).resolve().parent / "out",
        help="scraper output directory",
    )
    parser.add_argument(
        "--metadata-only",
        action="store_true",
        help="collect and report normalized metadata without downloading images",
    )
    parser.add_argument(
        "--reuse-metadata",
        action="store_true",
        help="reuse normalized-candidates.json and valid staged images",
    )
    parser.add_argument(
        "--append-metadata",
        action="store_true",
        help="append configured source candidates to the existing metadata cache",
    )
    args = parser.parse_args()
    if args.reuse_metadata and args.append_metadata:
        parser.error("--reuse-metadata and --append-metadata are mutually exclusive")
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")
    return run_scrape(
        args.config,
        args.out,
        metadata_only=args.metadata_only,
        reuse_metadata=args.reuse_metadata,
        append_metadata=args.append_metadata,
    )


if __name__ == "__main__":
    sys.exit(main())
