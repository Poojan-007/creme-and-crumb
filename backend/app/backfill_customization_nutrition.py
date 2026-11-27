"""One-off: applies the nutrition deltas now defined in seed_catalog_data.py
onto customization_options rows that were already seeded before those
columns existed. Safe to re-run (idempotent — just re-sets the same values).

Run with: python -m app.backfill_customization_nutrition
"""
from app.db.session import SessionLocal
from app.models.dish import CustomizationOption
from app.seed_catalog_data import DISHES


def run() -> None:
    db = SessionLocal()
    try:
        updated = 0
        for dish in DISHES:
            dish_id = dish["id"]
            for group in dish["customizations"]:
                group_id = f"{dish_id}:{group['id']}"
                for o in group["options"]:
                    option = db.get(CustomizationOption, f"{group_id}:{o['id']}")
                    if option is None:
                        continue
                    option.calories_delta = o["calories_delta"]
                    option.protein_delta_g = o["protein_delta_g"]
                    option.carbs_delta_g = o["carbs_delta_g"]
                    option.fat_delta_g = o["fat_delta_g"]
                    updated += 1
        db.commit()
        print(f"Updated nutrition deltas on {updated} customization option(s).")
    finally:
        db.close()


if __name__ == "__main__":
    run()
