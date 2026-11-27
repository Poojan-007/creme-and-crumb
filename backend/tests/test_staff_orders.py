from tests.helpers import auth_headers, register_user, staff_login

VALID_ITEM = {
    "dish_id": "d-paneer-tikka",
    "portion_id": "d-paneer-tikka:full",
    "option_ids": ["d-paneer-tikka:spice:mild"],
    "quantity": 1,
}


def _place_order(client, seeded_dish) -> dict:
    customer = register_user(client)
    resp = client.post("/api/orders", json={"items": [VALID_ITEM]}, headers=auth_headers(customer["access_token"]))
    assert resp.status_code == 201, resp.text
    return resp.json()


def test_staff_orders_requires_authentication(client, seeded_dish):
    resp = client.get("/api/staff/orders")
    assert resp.status_code == 401


def test_staff_can_see_customer_order(client, seeded_dish, kitchen_staff):
    order = _place_order(client, seeded_dish)
    staff = staff_login(client, "kitchen@example.com")

    resp = client.get("/api/staff/orders", headers=auth_headers(staff["access_token"]))
    assert resp.status_code == 200
    ids = [o["id"] for o in resp.json()]
    assert order["id"] in ids


def test_status_filter(client, seeded_dish, kitchen_staff):
    _place_order(client, seeded_dish)
    staff = staff_login(client, "kitchen@example.com")

    resp = client.get("/api/staff/orders?status=NEW", headers=auth_headers(staff["access_token"]))
    assert len(resp.json()) == 1
    resp = client.get("/api/staff/orders?status=READY", headers=auth_headers(staff["access_token"]))
    assert len(resp.json()) == 0


def test_advance_status_sequentially(client, seeded_dish, kitchen_staff):
    order = _place_order(client, seeded_dish)
    staff = staff_login(client, "kitchen@example.com")
    headers = auth_headers(staff["access_token"])

    for next_status in ["PREPARING", "READY", "COMPLETED"]:
        resp = client.patch(f"/api/staff/orders/{order['id']}/status", json={"status": next_status}, headers=headers)
        assert resp.status_code == 200, resp.text
        assert resp.json()["status"] == next_status


def test_cannot_skip_status(client, seeded_dish, kitchen_staff):
    order = _place_order(client, seeded_dish)
    staff = staff_login(client, "kitchen@example.com")
    headers = auth_headers(staff["access_token"])

    resp = client.patch(f"/api/staff/orders/{order['id']}/status", json={"status": "READY"}, headers=headers)
    assert resp.status_code == 400


def test_cannot_advance_a_completed_order(client, seeded_dish, kitchen_staff):
    order = _place_order(client, seeded_dish)
    staff = staff_login(client, "kitchen@example.com")
    headers = auth_headers(staff["access_token"])

    client.patch(f"/api/staff/orders/{order['id']}/status", json={"status": "PREPARING"}, headers=headers)
    client.patch(f"/api/staff/orders/{order['id']}/status", json={"status": "READY"}, headers=headers)
    client.patch(f"/api/staff/orders/{order['id']}/status", json={"status": "COMPLETED"}, headers=headers)

    resp = client.patch(f"/api/staff/orders/{order['id']}/status", json={"status": "COMPLETED"}, headers=headers)
    assert resp.status_code == 400


def test_cancel_order_requires_reason(client, seeded_dish, kitchen_staff):
    order = _place_order(client, seeded_dish)
    staff = staff_login(client, "kitchen@example.com")
    headers = auth_headers(staff["access_token"])

    resp = client.post(f"/api/staff/orders/{order['id']}/cancel", json={"reason": ""}, headers=headers)
    assert resp.status_code == 422


def test_cancel_order(client, seeded_dish, kitchen_staff):
    order = _place_order(client, seeded_dish)
    staff = staff_login(client, "kitchen@example.com")
    headers = auth_headers(staff["access_token"])

    resp = client.post(f"/api/staff/orders/{order['id']}/cancel", json={"reason": "Customer no-show"}, headers=headers)
    assert resp.status_code == 200
    assert resp.json()["status"] == "CANCELLED"


def test_cannot_cancel_a_completed_order(client, seeded_dish, kitchen_staff):
    order = _place_order(client, seeded_dish)
    staff = staff_login(client, "kitchen@example.com")
    headers = auth_headers(staff["access_token"])

    client.patch(f"/api/staff/orders/{order['id']}/status", json={"status": "PREPARING"}, headers=headers)
    client.patch(f"/api/staff/orders/{order['id']}/status", json={"status": "READY"}, headers=headers)
    client.patch(f"/api/staff/orders/{order['id']}/status", json={"status": "COMPLETED"}, headers=headers)

    resp = client.post(f"/api/staff/orders/{order['id']}/cancel", json={"reason": "too late"}, headers=headers)
    assert resp.status_code == 400


def test_audit_log_records_actions(client, seeded_dish, kitchen_staff):
    order = _place_order(client, seeded_dish)
    staff = staff_login(client, "kitchen@example.com")
    headers = auth_headers(staff["access_token"])

    client.patch(f"/api/staff/orders/{order['id']}/status", json={"status": "PREPARING"}, headers=headers)

    resp = client.get(f"/api/staff/orders/audit?order_id={order['id']}", headers=headers)
    assert resp.status_code == 200
    entries = resp.json()
    assert len(entries) == 1
    assert entries[0]["staff_name"] == "Test Kitchen"
    assert "PREPARING" in entries[0]["action"]


def test_order_not_found(client, kitchen_staff):
    staff = staff_login(client, "kitchen@example.com")
    headers = auth_headers(staff["access_token"])
    resp = client.patch("/api/staff/orders/rord-doesnotexist/status", json={"status": "PREPARING"}, headers=headers)
    assert resp.status_code == 404
