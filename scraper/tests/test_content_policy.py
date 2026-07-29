import unittest

from scraper.content_policy import (
    find_copy_violations,
    sanitize_product_description,
    sanitize_product_title,
)


class ProductContentPolicyTests(unittest.TestCase):
    def test_removes_supplier_name_from_title_without_removing_product_type(self):
        title = sanitize_product_title(
            "VEVOR Soap Cutter, Adjustable Stainless Steel Wire Slicer",
            "VEVOR",
        )
        self.assertEqual(
            title,
            "Soap Cutter, Adjustable Stainless Steel Wire Slicer",
        )

    def test_removes_orphan_name_quote_but_preserves_dimension_marks(self):
        self.assertEqual(
            sanitize_product_title(
                "CustomCraftTools Goliath” Slab soap mold",
                "CustomCraftTools",
            ),
            "Goliath Slab soap mold",
        )
        self.assertEqual(
            sanitize_product_title(
                '18" Wood Multi-Bar Soap Cutter',
                "Nurture Handmade",
            ),
            '18" Wood Multi-Bar Soap Cutter',
        )

    def test_removes_english_return_and_supplier_contact_clauses(self):
        source = (
            "Food-grade silicone liner with a birch support mold. "
            "Country Of Origin: Canada, Quebec. "
            "ALL SALES ARE FINAL. We do not accept returns on wood molds. "
            "There is a 20% chargeback for any cancellations. "
            "Follow us on Instagram @winni_and_walt for updates."
        )
        cleaned = sanitize_product_description(
            source,
            "Winston & Walter",
            title="10 lb Slab Mold",
            material="Food-grade silicone and birch",
            specs={"Capacity": "10 lb"},
        )
        self.assertIn("Country Of Origin: Canada, Quebec", cleaned)
        self.assertIn("Food-grade silicone", cleaned)
        self.assertNotIn("ALL SALES ARE FINAL", cleaned)
        self.assertNotIn("20% chargeback", cleaned)
        self.assertNotIn("Instagram", cleaned)
        self.assertNotIn("@winni_and_walt", cleaned)
        self.assertEqual(
            find_copy_violations("10 lb Slab Mold", cleaned, "Winston & Walter"),
            [],
        )

    def test_removes_french_return_policy_but_preserves_origin(self):
        source = (
            "Pays d'origine : Canada, Québec. "
            "TOUTES LES VENTES SONT DÉFINITIVES. "
            "Nous n'acceptons pas les retours sur les moules. "
            "Il y a un frais de 20 % pour toute annulation."
        )
        cleaned = sanitize_product_description(
            source,
            "Winston & Walter",
            title="Large Slab Mold",
            material="HDPE",
            specs={"Capacity": "20 lb"},
        )
        self.assertIn("Canada, Québec", cleaned)
        self.assertNotIn("VENTES SONT DÉFINITIVES", cleaned)
        self.assertNotIn("acceptons pas les retours", cleaned)
        self.assertNotIn("20 %", cleaned)

    def test_removes_supplier_alias_inside_description(self):
        cleaned = sanitize_product_description(
            "The Nurture Soap multi-bar cutter uses replaceable steel wire.",
            "Nurture Handmade",
            title="Wood Multi-Bar Soap Cutter",
            material="Wood and steel",
            specs={},
        )
        self.assertNotIn("Nurture", cleaned)
        self.assertIn("multi-bar cutter", cleaned)

    def test_builds_factual_fallback_when_cleaning_removes_everything(self):
        cleaned = sanitize_product_description(
            "VEVOR. Follow us on Facebook. ALL SALES ARE FINAL.",
            "VEVOR",
            title="Adjustable Soap Cutter",
            material="Stainless steel",
            specs={"Cut Width": "0.8–1.2 in"},
        )
        self.assertEqual(
            cleaned,
            "Adjustable Soap Cutter. Material: Stainless steel. "
            "Cut Width: 0.8–1.2 in.",
        )

    def test_unknown_supplier_is_scanned_without_failing(self):
        violations = find_copy_violations(
            "Precision Mold",
            "No returns. Country of origin: United States.",
            "New Supplier Co.",
        )
        self.assertIn("conflicting-return-policy", violations)

    def test_removes_a_different_known_supplier_from_visible_copy(self):
        cleaned = sanitize_product_description(
            (
                "Solid, one-piece stainless steel construction. "
                "This cutter is included in our Soap Equipment Set."
            ),
            "PureNature",
            title="Straight Blade Soap Cutter",
            material="Stainless steel",
            specs={"Blade": "Straight"},
        )
        self.assertNotIn("Soap Equipment", cleaned)
        self.assertEqual(
            find_copy_violations(
                "Straight Blade Soap Cutter",
                cleaned,
                "PureNature",
            ),
            [],
        )

    def test_neutralizes_supplier_voice_but_keeps_origin_and_processing_time(self):
        source = (
            "Made of certified food-grade HDPE plastic and silicone. "
            "Handcrafted by the two of us in USA from domestic made materials. "
            "Every item in our store is handmade to order, and we typically "
            "need about 5 to 7 business days to get it ready. "
            "Thanks, Alex&Alex"
        )

        cleaned = sanitize_product_description(
            source,
            "CustomCraftTools",
            title="Vega Slab Soap Mold",
            material="HDPE and silicone",
            specs={"Capacity": "8 lb"},
        )

        self.assertIn("Made in the USA from domestically sourced materials", cleaned)
        self.assertIn("processing typically takes 5–7 business days", cleaned)
        self.assertNotIn("two of us", cleaned)
        self.assertNotIn("our store", cleaned)
        self.assertNotIn("Alex&Alex", cleaned)
        self.assertEqual(
            find_copy_violations(
                "Vega Slab Soap Mold",
                cleaned,
                "CustomCraftTools",
            ),
            [],
        )

    def test_neutralizes_personal_setup_and_two_person_business_language(self):
        source = (
            "Choose the desired cutting width and we'll personally set the wires. "
            "The cutter is handmade by our small two-person business, and "
            "processing time is 3 weeks. Please contact us with questions."
        )

        cleaned = sanitize_product_description(
            source,
            "CustomCraftTools",
            title="Olympus Slab Soap Cutter",
            material="HDPE",
            specs={"Cut width": "2–4 in"},
        )

        self.assertIn("Wires are set to the selected cutting width", cleaned)
        self.assertIn("processing time is 3 weeks", cleaned)
        self.assertNotIn("personally", cleaned)
        self.assertNotIn("two-person business", cleaned)
        self.assertNotIn("contact us", cleaned.lower())

    def test_reports_supplier_voice_and_signature_as_copy_violations(self):
        violations = find_copy_violations(
            "Vega Mold",
            (
                "Handcrafted by the two of us in our shop. "
                "Thanks, Alex&Alex. Contact us for details."
            ),
            "CustomCraftTools",
        )

        self.assertIn("supplier-voice", violations)
        self.assertIn("supplier-contact", violations)


if __name__ == "__main__":
    unittest.main()
