from datetime import datetime

from pydantic import BaseModel, Field

from app.schemas.dish import IngredientOut

VALID_MOVEMENT_TYPES = {"RESTOCK", "CONSUMPTION", "WASTAGE", "ADJUSTMENT", "RESERVATION", "RELEASE"}


class StockMovementIn(BaseModel):
    type: str
    quantity: float
    reason: str | None = Field(default=None, max_length=200)


class StockMovementOut(BaseModel):
    id: str
    ingredient_id: str
    ingredient_name: str
    type: str
    quantity: float
    reason: str | None
    staff_name: str
    timestamp: datetime

    model_config = {"from_attributes": True}


class StockMovementResult(BaseModel):
    ingredient: IngredientOut
    movement: StockMovementOut
