"""One-off, idempotent seed: mirrors frontend/src/mocks/tables.ts into the
real database. active_order_id is left null for every row — the mock data's
occupied-table links point at mock order ids (ord-*) that don't exist in the
real orders table.

Run with: python -m app.seed_table_data
"""
from app.db.session import SessionLocal
from app.models.table import Table

DEMO_TABLES = [
    dict(id="t-01", label="Table 1", branch="br-residency", seats=2, status="AVAILABLE", qr_enabled=True, qr_token="qr-t01-9f3a"),
    dict(id="t-02", label="Table 2", branch="br-residency", seats=4, status="OCCUPIED", qr_enabled=True, qr_token="qr-t02-7bc1"),
    dict(id="t-03", label="Table 3", branch="br-residency", seats=4, status="OCCUPIED", qr_enabled=True, qr_token="qr-t03-2ad8"),
    dict(id="t-04", label="Table 4", branch="br-residency", seats=2, status="AVAILABLE", qr_enabled=True, qr_token="qr-t04-55de"),
    dict(id="t-05", label="Table 5", branch="br-residency", seats=6, status="AVAILABLE", qr_enabled=True, qr_token="qr-t05-11fa"),
    dict(id="t-06", label="Table 6", branch="br-residency", seats=4, status="DISABLED", qr_enabled=False, qr_token="qr-t06-aa90"),
    dict(id="t-07", label="Table 7", branch="br-residency", seats=2, status="OCCUPIED", qr_enabled=True, qr_token="qr-t07-3c77"),
    dict(id="t-08", label="Table 8", branch="br-residency", seats=4, status="AVAILABLE", qr_enabled=True, qr_token="qr-t08-66b2"),
    dict(id="t-09", label="Patio 1", branch="br-indiranagar", seats=4, status="AVAILABLE", qr_enabled=True, qr_token="qr-t09-d401"),
    dict(id="t-10", label="Patio 2", branch="br-indiranagar", seats=2, status="OCCUPIED", qr_enabled=True, qr_token="qr-t10-e812"),
]


def run() -> None:
    db = SessionLocal()
    try:
        created = 0
        for row in DEMO_TABLES:
            if db.get(Table, row["id"]) is not None:
                continue
            db.add(Table(**row))
            created += 1
        db.commit()
        print(f"Seeded {created} table(s); {len(DEMO_TABLES) - created} already existed.")
    finally:
        db.close()


if __name__ == "__main__":
    run()
