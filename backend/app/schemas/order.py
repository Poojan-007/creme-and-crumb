from datetime import datetime

from pydantic import BaseModel, Field


class OrderItemIn(BaseModel):
    dish_id: str
    portion_id: str | None = None
    option_ids: list[str] = []
    quantity: int = Field(default=1, ge=1, le=20)
    notes: str | None = None


class OrderDiscountIn(BaseModel):
    code: str
    label: str
    amount: float = Field(ge=0)


class OrderCreateIn(BaseModel):
    items: list[OrderItemIn] = Field(min_length=1)
    table_id: str | None = None
    table_label: str | None = None
    discount: OrderDiscountIn | None = None
    payment_method: str | None = None


class GuestOrderCreateIn(OrderCreateIn):
    """Same shape as OrderCreateIn, plus the name a guest typed in since
    there's no account to pull one from."""
    customer_name: str = Field(default="Guest", max_length=120)


class OrderItemOut(BaseModel):
    line_id: str
    dish_id: str
    dish_name: str
    image: str
    portion_id: str
    portion_label: str
    quantity: int
    unit_price: float
    customizations: list[dict]
    notes: str | None

    model_config = {"from_attributes": True}


class OrderDiscountOut(BaseModel):
    code: str
    label: str
    amount: float


class OrderOut(BaseModel):
    id: str
    order_number: str
    table_id: str | None
    table_label: str | None
    customer_id: str | None
    customer_name: str
    is_guest: bool = False
    items: list[OrderItemOut]
    subtotal: float
    discount: OrderDiscountOut | None
    tax: float
    total: float
    status: str
    payment_status: str
    payment_method: str | None
    created_at: datetime
    updated_at: datetime
    estimated_ready_at: datetime | None
    reward_points_earned: int | None
    reviewed: bool


class PaymentUpdateIn(BaseModel):
    payment_status: str
    payment_method: str | None = None


class OrderStatusUpdateIn(BaseModel):
    status: str


class OrderCancelIn(BaseModel):
    reason: str = Field(min_length=1, max_length=200)


class OrderEventOut(BaseModel):
    id: str
    order_id: str
    action: str
    staff_name: str
    created_at: datetime

    model_config = {"from_attributes": True}
