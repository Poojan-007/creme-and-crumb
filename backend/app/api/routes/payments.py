import razorpay
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user_optional
from app.api.routes.orders import _get_accessible_order, _order_to_out
from app.core.config import settings
from app.db.session import get_db
from app.models.user import User
from app.schemas.order import OrderOut
from app.schemas.payment import RazorpayOrderOut, RazorpayVerifyIn

router = APIRouter(prefix="/payments/razorpay", tags=["payments"])


def _client() -> razorpay.Client:
    return razorpay.Client(auth=(settings.razorpay_key_id, settings.razorpay_key_secret))


@router.post("/order/{order_id}", response_model=RazorpayOrderOut, status_code=status.HTTP_201_CREATED)
def create_razorpay_order(
    order_id: str, db: Session = Depends(get_db), current_user: User | None = Depends(get_current_user_optional),
) -> RazorpayOrderOut:
    """Access follows the same rule as GET/PATCH /api/orders/{id} — a signed-in
    customer can only pay for their own order, a guest only for a guest order."""
    order = _get_accessible_order(order_id, db, current_user)
    if order.payment_status == "PAID":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This order is already paid.")

    # Amount always comes from the order's own stored total, never anything
    # the client could pass — same "server is the only source of truth for
    # money" rule the rest of this app already follows for order pricing.
    amount_paise = round(order.total * 100)
    rp_order = _client().order.create({
        "amount": amount_paise, "currency": "INR", "receipt": order.order_number,
        "notes": {"order_id": order.id},
    })

    order.razorpay_order_id = rp_order["id"]
    db.commit()

    return RazorpayOrderOut(razorpay_order_id=rp_order["id"], amount=amount_paise, currency="INR", key_id=settings.razorpay_key_id)


@router.post("/verify", response_model=OrderOut)
def verify_razorpay_payment(
    payload: RazorpayVerifyIn, db: Session = Depends(get_db), current_user: User | None = Depends(get_current_user_optional),
) -> OrderOut:
    order = _get_accessible_order(payload.order_id, db, current_user)

    # Binds this verification to the Razorpay order WE created for THIS
    # internal order — without this, a legitimately-signed payment made for
    # a different (e.g. cheaper) order could be replayed here to mark this
    # one paid for free; the signature alone doesn't prove that.
    if order.razorpay_order_id != payload.razorpay_order_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This payment doesn't match this order.")

    try:
        _client().utility.verify_payment_signature({
            "razorpay_order_id": payload.razorpay_order_id,
            "razorpay_payment_id": payload.razorpay_payment_id,
            "razorpay_signature": payload.razorpay_signature,
        })
    except razorpay.errors.SignatureVerificationError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payment verification failed.")

    order.payment_status = "PAID"
    db.commit()
    db.refresh(order)
    return _order_to_out(order)
