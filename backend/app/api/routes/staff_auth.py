from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_staff
from app.core.security import create_access_token, verify_password
from app.db.session import get_db
from app.models.staff import StaffUser
from app.schemas.staff import StaffLoginRequest, StaffOut, StaffTokenResponse

router = APIRouter(prefix="/staff/auth", tags=["staff-auth"])


@router.post("/login", response_model=StaffTokenResponse)
def login(payload: StaffLoginRequest, db: Session = Depends(get_db)) -> StaffTokenResponse:
    # Same generic error either way — never reveal whether the email exists,
    # same policy as customer login.
    invalid = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")
    normalized_email = payload.email.strip().lower()
    staff = db.scalar(select(StaffUser).where(StaffUser.email == normalized_email))
    if staff is None or not verify_password(payload.password, staff.hashed_password):
        raise invalid
    if not staff.active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This account has been disabled. Contact your administrator.")

    staff.last_login = datetime.now(timezone.utc)
    db.commit()
    db.refresh(staff)

    token = create_access_token(subject=staff.id, token_type="staff")
    return StaffTokenResponse(access_token=token, staff=StaffOut.model_validate(staff))


@router.get("/me", response_model=StaffOut)
def me(current_staff: StaffUser = Depends(get_current_staff)) -> StaffUser:
    return current_staff
