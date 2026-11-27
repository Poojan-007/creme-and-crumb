from pydantic import BaseModel


class NutritionOut(BaseModel):
    calories: int | None
    protein_g: float | None
    carbs_g: float | None
    fat_g: float | None
    source: str | None


class PortionOptionOut(BaseModel):
    id: str
    label: str
    price_delta: float
    is_default: bool

    model_config = {"from_attributes": True}


class CustomizationOptionOut(BaseModel):
    id: str
    label: str
    price: float
    available: bool
    unavailable_reason: str | None
    calories_delta: int
    protein_delta_g: float
    carbs_delta_g: float
    fat_delta_g: float

    model_config = {"from_attributes": True}


class CustomizationGroupOut(BaseModel):
    id: str
    name: str
    required: bool
    multi_select: bool
    options: list[CustomizationOptionOut]

    model_config = {"from_attributes": True}


class DishOut(BaseModel):
    id: str
    name: str
    description: str
    image: str
    photo: str | None
    base_price: float
    cuisine: str
    tastes: list[str]
    dietary: list[str]
    allergens: list[str]
    tags: list[str]
    nutrition: NutritionOut
    available: bool
    unavailable_reason: str | None
    rating: float | None
    rating_count: int | None
    portions: list[PortionOptionOut]
    customizations: list[CustomizationGroupOut]
    required_ingredient_ids: list[str]

    model_config = {"from_attributes": True}


class CustomizationRequest(BaseModel):
    portion_id: str | None = None  # omitted/None = dish's default portion
    option_ids: list[str] = []


class CustomizationPriceOut(BaseModel):
    unit_price: float
    nutrition: NutritionOut


class IngredientOut(BaseModel):
    id: str
    name: str
    unit: str
    available: float
    reserved: float
    reorder_threshold: float
    supplier: str | None

    model_config = {"from_attributes": True}
