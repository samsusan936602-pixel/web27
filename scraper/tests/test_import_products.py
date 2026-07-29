import json
import tempfile
import unittest
from pathlib import Path

from scraper.catalog import CATALOG_SIZE, CATEGORY_IDS
from scraper.import_products import import_catalog
from scraper.sanitize_existing_catalog import sanitize_catalog_file


class ProductImporterTests(unittest.TestCase):
    def test_replace_import_keeps_real_variants_and_backs_up_old_catalog(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            raw_path = root / "scraper" / "out" / "raw_products.json"
            products_path = root / "data" / "products.js"
            categories_path = root / "data" / "categories.js"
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
            categories_path.write_text(
                "window.SCS_CATEGORIES = "
                + json.dumps([
                    {
                        "id": category,
                        "name": category.title(),
                        "blurb": "Old copy",
                        "subs": [],
                        "image": f"assets/img/scenes/{category}-1.svg",
                        "count": 0,
                    }
                    for category in CATEGORY_IDS
                ])
                + ";\n",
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
                categories_path=categories_path,
                images_dir=images_dir,
                backup_root=backup_dir,
            )

            self.assertEqual(report["catalogTotal"], CATALOG_SIZE)
            self.assertEqual(sum(report["perCategory"].values()), CATALOG_SIZE)
            self.assertFalse((images_dir / "old.svg").exists())
            self.assertTrue((Path(report["backup"]) / "products.js").exists())
            self.assertTrue((Path(report["backup"]) / "categories.js").exists())
            self.assertTrue(
                (Path(report["backup"]) / "product-images" / "old.svg").exists()
            )

            source = products_path.read_text(encoding="utf-8")
            catalog = json.loads(
                source.removeprefix("window.SCS_PRODUCTS = ").removesuffix(";\n")
            )
            self.assertEqual(len(catalog), CATALOG_SIZE)
            first = catalog[0]
            self.assertEqual(first["variantItems"][1]["sku"], "SKU-1-B")
            self.assertEqual(first["variantItems"][1]["price"], 14.5)
            self.assertEqual(first["source"]["site"], "Fixture Supplier")
            self.assertEqual(first["gallery"], [first["image"]])
            self.assertEqual(first["category"], "molds")
            self.assertTrue(first["image"].startswith("assets/img/products/molds/"))
            self.assertFalse(Path(first["image"]).is_absolute())
            self.assertTrue((root / first["image"]).exists())
            self.assertNotIn("Fixture Supplier", first["title"])
            self.assertNotIn("Fixture Supplier", first["description"])
            self.assertNotIn("ALL SALES ARE FINAL", first["description"])
            self.assertNotIn("accept returns", first["description"])
            self.assertIn("Country of origin: United States", first["description"])
            self.assertEqual(
                first["processingTime"],
                "In stock — usually ships in 1–2 business days.",
            )

            categories = json.loads(
                categories_path.read_text(encoding="utf-8")
                .removeprefix("window.SCS_CATEGORIES = ")
                .removesuffix(";\n")
            )
            self.assertEqual(
                sum(category["count"] for category in categories),
                CATALOG_SIZE,
            )
            self.assertEqual(
                next(item for item in categories if item["id"] == "business")["name"],
                "Commercial Production",
            )

    def test_existing_catalog_migration_changes_only_title_and_description(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            products_path = root / "data" / "products.js"
            backup_root = root / "scraper" / "out" / "backup"
            products_path.parent.mkdir(parents=True)
            original = [{
                "id": 1,
                "sku": "CUT-1",
                "title": "VEVOR Adjustable Soap Cutter",
                "description": (
                    "VEVOR stainless steel cutter. ALL SALES ARE FINAL. "
                    "Country of origin: China."
                ),
                "material": "Stainless steel",
                "specs": {"Width": "12 in"},
                "price": 49.0,
                "variantItems": [{"sku": "CUT-1", "price": 49.0}],
                "image": "assets/img/products/cutting/cutter.webp",
                "source": {
                    "site": "VEVOR",
                    "url": "https://example.test/cutter",
                },
            }]
            products_path.write_text(
                "window.SCS_PRODUCTS = "
                + json.dumps(original, ensure_ascii=False, indent=2)
                + ";\n",
                encoding="utf-8",
            )

            report = sanitize_catalog_file(
                products_path=products_path,
                backup_root=backup_root,
                apply=True,
            )

            migrated = json.loads(
                products_path.read_text(encoding="utf-8")
                .removeprefix("window.SCS_PRODUCTS = ")
                .removesuffix(";\n")
            )
            self.assertEqual(report["changed"], 1)
            self.assertEqual(migrated[0]["title"], "Adjustable Soap Cutter")
            self.assertNotIn("ALL SALES ARE FINAL", migrated[0]["description"])
            for key in (
                "id", "sku", "material", "specs", "price",
                "variantItems", "image", "source",
            ):
                self.assertEqual(migrated[0][key], original[0][key])
            self.assertTrue(Path(report["backup"]).is_file())

    @staticmethod
    def make_catalog(staged_image: Path):
        records = []
        for offset in range(CATALOG_SIZE):
            index = offset + 1
            category = CATEGORY_IDS[offset % len(CATEGORY_IDS)]
            title = f"{category.title()} Fixture Product {index}"
            if index == 1:
                category = "kits"
                title = "Goliath Slab Soap Mold with Silicone Liner"
            records.append(
                    {
                        "id": index,
                        "slug": f"{category}-fixture-{index}",
                        "category": category,
                        "title": title,
                        "description": (
                            "Fixture Supplier stainless steel maker tool. "
                            "ALL SALES ARE FINAL. We do not accept returns. "
                            "Country of origin: United States."
                        ),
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
