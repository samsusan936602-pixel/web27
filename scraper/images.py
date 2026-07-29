"""Download and validate source product images."""

from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Iterable
from urllib.parse import urlparse

import requests
from PIL import Image, UnidentifiedImageError

from scraper.sources import HEADERS


MIN_LONG_EDGE = 1000
MAX_IMAGES_PER_PRODUCT = 6
WATERMARK_HINTS = (
    "watermark",
    "logo-overlay",
    "sample",
    "thumbnail",
    "_thumb",
    "/thumb/",
)
RESIZE_HINT_RE = re.compile(
    r"(?:_|-)(?:\d{2,4}x\d{2,4}|\d{2,4}x|x\d{2,4})(?=\.[a-z]{3,5}(?:\?|$))",
    re.IGNORECASE,
)


@dataclass(frozen=True)
class ImageValidation:
    accepted: bool
    reason: str
    width: int = 0
    height: int = 0
    format: str = ""


def is_allowed_image_url(url: str) -> bool:
    lowered = str(url or "").strip().lower()
    if not lowered.startswith(("http://", "https://")):
        return False
    return not any(hint in lowered for hint in WATERMARK_HINTS)


def _image_url_score(url: str) -> tuple[int, int, str]:
    lowered = url.lower()
    resized = bool(RESIZE_HINT_RE.search(lowered))
    original_hint = any(
        hint in lowered for hint in ("/original", "_original", "/zoom", "_large")
    )
    return (0 if original_hint else 1, 1 if resized else 0, lowered)


def rank_image_urls(urls: Iterable[str]) -> list[str]:
    unique = list(dict.fromkeys(str(url).strip() for url in urls if str(url).strip()))
    return sorted(unique, key=_image_url_score)


def validate_image(path: str | Path) -> ImageValidation:
    image_path = Path(path)
    try:
        with Image.open(image_path) as image:
            image.verify()
        with Image.open(image_path) as image:
            width, height = image.size
            image_format = (image.format or "").upper()
    except (OSError, UnidentifiedImageError, ValueError):
        return ImageValidation(False, "decode_failed")
    if image_format not in {"JPEG", "PNG", "WEBP"}:
        return ImageValidation(False, "unsupported_format", width, height, image_format)
    if max(width, height) < MIN_LONG_EDGE:
        return ImageValidation(
            False, "below_minimum_resolution", width, height, image_format
        )
    return ImageValidation(True, "accepted", width, height, image_format)


def convert_to_webp(source_path: str | Path, destination_path: str | Path) -> Path:
    source = Path(source_path)
    destination = Path(destination_path)
    destination.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as image:
        image.load()
        converted = image if image.mode in ("RGB", "RGBA") else image.convert("RGB")
        converted.save(destination, "WEBP", quality=88, method=6)
    return destination


def _image_fingerprint(path: str | Path) -> str:
    with Image.open(path) as image:
        pixels = image.convert("RGB").resize((64, 64)).tobytes()
    return hashlib.sha256(pixels).hexdigest()


def _safe_file_stem(record: dict[str, Any]) -> str:
    source = record.get("source") or {}
    site = re.sub(r"[^a-z0-9]+", "-", str(source.get("site", "")).lower()).strip(
        "-"
    )
    product_id = re.sub(
        r"[^a-z0-9]+", "-", str(source.get("productId", "")).lower()
    ).strip("-")
    if not product_id:
        product_id = hashlib.sha256(
            str(source.get("url", "")).encode("utf-8")
        ).hexdigest()[:12]
    return f"{site or 'source'}-{product_id}"[:90]


def download_product_images(
    record: dict[str, Any],
    staging_dir: str | Path,
    *,
    session: requests.Session | None = None,
    max_images: int = MAX_IMAGES_PER_PRODUCT,
) -> dict[str, Any]:
    """Download, validate, and convert product images into a staging directory."""
    client = session or requests.Session()
    root = Path(staging_dir)
    root.mkdir(parents=True, exist_ok=True)
    accepted: list[str] = []
    metadata: list[dict[str, Any]] = []
    rejected: list[dict[str, str]] = []
    fingerprints: set[str] = set()
    stem = _safe_file_stem(record)
    ranked_urls = rank_image_urls(record.get("images") or [])
    limit = max(1, min(max_images, MAX_IMAGES_PER_PRODUCT))

    for existing_index in range(limit):
        existing = root / f"{stem}-{existing_index + 1}.webp"
        validation = validate_image(existing)
        if not validation.accepted:
            break
        accepted.append(str(existing.resolve()))
        fingerprints.add(_image_fingerprint(existing))
        metadata.append(
            {
                "path": str(existing.resolve()),
                "sourceUrl": (
                    ranked_urls[existing_index]
                    if existing_index < len(ranked_urls)
                    else ""
                ),
                "width": validation.width,
                "height": validation.height,
            }
        )
    if len(accepted) >= limit:
        result = dict(record)
        result["localImages"] = accepted
        result["imageMeta"] = metadata
        result["imageRejections"] = rejected
        return result

    for index, url in enumerate(ranked_urls[len(accepted) :], start=len(accepted)):
        if len(accepted) >= limit:
            break
        if not is_allowed_image_url(url):
            rejected.append({"url": url, "reason": "disallowed_url"})
            continue
        parsed = urlparse(url)
        suffix = Path(parsed.path).suffix.lower()
        if suffix not in (".jpg", ".jpeg", ".png", ".webp"):
            suffix = ".jpg"
        raw_path = root / f"{stem}-{index + 1}.source{suffix}"
        try:
            response = client.get(url, headers=HEADERS, timeout=15)
            if response.status_code != 200:
                rejected.append(
                    {"url": url, "reason": f"http_{response.status_code}"}
                )
                continue
            raw_path.write_bytes(response.content)
        except requests.RequestException:
            rejected.append({"url": url, "reason": "request_failed"})
            continue

        validation = validate_image(raw_path)
        if not validation.accepted:
            rejected.append({"url": url, "reason": validation.reason})
            raw_path.unlink(missing_ok=True)
            continue
        destination = root / f"{stem}-{len(accepted) + 1}.webp"
        convert_to_webp(raw_path, destination)
        raw_path.unlink(missing_ok=True)
        fingerprint = _image_fingerprint(destination)
        if fingerprint in fingerprints:
            destination.unlink(missing_ok=True)
            rejected.append({"url": url, "reason": "duplicate_image"})
            continue
        fingerprints.add(fingerprint)
        accepted.append(str(destination.resolve()))
        metadata.append(
            {
                "path": str(destination.resolve()),
                "sourceUrl": url,
                "width": validation.width,
                "height": validation.height,
            }
        )

    result = dict(record)
    result["localImages"] = accepted
    result["imageMeta"] = metadata
    result["imageRejections"] = rejected
    return result
