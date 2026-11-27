from tests.helpers import auth_headers, register_user


def test_register_creates_account_and_signs_in(client):
    body = register_user(client)
    assert body["token_type"] == "bearer"
    assert body["access_token"]
    assert body["user"]["email"] == "ananya@example.com"
    assert body["user"]["name"] == "Ananya Rao"
    assert "password" not in body["user"]
    assert "hashed_password" not in body["user"]


def test_register_duplicate_email_rejected(client):
    register_user(client, email="dupe@example.com")
    resp = client.post("/api/auth/register", json={
        "name": "Someone Else", "email": "dupe@example.com", "phone": "+91 90000 00000", "password": "another123",
    })
    assert resp.status_code == 409


def test_register_duplicate_email_case_insensitive(client):
    register_user(client, email="caseTest@example.com")
    resp = client.post("/api/auth/register", json={
        "name": "Someone Else", "email": "casetest@example.com", "phone": "+91 90000 00000", "password": "another123",
    })
    assert resp.status_code == 409


def test_register_weak_password_rejected(client):
    resp = client.post("/api/auth/register", json={
        "name": "Ananya Rao", "email": "weak@example.com", "phone": "+91 98765 43210", "password": "short",
    })
    assert resp.status_code == 422


def test_register_invalid_phone_rejected(client):
    resp = client.post("/api/auth/register", json={
        "name": "Ananya Rao", "email": "badphone@example.com", "phone": "abc", "password": "demo1234",
    })
    assert resp.status_code == 422


def test_login_with_correct_credentials(client):
    register_user(client, email="login@example.com", password="demo1234")
    resp = client.post("/api/auth/login", json={"email": "login@example.com", "password": "demo1234"})
    assert resp.status_code == 200
    assert resp.json()["access_token"]


def test_login_wrong_password_rejected(client):
    register_user(client, email="login2@example.com", password="demo1234")
    resp = client.post("/api/auth/login", json={"email": "login2@example.com", "password": "wrongpass"})
    assert resp.status_code == 401


def test_login_unknown_email_same_error_as_wrong_password(client):
    """Never reveal whether an email exists — both cases return the exact
    same status and message."""
    register_user(client, email="login3@example.com", password="demo1234")
    wrong_password_resp = client.post("/api/auth/login", json={"email": "login3@example.com", "password": "wrongpass"})
    unknown_email_resp = client.post("/api/auth/login", json={"email": "nosuchuser@example.com", "password": "wrongpass"})
    assert wrong_password_resp.status_code == unknown_email_resp.status_code == 401
    assert wrong_password_resp.json()["detail"] == unknown_email_resp.json()["detail"]


def test_me_requires_authentication(client):
    resp = client.get("/api/auth/me")
    assert resp.status_code == 401


def test_me_returns_current_user(client):
    body = register_user(client, email="me@example.com")
    resp = client.get("/api/auth/me", headers=auth_headers(body["access_token"]))
    assert resp.status_code == 200
    assert resp.json()["email"] == "me@example.com"


def test_me_rejects_garbage_token(client):
    resp = client.get("/api/auth/me", headers=auth_headers("not-a-real-token"))
    assert resp.status_code == 401
