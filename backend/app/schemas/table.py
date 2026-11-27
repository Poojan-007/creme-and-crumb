from pydantic import BaseModel, Field


class TableOut(BaseModel):
    id: str
    label: str
    branch: str
    seats: int
    status: str
    qr_enabled: bool
    qr_token: str
    active_order_id: str | None

    model_config = {"from_attributes": True}


class TableCreateIn(BaseModel):
    label: str = Field(min_length=1, max_length=60)
    branch: str = Field(min_length=1, max_length=60)
    seats: int = Field(ge=1, le=20)


class TableStatusUpdateIn(BaseModel):
    status: str


class TableQrEnabledUpdateIn(BaseModel):
    qr_enabled: bool


class TableVerifyOut(BaseModel):
    valid: bool
    table: TableOut | None = None
    reason: str | None = None
