#!/usr/bin/env python3
"""Sanitize buyer-visible copy in an existing SoapCraft catalog."""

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

from scraper.catalog import clean_text
from scraper.content_policy import (
    find_copy_violations,
    sanitize_product_description,
    sanitize_product_title,
)


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_PRODUCTS = PROJECT_ROOT / "data" / "products.js"
DEFAULT_BACKUPS = PROJECT_ROOT / "scraper" / "out" / "backup"
PREFIX = "window.SCS_PRODUCTS = "


def _read_catalog(path: Path) -> list[dict[str, Any]]:
    source = path.read_text(encoding="utf-8").strip()
    if not source.startswith(PREFIX) or not source.endswith(";"):
        raise ValueError(f"{path}: unsupported product catalog wrapper")
    payload = source[len(PREFIX):-1]
    catalog = json.loads(payload)
    if not isinstance(catalog, list):
        raise ValueError(f"{path}: catalog payload must be an array")
    return catalog


def _write_atomic(path: Path, catalog: list[dict[str, Any]]) -> None:
    payload = (
        PREFIX
        + json.dumps(catalog, ensure_ascii=False, indent=2)
        + ";\n"
    )
    path.parent.mkdir(parents=True, exist_ok=True)
    handle, temporary_name = tempfile.mkstemp(
        prefix=f".{path.name}.",
        suffix=".tmp",
        dir=path.parent,
    )
    temporary = Path(temporary_name)
    try:
        with os.fdopen(handle, "w", encoding="utf-8", newline="\n") as stream:
            stream.write(payload)
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


def sanitize_catalog_file(
    *,
    products_path: Path = DEFAULT_PRODUCTS,
    backup_root: Path = DEFAULT_BACKUPS,
    apply: bool = False,
) -> dict[str, Any]:
    products_path = Path(products_path).resolve()
    backup_root = Path(backup_root).resolve()
    original = _read_catalog(products_path)
    migrated: list[dict[str, Any]] = []
    changed = 0
    fallback_product_ids: list[Any] = []
    violation_report: list[dict[str, Any]] = []

    for product in original:
        updated = dict(product)
        source_site = clean_text((product.get("source") or {}).get("site"))
        title = sanitize_product_title(
            clean_text(product.get("title")),
            source_site,
        )
        description = sanitize_product_description(
            clean_text(product.get("description")),
            source_site,
            title=title,
            material=clean_text(product.get("material")),
            specs=product.get("specs") or {},
        )
        updated["title"] = title
        updated["description"] = description
        if (
            title != product.get("title")
            or description != product.get("description")
        ):
            changed += 1
        if len(description) < 80:
            fallback_product_ids.append(product.get("id"))
        violations = find_copy_violations(
            title,
            description,
            source_site,
        )
        if violations:
            violation_report.append(
                {
                    "id": product.get("id"),
                    "violations": violations,
                }
            )
        migrated.append(updated)

    if violation_report:
        raise ValueError(
            "sanitized catalog still contains copy violations: "
            + json.dumps(violation_report, ensure_ascii=False)
        )

    backup_path: Path | None = None
    if apply:
        stamp = datetime.now(timezone.utc).strftime(
            "copy-sanitize-%Y%m%dT%H%M%S%fZ"
        )
        backup_path = backup_root / stamp / "products.js"
        backup_path.parent.mkdir(parents=True, exist_ok=False)
        shutil.copy2(products_path, backup_path)
        _write_atomic(products_path, migrated)

    return {
        "catalogTotal": len(migrated),
        "changed": changed,
        "fallbackProductIds": fallback_product_ids,
        "violations": violation_report,
        "applied": apply,
        "backup": str(backup_path) if backup_path else None,
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--products", type=Path, default=DEFAULT_PRODUCTS)
    parser.add_argument("--backup-root", type=Path, default=DEFAULT_BACKUPS)
    parser.add_argument(
        "--apply",
        action="store_true",
        help="write the sanitized copy after making a timestamped backup",
    )
    args = parser.parse_args()
    report = sanitize_catalog_file(
        products_path=args.products,
        backup_root=args.backup_root,
        apply=args.apply,
    )
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
