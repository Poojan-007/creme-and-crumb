from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

from app.core.config import settings

# Using the bcrypt library directly rather than passlib's CryptContext:
# passlib 1.7.4 (unmaintained) crashes against bcrypt>=4.1's stricter
# 72-byte-input self-check, so it can't hash anything on this stack.
_BCRYPT_MAX_BYTES = 72


def hash_password(plain_password: str) -> str:
    truncated = plain_password.encode("utf-8")[:_BCRYPT_MAX_BYTES]
    return bcrypt.hashpw(truncated, bcrypt.gensalt()).decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    truncated = plain_password.encode("utf-8")[:_BCRYPT_MAX_BYTES]
    return bcrypt.checkpw(truncated, password_hash.encode("utf-8"))


def create_access_token(subject: str, token_type: str = "customer") -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.access_token_expire_minutes)
    payload = {"sub": subject, "exp": expire, "type": token_type}
    return jwt.encode(payload, settings.secret_key, algorithm="HS256")


def decode_access_token(token: str) -> str | None:
    """Subject of a customer token. Tokens issued before the `type` claim
    existed have no `type` field at all — treated as customer tokens for
    backward compatibility, same as an explicit type="customer"."""
    payload = _decode_payload(token)
    if payload is None or payload.get("type", "customer") != "customer":
        return None
    return payload.get("sub")


def decode_staff_access_token(token: str) -> str | None:
    payload = _decode_payload(token)
    if payload is None or payload.get("type") != "staff":
        return None
    return payload.get("sub")


def _decode_payload(token: str) -> dict | None:
    try:
        return jwt.decode(token, settings.secret_key, algorithms=["HS256"])
    except jwt.PyJWTError:
        return None
