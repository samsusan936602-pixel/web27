import json
import tempfile
import unittest
from pathlib import Path

from scraper.catalog import CATEGORY_QUOTAS
from scraper.import_products import import_catalog


class ProductImporterTests(unittest.TestCase):
    def test_replace_import_keeps_real_variants_and_backs_up_old_catalog(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            raw_path = root / "scraper" / "out" / "raw_products.json"
            products_path = root / "data" / "products.js"
            images_dir = root / "assets" / "img" / "products"
            backup_dir = root / "scraper" / "out" / "backup"
            staged_image = root / "scraper" / "out" / "staged.webp"

            raw_path.parent.mkdir(parents=True)
            products_path.parent.mkdir(parents=True)
            images_dir.mkdir(parents=True)
            staged_image.write_bytes(b"fixture-webp")
            products_path.write_text(
                'window.SCS_PRODUCTS = [{"id":999,"title":"Old"}];\n',
                encoding="utf-8",
            )
            (images_dir / "old.svg").write_text("<svg/>", encoding="utf-8")
            raw_path.write_text(
                json.dumps(self.make_catalog(staged_image)),
                encoding="utf-8",
            )

            report = import_catalog(
                raw_path=raw_path,
                products_path=products_path,
                images_dir=images_dir,
                backup_root=backup_dir,
            )

            self.assertEqual(report["catalogTotal"], 150)
            self.assertEqual(report["perCategory"], CATEGORY_QUOTAS)
            self.assertFalse((images_dir / "old.svg").exists())
            self.assertTrue((Path(report["backup"]) / "products.js").exists())
            self.assertTrue(
                (Path(report["backup"]) / "product-images" / "old.svg").exists()
            )

            source = products_path.read_text(encoding="utf-8")
            catalog = json.loads(
                source.removeprefix("window.SCS_PRODUCTS = ").removesuffix(";\n")
            )
            self.assertEqual(len(catalog), 150)
            first = catalog[0]
            self.assertEqual(first["variantItems"][1]["sku"], "SKU-1-B")
            self.assertEqual(first["variantItems"][1]["price"], 14.5)
            self.assertEqual(first["source"]["site"], "Fixture Supplier")
            self.assertEqual(first["gallery"], [first["image"]])
            self.assertTrue(first["image"].startswith("assets/img/products/kits/"))
            self.assertFalse(Path(first["image"]).is_absolute())
            self.assertTrue((root / first["image"]).exists())

    @staticmethod
    def make_catalog(staged_image: Path):
        records = []
        index = 0
        for category, quota in CATEGORY_QUOTAS.items():
            for _ in range(quota):
                index += 1
                records.append(
                    {
                        "id": index,
                        "slug": f"{category}-fixture-{index}",
                        "category": category,
                        "title": f"{category.title()} Fixture Product {index}",
                        "description": "Source-backed stainless steel maker tool.",
                        "material": "Stainless steel",
                        "specs": {"Material": "Stainless steel"},
                        "source": {
                            "site": "Fixture Supplier",
                            "url": f"https://fixture.example/products/{index}",
                            "productId": str(index),
                            "capturedAt": "2026-07-27T00:00:00Z",
                        },
                        "variantGroups": [
                            {"name": "Size", "options": ["Small", "Large"]}
                        ],
                        "variantItems": [
                            {
                                "sourceId": f"{index}-a",
                                "title": "Small",
                                "options": {"Size": "Small"},
                                "sku": f"SKU-{index}-A",
                                "price": 12.5,
                                "compareAt": 15.0,
                                "available": True,
                            },
                            {
                                "sourceId": f"{index}-b",
                                "title": "Large",
                                "options": {"Size": "Large"},
                                "sku": f"SKU-{index}-B",
                                "price": 14.5,
                                "compareAt": None,
                                "available": False,
                            },
                        ],
                        "localImages": [str(staged_image)],
                        "imageMeta": [
                            {
                                "path": str(staged_image),
                                "sourceUrl": "https://cdn.fixture.example/fixture.jpg",
                                "width": 1600,
                                "height": 1200,
                            }
                        ],
                    }
                )
        return records


if __name__ == "__main__":
    unittest.main()
