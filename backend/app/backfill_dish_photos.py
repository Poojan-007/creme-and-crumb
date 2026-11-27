"""One-off: applies the photo paths now defined in seed_catalog_data.py
onto dishes rows that were already seeded before those photos existed
(the 26 dishes added during the menu expansion, originally seeded with
photo=None since no sourced photography existed for them yet).

Safe to re-run (idempotent — just re-sets the same values).

Run with: python -m app.backfill_dish_photos
"""
from app.db.session import SessionLocal
from app.models.dish import Dish
from app.seed_catalog_data import DISHES


def run() -> None:
    db = SessionLocal()
    try:
        updated = 0
        for dish in DISHES:
            if dish["photo"] is None:
                continue
            row = db.get(Dish, dish["id"])
            if row is None:
                continue
            if row.photo != dish["photo"]:
                row.photo = dish["photo"]
                updated += 1
        db.commit()
        print(f"Updated photo on {updated} dish(es).")
    finally:
        db.close()


if __name__ == "__main__":
    run()
