import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_staff
from app.db.session import get_db
from app.models.staff import StaffUser
from app.models.table import Table
from app.schemas.table import TableCreateIn, TableOut, TableQrEnabledUpdateIn, TableStatusUpdateIn

router = APIRouter(prefix="/staff/tables", tags=["staff-tables"])

_VALID_STATUSES = {"AVAILABLE", "OCCUPIED", "DISABLED"}


def _new_table_id() -> str:
    return f"t-{uuid.uuid4().hex[:8]}"


def _new_qr_token() -> str:
    return f"qr-{uuid.uuid4().hex[:12]}"


def _get_table(table_id: str, db: Session) -> Table:
    table = db.get(Table, table_id)
    if table is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Table not found.")
    return table


@router.get("", response_model=list[TableOut])
def list_tables(db: Session = Depends(get_db), current_staff: StaffUser = Depends(get_current_staff)) -> list[TableOut]:
    return list(db.scalars(select(Table).order_by(Table.branch, Table.label)))


@router.post("", response_model=TableOut, status_code=status.HTTP_201_CREATED)
def add_table(
    payload: TableCreateIn, db: Session = Depends(get_db), current_staff: StaffUser = Depends(get_current_staff),
) -> TableOut:
    table = Table(
        id=_new_table_id(), label=payload.label, branch=payload.branch, seats=payload.seats,
        status="AVAILABLE", qr_enabled=True, qr_token=_new_qr_token(),
    )
    db.add(table)
    db.commit()
    db.refresh(table)
    return table


@router.patch("/{table_id}/status", response_model=TableOut)
def set_table_status(
    table_id: str, payload: TableStatusUpdateIn, db: Session = Depends(get_db), current_staff: StaffUser = Depends(get_current_staff),
) -> TableOut:
    if payload.status not in _VALID_STATUSES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Unknown table status '{payload.status}'.")
    table = _get_table(table_id, db)
    if payload.status == "AVAILABLE" and table.active_order_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This table has an active order and cannot be marked available yet.")
    table.status = payload.status
    db.commit()
    db.refresh(table)
    return table


@router.patch("/{table_id}/qr-enabled", response_model=TableOut)
def set_qr_enabled(
    table_id: str, payload: TableQrEnabledUpdateIn, db: Session = Depends(get_db), current_staff: StaffUser = Depends(get_current_staff),
) -> TableOut:
    table = _get_table(table_id, db)
    table.qr_enabled = payload.qr_enabled
    db.commit()
    db.refresh(table)
    return table


@router.post("/{table_id}/regenerate-qr", response_model=TableOut)
def regenerate_qr(
    table_id: str, db: Session = Depends(get_db), current_staff: StaffUser = Depends(get_current_staff),
) -> TableOut:
    table = _get_table(table_id, db)
    table.qr_token = _new_qr_token()
    db.commit()
    db.refresh(table)
    return table
