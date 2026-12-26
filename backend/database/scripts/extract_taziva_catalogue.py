#!/usr/bin/env python3
"""Extract the Taziva catalogue workbook into a JSON seed file.

Run from the repository root:
    python3 backend/database/scripts/extract_taziva_catalogue.py

The output is written next to the workbook in backend/database/seeders/data/.
"""

from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[3]
DATA_DIR = ROOT / "backend" / "database" / "seeders" / "data"
WORKBOOK = DATA_DIR / "Taziva_Motor_Spares_Final_Catalogue.xlsx"
OUTPUT = DATA_DIR / "taziva_catalogue.json"
PUBLIC_IMAGE_ROOTS = [ROOT / "backend" / "public", ROOT / "frontend" / "public"]



def slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug or "item"


def price_minor(value: object) -> int | None:
    if value is None or str(value).strip() == "":
        return None
    try:
        return int((Decimal(str(value).strip()) * 100).to_integral_value())
    except (InvalidOperation, ValueError):
        return None


def image_path(value: object) -> str | None:
    if not value:
        return None
    path = str(value).strip().replace("\\", "/").lstrip("/")
    if path.startswith(("http://", "https://")):
        return None
    return "/" + path


KNOWN_MAKES = [
    "Toyota", "Nissan", "Mazda", "Honda", "Isuzu", "Ford", "Volkswagen", "Hyundai",
    "Mitsubishi", "Suzuki", "Mercedes", "BMW", "Subaru", "Kia", "Chevrolet",
    "Land Rover", "Jeep", "Peugeot", "Renault", "Daihatsu", "Volvo", "Fiat",
]


def parse_fitments(option: str) -> list[dict[str, object]]:
    """Derive vehicle fitment from the option text, e.g. 'Toyota Corolla 2015'."""
    text = option or ""
    lower = text.lower()
    for make in KNOWN_MAKES:
        index = lower.find(make.lower())
        if index == -1:
            continue
        rest = text[index + len(make):].strip(" -,(;|")
        years = [int(value) for value in re.findall(r"\b((?:19|20)\d{2})\b", rest)]
        rest = re.sub(r"\b(?:19|20)\d{2}\b", "", rest)
        model = re.sub(r"\s+", " ", rest).strip(" -,(;|")[:120]
        if not model:
            return []
        return [
            {
                "make": make,
                "model": model,
                "year_from": min(years) if years else None,
                "year_to": max(years) if years else None,
            }
        ]
    return []


def image_exists(path: str | None) -> bool:
    if not path:
        return False
    relative = path.lstrip("/")
    return any((root / relative).is_file() for root in PUBLIC_IMAGE_ROOTS)


def main() -> None:
    workbook = openpyxl.load_workbook(WORKBOOK, read_only=True, data_only=True)

    family_rows = list(workbook["Product Families"].iter_rows(min_row=2, values_only=True))
    variant_rows = list(workbook["Variants"].iter_rows(min_row=2, values_only=True))

    card_descriptions: dict[tuple[str, str], str] = {}
    for row in family_rows:
        if not row or not row[0] or not row[1]:
            continue
        card_descriptions[(str(row[0]).strip(), str(row[1]).strip())] = str(row[4] or "").strip()

    family_slugs: dict[str, str] = {}
    family_slug_counts: dict[str, int] = {}
    for row in variant_rows:
        if not row or not row[1] or not row[2]:
            continue
        family = str(row[2]).strip()
        family_slug_counts[slugify(family)] = family_slug_counts.get(slugify(family), 0) + 1
        family_slugs.setdefault(family, slugify(family))

    used_family_slugs: set[str] = set()
    family_slug_final: dict[str, str] = {}
    for family, base in family_slugs.items():
        slug = base
        if slug in used_family_slugs:
            slug = f"{base}-{len(used_family_slugs)}"
        used_family_slugs.add(slug)
        family_slug_final[family] = slug

    used_variant_slugs: set[str] = set()
    variants = []
    for row in variant_rows:
        if not row or not row[0]:
            continue
        code, category, family, option, description, price, sold_as, price_basis, _search, image = row
        family = str(family or "").strip()
        option = str(option or "").strip()
        base_slug = slugify(f"{family} {option}")
        public_slug = base_slug
        if public_slug in used_variant_slugs:
            public_slug = f"{base_slug}-{str(code).lower()}"
        used_variant_slugs.add(public_slug)

        sheet_image = image_path(image)
        chosen_image = sheet_image if image_exists(sheet_image) else None
        variants.append(
            {
                "code": str(code).strip(),
                "category": str(category or "").strip(),
                "family": family,
                "family_slug": family_slug_final.get(family, slugify(family)),
                "option": option,
                "description": str(description or "").strip(),
                "card_description": card_descriptions.get((str(category or "").strip(), family), ""),
                "price_minor": price_minor(price),
                "sold_as": str(sold_as or "").strip(),
                "price_basis": str(price_basis or "").strip(),
                "image": chosen_image,
                "image_original": sheet_image,
                "image_exists": image_exists(chosen_image),
                "public_slug": public_slug,
                "fitments": parse_fitments(str(option or "")),
            }
        )

    families = {item["family_slug"] for item in variants}
    priced = [item for item in variants if item["price_minor"] is not None]

    payload = {
        "source": WORKBOOK.name,
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "counts": {
            "families": len(families),
            "variants": len(variants),
            "priced": len(priced),
            "unpriced": len(variants) - len(priced),
            "images_present": sum(1 for item in variants if item["image_exists"]),
        },
        "variants": variants,
    }
    OUTPUT.write_text(json.dumps(payload, indent=2) + "\n")
    print(f"Wrote {OUTPUT} - {payload['counts']}")


if __name__ == "__main__":
    main()
