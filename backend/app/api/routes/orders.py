from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user, get_current_user_optional
from app.core.config import settings
from app.db.session import get_db
from app.models.dish import Dish
from app.models.order import Order, OrderItem
from app.models.table import Table
from app.models.user import User
from app.schemas.order import (
    GuestOrderCreateIn,
    OrderCreateIn,
    OrderDiscountOut,
    OrderOut,
    PaymentUpdateIn,
)
from app.services.catalog import (
    DISH_LOAD_OPTIONS,
    ingredient_stock_by_id,
    is_actually_available,
    price_and_validate_customization,
)

router = APIRouter(prefix="/orders", tags=["orders"])

_ORDER_LOAD_OPTIONS = (selectinload(Order.items),)


def _order_to_out(order: Order) -> OrderOut:
    discount = None
    if order.discount_code is not None:
        discount = OrderDiscountOut(code=order.discount_code, label=order.discount_label or "", amount=order.discount_amount or 0)
    return OrderOut(
        id=order.id, order_number=order.order_number, table_id=order.table_id, table_label=order.table_label,
        customer_id=order.customer_id, customer_name=order.customer_name, is_guest=order.customer_id is None,
        items=[{
            "line_id": item.id, "dish_id": item.dish_id, "dish_name": item.dish_name, "image": item.image,
            "portion_id": item.portion_id, "portion_label": item.portion_label, "quantity": item.quantity,
            "unit_price": item.unit_price, "customizations": item.customizations, "notes": item.notes,
        } for item in order.items],
        subtotal=order.subtotal, discount=discount, tax=order.tax, total=order.total,
        status=order.status, payment_status=order.payment_status, payment_method=order.payment_method,
        created_at=order.created_at, updated_at=order.updated_at, estimated_ready_at=order.estimated_ready_at,
        reward_points_earned=order.reward_points_earned, reviewed=order.reviewed,
    )


def _price_items(db: Session, payload_items, ingredients_by_id: dict) -> tuple[list[OrderItem], float]:
    """Shared by both the authenticated and guest order-creation routes —
    every line is re-priced and re-validated server-side from the real
    catalog the exact same way for either path, never trusting the cart's
    own numbers."""
    order_items: list[OrderItem] = []
    subtotal = 0.0
    for i, line in enumerate(payload_items):
        dish = db.scalar(select(Dish).where(Dish.id == line.dish_id).options(*DISH_LOAD_OPTIONS))
        if dish is None:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Dish '{line.dish_id}' not found.")
        available, reason = is_actually_available(dish, ingredients_by_id)
        if not available:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"{dish.name} is unavailable — {reason}.")

        portion, unit_price, selected_options = price_and_validate_customization(dish, line.portion_id, line.option_ids)
        subtotal += unit_price * line.quantity

        customizations_snapshot = []
        for group in dish.customization_groups:
            picked = [o for o in group.options if o in selected_options]
            if not picked:
                continue
            customizations_snapshot.append({
                "groupId": group.id, "groupName": group.name,
                "optionIds": [o.id for o in picked], "optionLabels": [o.label for o in picked],
                "priceDelta": sum(o.price for o in picked),
            })

        order_items.append(OrderItem(
            dish_id=dish.id, dish_name=dish.name, image=dish.image,
            portion_id=portion.id if portion else "", portion_label=portion.label if portion else "",
            quantity=line.quantity, unit_price=unit_price, customizations=customizations_snapshot,
            notes=line.notes, sort_order=i,
        ))
    return order_items, subtotal


def _link_table(db: Session, table_id: str | None, order_id: str) -> None:
    """Marks the scanned table occupied and pointing at this order — staff
    order-status endpoints clear this again once the order is
    completed/cancelled. A table_id that doesn't match a real table (or
    isn't provided — most orders aren't placed at a table) is silently
    ignored rather than failing the whole order over it."""
    if table_id is None:
        return
    table = db.get(Table, table_id)
    if table is None:
        return
    table.active_order_id = order_id
    table.status = "OCCUPIED"


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def create_order(payload: OrderCreateIn, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)) -> OrderOut:
    ingredients_by_id = ingredient_stock_by_id(db)
    order_items, subtotal = _price_items(db, payload.items, ingredients_by_id)

    discount_amount = payload.discount.amount if payload.discount else 0.0
    taxable = max(subtotal - discount_amount, 0.0)
    tax = round(taxable * (settings.tax_percent / 100), 2)
    total = taxable + tax
    reward_points_earned = round(total * 0.1)

    order = Order(
        table_id=payload.table_id, table_label=payload.table_label,
        customer_id=current_user.id, customer_name=current_user.name,
        subtotal=subtotal, tax=tax, total=total,
        discount_code=payload.discount.code if payload.discount else None,
        discount_label=payload.discount.label if payload.discount else None,
        discount_amount=discount_amount if payload.discount else None,
        payment_method=payload.payment_method,
        estimated_ready_at=datetime.now(UTC) + timedelta(minutes=14),
        reward_points_earned=reward_points_earned,
        items=order_items,
    )
    db.add(order)

    current_user.total_orders += 1
    current_user.total_spend += total
    current_user.reward_points += reward_points_earned

    db.flush()  # order.id is needed before we can link a table to it
    _link_table(db, payload.table_id, order.id)

    db.commit()
    db.refresh(order)
    return _order_to_out(order)


@router.post("/guest", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def create_guest_order(payload: GuestOrderCreateIn, db: Session = Depends(get_db)) -> OrderOut:
    """No auth — a QR table scan or "continue as guest" checkout has no
    account. No reward points (nothing to credit them to) and no order
    history lookup afterwards beyond the specific id handed back here, same
    trust model the mock guest flow it replaces already used: knowing the
    order id is what lets you view/pay for it (see get_order/update_payment
    below), not a login."""
    ingredients_by_id = ingredient_stock_by_id(db)
    order_items, subtotal = _price_items(db, payload.items, ingredients_by_id)

    discount_amount = payload.discount.amount if payload.discount else 0.0
    taxable = max(subtotal - discount_amount, 0.0)
    tax = round(taxable * (settings.tax_percent / 100), 2)
    total = taxable + tax

    order = Order(
        table_id=payload.table_id, table_label=payload.table_label,
        customer_id=None, customer_name=payload.customer_name,
        subtotal=subtotal, tax=tax, total=total,
        discount_code=payload.discount.code if payload.discount else None,
        discount_label=payload.discount.label if payload.discount else None,
        discount_amount=discount_amount if payload.discount else None,
        payment_method=payload.payment_method,
        estimated_ready_at=datetime.now(UTC) + timedelta(minutes=14),
        reward_points_earned=None,
        items=order_items,
    )
    db.add(order)
    db.flush()
    _link_table(db, payload.table_id, order.id)

    db.commit()
    db.refresh(order)
    return _order_to_out(order)


@router.get("", response_model=list[OrderOut])
def list_my_orders(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)) -> list[OrderOut]:
    orders = db.scalars(
        select(Order).where(Order.customer_id == current_user.id).options(*_ORDER_LOAD_OPTIONS).order_by(Order.created_at.desc())
    ).all()
    return [_order_to_out(o) for o in orders]


def _get_accessible_order(order_id: str, db: Session, current_user: User | None) -> Order:
    """A signed-in customer can only reach their own orders. A guest (no
    token) can only reach orders that are themselves guest orders — the
    order id is their only credential, same as the mock flow this replaces.
    Either way, an order that isn't accessible 404s rather than 403s, so an
    id never reveals whose order it is or whether it exists."""
    order = db.scalar(select(Order).where(Order.id == order_id).options(*_ORDER_LOAD_OPTIONS))
    not_found = HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")
    if order is None:
        raise not_found
    if current_user is not None:
        if order.customer_id != current_user.id:
            raise not_found
    elif order.customer_id is not None:
        raise not_found
    return order


@router.get("/{order_id}", response_model=OrderOut)
def get_order(order_id: str, db: Session = Depends(get_db), current_user: User | None = Depends(get_current_user_optional)) -> OrderOut:
    return _order_to_out(_get_accessible_order(order_id, db, current_user))


@router.patch("/{order_id}/payment", response_model=OrderOut)
def update_payment(
    order_id: str, payload: PaymentUpdateIn, db: Session = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
) -> OrderOut:
    order = _get_accessible_order(order_id, db, current_user)
    order.payment_status = payload.payment_status
    if payload.payment_method is not None:
        order.payment_method = payload.payment_method
    db.commit()
    db.refresh(order)
    return _order_to_out(order)
