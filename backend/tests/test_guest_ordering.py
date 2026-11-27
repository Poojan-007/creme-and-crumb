from tests.helpers import auth_headers, register_user, staff_login

VALID_ITEM = {
    "dish_id": "d-paneer-tikka",
    "portion_id": "d-paneer-tikka:full",
    "option_ids": ["d-paneer-tikka:spice:mild"],
    "quantity": 1,
}


# --- Table QR verification (public) -----------------------------------------

def test_verify_valid_token(client, seeded_table):
    resp = client.get("/api/tables/verify/qr-t01-test")
    assert resp.status_code == 200
    body = resp.json()
    assert body["valid"] is True
    assert body["table"]["id"] == "t-01"


def test_verify_unknown_token(client):
    resp = client.get("/api/tables/verify/qr-does-not-exist")
    body = resp.json()
    assert body["valid"] is False
    assert "isn't recognized" in body["reason"]


def test_verify_disabled_table(client, db, seeded_table):
    seeded_table.status = "DISABLED"
    seeded_table.qr_enabled = False
    db.merge(seeded_table)
    db.commit()

    resp = client.get("/api/tables/verify/qr-t01-test")
    body = resp.json()
    assert body["valid"] is False
    assert "disabled" in body["reason"]


# --- Guest order creation -----------------------------------------------------

def test_guest_order_requires_no_auth(client, seeded_dish):
    resp = client.post("/api/orders/guest", json={"items": [VALID_ITEM], "customer_name": "Walk-in"})
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["is_guest"] is True
    assert body["customer_id"] is None
    assert body["customer_name"] == "Walk-in"
    assert body["id"].startswith("rord-")
    assert body["reward_points_earned"] is None


def test_guest_order_defaults_name_to_guest(client, seeded_dish):
    resp = client.post("/api/orders/guest", json={"items": [VALID_ITEM]})
    assert resp.json()["customer_name"] == "Guest"


def test_guest_order_still_revalidates_server_side(client, db, seeded_dish, seeded_ingredient):
    seeded_ingredient.reserved = seeded_ingredient.available
    db.merge(seeded_ingredient)
    db.commit()

    resp = client.post("/api/orders/guest", json={"items": [VALID_ITEM], "customer_name": "Walk-in"})
    assert resp.status_code == 400
    assert "Paneer Tikka Skewers" in resp.json()["detail"]


def test_guest_order_at_table_links_and_occupies_it(client, seeded_dish, seeded_table):
    resp = client.post("/api/orders/guest", json={
        "items": [VALID_ITEM], "customer_name": "Walk-in", "table_id": "t-01", "table_label": "Table 1",
    })
    order_id = resp.json()["id"]

    table_resp = client.get("/api/tables/verify/qr-t01-test")
    table = table_resp.json()["table"]
    assert table["status"] == "OCCUPIED"
    assert table["active_order_id"] == order_id


def test_authenticated_order_at_table_also_links_it(client, seeded_dish, seeded_table):
    customer = register_user(client)
    resp = client.post(
        "/api/orders",
        json={"items": [VALID_ITEM], "table_id": "t-01", "table_label": "Table 1"},
        headers=auth_headers(customer["access_token"]),
    )
    order_id = resp.json()["id"]

    table = client.get("/api/tables/verify/qr-t01-test").json()["table"]
    assert table["active_order_id"] == order_id
    assert table["status"] == "OCCUPIED"


def test_completing_order_releases_its_table(client, seeded_dish, seeded_table, kitchen_staff):
    order_resp = client.post("/api/orders/guest", json={
        "items": [VALID_ITEM], "customer_name": "Walk-in", "table_id": "t-01", "table_label": "Table 1",
    })
    order_id = order_resp.json()["id"]

    staff = staff_login(client, "kitchen@example.com")
    headers = auth_headers(staff["access_token"])
    client.patch(f"/api/staff/orders/{order_id}/status", json={"status": "PREPARING"}, headers=headers)
    client.patch(f"/api/staff/orders/{order_id}/status", json={"status": "READY"}, headers=headers)
    client.patch(f"/api/staff/orders/{order_id}/status", json={"status": "COMPLETED"}, headers=headers)

    table = client.get("/api/tables/verify/qr-t01-test").json()["table"]
    assert table["active_order_id"] is None
    assert table["status"] == "AVAILABLE"


def test_cancelling_order_also_releases_its_table(client, seeded_dish, seeded_table, kitchen_staff):
    order_resp = client.post("/api/orders/guest", json={
        "items": [VALID_ITEM], "customer_name": "Walk-in", "table_id": "t-01", "table_label": "Table 1",
    })
    order_id = order_resp.json()["id"]

    staff = staff_login(client, "kitchen@example.com")
    headers = auth_headers(staff["access_token"])
    client.post(f"/api/staff/orders/{order_id}/cancel", json={"reason": "Changed mind"}, headers=headers)

    table = client.get("/api/tables/verify/qr-t01-test").json()["table"]
    assert table["active_order_id"] is None
    assert table["status"] == "AVAILABLE"


# --- Guest access to their own order (no auth, id is the credential) --------

def test_guest_can_view_own_order_without_auth(client, seeded_dish):
    order_id = client.post("/api/orders/guest", json={"items": [VALID_ITEM], "customer_name": "Walk-in"}).json()["id"]
    resp = client.get(f"/api/orders/{order_id}")
    assert resp.status_code == 200
    assert resp.json()["id"] == order_id


def test_guest_can_update_payment_on_own_order_without_auth(client, seeded_dish):
    order_id = client.post("/api/orders/guest", json={"items": [VALID_ITEM], "customer_name": "Walk-in"}).json()["id"]
    resp = client.patch(f"/api/orders/{order_id}/payment", json={"payment_status": "PAID", "payment_method": "upi"})
    assert resp.status_code == 200
    assert resp.json()["payment_status"] == "PAID"


def test_anonymous_cannot_view_a_real_customers_order(client, seeded_dish):
    """The id-is-the-credential trust model only applies to guest orders —
    a real customer's order must not be viewable by just knowing its id."""
    customer = register_user(client)
    order_id = client.post("/api/orders", json={"items": [VALID_ITEM]}, headers=auth_headers(customer["access_token"])).json()["id"]

    resp = client.get(f"/api/orders/{order_id}")
    assert resp.status_code == 404


def test_signed_in_customer_cannot_view_a_guest_order_via_their_token(client, seeded_dish):
    """A customer token shouldn't incidentally unlock guest orders either —
    get_order's branch only allows guest access when there's NO user at all."""
    guest_order_id = client.post("/api/orders/guest", json={"items": [VALID_ITEM], "customer_name": "Walk-in"}).json()["id"]
    customer = register_user(client)

    resp = client.get(f"/api/orders/{guest_order_id}", headers=auth_headers(customer["access_token"]))
    assert resp.status_code == 404
