from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.table import Table
from app.schemas.table import TableVerifyOut

router = APIRouter(prefix="/tables", tags=["tables"])


@router.get("/verify/{token}", response_model=TableVerifyOut)
def verify_table_token(token: str, db: Session = Depends(get_db)) -> TableVerifyOut:
    """Public — a customer scanning a QR code has no session yet. An unknown
    or disabled token must never establish an ordering session."""
    table = db.scalar(select(Table).where(Table.qr_token == token))
    if table is None:
        return TableVerifyOut(valid=False, reason="This QR code isn't recognized. Please ask a staff member for help.")
    if not table.qr_enabled or table.status == "DISABLED":
        return TableVerifyOut(valid=False, reason="This table's ordering is currently disabled. Please ask a staff member for help.")
    return TableVerifyOut(valid=True, table=table)
