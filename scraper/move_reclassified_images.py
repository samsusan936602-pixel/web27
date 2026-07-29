#!/usr/bin/env python3
"""Move images for reclassified products based on their gallery paths."""

from __future__ import annotations

import json
import re
import shutil
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
PRODUCTS_PATH = PROJECT_ROOT / "data" / "products.js"
IMAGES_ROOT = PROJECT_ROOT / "assets" / "img" / "products"

def main() -> int:
    content = PRODUCTS_PATH.read_text(encoding="utf-8")
    m = re.search(r"window\.SCS_PRODUCTS\s*=\s*(\[.*?\]);", content, re.DOTALL)
    if not m:
        print("ERROR: could not parse products.js", file=sys.stderr)
        return 1
    products = json.loads(m.group(1))

    moves = 0
    for p in products:
        cat = p["category"]
        for img_path in (p.get("gallery") or []):
            # img_path is relative like "assets/img/products/molds/foo-49-1.webp"
            src = PROJECT_ROOT / img_path
            if not src.exists():
                continue
            # Check if the image is already in the right category dir
            expected_dir = IMAGES_ROOT / cat
            if src.parent == expected_dir:
                continue
            # Move to the correct category dir
            expected_dir.mkdir(parents=True, exist_ok=True)
            dst = expected_dir / src.name
            if dst.exists():
                src.unlink()
            else:
                shutil.move(str(src), str(dst))
            moves += 1
            # Update the product's gallery and image paths
            new_rel = "assets/img/products/{}/{}".format(cat, src.name)
            p["image"] = new_rel if p.get("image") == img_path else p.get("image")
            p["gallery"] = [
                new_rel if g == img_path else g
                for g in p["gallery"]
            ]

    print("Moved {} image files".format(moves))

    # Also update imageMeta paths
    for p in products:
        cat = p["category"]
        for meta in (p.get("imageMeta") or []):
            old_path = meta.get("path", "")
            if old_path and old_path.startswith("assets/img/products/"):
                parts = old_path.split("/")
                if len(parts) >= 5 and parts[3] != cat:
                    parts[3] = cat
                    meta["path"] = "/".join(parts)

    new_json = json.dumps(products, indent=2, ensure_ascii=False)
    new_content = content[: m.start(1)] + new_json + content[m.end(1):]
    PRODUCTS_PATH.write_text(new_content, encoding="utf-8")
    print("products.js updated with corrected image paths")
    return 0

if __name__ == "__main__":
    sys.exit(main())
