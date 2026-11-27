from pydantic import BaseModel


class RazorpayOrderOut(BaseModel):
    razorpay_order_id: str
    amount: int  # paise — smallest currency unit, what Razorpay's checkout expects
    currency: str = "INR"
    key_id: str  # public — safe to hand to the frontend, pairs with the checkout widget


class RazorpayVerifyIn(BaseModel):
    order_id: str
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
