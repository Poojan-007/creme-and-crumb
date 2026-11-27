import re
from datetime import datetime

from pydantic import BaseModel, EmailStr, Field, field_validator

_PHONE_RE = re.compile(r"^\+?[\d\s-]{7,20}$")


class UserCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    phone: str = Field(min_length=7, max_length=20)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Please enter your name.")
        return v.strip()

    @field_validator("phone")
    @classmethod
    def phone_looks_valid(cls, v: str) -> str:
        v = v.strip()
        if not _PHONE_RE.match(v) or sum(c.isdigit() for c in v) < 7:
            raise ValueError("Please enter a valid phone number.")
        return v


class UserOut(BaseModel):
    id: str
    name: str
    email: str
    phone: str | None
    joined_at: datetime
    total_orders: int
    total_spend: float
    reward_points: int
    segment: str

    model_config = {"from_attributes": True}


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
