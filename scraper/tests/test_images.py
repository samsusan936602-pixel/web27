import io
import tempfile
import unittest
from pathlib import Path

from PIL import Image

from scraper.images import (
    convert_to_webp,
    download_product_images,
    is_allowed_image_url,
    rank_image_urls,
    validate_image,
)


class ImagePipelineTests(unittest.TestCase):
    def test_accepts_hd_and_rejects_thumbnail(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            hd_path = root / "hd.png"
            thumbnail_path = root / "thumbnail.png"
            Image.new("RGB", (1200, 1200), "#f0e7d9").save(hd_path)
            Image.new("RGB", (400, 400), "#f0e7d9").save(thumbnail_path)

            self.assertTrue(validate_image(hd_path).accepted)
            thumbnail = validate_image(thumbnail_path)
            self.assertFalse(thumbnail.accepted)
            self.assertEqual(thumbnail.reason, "below_minimum_resolution")

    def test_rejects_watermark_and_thumbnail_urls(self):
        self.assertFalse(
            is_allowed_image_url(
                "https://cdn.example/watermark-product.jpg"
            )
        )
        self.assertFalse(
            is_allowed_image_url("https://cdn.example/logo-overlay.png")
        )
        self.assertFalse(
            is_allowed_image_url("https://cdn.example/thumb/product.jpg")
        )
        self.assertTrue(
            is_allowed_image_url("https://cdn.example/original/product.jpg")
        )

    def test_ranks_original_before_resized_variant(self):
        urls = [
            "https://cdn.example/product_300x300.jpg",
            "https://cdn.example/product.jpg",
            "https://cdn.example/product.jpg",
        ]
        self.assertEqual(
            rank_image_urls(urls),
            [
                "https://cdn.example/product.jpg",
                "https://cdn.example/product_300x300.jpg",
            ],
        )

    def test_webp_conversion_preserves_dimensions(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source.png"
            destination = root / "destination.webp"
            Image.new("RGBA", (1200, 1000), (240, 231, 217, 255)).save(source)

            convert_to_webp(source, destination)

            with Image.open(destination) as converted:
                self.assertEqual(converted.format, "WEBP")
                self.assertEqual(converted.size, (1200, 1000))

    def test_downloader_honors_per_product_image_limit(self):
        class Response:
            status_code = 200

            def __init__(self, content):
                self.content = content

        class Session:
            def __init__(self, contents):
                self.contents = contents
                self.calls = 0

            def get(self, *args, **kwargs):
                content = self.contents[self.calls]
                self.calls += 1
                return Response(content)

        contents = []
        for color in ("#f0e7d9", "#6b7f4e", "#b08968"):
            buffer = io.BytesIO()
            Image.new("RGB", (1400, 1200), color).save(buffer, "JPEG")
            contents.append(buffer.getvalue())
        session = Session(contents)
        record = {
            "source": {"site": "Fixture", "productId": "1"},
            "images": [
                "https://cdn.example/one.jpg",
                "https://cdn.example/two.jpg",
                "https://cdn.example/three.jpg",
            ],
        }
        with tempfile.TemporaryDirectory() as directory:
            result = download_product_images(
                record, directory, session=session, max_images=2
            )

        self.assertEqual(len(result["localImages"]), 2)
        self.assertEqual(session.calls, 2)

    def test_downloader_rejects_duplicate_product_photos(self):
        class Response:
            status_code = 200

            def __init__(self, content):
                self.content = content

        class Session:
            def __init__(self, content):
                self.content = content

            def get(self, *args, **kwargs):
                return Response(self.content)

        buffer = io.BytesIO()
        Image.new("RGB", (1400, 1200), "#f0e7d9").save(buffer, "JPEG")
        record = {
            "source": {"site": "Fixture", "productId": "duplicate"},
            "images": [
                "https://cdn.example/front.jpg",
                "https://cdn.example/front-copy.jpg",
            ],
        }

        with tempfile.TemporaryDirectory() as directory:
            result = download_product_images(
                record,
                directory,
                session=Session(buffer.getvalue()),
                max_images=2,
            )

        self.assertEqual(len(result["localImages"]), 1)
        self.assertIn(
            "duplicate_image",
            [item["reason"] for item in result["imageRejections"]],
        )

    def test_downloader_reuses_valid_staged_image(self):
        class Session:
            def get(self, *args, **kwargs):
                raise AssertionError("valid staged image should not be downloaded again")

        record = {
            "source": {"site": "Fixture", "productId": "1"},
            "images": ["https://cdn.example/one.jpg"],
        }
        with tempfile.TemporaryDirectory() as directory:
            existing = Path(directory) / "fixture-1-1.webp"
            Image.new("RGB", (1400, 1200), "#f0e7d9").save(existing, "WEBP")

            result = download_product_images(
                record, directory, session=Session(), max_images=1
            )

        self.assertEqual(len(result["localImages"]), 1)
        self.assertEqual(result["imageMeta"][0]["width"], 1400)


if __name__ == "__main__":
    unittest.main()
