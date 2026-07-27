"""Create a visual overview of the 20-page Headless Chrome QA run."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps


ROOT = Path(__file__).resolve().parents[1]
INPUT_DIR = ROOT / "output" / "playwright"
OUTPUT_PATH = INPUT_DIR / "contact-sheet.jpg"
PAGE_ORDER = (
    "home",
    "shop",
    "product",
    "article",
    "learn",
    "community",
    "about",
    "contact",
    "account",
    "login",
    "register",
    "cart",
    "checkout",
    "privacy",
    "terms",
    "refunds",
    "shipping",
    "cookies",
    "accessibility",
    "disclaimer",
)


def _font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for candidate in (
        Path("C:/Windows/Fonts/segoeuib.ttf"),
        Path("C:/Windows/Fonts/arialbd.ttf"),
    ):
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default()


def main() -> int:
    columns = 4
    tile_width = 360
    preview_height = 460
    label_height = 42
    rows = math.ceil(len(PAGE_ORDER) / columns)
    sheet = Image.new(
        "RGB",
        (columns * tile_width, rows * (preview_height + label_height)),
        "#e9e2d7",
    )
    draw = ImageDraw.Draw(sheet)
    label_font = _font(20)

    for index, name in enumerate(PAGE_ORDER):
        path = INPUT_DIR / f"{name}.png"
        if not path.exists():
            raise FileNotFoundError(path)
        x = (index % columns) * tile_width
        y = (index // columns) * (preview_height + label_height)
        with Image.open(path) as source:
            preview = ImageOps.contain(
                source.convert("RGB"),
                (tile_width - 16, preview_height - 16),
                Image.Resampling.LANCZOS,
            )
        sheet.paste(
            preview,
            (
                x + (tile_width - preview.width) // 2,
                y + 8 + (preview_height - 16 - preview.height) // 2,
            ),
        )
        draw.rectangle(
            (x, y + preview_height, x + tile_width, y + preview_height + label_height),
            fill="#2d2723",
        )
        draw.text(
            (x + 14, y + preview_height + 8),
            name,
            fill="#ffffff",
            font=label_font,
        )

    sheet.save(OUTPUT_PATH, "JPEG", quality=92, optimize=True)
    print(OUTPUT_PATH.relative_to(ROOT))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
