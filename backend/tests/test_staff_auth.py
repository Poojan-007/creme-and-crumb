from tests.helpers import auth_headers, staff_login


def test_staff_login_succeeds(client, kitchen_staff):
    body = staff_login(client, "kitchen@example.com")
    assert body["token_type"] == "bearer"
    assert body["staff"]["role"] == "Kitchen"
    assert body["staff"]["name"] == "Test Kitchen"


def test_staff_login_wrong_password(client, kitchen_staff):
    resp = client.post("/api/staff/auth/login", json={"email": "kitchen@example.com", "password": "wrongpass"})
    assert resp.status_code == 401


def test_disabled_staff_account_rejected(client, disabled_staff):
    resp = client.post("/api/staff/auth/login", json={"email": "disabled@example.com", "password": "demo1234"})
    assert resp.status_code == 403


def test_staff_me_requires_authentication(client):
    resp = client.get("/api/staff/auth/me")
    assert resp.status_code == 401


def test_staff_me_returns_current_staff(client, kitchen_staff):
    body = staff_login(client, "kitchen@example.com")
    resp = client.get("/api/staff/auth/me", headers=auth_headers(body["access_token"]))
    assert resp.status_code == 200
    assert resp.json()["email"] == "kitchen@example.com"


def test_staff_token_does_not_work_on_customer_endpoint(client, kitchen_staff):
    """Token type must be enforced in both directions — a staff token is
    not a valid customer session either."""
    body = staff_login(client, "kitchen@example.com")
    resp = client.get("/api/auth/me", headers=auth_headers(body["access_token"]))
    assert resp.status_code == 401
