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


if __name__ == "__main__":
    unittest.main()
