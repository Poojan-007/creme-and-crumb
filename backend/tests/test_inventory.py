from tests.helpers import auth_headers, staff_login


def test_requires_authentication(client, seeded_ingredient):
    resp = client.post("/api/staff/ingredients/ing-paneer/stock-movements", json={"type": "RESTOCK", "quantity": 1})
    assert resp.status_code == 401


def test_restock_increases_available(client, seeded_ingredient, kitchen_staff):
    # Captured before the API call — seeded_ingredient's attributes are
    # expired on access after any session commit, so reading it post-call
    # would silently reflect the already-updated DB row, not the baseline.
    baseline = seeded_ingredient.available
    staff = staff_login(client, "kitchen@example.com")
    headers = auth_headers(staff["access_token"])

    resp = client.post(
        "/api/staff/ingredients/ing-paneer/stock-movements",
        json={"type": "RESTOCK", "quantity": 5, "reason": "Morning delivery"},
        headers=headers,
    )
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["ingredient"]["available"] == baseline + 5
    assert body["movement"]["type"] == "RESTOCK"
    assert body["movement"]["staff_name"] == "Test Kitchen"


def test_wastage_decreases_available(client, seeded_ingredient, kitchen_staff):
    baseline = seeded_ingredient.available
    staff = staff_login(client, "kitchen@example.com")
    headers = auth_headers(staff["access_token"])

    resp = client.post(
        "/api/staff/ingredients/ing-paneer/stock-movements",
        json={"type": "WASTAGE", "quantity": -1.5, "reason": "Dropped tray"},
        headers=headers,
    )
    assert resp.status_code == 201
    assert resp.json()["ingredient"]["available"] == baseline - 1.5


def test_unknown_movement_type_rejected(client, seeded_ingredient, kitchen_staff):
    staff = staff_login(client, "kitchen@example.com")
    headers = auth_headers(staff["access_token"])

    resp = client.post(
        "/api/staff/ingredients/ing-paneer/stock-movements",
        json={"type": "BOGUS", "quantity": 1},
        headers=headers,
    )
    assert resp.status_code == 400


def test_zero_quantity_rejected(client, seeded_ingredient, kitchen_staff):
    staff = staff_login(client, "kitchen@example.com")
    headers = auth_headers(staff["access_token"])

    resp = client.post(
        "/api/staff/ingredients/ing-paneer/stock-movements",
        json={"type": "ADJUSTMENT", "quantity": 0},
        headers=headers,
    )
    assert resp.status_code == 400


def test_cannot_take_stock_below_zero(client, seeded_ingredient, kitchen_staff):
    # seeded_ingredient has available=5
    staff = staff_login(client, "kitchen@example.com")
    headers = auth_headers(staff["access_token"])

    resp = client.post(
        "/api/staff/ingredients/ing-paneer/stock-movements",
        json={"type": "WASTAGE", "quantity": -10},
        headers=headers,
    )
    assert resp.status_code == 400
    assert "below zero" in resp.json()["detail"]


def test_unknown_ingredient_404(client, kitchen_staff):
    staff = staff_login(client, "kitchen@example.com")
    headers = auth_headers(staff["access_token"])

    resp = client.post(
        "/api/staff/ingredients/ing-does-not-exist/stock-movements",
        json={"type": "RESTOCK", "quantity": 1},
        headers=headers,
    )
    assert resp.status_code == 404


def test_list_movements_filters_by_ingredient(client, seeded_ingredient, kitchen_staff):
    staff = staff_login(client, "kitchen@example.com")
    headers = auth_headers(staff["access_token"])

    client.post("/api/staff/ingredients/ing-paneer/stock-movements", json={"type": "RESTOCK", "quantity": 2}, headers=headers)
    client.post("/api/staff/ingredients/ing-paneer/stock-movements", json={"type": "ADJUSTMENT", "quantity": 1}, headers=headers)

    resp = client.get("/api/staff/ingredients/stock-movements?ingredient_id=ing-paneer", headers=headers)
    assert resp.status_code == 200
    assert len(resp.json()) == 2

    resp_all = client.get("/api/staff/ingredients/stock-movements", headers=headers)
    assert len(resp_all.json()) == 2
