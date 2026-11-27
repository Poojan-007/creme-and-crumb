import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Ingredient(Base):
    __tablename__ = "ingredients"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    unit: Mapped[str] = mapped_column(String(20), nullable=False)
    available: Mapped[float] = mapped_column(Float, default=0)
    reserved: Mapped[float] = mapped_column(Float, default=0)
    reorder_threshold: Mapped[float] = mapped_column(Float, default=0)
    supplier: Mapped[str | None] = mapped_column(String(120), nullable=True)


def _new_movement_id() -> str:
    return f"sm-{uuid.uuid4().hex[:10]}"


class StockMovement(Base):
    """Append-only audit log of stock changes — the real current level lives
    on Ingredient.available; this is the history of how it got there
    (restocks, consumption, wastage, manual adjustments), mirroring the
    frontend's existing recordStockMovement/getStockMovements pattern."""
    __tablename__ = "stock_movements"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_new_movement_id)
    ingredient_id: Mapped[str] = mapped_column(ForeignKey("ingredients.id"), nullable=False)
    # RESTOCK | CONSUMPTION | WASTAGE | ADJUSTMENT | RESERVATION | RELEASE
    type: Mapped[str] = mapped_column(String(20), nullable=False)
    # Signed — positive for RESTOCK/ADJUSTMENT(increase), negative for
    # CONSUMPTION/WASTAGE/RESERVATION/RELEASE(decrease), matching the
    # frontend's existing sign convention.
    quantity: Mapped[float] = mapped_column(Float, nullable=False)
    reason: Mapped[str | None] = mapped_column(String(200), nullable=True)
    staff_name: Mapped[str] = mapped_column(String(120), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
