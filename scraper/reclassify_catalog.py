#!/usr/bin/env python3
"""Reclassify existing catalog products and move their images accordingly."""

from __future__ import annotations

import json
import re
import shutil
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
PRODUCTS_PATH = PROJECT_ROOT / "data" / "products.js"
IMAGES_ROOT = PROJECT_ROOT / "assets" / "img" / "products"
PREFIX = "window.SCS_PRODUCTS = "

KIT_PATTERNS = [
    r"\bkit\b",
    r"\bbundle\b",
    r"\bequipment pack\b",
    r"\btool set\b",
    r"\bdecorating set\b",
    r"\bcomplete tool set\b",
    r"\bset\s*\(\d+\)\s*\+",
    r"\b\d+-in-\d+\b.*\bset\b",
    r"\b2-in-1\b.*\bset\b",
    r"\bcutting strings\b.*\bpack\b",
    r"\bmeasuring cups\b.*\bpack\b",
]

BIZ_PATTERNS = [
    r"\bcommercial production\b",
    r"\bproduction organization\b",
    r"\bdrying tray\b",
    r"\bstacking tray\b",
    r"\bmarket display\b",
    r"\borganizer\b",
    r"\bregulations book\b",
    r"\bdolly\b",
    r"\bstorage rack\b",
    r"\bfilling tray\b",
    r"\bwork bench\b",
    r"\bfloor scale\b",
    r"\btank scale\b",
    r"\bpot tipper\b",
    r"\bmighty mixer\b",
]

def reclassify(product: dict) -> str:
    title = (product.get("title") or "").lower()
    desc = (product.get("description") or "").lower()
    text = title + " " + desc
    for pat in KIT_PATTERNS:
        if re.search(pat, text, re.IGNORECASE):
            return "kits"
    for pat in BIZ_PATTERNS:
        if re.search(pat, text, re.IGNORECASE):
            return "business"
    return product["category"]

def main() -> int:
    content = PRODUCTS_PATH.read_text(encoding="utf-8")
    m = re.search(r"window\.SCS_PRODUCTS\s*=\s*(\[.*?\]);", content, re.DOTALL)
    if not m:
        print("ERROR: could not parse products.js", file=sys.stderr)
        return 1
    products = json.loads(m.group(1))

    changes = []
    for p in products:
        old_cat = p["category"]
        new_cat = reclassify(p)
        if old_cat != new_cat:
            changes.append({"id": p["id"], "title": p["title"], "old": old_cat, "new": new_cat})
            p["category"] = new_cat

    print("Reclassified {} products:".format(len(changes)))
    for c in changes:
        print("  {}: {} | {} -> {}".format(c["id"], c["title"][:50], c["old"], c["new"]))

    cats: dict[str, int] = {}
    for p in products:
        cats[p["category"]] = cats.get(p["category"], 0) + 1
    print("\nCategory counts: {}".format(json.dumps(cats)))

    img_moves = 0
    for c in changes:
        old_dir = IMAGES_ROOT / c["old"]
        new_dir = IMAGES_ROOT / c["new"]
        new_dir.mkdir(parents=True, exist_ok=True)
        for img in old_dir.glob("{}-*".format(c["id"])):
            dst = new_dir / img.name
            if not dst.exists():
                shutil.copy2(img, dst)
                img.unlink()
                img_moves += 1

    print("\nMoved {} image files".format(img_moves))

    new_json = json.dumps(products, indent=2, ensure_ascii=False)
    new_content = content[: m.start(1)] + new_json + content[m.end(1):]
    PRODUCTS_PATH.write_text(new_content, encoding="utf-8")
    print("products.js updated")
    return 0

if __name__ == "__main__":
    sys.exit(main())
