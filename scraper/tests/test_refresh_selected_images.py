import json
import tempfile
import unittest
from pathlib import Path

from scraper.refresh_selected_images import refresh_selected_images


class RefreshSelectedImagesTests(unittest.TestCase):
    def test_refresh_preserves_selected_records_and_adds_real_source_images(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            raw_path = root / "raw_products.json"
            staging_dir = root / "staged-images"
            backup_root = root / "backup"
            records = [
                {
                    "title": "Fixture Mold",
                    "category": "molds",
                    "source": {
                        "site": "Fixture",
                        "url": "https://fixture.example/mold",
                        "productId": "1",
                    },
                    "variantItems": [{"sku": "MOLD-1"}],
                    "images": [
                        "https://cdn.example/front.jpg",
                        "https://cdn.example/detail.jpg",
                    ],
                    "localImages": ["old-front.webp"],
                    "imageMeta": [],
                }
            ]
            raw_path.write_text(json.dumps(records), encoding="utf-8")

            def fake_download(record, target, *, max_images):
                self.assertEqual(max_images, 4)
                return {
                    **record,
                    "localImages": [
                        str(target / "front.webp"),
                        str(target / "detail.webp"),
                    ],
                    "imageMeta": [
                        {
                            "path": str(target / "front.webp"),
                            "sourceUrl": record["images"][0],
                            "width": 1400,
                            "height": 1200,
                        },
                        {
                            "path": str(target / "detail.webp"),
                            "sourceUrl": record["images"][1],
                            "width": 1400,
                            "height": 1200,
                        },
                    ],
                    "imageRejections": [],
                }

            report = refresh_selected_images(
                raw_path=raw_path,
                staging_dir=staging_dir,
                backup_root=backup_root,
                max_images=4,
                workers=1,
                downloader=fake_download,
                apply=True,
            )

            refreshed = json.loads(raw_path.read_text(encoding="utf-8"))
            self.assertEqual(refreshed[0]["source"], records[0]["source"])
            self.assertEqual(refreshed[0]["variantItems"], records[0]["variantItems"])
            self.assertEqual(len(refreshed[0]["localImages"]), 2)
            self.assertEqual(report["multiImageProducts"], 1)
            self.assertTrue(Path(report["backup"]).is_file())


if __name__ == "__main__":
    unittest.main()
