from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import (
    auth,
    chat,
    dishes,
    orders,
    payments,
    staff_auth,
    staff_inventory,
    staff_orders,
    staff_tables,
    tables,
)
from app.core.config import settings

app = FastAPI(title="Crème & Crumb API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    # Vite picks the next free port when 5173 is busy, so match any
    # localhost/127.0.0.1 dev port rather than hardcoding one.
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1):\d+$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(dishes.router, prefix="/api")
app.include_router(orders.router, prefix="/api")
app.include_router(tables.router, prefix="/api")
app.include_router(staff_auth.router, prefix="/api")
app.include_router(staff_orders.router, prefix="/api")
app.include_router(staff_inventory.router, prefix="/api")
app.include_router(staff_tables.router, prefix="/api")
app.include_router(chat.router, prefix="/api")
app.include_router(payments.router, prefix="/api")


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
