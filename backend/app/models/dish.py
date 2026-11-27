from sqlalchemy import JSON, Boolean, Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class Dish(Base):
    __tablename__ = "dishes"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(String(500), nullable=False)
    image: Mapped[str] = mapped_column(String(10), nullable=False)  # emoji fallback
    photo: Mapped[str | None] = mapped_column(String(255), nullable=True)
    base_price: Mapped[float] = mapped_column(Float, nullable=False)
    cuisine: Mapped[str] = mapped_column(String(30), nullable=False)

    # Small string-list "tag" fields — simple containment checks only, no
    # need for the join tables a deeper relational model would add.
    tastes: Mapped[list[str]] = mapped_column(JSON, default=list)
    dietary: Mapped[list[str]] = mapped_column(JSON, default=list)
    allergens: Mapped[list[str]] = mapped_column(JSON, default=list)
    tags: Mapped[list[str]] = mapped_column(JSON, default=list)

    # Nutrition gets real columns, not JSON — it's a named feature
    # (calories/macros) that should be directly queryable/editable, not
    # buried in a blob.
    calories: Mapped[int | None] = mapped_column(Integer, nullable=True)
    protein_g: Mapped[float | None] = mapped_column(Float, nullable=True)
    carbs_g: Mapped[float | None] = mapped_column(Float, nullable=True)
    fat_g: Mapped[float | None] = mapped_column(Float, nullable=True)
    nutrition_source: Mapped[str | None] = mapped_column(String(20), nullable=True)  # "estimated" | "verified"

    # A manual staff on/off switch, independent of ingredient stock — a dish
    # can be pulled from sale (seasonal, recipe retired) even with ingredients
    # in stock. Actual orderability also depends on stock; see catalogService
    # on the frontend (isDishActuallyAvailable) for the combined check this
    # mirrors, which the dish API will reproduce server-side.
    available: Mapped[bool] = mapped_column(Boolean, default=True)
    unavailable_reason: Mapped[str | None] = mapped_column(String(200), nullable=True)
    rating: Mapped[float | None] = mapped_column(Float, nullable=True)
    rating_count: Mapped[int | None] = mapped_column(Integer, nullable=True)

    portions: Mapped[list["PortionOption"]] = relationship(back_populates="dish", cascade="all, delete-orphan", order_by="PortionOption.sort_order")
    customization_groups: Mapped[list["CustomizationGroup"]] = relationship(back_populates="dish", cascade="all, delete-orphan", order_by="CustomizationGroup.sort_order")
    required_ingredients: Mapped[list["DishIngredient"]] = relationship(back_populates="dish", cascade="all, delete-orphan")


class PortionOption(Base):
    __tablename__ = "portion_options"

    id: Mapped[str] = mapped_column(String, primary_key=True)  # f"{dish_id}:{local_id}"
    dish_id: Mapped[str] = mapped_column(ForeignKey("dishes.id"), nullable=False)
    label: Mapped[str] = mapped_column(String(60), nullable=False)
    price_delta: Mapped[float] = mapped_column(Float, default=0)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    dish: Mapped["Dish"] = relationship(back_populates="portions")


class CustomizationGroup(Base):
    __tablename__ = "customization_groups"

    id: Mapped[str] = mapped_column(String, primary_key=True)  # f"{dish_id}:{local_id}"
    dish_id: Mapped[str] = mapped_column(ForeignKey("dishes.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(60), nullable=False)
    required: Mapped[bool] = mapped_column(Boolean, default=False)
    multi_select: Mapped[bool] = mapped_column(Boolean, default=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    dish: Mapped["Dish"] = relationship(back_populates="customization_groups")
    options: Mapped[list["CustomizationOption"]] = relationship(back_populates="group", cascade="all, delete-orphan", order_by="CustomizationOption.sort_order")


class CustomizationOption(Base):
    __tablename__ = "customization_options"

    id: Mapped[str] = mapped_column(String, primary_key=True)  # f"{group_id}:{local_id}"
    group_id: Mapped[str] = mapped_column(ForeignKey("customization_groups.id"), nullable=False)
    label: Mapped[str] = mapped_column(String(80), nullable=False)
    price: Mapped[float] = mapped_column(Float, default=0)
    available: Mapped[bool] = mapped_column(Boolean, default=True)
    unavailable_reason: Mapped[str | None] = mapped_column(String(200), nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    # How much this option shifts the dish's nutrition — e.g. "Side of
    # Fries" or "Extra Cheese" meaningfully changes calories/macros, while a
    # spice-level or crust-style choice is usually 0 across the board.
    # Estimated figures, same basis as Dish's own nutrition columns.
    calories_delta: Mapped[int] = mapped_column(Integer, default=0)
    protein_delta_g: Mapped[float] = mapped_column(Float, default=0)
    carbs_delta_g: Mapped[float] = mapped_column(Float, default=0)
    fat_delta_g: Mapped[float] = mapped_column(Float, default=0)

    group: Mapped["CustomizationGroup"] = relationship(back_populates="options")


class DishIngredient(Base):
    """Which ingredients a dish needs — drives real-time availability from
    actual stock, rather than a hand-set flag that can silently go stale."""
    __tablename__ = "dish_ingredients"

    dish_id: Mapped[str] = mapped_column(ForeignKey("dishes.id"), primary_key=True)
    ingredient_id: Mapped[str] = mapped_column(ForeignKey("ingredients.id"), primary_key=True)

    dish: Mapped["Dish"] = relationship(back_populates="required_ingredients")
    ingredient: Mapped["Ingredient"] = relationship()
