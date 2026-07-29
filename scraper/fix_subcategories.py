#!/usr/bin/env python3
"""Fix subcategories for reclassified products and rebuild categories.js."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
PRODUCTS_PATH = PROJECT_ROOT / "data" / "products.js"
CATEGORIES_PATH = PROJECT_ROOT / "data" / "categories.js"

SUBCATEGORIES = {
    "kits": ("Decorating Kits", "Tool Kits", "Multi-Piece Sets"),
    "molds": ("Shape Molds", "Loaf & Slab Molds", "Texture & Column Molds"),
    "cutting": ("Wire Cutters", "Knives & Slicers", "Finishing Tools"),
    "mixing": ("Mixing & Stirring", "Temperature", "Measuring & Pouring"),
    "packaging": ("Soap Boxes", "Labels & Bands", "Bags & Fill"),
    "business": ("Production Equipment", "Curing & Storage"),
}

CATEGORY_PRESENTATION = {
    "kits": {
        "name": "Soap Making Kits",
        "blurb": "Multi-piece tool sets, bundles and decorating kits sold together.",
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
        "blurb": "Production-scale equipment for mixing, curing and storage.",
    },
}

def subcategory(category: str, title: str) -> str:
    text = title.casefold()
    rules = {
        "kits": (
            (r"decorat", 0),
            (r"column|kaleidoscope", 2),
            (r"2-in-1|set\b|pack\b|strings\b", 2),
            (r"measuring cups", 2),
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
            (r"tipper|mixer", 0),
        ),
    }
    for pattern, option in rules[category]:
        if re.search(pattern, text):
            return SUBCATEGORIES[category][option]
    return SUBCATEGORIES[category][-1]

def main() -> int:
    # Fix products.js subcategories
    pcontent = PRODUCTS_PATH.read_text(encoding="utf-8")
    pm = re.search(r"window\.SCS_PRODUCTS\s*=\s*(\[.*?\]);", pcontent, re.DOTALL)
    products = json.loads(pm.group(1))

    sub_changes = 0
    for p in products:
        new_sub = subcategory(p["category"], p["title"])
        if p.get("sub") != new_sub:
            p["sub"] = new_sub
            sub_changes += 1
    print("Fixed {} subcategories".format(sub_changes))

    new_pjson = json.dumps(products, indent=2, ensure_ascii=False)
    pcontent = pcontent[: pm.start(1)] + new_pjson + pcontent[pm.end(1):]
    PRODUCTS_PATH.write_text(pcontent, encoding="utf-8")

    # Rebuild categories.js
    ccontent = CATEGORIES_PATH.read_text(encoding="utf-8")
    cm = re.search(r"window\.SCS_CATEGORIES\s*=\s*(\[.*?\]);", ccontent, re.DOTALL)
    existing = json.loads(cm.group(1))
    source = {item.get("id"): dict(item) for item in existing}

    categories = []
    for cat_id in ("kits", "molds", "cutting", "mixing", "packaging", "business"):
        cat_products = [p for p in products if p["category"] == cat_id]
        item = source.get(cat_id, {"id": cat_id})
        pres = CATEGORY_PRESENTATION[cat_id]
        item["id"] = cat_id
        item["name"] = pres["name"]
        item["blurb"] = pres["blurb"]
        item["subs"] = [
            sub for sub in SUBCATEGORIES[cat_id]
            if any(p["sub"] == sub for p in cat_products)
        ]
        item["count"] = len(cat_products)
        prices = [float(p["price"]) for p in cat_products]
        item["price"] = [round(min(prices), 2), round(max(prices), 2)] if prices else [0, 0]
        if "archetypes" not in item:
            item["archetypes"] = []
        if "image" not in item:
            item["image"] = "assets/img/scenes/{}-1.svg".format(cat_id)
        categories.append(item)

    new_cjson = json.dumps(categories, indent=2, ensure_ascii=False)
    ccontent = ccontent[: cm.start(1)] + new_cjson + ccontent[cm.end(1):]
    CATEGORIES_PATH.write_text(ccontent, encoding="utf-8")

    print("categories.js rebuilt")
    for c in categories:
        print("  {}: {} (count={}, subs={})".format(c["id"], c["name"], c["count"], c["subs"]))
    return 0

if __name__ == "__main__":
    sys.exit(main())
