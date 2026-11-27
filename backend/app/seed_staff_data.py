"""One-off, idempotent seed: mirrors frontend/src/mocks/staff.ts into the
real database so the app's existing demo staff logins (password: demo1234)
keep working now that staff login is backed by the real API instead of the
in-memory mock array.

Run with: python -m app.seed_staff_data
"""
from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.staff import StaffUser

DEMO_PASSWORD = "demo1234"

DEMO_STAFF = [
    dict(id="stf-01", name="Meera Krishnan", email="meera@cremeandcrumb.app", role="Owner", active=True),
    dict(id="stf-02", name="Arjun Das", email="arjun@cremeandcrumb.app", role="Admin", active=True),
    dict(id="stf-03", name="Fatima Khan", email="fatima@cremeandcrumb.app", role="Receptionist", active=True),
    dict(id="stf-04", name="Vikram Singh", email="vikram@cremeandcrumb.app", role="Receptionist", active=True),
    dict(id="stf-05", name="Lakshmi Pillai", email="lakshmi@cremeandcrumb.app", role="Kitchen", active=True),
    dict(id="stf-06", name="Noah Fernandes", email="noah@cremeandcrumb.app", role="Kitchen", active=True),
    dict(id="stf-07", name="Divya Menon", email="divya@cremeandcrumb.app", role="Receptionist", active=False),
]


def run() -> None:
    db = SessionLocal()
    try:
        hashed = hash_password(DEMO_PASSWORD)
        created = 0
        for row in DEMO_STAFF:
            if db.get(StaffUser, row["id"]) is not None:
                continue
            db.add(StaffUser(
                id=row["id"], name=row["name"], email=row["email"],
                hashed_password=hashed, role=row["role"], active=row["active"],
            ))
            created += 1
        db.commit()
        print(f"Seeded {created} staff account(s); {len(DEMO_STAFF) - created} already existed.")
    finally:
        db.close()


if __name__ == "__main__":
    run()
