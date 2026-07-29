"""Buyer-visible product-copy policy for SoapCraft Studio."""

from __future__ import annotations

import re
from collections.abc import Mapping

from scraper.catalog import clean_text


SUPPLIER_ALIASES = {
    "Wholesale Supplies Plus": ("Wholesale Supplies Plus",),
    "Voyageur Soap & Candle": (
        "Voyageur Soap & Candle",
        "Voyageur Soap and Candle",
    ),
    "Nurture Handmade": ("Nurture Handmade", "Nurture Soap"),
    "CustomCraftTools": ("CustomCraftTools", "Custom Craft Tools"),
    "Winston & Walter": (
        "Winston & Walter",
        "Winston and Walter",
        "winni_and_walt",
    ),
    "LiluSoapTools": ("LiluSoapTools", "Lilu Soap Tools"),
    "Bulk Apothecary": ("Bulk Apothecary",),
    "SoapEquipment": ("SoapEquipment", "Soap Equipment"),
    "PureNature": ("PureNature", "Pure Nature"),
    "Soap & More": ("Soap & More", "Soap and More"),
    "Bramble Berry": ("Bramble Berry",),
    "Craftiviti": ("Craftiviti",),
    "VEVOR": ("VEVOR",),
    "Elysian Acres Soap": ("Elysian Acres Soap",),
    "VedaOils UK": ("VedaOils UK", "VedaOils", "Veda Oils"),
    "Nutley's Kitchen Gardens": (
        "Nutley's Kitchen Gardens",
        "Nutley's",
    ),
    "Be Green Bath and Body": ("Be Green Bath and Body",),
    "EcoRoots": ("EcoRoots", "Eco Roots"),
    "Green Gaia Essentials": ("Green Gaia Essentials",),
}

POLICY_PATTERNS = (
    r"\ball sales are final\b",
    r"\bwe do not accept returns?\b",
    r"\bno returns?\b",
    r"\bchargebacks?\b",
    r"\bcancellations?\b.{0,100}\b(?:20\s*%|fee|charge|no exceptions?)\b",
    r"\bimport dut(?:y|ies)\b",
    r"\bcustoms clearance\b",
    r"\bbuyer is responsible for all importation costs\b",
    r"\btoutes les ventes sont d[ée]finitives\b",
    r"\bn['’]acceptons pas les retours?\b",
    r"\bfrais de 20\s*%",
    r"\btoute annulation\b.{0,100}\b(?:frais|exception)\b",
    r"\bdroits d['’]importation\b",
    r"\bd[ée]douanement\b",
)

CONTACT_PATTERNS = (
    r"\bfollow us\b",
    r"\binstagram\b",
    r"\bfacebook\b",
    r"@[a-z0-9_]{3,}",
    r"\bemail us\b",
    r"\bcontact us\b",
    r"\bvisit (?:our|the) website\b",
    r"https?://",
    r"\bwww\.",
)

SUPPLIER_VOICE_PATTERNS = (
    r"\bhandcrafted by the two of us\b",
    r"\bthanks,?\s*alex\s*&\s*alex\b",
    r"\bour (?:store|shop)\b",
    r"\bour small two-person business\b",
    r"\bwe['’]ll personally\b",
    r"\bwe will personally\b",
)

UNVERIFIED_SUPPLIER_CLAIMS = (
    r"\bjoin the countless satisfied customers\b",
    r"\baccording to our customers['’] reviews\b",
    r"\bour customers recommend\b",
)

MIN_USEFUL_DESCRIPTION = 80


def _aliases(source_site: str) -> tuple[str, ...]:
    site = clean_text(source_site)
    aliases = list(SUPPLIER_ALIASES.get(site, (site,)))
    return tuple(alias for alias in aliases if clean_text(alias))


def _all_aliases(source_site: str = "") -> tuple[str, ...]:
    aliases = {
        clean_text(alias)
        for values in SUPPLIER_ALIASES.values()
        for alias in values
        if clean_text(alias)
    }
    aliases.update(_aliases(source_site))
    return tuple(sorted(aliases, key=len, reverse=True))


def _contains_alias(text: str, aliases: tuple[str, ...]) -> bool:
    return any(
        re.search(
            rf"(?<!\w){re.escape(alias)}(?!\w)",
            text,
            re.IGNORECASE,
        )
        for alias in aliases
    )


def _contains_any(text: str, patterns: tuple[str, ...]) -> bool:
    return any(re.search(pattern, text, re.IGNORECASE) for pattern in patterns)


def _remove_aliases(
    text: str,
    source_site: str,
    *,
    include_all_known: bool = False,
) -> str:
    cleaned = text
    aliases = _all_aliases(source_site) if include_all_known else _aliases(source_site)
    for alias in sorted(aliases, key=len, reverse=True):
        cleaned = re.sub(
            rf"(?<!\w){re.escape(alias)}(?!\w)",
            "",
            cleaned,
            flags=re.IGNORECASE,
        )
    return cleaned


def _repair(text: str) -> str:
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"\s+([,.;:!?])", r"\1", text)
    text = re.sub(r"([,;:])\s*([,;:])+", r"\1", text)
    text = re.sub(r"^[\s,;:–—-]+|[\s,;:–—-]+$", "", text)
    return text.strip()


def _sentences(text: str) -> list[str]:
    return [
        part.strip()
        for part in re.split(r"(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ0-9])", text)
        if part.strip()
    ]


def _neutralize_supplier_voice(text: str) -> str:
    cleaned = text
    replacements = (
        (
            r"\bhandcrafted by the two of us in (?:the )?USA "
            r"from domestic(?:ally)? made materials\b",
            "Made in the USA from domestically sourced materials",
        ),
        (
            r"\bevery item in our store is handmade to order,?\s*and "
            r"we typically need about 5\s*(?:-|–|—|to)\s*7 business days "
            r"to get it ready\b",
            "Made to order; processing typically takes 5–7 business days",
        ),
        (
            r"\bevery single liner is handcrafted by us in our shop\b",
            "Each liner is handcrafted",
        ),
        (
            r"\bchoose (?:your|the) desired cutting width from (?:our|the) "
            r"list,?\s*and we['’]ll personally set the wires accordingly\b",
            "Wires are set to the selected cutting width",
        ),
        (
            r"\bchoose (?:your|the) desired cutting width,?\s*and "
            r"we['’]ll personally set the wires\b",
            "Wires are set to the selected cutting width",
        ),
        (
            r"\bis entirely handmade by our small two-person business,?\s*and "
            r"processing time is 3 weeks\b",
            "is entirely handmade, and processing time is 3 weeks",
        ),
        (
            r"\bcontact us for other spacing options\b",
            "Other spacing options may be available",
        ),
    )
    for pattern, replacement in replacements:
        cleaned = re.sub(
            pattern,
            replacement,
            cleaned,
            flags=re.IGNORECASE,
        )
    cleaned = re.sub(
        r"\bthanks,?\s*alex\s*&\s*alex\b[.!]?",
        "",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(
        r"\bhandcrafted by us\b",
        "handcrafted",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(
        r"\bhandcrafted by the two of us\b",
        "handcrafted",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(
        r"\bour small two-person business\b",
        "a small workshop",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(
        r"\b(?:we['’]ll|we will) personally set the wires\b",
        "the wires are set",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(
        r"\bour (?:store|shop)\b",
        "the workshop",
        cleaned,
        flags=re.IGNORECASE,
    )
    return _repair(cleaned)


def sanitize_product_title(title: str, source_site: str) -> str:
    cleaned = _repair(
        _remove_aliases(
            clean_text(title),
            source_site,
            include_all_known=True,
        )
    )
    cleaned = re.sub(
        r"(?<=[A-Za-z])[\"“”](?=\s|$|[,;:])",
        "",
        cleaned,
    )
    cleaned = re.sub(r"^[\"“”'*·|\-–—\s]+", "", cleaned)
    cleaned = re.sub(r"[\"“”'*·|\-–—\s]+$", "", cleaned)
    return cleaned or "Soap Making Supply"


def _fallback_description(
    *,
    title: str,
    material: str,
    specs: Mapping[str, object] | None,
) -> str:
    facts = [f"{sanitize_product_title(title, '')}."]
    if clean_text(material):
        facts.append(f"Material: {clean_text(material)}.")
    for key, value in (specs or {}).items():
        clean_key = clean_text(key)
        clean_value = clean_text(value)
        if clean_key and clean_value and clean_key.casefold() != "material":
            facts.append(f"{clean_key}: {clean_value}.")
    return _repair(" ".join(facts))


def sanitize_product_description(
    description: str,
    source_site: str,
    *,
    title: str = "",
    material: str = "",
    specs: Mapping[str, object] | None = None,
) -> str:
    kept = []
    source_aliases = {
        alias.casefold()
        for alias in _aliases(source_site)
    }
    other_aliases = tuple(
        alias
        for alias in _all_aliases()
        if alias.casefold() not in source_aliases
    )
    for sentence in _sentences(
        _neutralize_supplier_voice(clean_text(description))
    ):
        if _contains_any(sentence, POLICY_PATTERNS):
            continue
        if _contains_any(sentence, CONTACT_PATTERNS):
            continue
        if _contains_any(sentence, UNVERIFIED_SUPPLIER_CLAIMS):
            continue
        if _contains_alias(sentence, other_aliases):
            continue
        sentence = _repair(_remove_aliases(sentence, source_site))
        if sentence and re.search(r"\w", sentence, re.UNICODE):
            kept.append(sentence)
    cleaned = _repair(" ".join(kept))
    if len(cleaned) < MIN_USEFUL_DESCRIPTION:
        fallback = _fallback_description(
            title=title,
            material=material,
            specs=specs,
        )
        return _repair(f"{cleaned} {fallback}") if cleaned else fallback
    return cleaned


def find_copy_violations(
    title: str,
    description: str,
    source_site: str,
) -> list[str]:
    visible = f"{clean_text(title)} {clean_text(description)}"
    violations = []
    if _contains_alias(visible, _all_aliases(source_site)):
        violations.append("third-party-brand")
    if _contains_any(visible, POLICY_PATTERNS):
        violations.append("conflicting-return-policy")
    if _contains_any(visible, CONTACT_PATTERNS):
        violations.append("supplier-contact")
    if _contains_any(visible, UNVERIFIED_SUPPLIER_CLAIMS):
        violations.append("unverified-supplier-claim")
    if _contains_any(visible, SUPPLIER_VOICE_PATTERNS):
        violations.append("supplier-voice")
    return violations
