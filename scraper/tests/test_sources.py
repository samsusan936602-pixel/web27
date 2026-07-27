import json
import unittest
from pathlib import Path
from unittest.mock import patch

from scraper.sources import (
    _looks_blocked,
    enrich_record_from_html,
    iter_shopify_products,
    normalize_generic_product,
    normalize_shopify_product,
    normalize_woocommerce_product,
)


FIXTURES = Path(__file__).parent / "fixtures"


class SourceAdapterTests(unittest.TestCase):
    def test_legitimate_storefront_recaptcha_script_is_not_a_block_page(self):
        storefront = (
            "<html><head><script>recaptcha.net</script></head>"
            "<body><main><h1>Kraft Soap Box</h1></main></body></html>"
            + (" " * 60000)
        )

        self.assertFalse(_looks_blocked(200, storefront))
        self.assertTrue(
            _looks_blocked(
                200,
                "<html><title>Verify you are human</title>captcha</html>",
            )
        )

    def test_shopify_variants_keep_sku_price_and_options(self):
        product = json.loads(
            (FIXTURES / "shopify-products.json").read_text("utf-8")
        )["products"][0]
        result = normalize_shopify_product(
            "Fixture Shopify",
            "https://fixture-shopify.example",
            product,
            "2026-07-27T00:00:00Z",
        )
        self.assertEqual(result["variantItems"][0]["sku"], "RECT-1")
        self.assertEqual(result["variantItems"][0]["options"], {"Amount": "1 pc"})
        self.assertEqual(
            result["source"]["url"],
            "https://fixture-shopify.example/products/rectangle-mold",
        )
        self.assertEqual(result["images"][0], "https://cdn.fixture.example/rectangle-mold.jpg")

    def test_woocommerce_minor_units_become_dollars(self):
        product = json.loads(
            (FIXTURES / "woocommerce-products.json").read_text("utf-8")
        )[0]
        result = normalize_woocommerce_product(
            "Fixture Woo",
            "https://fixture-woo.example",
            product,
            "2026-07-27T00:00:00Z",
        )
        self.assertEqual(result["variantItems"][0]["price"], 298.0)
        self.assertEqual(result["variantItems"][0]["compareAt"], 325.0)
        self.assertEqual(result["source"]["url"], product["permalink"])
        self.assertEqual(result["variantItems"][0]["options"], {"Spacing": "1 inch"})

    def test_product_page_enrichment_adds_source_material_and_specs(self):
        record = {
            "description": "A custom soap cutter.",
            "specs": {},
        }
        html = (FIXTURES / "product-detail.html").read_text("utf-8")

        result = enrich_record_from_html(record, html)

        self.assertIn("Food-grade HDPE", result["description"])
        self.assertEqual(result["specs"]["Material"], "Food-grade HDPE")
        self.assertEqual(result["specs"]["Dimensions"], "17 x 15 inches")

    def test_product_page_enrichment_reads_custom_article_content(self):
        html = """
        <main>
          <article>
            <section class="content-block content-block--list">
              <ul><li>Heavy duty cutting table made of HDPE.</li></ul>
            </section>
          </article>
        </main>
        """

        result = enrich_record_from_html(
            {"description": "Loaf cutter.", "specs": {}}, html
        )

        self.assertIn("made of HDPE", result["description"])

    def test_generic_json_ld_product_keeps_source_facts(self):
        html = (FIXTURES / "generic-product.html").read_text("utf-8")

        result = normalize_generic_product(
            "Fixture Generic",
            "https://fixture-generic.example",
            {
                "id": "precision-soap-cutter",
                "url": "https://fixture-generic.example/precision-soap-cutter",
                "html": html,
            },
            "2026-07-27T00:00:00Z",
        )

        self.assertEqual(result["title"], "Precision Soap Cutter")
        self.assertEqual(result["source"]["productId"], "precision-soap-cutter")
        self.assertEqual(result["variantItems"][0]["sku"], "CUT-101")
        self.assertEqual(result["variantItems"][0]["price"], 24.95)
        self.assertTrue(result["variantItems"][0]["available"])
        self.assertEqual(
            result["specs"]["Material"], "Stainless steel and solid wood"
        )
        self.assertEqual(result["specs"]["Blade width"], "5.5 inches")
        self.assertEqual(len(result["images"]), 2)

    def test_generic_page_prefers_embedded_original_product_image(self):
        html = """
        <script type="application/ld+json">
          {"@type":"Product","name":"Wire Soap Cutter","sku":"CUT-1",
           "description":"Bamboo frame with stainless steel wires.",
           "image":"https://cdn.example/grid-300.jpg",
           "offers":{"price":"49.00","availability":"https://schema.org/InStock"}}
        </script>
        <script>
          window.gallery = "https://img.example/original_img/soap-cutter.jpg";
        </script>
        """

        result = normalize_generic_product(
            "Fixture",
            "https://fixture.example",
            {"id": "cut-1", "url": "https://fixture.example/cut-1", "html": html},
            "2026-07-27T00:00:00Z",
        )

        self.assertEqual(
            result["images"][0],
            "https://img.example/original_img/soap-cutter.jpg",
        )

    def test_generic_page_falls_back_to_bigcommerce_microdata(self):
        html = """
        <h1 class="productView-title" itemprop="name">Kraft Soap Box</h1>
        <dd data-product-sku itemprop="sku">BOX-10</dd>
        <meta itemprop="price" content="2.90">
        <div class="productView-description" itemprop="description">
          Recycled cardboard soap packaging.
        </div>
        <a class="productView-thumbnail-link"
           data-image-gallery-zoom-image-url=
             "https://cdn.example/images/stencil/1280x1280/products/1/box.jpg">
        </a>
        <div class="form-field" data-product-attribute="set-radio">
          <label class="form-label form-label--alternate">Quantity: Required</label>
          <input type="radio" value="10" id="option-10">
          <label for="option-10" data-product-attribute-value="10">
            Bag of 10 Boxes - $2.90
          </label>
          <input type="radio" value="100" id="option-100">
          <label for="option-100" data-product-attribute-value="100">
            Bag of 100 Boxes - $29.00
          </label>
        </div>
        """

        result = normalize_generic_product(
            "Fixture BigCommerce",
            "https://fixture.example",
            {
                "id": "kraft-soap-box",
                "url": "https://fixture.example/kraft-soap-box/",
                "html": html,
            },
            "2026-07-27T00:00:00Z",
        )

        self.assertEqual(result["title"], "Kraft Soap Box")
        self.assertEqual(result["variantItems"][0]["sku"], "BOX-10-10")
        self.assertEqual(result["variantItems"][1]["price"], 29.0)
        self.assertEqual(
            result["images"],
            ["https://cdn.example/images/stencil/1280x1280/products/1/box.jpg"],
        )

    def test_generic_json_ld_reads_visible_specification_list(self):
        html = """
        <script type="application/ld+json">
          {"@type":"Product","name":"Shrink Wrap Soap Bands","sku":"WRAP-1",
           "description":"Packaging for handmade soap.",
           "image":"https://cdn.example/wrap.jpg",
           "offers":{"price":"12.00","availability":"https://schema.org/InStock"}}
        </script>
        <ul class="bb-specifications">
          <li class="attribute-values">Material: Polyvinyl chloride plastic</li>
          <li class="attribute-values">Recyclable: yes</li>
        </ul>
        """

        result = normalize_generic_product(
            "Fixture",
            "https://fixture.example",
            {"id": "wrap", "url": "https://fixture.example/wrap", "html": html},
            "2026-07-27T00:00:00Z",
        )

        self.assertEqual(
            result["specs"]["Material"],
            "Polyvinyl chloride plastic",
        )
        self.assertEqual(result["specs"]["Recyclable"], "yes")

    def test_shopify_source_can_fetch_only_configured_product_handles(self):
        product = json.loads(
            (FIXTURES / "shopify-products.json").read_text("utf-8")
        )["products"][0]
        source = {
            "baseUrl": "https://fixture-shopify.example",
            "productHandles": ["rectangle-mold"],
            "delay": 0,
        }

        with patch(
            "scraper.sources.fetch_json",
            return_value={"product": product},
        ) as mocked_fetch:
            results = list(iter_shopify_products(source))

        self.assertEqual([item["id"] for item in results], [101])
        mocked_fetch.assert_called_once_with(
            "https://fixture-shopify.example/products/rectangle-mold.json",
            session=None,
            delay=0.4,
        )


if __name__ == "__main__":
    unittest.main()
