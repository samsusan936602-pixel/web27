import json
import subprocess
import sys
import unittest
from pathlib import Path

from scraper.scrape_products import (
    collect_source_candidates,
    download_shortlist,
    filter_denied_candidates,
    merge_candidates,
    refresh_candidate_materials,
)


FIXTURES = Path(__file__).parent / "fixtures"


class ScrapeOrchestrationTests(unittest.TestCase):
    def test_script_entrypoint_can_load_project_package(self):
        project_root = Path(__file__).resolve().parents[2]
        result = subprocess.run(
            [sys.executable, "scraper/scrape_products.py", "--help"],
            cwd=project_root,
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("--metadata-only", result.stdout)

    def test_collects_and_normalizes_configured_shopify_source(self):
        product = json.loads(
            (FIXTURES / "shopify-products.json").read_text("utf-8")
        )["products"][0]
        config = {
            "delay": 0,
            "denyProductIds": [],
            "sources": [
                {
                    "name": "Fixture Shopify",
                    "type": "shopify",
                    "baseUrl": "https://fixture-shopify.example",
                }
            ],
        }
        adapters = {"shopify": lambda source: iter([product])}

        candidates, report = collect_source_candidates(
            config,
            adapters=adapters,
            captured_at="2026-07-27T00:00:00Z",
        )

        self.assertEqual(len(candidates), 1)
        self.assertEqual(candidates[0]["category"], "molds")
        self.assertEqual(candidates[0]["variantItems"][0]["sku"], "RECT-1")
        self.assertEqual(report["sources"]["Fixture Shopify"]["accepted"], 1)

    def test_denied_source_product_id_is_not_collected(self):
        product = json.loads(
            (FIXTURES / "shopify-products.json").read_text("utf-8")
        )["products"][0]
        config = {
            "delay": 0,
            "denyProductIds": ["Fixture Shopify:101"],
            "sources": [
                {
                    "name": "Fixture Shopify",
                    "type": "shopify",
                    "baseUrl": "https://fixture-shopify.example",
                }
            ],
        }

        candidates, report = collect_source_candidates(
            config,
            adapters={"shopify": lambda source: iter([product])},
            captured_at="2026-07-27T00:00:00Z",
        )

        self.assertEqual(candidates, [])
        self.assertEqual(report["sources"]["Fixture Shopify"]["denied"], 1)

    def test_collects_generic_json_ld_product_source(self):
        product = {
            "id": "precision-soap-cutter",
            "url": "https://fixture-generic.example/precision-soap-cutter",
            "html": (FIXTURES / "generic-product.html").read_text("utf-8"),
        }
        config = {
            "delay": 0,
            "denyProductIds": [],
            "sources": [
                {
                    "name": "Fixture Generic",
                    "type": "generic",
                    "baseUrl": "https://fixture-generic.example",
                }
            ],
        }

        candidates, report = collect_source_candidates(
            config,
            adapters={"generic": lambda source: iter([product])},
            captured_at="2026-07-27T00:00:00Z",
        )

        self.assertEqual(len(candidates), 1)
        self.assertEqual(candidates[0]["category"], "cutting")
        self.assertEqual(candidates[0]["material"], "Stainless steel")
        self.assertEqual(report["sources"]["Fixture Generic"]["accepted"], 1)

    def test_parallel_image_stage_preserves_candidate_order(self):
        candidates = [
            {"title": "First", "source": {"productId": "1"}},
            {"title": "Second", "source": {"productId": "2"}},
        ]

        def fake_download(record, staging_dir, *, max_images):
            return {
                **record,
                "localImages": [f"{staging_dir}/{record['source']['productId']}.webp"],
                "requestedImages": max_images,
            }

        results = download_shortlist(
            candidates,
            FIXTURES,
            max_workers=2,
            max_images_per_product=4,
            downloader=fake_download,
        )

        self.assertEqual([item["title"] for item in results], ["First", "Second"])
        self.assertEqual(
            [item["requestedImages"] for item in results],
            [4, 4],
        )

    def test_append_metadata_deduplicates_by_source_url(self):
        existing = [
            {"title": "Existing", "source": {"url": "https://example.com/1"}}
        ]
        incoming = [
            {"title": "Replacement", "source": {"url": "https://example.com/1"}},
            {"title": "New", "source": {"url": "https://example.com/2"}},
        ]

        merged = merge_candidates(existing, incoming)

        self.assertEqual([item["title"] for item in merged], ["Existing", "New"])

    def test_cached_metadata_applies_configured_deny_ids(self):
        candidates = [
            {
                "title": "Keep",
                "source": {"site": "Fixture", "productId": "1"},
            },
            {
                "title": "Remove",
                "source": {"site": "Fixture", "productId": "2"},
            },
        ]

        filtered = filter_denied_candidates(candidates, {"Fixture:2"})

        self.assertEqual([item["title"] for item in filtered], ["Keep"])

    def test_cached_metadata_can_deny_a_source_category(self):
        candidates = [
            {
                "title": "Branded packaging image",
                "category": "packaging",
                "source": {"site": "Fixture", "productId": "1"},
            },
            {
                "title": "Clean mold image",
                "category": "molds",
                "source": {"site": "Fixture", "productId": "2"},
            },
        ]

        filtered = filter_denied_candidates(
            candidates,
            set(),
            {"Fixture:packaging"},
        )

        self.assertEqual([item["title"] for item in filtered], ["Clean mold image"])

    def test_cached_metadata_reapplies_catalog_relevance_rules(self):
        candidates = [
            {
                "title": "Round Metal Candle Mold",
                "category": "molds",
                "description": "A steel candle mold.",
                "material": "Steel",
                "specs": {"Material": "Steel"},
            },
            {
                "title": "Round Silicone Soap Mold",
                "category": "molds",
                "description": "A silicone soap mold.",
                "material": "Silicone",
                "specs": {"Material": "Silicone"},
            },
        ]

        refreshed = refresh_candidate_materials(candidates)

        self.assertEqual(
            [item["title"] for item in refreshed],
            ["Round Silicone Soap Mold"],
        )

    def test_cached_metadata_applies_source_category_override(self):
        candidates = [
            {
                "title": "2-in-1 Soap Beveling Set",
                "category": "business",
                "description": "PLA soap cutting tool.",
                "material": "PLA",
                "specs": {"Material": "PLA"},
                "source": {"site": "Fixture", "productId": "7"},
            }
        ]

        refreshed = refresh_candidate_materials(
            candidates,
            {"Fixture:7": "cutting"},
        )

        self.assertEqual(refreshed[0]["category"], "cutting")


if __name__ == "__main__":
    unittest.main()
