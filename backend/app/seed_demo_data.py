"""One-off, idempotent seed: mirrors frontend/src/mocks/customers.ts into the
real database so the app's existing demo logins (password: demo1234) keep
working now that customer login is backed by the real API instead of the
in-memory mock array.

Run with: python -m app.seed_demo_data
"""
from datetime import datetime

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.user import User

DEMO_PASSWORD = "demo1234"

DEMO_CUSTOMERS = [
    dict(id="cu-01", name="Ananya Rao", email="ananya.rao@example.com", phone="+91 90000 11111",
         joined_at="2025-02-14T00:00:00Z", total_orders=34, total_spend=12840, reward_points=640, segment="VIP"),
    dict(id="cu-02", name="Rohit Mehta", email="rohit.mehta@example.com", phone="+91 90000 22222",
         joined_at="2025-06-02T00:00:00Z", total_orders=11, total_spend=4120, reward_points=206, segment="Regular"),
    dict(id="cu-03", name="Priya Nair", email="priya.nair@example.com", phone="+91 90000 33333",
         joined_at="2026-08-20T00:00:00Z", total_orders=1, total_spend=290, reward_points=14, segment="New"),
    dict(id="cu-04", name="Karthik Iyer", email="karthik.iyer@example.com", phone="+91 90000 44444",
         joined_at="2024-11-30T00:00:00Z", total_orders=58, total_spend=21650, reward_points=1082, segment="VIP"),
    dict(id="cu-05", name="Sana Sheikh", email="sana.sheikh@example.com", phone="+91 90000 55555",
         joined_at="2025-09-11T00:00:00Z", total_orders=6, total_spend=1890, reward_points=94, segment="Regular"),
    dict(id="cu-06", name="Devansh Gupta", email="devansh.g@example.com", phone="+91 90000 66666",
         joined_at="2025-01-05T00:00:00Z", total_orders=22, total_spend=7640, reward_points=382, segment="At Risk"),
]


def run() -> None:
    db = SessionLocal()
    try:
        hashed = hash_password(DEMO_PASSWORD)
        created = 0
        for row in DEMO_CUSTOMERS:
            if db.get(User, row["id"]) is not None:
                continue
            db.add(User(
                id=row["id"], name=row["name"], email=row["email"], phone=row["phone"],
                hashed_password=hashed,
                joined_at=datetime.fromisoformat(row["joined_at"].replace("Z", "+00:00")),
                total_orders=row["total_orders"], total_spend=row["total_spend"],
                reward_points=row["reward_points"], segment=row["segment"],
            ))
            created += 1
        db.commit()
        print(f"Seeded {created} demo customer(s); {len(DEMO_CUSTOMERS) - created} already existed.")
    finally:
        db.close()


if __name__ == "__main__":
    run()
