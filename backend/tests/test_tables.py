from tests.helpers import auth_headers, register_user, staff_login


def test_requires_authentication(client, seeded_table):
    resp = client.get("/api/staff/tables")
    assert resp.status_code == 401


def test_list_tables(client, seeded_table, receptionist_staff):
    staff = staff_login(client, "reception@example.com")
    resp = client.get("/api/staff/tables", headers=auth_headers(staff["access_token"]))
    assert resp.status_code == 200
    assert len(resp.json()) == 1
    assert resp.json()[0]["id"] == "t-01"


def test_add_table(client, receptionist_staff):
    staff = staff_login(client, "reception@example.com")
    headers = auth_headers(staff["access_token"])

    resp = client.post("/api/staff/tables", json={"label": "Table 99", "branch": "br-residency", "seats": 6}, headers=headers)
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["label"] == "Table 99"
    assert body["status"] == "AVAILABLE"
    assert body["qr_enabled"] is True
    assert body["qr_token"]


def test_set_table_status(client, seeded_table, receptionist_staff):
    staff = staff_login(client, "reception@example.com")
    headers = auth_headers(staff["access_token"])

    resp = client.patch("/api/staff/tables/t-01/status", json={"status": "OCCUPIED"}, headers=headers)
    assert resp.status_code == 200
    assert resp.json()["status"] == "OCCUPIED"


def test_cannot_mark_available_with_active_order(client, db, seeded_table, seeded_dish, receptionist_staff):
    # active_order_id is a real FK, so it needs an actual order row behind it.
    customer = register_user(client)
    order = client.post(
        "/api/orders",
        json={"items": [{"dish_id": "d-paneer-tikka", "portion_id": "d-paneer-tikka:full", "option_ids": ["d-paneer-tikka:spice:mild"], "quantity": 1}]},
        headers=auth_headers(customer["access_token"]),
    ).json()

    seeded_table.active_order_id = order["id"]
    db.merge(seeded_table)
    db.commit()

    staff = staff_login(client, "reception@example.com")
    headers = auth_headers(staff["access_token"])

    resp = client.patch("/api/staff/tables/t-01/status", json={"status": "AVAILABLE"}, headers=headers)
    assert resp.status_code == 400
    assert "active order" in resp.json()["detail"]


def test_set_table_status_invalid_value_rejected(client, seeded_table, receptionist_staff):
    staff = staff_login(client, "reception@example.com")
    headers = auth_headers(staff["access_token"])

    resp = client.patch("/api/staff/tables/t-01/status", json={"status": "ON_FIRE"}, headers=headers)
    assert resp.status_code == 400


def test_set_qr_enabled(client, seeded_table, receptionist_staff):
    staff = staff_login(client, "reception@example.com")
    headers = auth_headers(staff["access_token"])

    resp = client.patch("/api/staff/tables/t-01/qr-enabled", json={"qr_enabled": False}, headers=headers)
    assert resp.status_code == 200
    assert resp.json()["qr_enabled"] is False


def test_regenerate_qr_changes_token(client, seeded_table, receptionist_staff):
    staff = staff_login(client, "reception@example.com")
    headers = auth_headers(staff["access_token"])

    resp = client.post("/api/staff/tables/t-01/regenerate-qr", headers=headers)
    assert resp.status_code == 200
    assert resp.json()["qr_token"] != "qr-t01-test"


def test_unknown_table_404(client, receptionist_staff):
    staff = staff_login(client, "reception@example.com")
    headers = auth_headers(staff["access_token"])

    resp = client.patch("/api/staff/tables/t-does-not-exist/status", json={"status": "OCCUPIED"}, headers=headers)
    assert resp.status_code == 404
