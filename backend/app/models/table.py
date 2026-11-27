from sqlalchemy import Boolean, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Table(Base):
    __tablename__ = "tables"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    label: Mapped[str] = mapped_column(String(60), nullable=False)
    branch: Mapped[str] = mapped_column(String(60), nullable=False)
    seats: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="AVAILABLE")  # AVAILABLE | OCCUPIED | DISABLED
    qr_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    qr_token: Mapped[str] = mapped_column(String(60), unique=True, nullable=False)
    # Nullable FK (not enforced with ondelete) — a table's active order comes and goes
    # independently of the order row's own lifecycle; no cascade behavior needed here.
    active_order_id: Mapped[str | None] = mapped_column(ForeignKey("orders.id"), nullable=True)
