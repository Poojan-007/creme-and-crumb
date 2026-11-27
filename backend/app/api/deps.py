from collections.abc import Callable

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.security import decode_access_token, decode_staff_access_token
from app.db.session import get_db
from app.models.staff import StaffUser
from app.models.user import User

_bearer = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    db: Session = Depends(get_db),
) -> User:
    unauthorized = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    if credentials is None:
        raise unauthorized
    user_id = decode_access_token(credentials.credentials)
    if user_id is None:
        raise unauthorized
    user = db.get(User, user_id)
    if user is None:
        raise unauthorized
    return user


def get_current_user_optional(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    db: Session = Depends(get_db),
) -> User | None:
    """Like get_current_user, but returns None instead of 401ing when no
    (valid) token is present — for endpoints a guest can also reach, e.g.
    viewing/paying for the specific guest order they just placed. A bad
    token is still just "no user", not an error — the endpoint itself
    decides what an absent user is and isn't allowed to do."""
    if credentials is None:
        return None
    user_id = decode_access_token(credentials.credentials)
    if user_id is None:
        return None
    return db.get(User, user_id)


def get_current_staff(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    db: Session = Depends(get_db),
) -> StaffUser:
    unauthorized = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    if credentials is None:
        raise unauthorized
    staff_id = decode_staff_access_token(credentials.credentials)
    if staff_id is None:
        raise unauthorized
    staff = db.get(StaffUser, staff_id)
    if staff is None or not staff.active:
        raise unauthorized
    return staff


def require_staff_role(*roles: str) -> Callable[[StaffUser], StaffUser]:
    """Dependency factory — e.g. Depends(require_staff_role("Kitchen", "Admin", "Owner"))."""
    def _check(staff: StaffUser = Depends(get_current_staff)) -> StaffUser:
        if staff.role not in roles:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not permitted for this role.")
        return staff
    return _check
