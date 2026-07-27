"""Build catalog contact sheets for human image-quality review.

The generated files are QA artifacts under scraper/out and are never copied
into the storefront.
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_INPUT = ROOT / "scraper" / "out" / "raw_products.json"
DEFAULT_OUTPUT = ROOT / "scraper" / "out" / "contact-sheets"
FONT_CANDIDATES = (
    Path("C:/Windows/Fonts/arial.ttf"),
    Path("C:/Windows/Fonts/segoeui.ttf"),
)


def _font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for candidate in FONT_CANDIDATES:
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default()


def _clip(text: str, limit: int) -> str:
    text = " ".join(str(text).split())
    return text if len(text) <= limit else f"{text[: limit - 1]}…"


def build_contact_sheets(
    products_path: Path = DEFAULT_INPUT,
    output_dir: Path = DEFAULT_OUTPUT,
) -> list[Path]:
    products = json.loads(products_path.read_text(encoding="utf-8"))
    output_dir.mkdir(parents=True, exist_ok=True)

    columns = 5
    tile_width = 280
    tile_height = 250
    image_height = 178
    title_font = _font(16)
    meta_font = _font(13)
    output_paths: list[Path] = []

    categories = []
    for product in products:
        category = product["category"]
        if category not in categories:
            categories.append(category)

    for category in categories:
        category_products = [p for p in products if p["category"] == category]
        rows = math.ceil(len(category_products) / columns)
        sheet = Image.new(
            "RGB",
            (columns * tile_width, rows * tile_height),
            "#f4efe6",
        )
        draw = ImageDraw.Draw(sheet)

        for index, product in enumerate(category_products):
            column = index % columns
            row = index // columns
            x = column * tile_width
            y = row * tile_height
            draw.rectangle(
                (x + 5, y + 5, x + tile_width - 5, y + tile_height - 5),
                fill="#ffffff",
                outline="#d5c8b4",
                width=1,
            )

            image_path = Path(product["localImages"][0])
            with Image.open(image_path) as source:
                thumbnail = ImageOps.contain(
                    source.convert("RGB"),
                    (tile_width - 24, image_height - 12),
                    Image.Resampling.LANCZOS,
                )
            image_x = x + (tile_width - thumbnail.width) // 2
            image_y = y + 11 + (image_height - thumbnail.height) // 2
            sheet.paste(thumbnail, (image_x, image_y))

            source_name = product["source"]["site"]
            draw.text(
                (x + 12, y + image_height + 8),
                f'{product["id"]} · {_clip(source_name, 27)}',
                fill="#775c44",
                font=meta_font,
            )
            draw.text(
                (x + 12, y + image_height + 29),
                _clip(product["title"], 35),
                fill="#231d18",
                font=title_font,
            )

        path = output_dir / f"{category}.jpg"
        sheet.save(path, "JPEG", quality=90, optimize=True)
        output_paths.append(path)

    return output_paths


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, default=DEFAULT_INPUT)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()

    paths = build_contact_sheets(args.input, args.output)
    for path in paths:
        print(path.relative_to(ROOT))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
