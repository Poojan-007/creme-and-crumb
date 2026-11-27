import uuid
from datetime import UTC, datetime

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def _new_order_id() -> str:
    # "rord-" (real order) distinguishes a backend-persisted order from the
    # frontend's still-mock "ord-" guest/table orders — orderService.ts
    # branches on this prefix so shared pages (payment, tracking, etc.) work
    # for both without needing to know which backend an id came from.
    return f"rord-{uuid.uuid4().hex[:12]}"


def _new_order_number() -> str:
    return f"CC-{int(datetime.now(UTC).timestamp()) % 1000000}"


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_new_order_id)
    order_number: Mapped[str] = mapped_column(String(20), unique=True, default=_new_order_number)
    table_id: Mapped[str | None] = mapped_column(String, nullable=True)
    table_label: Mapped[str | None] = mapped_column(String(60), nullable=True)
    # Nullable — a guest order (QR table scan or "continue as guest" checkout,
    # neither requiring an account) has no customer row to point at.
    customer_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    customer_name: Mapped[str] = mapped_column(String(120), nullable=False)

    subtotal: Mapped[float] = mapped_column(Float, nullable=False)
    discount_code: Mapped[str | None] = mapped_column(String(40), nullable=True)
    discount_label: Mapped[str | None] = mapped_column(String(120), nullable=True)
    discount_amount: Mapped[float | None] = mapped_column(Float, nullable=True)
    tax: Mapped[float] = mapped_column(Float, nullable=False)
    total: Mapped[float] = mapped_column(Float, nullable=False)

    status: Mapped[str] = mapped_column(String(20), default="NEW")
    payment_status: Mapped[str] = mapped_column(String(20), default="UNPAID")
    payment_method: Mapped[str | None] = mapped_column(String(20), nullable=True)
    # Set when a real Razorpay order is created for this order — verify_payment
    # checks the paid razorpay_order_id matches this before marking PAID, so a
    # legitimately-signed payment for a *different* (e.g. cheaper) order can
    # never be replayed to mark this one paid.
    razorpay_order_id: Mapped[str | None] = mapped_column(String(60), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(UTC))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(UTC), onupdate=lambda: datetime.now(UTC))
    estimated_ready_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    reward_points_earned: Mapped[int | None] = mapped_column(Integer, nullable=True)
    reviewed: Mapped[bool] = mapped_column(Boolean, default=False)

    items: Mapped[list["OrderItem"]] = relationship(back_populates="order", cascade="all, delete-orphan", order_by="OrderItem.sort_order")


class OrderItem(Base):
    __tablename__ = "order_items"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: f"oi-{uuid.uuid4().hex[:12]}")
    order_id: Mapped[str] = mapped_column(ForeignKey("orders.id"), nullable=False)
    dish_id: Mapped[str] = mapped_column(ForeignKey("dishes.id"), nullable=False)

    # Snapshots of the dish at order time — an order must keep showing what
    # was actually bought even if the dish is later renamed or removed.
    dish_name: Mapped[str] = mapped_column(String(120), nullable=False)
    image: Mapped[str] = mapped_column(String(10), nullable=False)

    portion_id: Mapped[str] = mapped_column(String, nullable=False)
    portion_label: Mapped[str] = mapped_column(String(60), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    unit_price: Mapped[float] = mapped_column(Float, nullable=False)
    # [{group_id, group_name, option_ids, option_labels, price_delta}] — a
    # display snapshot, not something this app ever needs to query by field.
    customizations: Mapped[list] = mapped_column(JSON, default=list)
    notes: Mapped[str | None] = mapped_column(String(200), nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    order: Mapped["Order"] = relationship(back_populates="items")


def _new_event_id() -> str:
    return f"oev-{uuid.uuid4().hex[:12]}"


class OrderEvent(Base):
    """Staff-side audit trail for an order — who advanced its status (or
    cancelled it, and why) and when. Backs the frontend's getAuditLog."""
    __tablename__ = "order_events"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_new_event_id)
    order_id: Mapped[str] = mapped_column(ForeignKey("orders.id"), nullable=False)
    action: Mapped[str] = mapped_column(String(120), nullable=False)
    staff_name: Mapped[str] = mapped_column(String(120), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(UTC))
