from tests.helpers import auth_headers, register_user

VALID_ITEM = {
    "dish_id": "d-paneer-tikka",
    "portion_id": "d-paneer-tikka:full",
    "option_ids": ["d-paneer-tikka:spice:mild"],
    "quantity": 2,
}


def test_create_order_requires_authentication(client, seeded_dish):
    resp = client.post("/api/orders", json={"items": [VALID_ITEM]})
    assert resp.status_code == 401


def test_create_order_computes_totals(client, seeded_dish):
    user = register_user(client)
    resp = client.post("/api/orders", json={"items": [VALID_ITEM]}, headers=auth_headers(user["access_token"]))
    assert resp.status_code == 201, resp.text
    body = resp.json()

    # 220 (base, full portion) * 2 = 440 subtotal; tax_percent defaults to 5.0
    assert body["subtotal"] == 440
    assert body["tax"] == round(440 * 0.05, 2)
    assert body["total"] == 440 + round(440 * 0.05, 2)
    assert body["id"].startswith("rord-")
    assert body["status"] == "NEW"
    assert body["payment_status"] == "UNPAID"
    assert len(body["items"]) == 1
    assert body["items"][0]["quantity"] == 2
    assert body["customer_name"] == "Ananya Rao"


def test_create_order_rejects_unavailable_dish(client, db, seeded_dish, seeded_ingredient):
    seeded_ingredient.reserved = seeded_ingredient.available
    db.merge(seeded_ingredient)
    db.commit()

    user = register_user(client)
    resp = client.post("/api/orders", json={"items": [VALID_ITEM]}, headers=auth_headers(user["access_token"]))
    assert resp.status_code == 400
    assert "Paneer Tikka Skewers" in resp.json()["detail"]


def test_create_order_rejects_invalid_customization(client, seeded_dish):
    """Order creation runs the exact same validation as /price — the
    server is always the final authority on what a cart line actually costs."""
    user = register_user(client)
    bad_item = {**VALID_ITEM, "option_ids": ["d-paneer-tikka:addons:extra-cheese"]}  # missing required spice group too
    resp = client.post("/api/orders", json={"items": [bad_item]}, headers=auth_headers(user["access_token"]))
    assert resp.status_code == 400


def test_create_order_unknown_dish_rejected(client, seeded_dish):
    user = register_user(client)
    resp = client.post("/api/orders", json={"items": [{"dish_id": "d-nonexistent", "option_ids": []}]}, headers=auth_headers(user["access_token"]))
    assert resp.status_code == 400


def test_create_order_updates_customer_stats(client, db, seeded_dish):
    user = register_user(client)
    resp = client.post("/api/orders", json={"items": [VALID_ITEM]}, headers=auth_headers(user["access_token"]))
    order = resp.json()

    me = client.get("/api/auth/me", headers=auth_headers(user["access_token"])).json()
    assert me["total_orders"] == 1
    assert me["total_spend"] == order["total"]
    assert me["reward_points"] == order["reward_points_earned"]
    assert me["reward_points"] == round(order["total"] * 0.1)


def test_list_my_orders_only_returns_own_orders(client, seeded_dish):
    user_a = register_user(client, email="a@example.com")
    user_b = register_user(client, email="b@example.com")
    client.post("/api/orders", json={"items": [VALID_ITEM]}, headers=auth_headers(user_a["access_token"]))

    resp_a = client.get("/api/orders", headers=auth_headers(user_a["access_token"]))
    resp_b = client.get("/api/orders", headers=auth_headers(user_b["access_token"]))
    assert len(resp_a.json()) == 1
    assert len(resp_b.json()) == 0


def test_get_order_by_id(client, seeded_dish):
    user = register_user(client)
    created = client.post("/api/orders", json={"items": [VALID_ITEM]}, headers=auth_headers(user["access_token"])).json()

    resp = client.get(f"/api/orders/{created['id']}", headers=auth_headers(user["access_token"]))
    assert resp.status_code == 200
    assert resp.json()["id"] == created["id"]


def test_get_order_belonging_to_another_user_returns_404(client, seeded_dish):
    """Same 404 whether the order doesn't exist or belongs to someone
    else — an id must never reveal whose order it is."""
    owner = register_user(client, email="owner@example.com")
    other = register_user(client, email="other@example.com")
    created = client.post("/api/orders", json={"items": [VALID_ITEM]}, headers=auth_headers(owner["access_token"])).json()

    resp = client.get(f"/api/orders/{created['id']}", headers=auth_headers(other["access_token"]))
    assert resp.status_code == 404


def test_get_nonexistent_order_returns_404(client, seeded_dish):
    user = register_user(client)
    resp = client.get("/api/orders/rord-doesnotexist", headers=auth_headers(user["access_token"]))
    assert resp.status_code == 404


def test_update_payment_status(client, seeded_dish):
    user = register_user(client)
    created = client.post("/api/orders", json={"items": [VALID_ITEM]}, headers=auth_headers(user["access_token"])).json()

    resp = client.patch(
        f"/api/orders/{created['id']}/payment",
        json={"payment_status": "PAID", "payment_method": "upi"},
        headers=auth_headers(user["access_token"]),
    )
    assert resp.status_code == 200
    assert resp.json()["payment_status"] == "PAID"
    assert resp.json()["payment_method"] == "upi"


def test_update_payment_on_another_users_order_returns_404(client, seeded_dish):
    owner = register_user(client, email="owner2@example.com")
    other = register_user(client, email="other2@example.com")
    created = client.post("/api/orders", json={"items": [VALID_ITEM]}, headers=auth_headers(owner["access_token"])).json()

    resp = client.patch(
        f"/api/orders/{created['id']}/payment",
        json={"payment_status": "PAID"},
        headers=auth_headers(other["access_token"]),
    )
    assert resp.status_code == 404
