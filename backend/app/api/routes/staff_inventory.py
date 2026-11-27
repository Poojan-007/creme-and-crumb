from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_staff
from app.db.session import get_db
from app.models.ingredient import Ingredient, StockMovement
from app.models.staff import StaffUser
from app.schemas.inventory import VALID_MOVEMENT_TYPES, StockMovementIn, StockMovementOut, StockMovementResult

router = APIRouter(prefix="/staff/ingredients", tags=["staff-inventory"])


@router.post("/{ingredient_id}/stock-movements", response_model=StockMovementResult, status_code=status.HTTP_201_CREATED)
def record_stock_movement(
    ingredient_id: str, payload: StockMovementIn,
    db: Session = Depends(get_db),
    current_staff: StaffUser = Depends(get_current_staff),
) -> StockMovementResult:
    if payload.type not in VALID_MOVEMENT_TYPES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Unknown movement type '{payload.type}'.")

    ingredient = db.get(Ingredient, ingredient_id)
    if ingredient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ingredient not found.")
    if not payload.quantity:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Enter a valid, non-zero quantity.")

    # Signed quantity, same convention the frontend already applies: positive
    # for RESTOCK/ADJUSTMENT, negative for CONSUMPTION/WASTAGE/RESERVATION/RELEASE.
    projected = ingredient.available + payload.quantity
    if projected < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"This would take {ingredient.name} below zero ({ingredient.available} {ingredient.unit} on hand).",
        )
    ingredient.available = round(projected, 2)

    movement = StockMovement(
        ingredient_id=ingredient.id, type=payload.type, quantity=payload.quantity,
        reason=payload.reason, staff_name=current_staff.name,
    )
    db.add(movement)
    db.commit()
    db.refresh(ingredient)
    db.refresh(movement)

    return StockMovementResult(
        ingredient=ingredient,
        movement=StockMovementOut(
            id=movement.id, ingredient_id=movement.ingredient_id, ingredient_name=ingredient.name,
            type=movement.type, quantity=movement.quantity, reason=movement.reason,
            staff_name=movement.staff_name, timestamp=movement.created_at,
        ),
    )


@router.get("/stock-movements", response_model=list[StockMovementOut])
def list_stock_movements(
    ingredient_id: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_staff: StaffUser = Depends(get_current_staff),
) -> list[StockMovementOut]:
    query = select(StockMovement).order_by(StockMovement.created_at.desc())
    if ingredient_id:
        query = query.where(StockMovement.ingredient_id == ingredient_id)
    movements = db.scalars(query).all()

    names_by_id = {i.id: i.name for i in db.scalars(select(Ingredient))}
    return [
        StockMovementOut(
            id=m.id, ingredient_id=m.ingredient_id, ingredient_name=names_by_id.get(m.ingredient_id, m.ingredient_id),
            type=m.type, quantity=m.quantity, reason=m.reason, staff_name=m.staff_name, timestamp=m.created_at,
        )
        for m in movements
    ]
