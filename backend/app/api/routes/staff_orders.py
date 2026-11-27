from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_staff
from app.api.routes.orders import _order_to_out
from app.db.session import get_db
from app.models.order import Order, OrderEvent
from app.models.staff import StaffUser
from app.models.table import Table
from app.schemas.order import (
    OrderCancelIn,
    OrderEventOut,
    OrderOut,
    OrderStatusUpdateIn,
)

router = APIRouter(prefix="/staff/orders", tags=["staff-orders"])

_ORDER_LOAD_OPTIONS = (selectinload(Order.items),)

# Forward-only — one column at a time, no skipping, mirroring the kitchen
# board's one-button-per-column UI.
_NEXT_STATUS = {"NEW": "PREPARING", "PREPARING": "READY", "READY": "COMPLETED"}
_CANCELLABLE_FROM = {"NEW", "PREPARING", "READY"}


def _get_any_order(order_id: str, db: Session) -> Order:
    order = db.scalar(select(Order).where(Order.id == order_id).options(*_ORDER_LOAD_OPTIONS))
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")
    return order


def _release_table(db: Session, order_id: str) -> None:
    """Once an order is done (completed or cancelled), the table it was
    placed at is free again — frees up the status column a kitchen/
    receptionist would otherwise have to clear by hand every time."""
    table = db.scalar(select(Table).where(Table.active_order_id == order_id))
    if table is not None:
        table.active_order_id = None
        table.status = "AVAILABLE"


@router.get("", response_model=list[OrderOut])
def list_orders(
    status_filter: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_staff: StaffUser = Depends(get_current_staff),
) -> list[OrderOut]:
    query = select(Order).options(*_ORDER_LOAD_OPTIONS).order_by(Order.created_at.desc())
    if status_filter:
        query = query.where(Order.status == status_filter)
    orders = db.scalars(query).all()
    return [_order_to_out(o) for o in orders]


@router.patch("/{order_id}/status", response_model=OrderOut)
def update_status(
    order_id: str, payload: OrderStatusUpdateIn,
    db: Session = Depends(get_db),
    current_staff: StaffUser = Depends(get_current_staff),
) -> OrderOut:
    order = _get_any_order(order_id, db)
    expected_next = _NEXT_STATUS.get(order.status)
    if expected_next is None or payload.status != expected_next:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Order is {order.status}; it can only move to {expected_next or 'nothing further'}.",
        )

    order.status = payload.status
    db.add(OrderEvent(order_id=order.id, action=f"Status changed to {payload.status}", staff_name=current_staff.name))
    if payload.status == "COMPLETED":
        _release_table(db, order.id)
    db.commit()
    db.refresh(order)
    return _order_to_out(order)


@router.post("/{order_id}/cancel", response_model=OrderOut)
def cancel_order(
    order_id: str, payload: OrderCancelIn,
    db: Session = Depends(get_db),
    current_staff: StaffUser = Depends(get_current_staff),
) -> OrderOut:
    order = _get_any_order(order_id, db)
    if order.status not in _CANCELLABLE_FROM:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"An order that is {order.status} can no longer be cancelled.")

    order.status = "CANCELLED"
    db.add(OrderEvent(order_id=order.id, action=f"Cancelled — {payload.reason}", staff_name=current_staff.name))
    _release_table(db, order.id)
    db.commit()
    db.refresh(order)
    return _order_to_out(order)


@router.get("/audit", response_model=list[OrderEventOut])
def get_audit_log(
    order_id: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_staff: StaffUser = Depends(get_current_staff),
) -> list[OrderEventOut]:
    query = select(OrderEvent).order_by(OrderEvent.created_at.desc())
    if order_id:
        query = query.where(OrderEvent.order_id == order_id)
    return list(db.scalars(query))
