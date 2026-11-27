from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class StaffLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class StaffOut(BaseModel):
    id: str
    name: str
    email: str
    role: str
    active: bool
    last_login: datetime | None

    model_config = {"from_attributes": True}


class StaffTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    staff: StaffOut
