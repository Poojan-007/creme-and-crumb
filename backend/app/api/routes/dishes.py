from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.dish import Dish
from app.models.ingredient import Ingredient
from app.schemas.dish import CustomizationGroupOut, CustomizationPriceOut, CustomizationRequest, DishOut, IngredientOut, NutritionOut, PortionOptionOut
from app.services.catalog import DISH_LOAD_OPTIONS, ingredient_stock_by_id, is_actually_available, nutrition_with_customization, price_and_validate_customization

router = APIRouter(tags=["catalog"])


def _dish_to_out(dish: Dish, ingredients_by_id: dict[str, Ingredient]) -> DishOut:
    available, reason = is_actually_available(dish, ingredients_by_id)
    return DishOut(
        id=dish.id, name=dish.name, description=dish.description, image=dish.image, photo=dish.photo,
        base_price=dish.base_price, cuisine=dish.cuisine, tastes=dish.tastes, dietary=dish.dietary,
        allergens=dish.allergens, tags=dish.tags,
        nutrition=NutritionOut(calories=dish.calories, protein_g=dish.protein_g, carbs_g=dish.carbs_g,
                                fat_g=dish.fat_g, source=dish.nutrition_source),
        available=available, unavailable_reason=reason, rating=dish.rating, rating_count=dish.rating_count,
        portions=[PortionOptionOut.model_validate(p) for p in dish.portions],
        customizations=[CustomizationGroupOut.model_validate(g) for g in dish.customization_groups],
        required_ingredient_ids=[link.ingredient_id for link in dish.required_ingredients],
    )


@router.get("/dishes", response_model=list[DishOut])
def list_dishes(db: Session = Depends(get_db)) -> list[DishOut]:
    dishes = db.scalars(select(Dish).options(*DISH_LOAD_OPTIONS)).all()
    ingredients_by_id = ingredient_stock_by_id(db)
    return [_dish_to_out(d, ingredients_by_id) for d in dishes]


@router.get("/dishes/{dish_id}", response_model=DishOut)
def get_dish(dish_id: str, db: Session = Depends(get_db)) -> DishOut:
    dish = db.scalar(select(Dish).where(Dish.id == dish_id).options(*DISH_LOAD_OPTIONS))
    if dish is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dish not found.")
    ingredients_by_id = ingredient_stock_by_id(db)
    return _dish_to_out(dish, ingredients_by_id)


@router.get("/ingredients", response_model=list[IngredientOut])
def list_ingredients(db: Session = Depends(get_db)) -> list[Ingredient]:
    return list(db.scalars(select(Ingredient)))


@router.post("/dishes/{dish_id}/price", response_model=CustomizationPriceOut)
def price_customization(dish_id: str, payload: CustomizationRequest, db: Session = Depends(get_db)) -> CustomizationPriceOut:
    """Recomputes price AND nutrition from the dish's real portion/option
    records rather than trusting whatever the client already displayed —
    each option's nutrition_delta (e.g. "Side of Fries" adds real calories)
    is added on top of the dish's base figures."""
    dish = db.scalar(select(Dish).where(Dish.id == dish_id).options(*DISH_LOAD_OPTIONS))
    if dish is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dish not found.")

    _portion, price, selected = price_and_validate_customization(dish, payload.portion_id, payload.option_ids)
    calories, protein_g, carbs_g, fat_g = nutrition_with_customization(dish, selected)

    return CustomizationPriceOut(
        unit_price=price,
        nutrition=NutritionOut(calories=calories, protein_g=protein_g, carbs_g=carbs_g,
                                fat_g=fat_g, source=dish.nutrition_source),
    )
