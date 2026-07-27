import unittest

from scraper.catalog import (
    CATEGORY_QUOTAS,
    CatalogQuotaError,
    category_from_source,
    is_banned_product,
    material_from_source,
    normalize_candidate,
    select_catalog,
)


class CatalogRulesTests(unittest.TestCase):
    def test_category_quotas_total_150(self):
        self.assertEqual(
            CATEGORY_QUOTAS,
            {
                "kits": 20,
                "molds": 30,
                "cutting": 25,
                "mixing": 25,
                "packaging": 25,
                "business": 25,
            },
        )
        self.assertEqual(sum(CATEGORY_QUOTAS.values()), 150)

    def test_rejects_raw_ingredients_and_finished_soap(self):
        for title in (
            "Lavender Fragrance Oil",
            "Shea Butter Melt & Pour Soap Base",
            "Sodium Hydroxide Lye",
            "Handmade Oatmeal Soap Bar",
        ):
            with self.subTest(title=title):
                self.assertTrue(
                    is_banned_product({"title": title, "description": ""})
                )

        self.assertTrue(
            is_banned_product(
                {
                    "title": "Murumuru Butter Virgin",
                    "description": "Packed in a plastic tub.",
                }
            )
        )

    def test_accepts_tool_only_kit(self):
        self.assertFalse(
            is_banned_product(
                {
                    "title": "Cold Process Soap Making Tool Kit",
                    "description": (
                        "Scale, thermometer, bowls, mold and cutter. "
                        "Ingredients not included."
                    ),
                }
            )
        )
        self.assertFalse(
            is_banned_product(
                {
                    "title": "Stainless Steel Soap Cutter",
                    "description": "Slices soap blocks into uniform soap bars.",
                }
            )
        )

    def test_material_must_come_from_source_text(self):
        self.assertEqual(
            material_from_source(
                {
                    "title": "Rectangle Soap Mold",
                    "description": "Flexible food-grade silicone construction.",
                    "tags": [],
                }
            ),
            "Food-grade silicone",
        )
        self.assertIsNone(
            material_from_source(
                {
                    "title": "Studio Tool",
                    "description": "Useful for makers.",
                    "tags": [],
                }
            )
        )
        self.assertEqual(
            material_from_source(
                {
                    "title": "Replacement Soap Cutter Wires",
                    "description": "Made from durable steel.",
                    "tags": [],
                }
            ),
            "Steel",
        )
        self.assertEqual(
            material_from_source(
                {
                    "title": "Soap Trimmer",
                    "description": (
                        "Made from 304 stainless steel with a silicone safety strip."
                    ),
                    "tags": [],
                }
            ),
            "Stainless steel",
        )
        self.assertEqual(
            material_from_source(
                {
                    "title": "3D Printed Soap Beveler",
                    "description": "Printed from durable PLA plastic.",
                    "tags": [],
                }
            ),
            "PLA",
        )
        self.assertEqual(
            material_from_source(
                {
                    "title": "Shrink Wrap Soap Bands",
                    "description": "Packaging for handmade soap.",
                    "specs": {"Material": "Polyvinyl chloride plastic"},
                    "tags": [],
                }
            ),
            "PVC",
        )
        self.assertEqual(
            material_from_source(
                {
                    "title": "Sisal Soap Saver Bag",
                    "description": "Woven from natural agave fibers.",
                    "tags": [],
                }
            ),
            "Sisal fiber",
        )
        self.assertEqual(
            material_from_source(
                {
                    "title": "Bladeless Soap Trimmer",
                    "description": (
                        "More durable than wood or acrylic planers. "
                        "SPECS Materials: 14 gauge 304 stainless steel "
                        "and silicone safety strip."
                    ),
                    "tags": [],
                }
            ),
            "Stainless steel",
        )

    def test_normalized_candidate_keeps_source_provenance(self):
        result = normalize_candidate(
            {
                "source": {
                    "site": "Fixture Shop",
                    "url": "https://fixture.example/products/rectangle-mold",
                    "productId": "101",
                    "capturedAt": "2026-07-27T00:00:00Z",
                },
                "title": "Rectangle Silicone Soap Mold",
                "description": "Food-grade silicone. 8 x 3 x 2.5 inches.",
                "productType": "Molds",
                "tags": ["soap", "silicone"],
                "images": ["https://cdn.fixture.example/mold.jpg"],
                "variantItems": [
                    {
                        "sourceId": "201",
                        "title": "1 pc",
                        "options": {"Amount": "1 pc"},
                        "sku": "MOLD-1",
                        "price": 12.5,
                        "compareAt": None,
                        "available": True,
                    }
                ],
            }
        )
        self.assertIsNotNone(result)
        self.assertEqual(result["material"], "Food-grade silicone")
        self.assertEqual(result["category"], "molds")
        self.assertEqual(result["source"]["productId"], "101")
        self.assertEqual(result["variantItems"][0]["sku"], "MOLD-1")

    def test_category_uses_title_and_product_type_before_incidental_description(self):
        self.assertEqual(
            category_from_source(
                {
                    "title": "Large Soap Box: Kraft Wave",
                    "productType": "Boxes",
                    "description": "Sized for bars made with a loaf cutter.",
                    "tags": ["soap equipment"],
                }
            ),
            "packaging",
        )
        self.assertEqual(
            category_from_source(
                {
                    "title": "Bath Bomb Ball Mold - 2.5 inch Metal Mold",
                    "productType": "Molds",
                    "description": "A set of mold halves.",
                    "tags": ["packaging"],
                }
            ),
            "molds",
        )

    def test_category_recognizes_real_tool_sets_and_commercial_equipment(self):
        self.assertEqual(
            category_from_source(
                {
                    "title": "Argo Soap Mold with Silicone Liner",
                    "productType": "Soap molds",
                    "description": "",
                    "tags": [],
                }
            ),
            "kits",
        )
        self.assertEqual(
            category_from_source(
                {
                    "title": "Light Commercial Power Wand",
                    "productType": "Mixers",
                    "description": "Stainless steel shaft.",
                    "tags": [],
                }
            ),
            "business",
        )

    def test_normalization_rejects_off_catalog_packaging_and_courses(self):
        base = {
            "source": {
                "site": "Fixture",
                "url": "https://fixture.example/product",
                "productId": "1",
                "capturedAt": "2026-07-27T00:00:00Z",
            },
            "description": "Plastic packaging item.",
            "productType": "Packaging",
            "tags": [],
            "images": ["https://cdn.fixture.example/image.jpg"],
            "variantItems": [
                {
                    "sourceId": "1",
                    "title": "Standard",
                    "options": {"Option": "Standard"},
                    "sku": "SKU-1",
                    "price": 10,
                    "available": True,
                }
            ],
        }
        for title in (
            "120 ml Plastic Lotion Bottle",
            "Lip Balm Tube Box",
            "Candle Box with Window",
            "Online Cosmetic Making Course",
            "38-400 Black Ribbed Cap with Liner",
            "Clear Glass Perfume Vial with Natural Top",
            "Press N Brew Tea Bags Large",
            "4.5mm Nail Polish Mixing Balls",
            "Round Metal Candle Mold 3 x 4.5",
            "Ceramic Tealight Holder",
            "Metal Incense Holder - Flowers",
            "8 oz Blue PET Boston Round Bottle",
        ):
            with self.subTest(title=title):
                self.assertIsNone(normalize_candidate({**base, "title": title}))
        self.assertEqual(
            category_from_source(
                {
                    "title": "7.5 lb Premium Handle Soap Mold",
                    "productType": "Soap molds",
                    "description": (
                        "The wood mold includes a silicone liner with handles "
                        "and a clear lid."
                    ),
                    "tags": [],
                }
            ),
            "kits",
        )
        self.assertEqual(
            category_from_source(
                {
                    "title": "164 Quart Pot Tipper",
                    "productType": "Mixers",
                    "description": "Stainless steel pot for mixing and pouring.",
                    "tags": [],
                }
            ),
            "mixing",
        )
        self.assertEqual(
            category_from_source(
                {
                    "title": "7.5 lb Triple Premium Soap Mold",
                    "productType": "Soap molds",
                    "description": "Mold Set: Wood Mold + Liners + Lids",
                    "tags": [],
                }
            ),
            "kits",
        )
        self.assertEqual(
            category_from_source(
                {
                    "title": "15 lb Triple Premium Soap Mold",
                    "productType": "Soap molds",
                    "description": "Mold Set: Wood Mold + Liners + Lids",
                    "tags": [],
                }
            ),
            "business",
        )

    def test_select_catalog_fills_exact_quotas_deterministically(self):
        candidates = []
        source_id = 1
        for category, count in CATEGORY_QUOTAS.items():
            for index in range(count + 2):
                candidates.append(
                    self.make_selected_candidate(category, source_id, index)
                )
                source_id += 1
        candidates.append(dict(candidates[0]))

        selected, report = select_catalog(list(reversed(candidates)))

        self.assertEqual(len(selected), 150)
        self.assertEqual(
            {
                category: sum(
                    product["category"] == category for product in selected
                )
                for category in CATEGORY_QUOTAS
            },
            CATEGORY_QUOTAS,
        )
        self.assertEqual(len({p["source"]["url"] for p in selected}), 150)
        self.assertEqual([p["id"] for p in selected], list(range(1, 151)))
        self.assertEqual(report["selected"], 150)

    def test_select_catalog_reports_exact_shortfall(self):
        candidates = []
        source_id = 1
        for category, count in CATEGORY_QUOTAS.items():
            available = count - 3 if category == "kits" else count
            for index in range(available):
                candidates.append(
                    self.make_selected_candidate(category, source_id, index)
                )
                source_id += 1

        with self.assertRaises(CatalogQuotaError) as caught:
            select_catalog(candidates)

        self.assertEqual(caught.exception.missing, {"kits": 3})

    @staticmethod
    def make_selected_candidate(category, source_id, index):
        return {
            "source": {
                "site": "Fixture Shop",
                "url": f"https://fixture.example/products/{source_id}",
                "productId": str(source_id),
                "capturedAt": "2026-07-27T00:00:00Z",
            },
            "category": category,
            "title": f"{category.title()} Product {index + 1} {source_id}",
            "description": "Source-backed product description.",
            "material": "Stainless steel",
            "specs": {
                "Material": "Stainless steel",
                "Product type": category,
            },
            "variantGroups": [{"name": "Option", "options": ["Standard"]}],
            "variantItems": [
                {
                    "sourceId": f"v-{source_id}",
                    "title": "Standard",
                    "options": {"Option": "Standard"},
                    "sku": f"SKU-{source_id}",
                    "price": 10 + index,
                    "compareAt": None,
                    "available": True,
                }
            ],
            "images": [f"https://cdn.fixture.example/{source_id}.jpg"],
            "localImages": [f"C:/staging/{source_id}.webp"],
            "imageMeta": [
                {
                    "path": f"C:/staging/{source_id}.webp",
                    "sourceUrl": f"https://cdn.fixture.example/{source_id}.jpg",
                    "width": 1400,
                    "height": 1400,
                }
            ],
        }


if __name__ == "__main__":
    unittest.main()
