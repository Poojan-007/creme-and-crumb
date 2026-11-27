import os

# Must happen before any `app.*` import pulls in app.core.config — pydantic-settings
# reads this env var ahead of .env, so the whole app (engine included) points at a
# separate database and tests never touch the real creme_and_crumb data.
os.environ["DATABASE_URL"] = "postgresql+psycopg://postgres@127.0.0.1:5432/creme_and_crumb_test"
os.environ.setdefault("SECRET_KEY", "test-secret-key-at-least-32-bytes-long")

import pytest
from fastapi.testclient import TestClient

import app.models  # registers every model with Base.metadata
from app.core.security import hash_password
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.main import app
from app.models.dish import (
    CustomizationGroup,
    CustomizationOption,
    Dish,
    DishIngredient,
    PortionOption,
)
from app.models.ingredient import Ingredient
from app.models.staff import StaffUser
from app.models.table import Table


@pytest.fixture(scope="session", autouse=True)
def _create_schema():
    Base.metadata.create_all(engine)
    yield
    Base.metadata.drop_all(engine)


@pytest.fixture(autouse=True)
def _clean_tables():
    yield
    with engine.begin() as conn:
        for table in reversed(Base.metadata.sorted_tables):
            conn.execute(table.delete())


@pytest.fixture()
def client():
    return TestClient(app)


@pytest.fixture()
def db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def seeded_ingredient(db) -> Ingredient:
    ing = Ingredient(id="ing-paneer", name="Paneer", unit="kg", available=5, reserved=1, reorder_threshold=2, supplier="Fresh Dairy Co.")
    db.add(ing)
    db.commit()
    return ing


@pytest.fixture()
def seeded_dish(db, seeded_ingredient) -> Dish:
    """A dish shaped like Paneer Tikka Skewers: a required single-select
    spice group, an optional multi-select add-on group with real nutrition
    deltas, two portions, and one required ingredient — enough surface to
    exercise pricing, customization validation, nutrition, and
    stock-derived availability together."""
    dish = Dish(
        id="d-paneer-tikka", name="Paneer Tikka Skewers",
        description="Char-grilled cottage cheese marinated in smoky tandoori spices.",
        image="🧀", photo=None, base_price=220, cuisine="Indian",
        tastes=["Spicy", "Savory"], dietary=["Vegetarian"], allergens=["Dairy"], tags=["Bestseller"],
        calories=310, protein_g=18, carbs_g=9, fat_g=22, nutrition_source="estimated",
        available=True, unavailable_reason=None, rating=4.6, rating_count=212,
        portions=[
            PortionOption(id="d-paneer-tikka:half", label="Half (4 pcs)", price_delta=-60, is_default=False, sort_order=0),
            PortionOption(id="d-paneer-tikka:full", label="Full (8 pcs)", price_delta=0, is_default=True, sort_order=1),
        ],
        customization_groups=[
            CustomizationGroup(
                id="d-paneer-tikka:spice", name="Spice Level", required=True, multi_select=False, sort_order=0,
                options=[
                    CustomizationOption(id="d-paneer-tikka:spice:mild", label="Mild", price=0, available=True, sort_order=0),
                    CustomizationOption(id="d-paneer-tikka:spice:medium", label="Medium", price=0, available=True, sort_order=1),
                    CustomizationOption(id="d-paneer-tikka:spice:extra-hot", label="Extra Hot", price=0, available=True, sort_order=2),
                ],
            ),
            CustomizationGroup(
                id="d-paneer-tikka:addons", name="Add-ons", required=False, multi_select=True, sort_order=1,
                options=[
                    CustomizationOption(
                        id="d-paneer-tikka:addons:extra-chutney", label="Extra Mint Chutney", price=20, available=True, sort_order=0,
                        calories_delta=15, protein_delta_g=0.5, carbs_delta_g=2, fat_delta_g=0.5,
                    ),
                    CustomizationOption(
                        id="d-paneer-tikka:addons:extra-cheese", label="Extra Cheese Layer", price=40, available=False,
                        unavailable_reason="Out of stock", sort_order=1,
                        calories_delta=120, protein_delta_g=8, carbs_delta_g=1, fat_delta_g=10,
                    ),
                ],
            ),
        ],
        required_ingredients=[DishIngredient(dish_id="d-paneer-tikka", ingredient_id="ing-paneer")],
    )
    db.add(dish)
    db.commit()
    return dish


def _make_staff(db, id: str, name: str, email: str, role: str, active: bool = True) -> StaffUser:
    staff = StaffUser(id=id, name=name, email=email, hashed_password=hash_password("demo1234"), role=role, active=active)
    db.add(staff)
    db.commit()
    return staff


@pytest.fixture()
def kitchen_staff(db) -> StaffUser:
    return _make_staff(db, "stf-kitchen", "Test Kitchen", "kitchen@example.com", "Kitchen")


@pytest.fixture()
def receptionist_staff(db) -> StaffUser:
    return _make_staff(db, "stf-reception", "Test Reception", "reception@example.com", "Receptionist")


@pytest.fixture()
def disabled_staff(db) -> StaffUser:
    return _make_staff(db, "stf-disabled", "Test Disabled", "disabled@example.com", "Receptionist", active=False)


@pytest.fixture()
def seeded_table(db) -> Table:
    table = Table(id="t-01", label="Table 1", branch="br-residency", seats=4, status="AVAILABLE", qr_enabled=True, qr_token="qr-t01-test")
    db.add(table)
    db.commit()
    return table
