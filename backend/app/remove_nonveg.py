"""One-off: removes non-veg dishes and the chicken ingredient, and strips the
chicken option from remaining dishes' protein customizations. Availability
is left purely to real ingredient stock going forward — no dish should ship
hard-coded as permanently out of stock; that's an operational (kitchen/
staff) decision, not a catalog one.

Run with: python -m app.remove_nonveg
"""
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.dish import CustomizationOption, Dish
from app.models.ingredient import Ingredient

NONVEG_DISH_IDS = [
    "d-chicken-burger", "d-chicken-tikka-masala", "d-tandoori-chicken",
    "d-pepperoni-pizza", "d-bbq-burger",
]


def run() -> None:
    db = SessionLocal()
    try:
        removed_dishes = 0
        for dish_id in NONVEG_DISH_IDS:
            dish = db.get(Dish, dish_id)
            if dish is not None:
                db.delete(dish)
                removed_dishes += 1

        removed_options = 0
        for option_id in ("d-caesar-salad:protein:chicken", "d-pasta-alfredo:protein:chicken"):
            opt = db.get(CustomizationOption, option_id)
            if opt is not None:
                db.delete(opt)
                removed_options += 1

        chicken = db.get(Ingredient, "ing-chicken")
        removed_ingredient = False
        if chicken is not None:
            db.delete(chicken)
            removed_ingredient = True

        db.commit()
        print(f"Removed {removed_dishes} dish(es), {removed_options} customization option(s), "
              f"ingredient removed: {removed_ingredient}.")

        remaining_unavailable = db.scalars(select(Dish).where(Dish.available.is_(False))).all()
        print(f"Dishes still hard-coded unavailable: {[d.id for d in remaining_unavailable]}")
    finally:
        db.close()


if __name__ == "__main__":
    run()
