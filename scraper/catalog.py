"""Pure catalog rules for SoapCraft Studio product imports."""

from __future__ import annotations

import hashlib
import html
import re
import unicodedata
from copy import deepcopy
from typing import Any
from urllib.parse import urlparse


CATEGORY_QUOTAS = {
    "kits": 20,
    "molds": 30,
    "cutting": 25,
    "mixing": 25,
    "packaging": 25,
    "business": 25,
}

BANNED_PATTERNS = (
    r"\bsoap base(?:s)?\b",
    r"\bmelt\s*(?:&|and)?\s*pour base\b",
    r"\blye\b",
    r"\bsodium hydroxide\b",
    r"\bfragrance(?: oil)?s?\b",
    r"\bessential oils?\b",
    r"\bmica\b",
    r"\bcolorants?\b",
    r"\bglitter\b",
    r"\bbody butter\b",
    r"\b(?:murumuru|shea|cocoa|mango|kokum)\s+butter\b",
    r"\bcarrier oils?\b",
    r"\blotion kit\b",
    r"\bonline\b.{0,80}\b(?:course|class|learn)\b",
)
TITLE_ONLY_BANNED_PATTERNS = (
    r"\bsoap bar(?:s)?\b",
    r"\bfinished soap\b",
)

MATERIAL_PATTERNS = (
    (r"food[- ]grade silicone", "Food-grade silicone"),
    (r"\bsilicone\b", "Silicone"),
    (r"stainless steel", "Stainless steel"),
    (r"\bsteel\b", "Steel"),
    (r"\bhdpe\b|high[- ]density polyethylene", "HDPE"),
    (r"\bpolypropylene\b", "Polypropylene"),
    (r"\bpolyolefin\b", "Polyolefin"),
    (r"\bpolyvinyl chloride\b|\bpvc\b", "PVC"),
    (r"\bkraft\b", "Kraft paperboard"),
    (r"\bglassine\b", "Glassine paper"),
    (r"\bborosilicate\b|\bglass\b", "Glass"),
    (r"\bacrylic\b", "Acrylic"),
    (r"\bhardwood\b|\bbirch\b|\bwood(?:en)?\b", "Wood"),
    (r"\bnylon\b", "Nylon"),
    (r"\bcotton\b|\bmuslin\b", "Cotton"),
    (r"\bburlap\b|\bjute\b", "Jute"),
    (r"\bsisal\b|\bagave\s+fibers?\b", "Sisal fiber"),
    (r"\bpla\b|\bpolylactic acid\b", "PLA"),
    (r"\bindustrial abrasive\b|\babrasive grit\b", "Industrial abrasive"),
    (r"\baluminum\b", "Aluminum"),
    (r"\bpaperboard\b|\bcardstock\b|\bcardboard\b", "Paperboard"),
    (r"\bmetal\b", "Metal"),
    (r"\bplastic\b", "Plastic"),
)

CATEGORY_PATTERNS = (
    (
        "kits",
        r"\bkit\b|\bbundle\b|\bequipment pack\b|\btool set\b|"
        r"\bsample set\b|\bcomplete set\b|\bsystem\b|\bstation\b|"
        r"\bmold set\b|\bset of\b|\bmold with silicone liner\b|"
        r"\bmould with silicone liner\b|\bmold and silicone liner\b|"
        r"\bmould and silicone liner\b",
    ),
    (
        "business",
        r"\bprofessional\b|\bcommercial\b|\bproduction\b|\bdrying tray\b|"
        r"\bstacking tray\b|\bdisplay\b|\borganizer\b|\bregulations book\b|"
        r"\bdolly\b|\brack\b|\bholder\b|\bstorage\b|\bfilling tray\b|"
        r"\bwork bench\b|\bfloor scale\b|\btank scale\b",
    ),
    (
        "cutting",
        r"\bcutter\b|\bcutting\b|\bmitre\b|\bslicer\b|\bbeveler\b|"
        r"\bplaner\b|\bsplitter\b|\bshaver\b|\bcutting wire\b|"
        r"\bfinishing file\b|\btrimmer\b",
    ),
    (
        "packaging",
        r"\bsoap box\b|\bbox(?:es)?\b|\bbag(?:s)?\b|\bwrap\b|\bband(?:s)?\b|"
        r"\blabel(?:s)?\b|\bpouch(?:es)?\b|\bpackaging\b",
    ),
    (
        "mixing",
        r"\bmixer\b|\bblender\b|\bpitcher\b|\bbeaker\b|\bspatula\b|"
        r"\bwhisk\b|\bthermometer\b|\bscale\b|\bscoop\b|\bmeasuring\b|"
        r"\bfunnel\b|\bpouring pot\b|\bmixing bowl\b|\bpot tipper\b|"
        r"\bwhipper\b|\bpower wand\b|\bmixing wand\b|\btank mount\b|"
        r"\bweigh\b",
    ),
    ("molds", r"\bmold\b|\bmould\b|\bimpression mat\b|\btexture mat\b"),
)

DIMENSIONS_RE = re.compile(
    r"\b(\d+(?:\.\d+)?(?:\s*[-/]\s*\d+)?)\s*(?:in(?:ch(?:es)?)?|[″”])?"
    r"\s*[x×]\s*"
    r"(\d+(?:\.\d+)?(?:\s*[-/]\s*\d+)?)\s*(?:in(?:ch(?:es)?)?|[″”])?"
    r"(?:\s*[x×]\s*"
    r"(\d+(?:\.\d+)?(?:\s*[-/]\s*\d+)?)\s*(?:in(?:ch(?:es)?)?|[″”]))?",
    re.IGNORECASE,
)


class CatalogQuotaError(ValueError):
    def __init__(self, missing: dict[str, int]):
        self.missing = missing
        details = ", ".join(f"{category}: {count}" for category, count in missing.items())
        super().__init__(f"catalog category quotas underfilled ({details})")


def clean_text(value: Any) -> str:
    """Strip markup and normalize whitespace from source text."""
    text = re.sub(r"<[^>]+>", " ", str(value or ""))
    return re.sub(r"\s+", " ", html.unescape(text)).strip()


def _source_text(record: dict[str, Any]) -> str:
    tags = record.get("tags") or []
    if isinstance(tags, str):
        tags = tags.split(",")
    values = (
        record.get("title"),
        record.get("description"),
        record.get("productType"),
        " ".join(str(tag) for tag in tags),
        " ".join(
            f"{key}: {value}"
            for key, value in (record.get("specs") or {}).items()
        ),
    )
    return clean_text(" ".join(str(value or "") for value in values)).lower()


def is_banned_product(record: dict[str, Any]) -> bool:
    text = _source_text(record)
    title = clean_text(record.get("title")).lower()
    return any(
        re.search(pattern, text, re.IGNORECASE) for pattern in BANNED_PATTERNS
    ) or any(
        re.search(pattern, title, re.IGNORECASE)
        for pattern in TITLE_ONLY_BANNED_PATTERNS
    )


def material_from_source(record: dict[str, Any]) -> str | None:
    text = _source_text(record)
    explicit = re.search(
        r"\bmaterials?\s*:\s*([^.;]{2,180})", text, re.IGNORECASE
    )
    if explicit:
        segment = explicit.group(1)
        explicit_matches = []
        for priority, (pattern, label) in enumerate(MATERIAL_PATTERNS):
            found = re.search(pattern, segment, re.IGNORECASE)
            if found:
                explicit_matches.append((found.start(), priority, label))
        if explicit_matches:
            return min(explicit_matches)[2]
    food_grade = re.search(MATERIAL_PATTERNS[0][0], text, re.IGNORECASE)
    if food_grade:
        return MATERIAL_PATTERNS[0][1]
    matches = []
    for priority, (pattern, label) in enumerate(MATERIAL_PATTERNS[1:], start=1):
        found = re.search(pattern, text, re.IGNORECASE)
        if found:
            matches.append((found.start(), priority, label))
    return min(matches)[2] if matches else None


def category_from_source(record: dict[str, Any]) -> str | None:
    explicit = clean_text(record.get("category")).lower()
    if explicit in CATEGORY_QUOTAS:
        return explicit
    title = clean_text(record.get("title")).lower()
    if re.search(
        r"\b(?:10|11|12|15|18|22\.5)\s*(?:lb|pound)\b.*\bmold\b",
        title,
        re.IGNORECASE,
    ):
        return "business"
    description = clean_text(record.get("description")).lower()
    if re.search(
        r"\bmold set\b|\bmould set\b|\bwood mold\s*\+\s*liner|"
        r"\bwood mould\s*\+\s*liner|\bkit includes\s*:",
        description,
        re.IGNORECASE,
    ):
        return "kits"
    if re.search(r"\bsilicone liner\b", description, re.IGNORECASE) and re.search(
        r"\bclear lid\b|\bwood mold\b|\bwood mould\b|\bremovable sides?\b|"
        r"\bliner with handles\b",
        description,
        re.IGNORECASE,
    ):
        return "kits"
    text = clean_text(f"{title} {record.get('productType', '')}").lower()
    for category, pattern in CATEGORY_PATTERNS:
        if re.search(pattern, text, re.IGNORECASE):
            return category
    if re.search(
        r"\bprofessional\b|\bcommercial\b|\bproduction equipment\b|"
        r"\bmarket display\b|\bshipping station\b",
        description,
        re.IGNORECASE,
    ):
        return "business"
    if re.search(
        r"\bmix(?:ing)? and pour\b|\bfor mixing\b|\bmixing tool\b",
        description,
        re.IGNORECASE,
    ):
        return "mixing"
    return None


def is_catalog_relevant(record: dict[str, Any], category: str) -> bool:
    """Reject adjacent catalog items that do not fit the site's six taxonomies."""
    title = clean_text(record.get("title")).lower()
    if category == "packaging" and re.search(
        r"\b(?:bottles?|jars?|lids?|pumps?|droppers?|lip|deodorant|"
        r"candles?|sprayers?|valves?|molds?|moulds?|tubes?|caps?|liners?|"
        r"reducers?|vials?|tins?|tea\s+bags?|mixing\s+balls?|mixing\s+cups?|"
        r"powder\s+shakers?|take\s*out|nail\s+polish|faucets?)\b",
        title,
        re.IGNORECASE,
    ):
        return False
    if category == "business" and re.search(
        r"\b(?:lip|lotion|deodorant|candles?|tealights?|incense|wick|"
        r"bottles?|jars?|caps?|pumps?|sprayers?|bath\s+bomb)\b",
        title,
        re.IGNORECASE,
    ):
        return False
    if category == "kits" and re.search(
        r"\b(?:course|class|online|cosmetic|lotion|bath\s+bomb)\b",
        title,
        re.IGNORECASE,
    ):
        return False
    if category == "molds" and re.search(
        r"\b(?:candles?|wax|tart|clamshell|bath\s+bomb)\b",
        title,
        re.IGNORECASE,
    ):
        return False
    return True


def _stable_sku(record: dict[str, Any], source_id: str) -> str:
    site = re.sub(r"[^A-Z0-9]+", "", clean_text(record["source"].get("site")).upper())
    prefix = (site or "SRC")[:8]
    digest = hashlib.sha256(
        f"{record['source'].get('url', '')}|{source_id}".encode("utf-8")
    ).hexdigest()[:10].upper()
    return f"{prefix}-{digest}"


def _normalise_variant_items(record: dict[str, Any]) -> list[dict[str, Any]]:
    output: list[dict[str, Any]] = []
    for index, raw in enumerate(record.get("variantItems") or []):
        source_id = clean_text(raw.get("sourceId")) or str(index + 1)
        try:
            price = round(float(raw.get("price")), 2)
        except (TypeError, ValueError):
            continue
        if price <= 0:
            continue
        compare_at = raw.get("compareAt")
        try:
            compare_at = round(float(compare_at), 2) if compare_at else None
        except (TypeError, ValueError):
            compare_at = None
        options = {
            clean_text(name): clean_text(value)
            for name, value in (raw.get("options") or {}).items()
            if clean_text(name) and clean_text(value)
        }
        output.append(
            {
                "sourceId": source_id,
                "title": clean_text(raw.get("title")) or "Standard",
                "options": options or {"Option": "Standard"},
                "sku": clean_text(raw.get("sku")) or _stable_sku(record, source_id),
                "price": price,
                "compareAt": compare_at if compare_at and compare_at > price else None,
                "available": bool(raw.get("available", True)),
            }
        )
    return output


def _variant_groups(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    names: list[str] = []
    values: dict[str, list[str]] = {}
    for item in items:
        for name, value in item["options"].items():
            if name not in values:
                names.append(name)
                values[name] = []
            if value not in values[name]:
                values[name].append(value)
    return [{"name": name, "options": values[name]} for name in names]


def normalize_candidate(record: dict[str, Any]) -> dict[str, Any] | None:
    """Validate and normalize one adapter record without filesystem I/O."""
    source = deepcopy(record.get("source") or {})
    source_url = clean_text(source.get("url"))
    parsed = urlparse(source_url)
    title = clean_text(record.get("title"))
    images = [
        clean_text(url)
        for url in (record.get("images") or [])
        if clean_text(url).startswith(("http://", "https://"))
    ]
    if (
        not title
        or parsed.scheme not in ("http", "https")
        or not parsed.netloc
        or not images
        or is_banned_product(record)
    ):
        return None

    material = material_from_source(record)
    category = category_from_source(record)
    variants = _normalise_variant_items({**record, "source": source})
    if (
        not material
        or not category
        or not variants
        or not is_catalog_relevant(record, category)
    ):
        return None

    description = clean_text(record.get("description"))
    specs = {
        clean_text(key): clean_text(value)
        for key, value in (record.get("specs") or {}).items()
        if clean_text(key) and clean_text(value)
    }
    specs["Material"] = material
    dimensions = DIMENSIONS_RE.search(f"{title} {description}")
    if dimensions and "Dimensions" not in specs:
        specs["Dimensions"] = " × ".join(
            value.strip() for value in dimensions.groups() if value
        ) + " in"
    product_type = clean_text(record.get("productType"))
    if product_type:
        specs.setdefault("Product type", product_type)

    source["site"] = clean_text(source.get("site"))
    source["url"] = source_url
    source["productId"] = clean_text(source.get("productId"))
    source["capturedAt"] = clean_text(source.get("capturedAt"))

    return {
        "source": source,
        "category": category,
        "title": title,
        "description": description,
        "material": material,
        "specs": specs,
        "productType": product_type,
        "tags": list(record.get("tags") or []),
        "variantGroups": _variant_groups(variants),
        "variantItems": variants,
        "images": list(dict.fromkeys(images)),
    }


def _candidate_rank(record: dict[str, Any]) -> tuple[Any, ...]:
    variants = record.get("variantItems") or []
    specs = record.get("specs") or {}
    image_meta = record.get("imageMeta") or []
    all_skus = bool(variants) and all(clean_text(item.get("sku")) for item in variants)
    available = any(bool(item.get("available")) for item in variants)
    max_edge = max(
        (
            max(int(item.get("width", 0)), int(item.get("height", 0)))
            for item in image_meta
        ),
        default=0,
    )
    source = record.get("source") or {}
    return (
        0 if all_skus else 1,
        -len(specs),
        0 if available else 1,
        -len(record.get("localImages") or []),
        -max_edge,
        clean_text(source.get("site")).casefold(),
        clean_text(source.get("productId")).casefold(),
        clean_text(record.get("title")).casefold(),
    )


def slugify(value: str) -> str:
    ascii_value = (
        unicodedata.normalize("NFKD", clean_text(value))
        .encode("ascii", "ignore")
        .decode("ascii")
        .lower()
    )
    return re.sub(r"[^a-z0-9]+", "-", ascii_value).strip("-")[:72] or "product"


def select_catalog(
    candidates: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Deduplicate and select the exact deterministic category catalog."""
    seen_urls: set[str] = set()
    seen_titles: set[str] = set()
    unique: list[dict[str, Any]] = []
    duplicate_count = 0
    for record in sorted(candidates, key=_candidate_rank):
        source_url = clean_text((record.get("source") or {}).get("url")).casefold()
        title_key = re.sub(
            r"[^a-z0-9]+", "", slugify(clean_text(record.get("title")))
        )
        if (
            not source_url
            or not title_key
            or not record.get("localImages")
            or source_url in seen_urls
            or title_key in seen_titles
        ):
            duplicate_count += 1
            continue
        seen_urls.add(source_url)
        seen_titles.add(title_key)
        unique.append(record)

    selected: list[dict[str, Any]] = []
    available_counts: dict[str, int] = {}
    missing: dict[str, int] = {}
    for category, quota in CATEGORY_QUOTAS.items():
        pool = sorted(
            (record for record in unique if record.get("category") == category),
            key=_candidate_rank,
        )
        available_counts[category] = len(pool)
        if len(pool) < quota:
            missing[category] = quota - len(pool)
        selected.extend(deepcopy(pool[:quota]))
    if missing:
        raise CatalogQuotaError(missing)

    used_slugs: dict[str, int] = {}
    for product_id, record in enumerate(selected, start=1):
        base_slug = slugify(record["title"])
        used_slugs[base_slug] = used_slugs.get(base_slug, 0) + 1
        record["id"] = product_id
        record["slug"] = (
            base_slug
            if used_slugs[base_slug] == 1
            else f"{base_slug}-{used_slugs[base_slug]}"
        )

    report = {
        "candidates": len(candidates),
        "unique_candidates": len(unique),
        "duplicates_or_invalid": duplicate_count,
        "selected": len(selected),
        "available_per_category": available_counts,
        "selected_per_category": {
            category: sum(record["category"] == category for record in selected)
            for category in CATEGORY_QUOTAS
        },
    }
    return selected, report
