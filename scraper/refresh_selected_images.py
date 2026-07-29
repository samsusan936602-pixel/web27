#!/usr/bin/env python3
"""Refresh authentic image galleries for the already-selected catalog."""

from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from scraper.images import MAX_IMAGES_PER_PRODUCT, download_product_images


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_RAW = PROJECT_ROOT / "scraper" / "out" / "raw_products.json"
DEFAULT_STAGING = PROJECT_ROOT / "scraper" / "out" / "staged-images"
DEFAULT_BACKUPS = PROJECT_ROOT / "scraper" / "out" / "backup"


def _write_json_atomic(path: Path, records: list[dict[str, Any]]) -> None:
    handle, temporary_name = tempfile.mkstemp(
        prefix=f".{path.name}.",
        suffix=".tmp",
        dir=path.parent,
    )
    temporary = Path(temporary_name)
    try:
        with os.fdopen(handle, "w", encoding="utf-8", newline="\n") as stream:
            json.dump(records, stream, ensure_ascii=False, indent=2)
            stream.write("\n")
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


def refresh_selected_images(
    *,
    raw_path: Path = DEFAULT_RAW,
    staging_dir: Path = DEFAULT_STAGING,
    backup_root: Path = DEFAULT_BACKUPS,
    max_images: int = 4,
    workers: int = 6,
    downloader: Callable[..., dict[str, Any]] = download_product_images,
    apply: bool = False,
) -> dict[str, Any]:
    raw_path = Path(raw_path).resolve()
    staging_dir = Path(staging_dir).resolve()
    backup_root = Path(backup_root).resolve()
    records = json.loads(raw_path.read_text(encoding="utf-8"))
    if not isinstance(records, list):
        raise ValueError("selected catalog must be a JSON array")

    limit = max(1, min(int(max_images), MAX_IMAGES_PER_PRODUCT))
    staging_dir.mkdir(parents=True, exist_ok=True)

    def refresh(record: dict[str, Any]) -> dict[str, Any]:
        try:
            updated = downloader(record, staging_dir, max_images=limit)
        except Exception as exc:
            updated = {
                **record,
                "imageRejections": [
                    {
                        "url": "",
                        "reason": f"pipeline_error:{type(exc).__name__}",
                    }
                ],
            }
        if not updated.get("localImages"):
            return record
        return updated

    with ThreadPoolExecutor(max_workers=max(1, int(workers))) as executor:
        refreshed = list(executor.map(refresh, records))

    backup_path: Path | None = None
    if apply:
        stamp = datetime.now(timezone.utc).strftime(
            "image-refresh-%Y%m%dT%H%M%S%fZ"
        )
        backup_path = backup_root / stamp / raw_path.name
        backup_path.parent.mkdir(parents=True, exist_ok=False)
        shutil.copy2(raw_path, backup_path)
        _write_json_atomic(raw_path, refreshed)

    image_counts = [len(record.get("localImages") or []) for record in refreshed]
    return {
        "catalogTotal": len(refreshed),
        "galleryImages": sum(image_counts),
        "multiImageProducts": sum(count > 1 for count in image_counts),
        "singleImageProducts": sum(count == 1 for count in image_counts),
        "rejectedImages": sum(
            len(record.get("imageRejections") or []) for record in refreshed
        ),
        "maxImagesPerProduct": limit,
        "applied": apply,
        "backup": str(backup_path) if backup_path else None,
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--raw", type=Path, default=DEFAULT_RAW)
    parser.add_argument("--staging", type=Path, default=DEFAULT_STAGING)
    parser.add_argument("--backup-root", type=Path, default=DEFAULT_BACKUPS)
    parser.add_argument("--max-images", type=int, default=4)
    parser.add_argument("--workers", type=int, default=6)
    parser.add_argument(
        "--apply",
        action="store_true",
        help="replace selected image metadata after making a backup",
    )
    args = parser.parse_args()
    report = refresh_selected_images(
        raw_path=args.raw,
        staging_dir=args.staging,
        backup_root=args.backup_root,
        max_images=args.max_images,
        workers=args.workers,
        apply=args.apply,
    )
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
