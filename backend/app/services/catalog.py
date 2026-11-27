"""Shared catalog logic used by both the dish-browsing routes and order
creation — a single place for "is this dish really available" and "what
does this exact customization actually cost", so an order can never be
priced or accepted on rules the catalog endpoints don't also enforce."""
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.dish import CustomizationGroup, CustomizationOption, Dish, PortionOption
from app.models.ingredient import Ingredient

DISH_LOAD_OPTIONS = (
    selectinload(Dish.portions),
    selectinload(Dish.customization_groups).selectinload(CustomizationGroup.options),
    selectinload(Dish.required_ingredients),
)


def ingredient_stock_by_id(db: Session) -> dict[str, Ingredient]:
    return {i.id: i for i in db.scalars(select(Ingredient))}


def is_actually_available(dish: Dish, ingredients_by_id: dict[str, Ingredient]) -> tuple[bool, str | None]:
    """A dish is only truly orderable if its own flag is on AND every
    required ingredient has free stock — real-time stock, not a hand-set
    flag that can silently go stale. Mirrors the frontend's
    catalogService.isDishActuallyAvailable."""
    if not dish.available:
        return False, dish.unavailable_reason or "Currently unavailable"
    for link in dish.required_ingredients:
        ing = ingredients_by_id.get(link.ingredient_id)
        if ing and ing.available - ing.reserved <= 0:
            return False, f"{ing.name} is out of stock"
    return True, None


def price_and_validate_customization(
    dish: Dish, portion_id: str | None, option_ids: list[str],
) -> tuple[PortionOption | None, float, list[CustomizationOption]]:
    """Recomputes price from the dish's real portion/option records and
    raises HTTPException(400) on anything invalid — unknown ids, a missing
    required choice, more than one pick in a single-select group, or an
    option that's gone unavailable since the page loaded. Returns the
    resolved portion, the unit price, and the options actually selected
    (for snapshotting into an order line)."""
    if portion_id is None:
        portion = next((p for p in dish.portions if p.is_default), dish.portions[0] if dish.portions else None)
    else:
        portion = next((p for p in dish.portions if p.id == portion_id), None)
        if portion is None:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Selected portion is not valid for this dish.")

    all_options = {o.id: o for g in dish.customization_groups for o in g.options}
    unknown_ids = set(option_ids) - set(all_options)
    if unknown_ids:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="One or more selected options are not valid for this dish.")

    selected_ids = set(option_ids)
    price = dish.base_price + (portion.price_delta if portion else 0)
    selected_options: list[CustomizationOption] = []

    for group in dish.customization_groups:
        group_option_ids = {o.id for o in group.options}
        selected_in_group = [o for o in group.options if o.id in selected_ids]

        if group.required and not selected_in_group:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"{group.name} is required.")
        if not group.multi_select and len(selected_in_group) > 1:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Only one option can be selected for {group.name}.")
        for opt in selected_in_group:
            if not opt.available:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"{opt.label} is no longer available.")
            price += opt.price
            selected_options.append(opt)
        selected_ids -= group_option_ids

    return portion, price, selected_options


def nutrition_with_customization(dish: Dish, selected_options: list[CustomizationOption]) -> tuple[int | None, float | None, float | None, float | None]:
    """Adds each selected option's nutrition delta onto the dish's base
    figures — e.g. "Side of Fries" or "Extra Cheese" actually shifts the
    numbers now, not just the price. If the dish has no base nutrition
    logged, there's nothing to adjust (stays None rather than inventing a
    baseline)."""
    if dish.calories is None:
        return None, None, None, None
    calories = dish.calories
    protein_g = dish.protein_g or 0
    carbs_g = dish.carbs_g or 0
    fat_g = dish.fat_g or 0
    for opt in selected_options:
        calories += opt.calories_delta
        protein_g += opt.protein_delta_g
        carbs_g += opt.carbs_delta_g
        fat_g += opt.fat_delta_g
    return calories, protein_g, carbs_g, fat_g
