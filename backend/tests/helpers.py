from fastapi.testclient import TestClient


def register_user(client: TestClient, email: str = "ananya@example.com", password: str = "demo1234") -> dict:
    resp = client.post("/api/auth/register", json={
        "name": "Ananya Rao", "email": email, "phone": "+91 98765 43210", "password": password,
    })
    assert resp.status_code == 201, resp.text
    return resp.json()


def auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def staff_login(client: TestClient, email: str, password: str = "demo1234") -> dict:
    resp = client.post("/api/staff/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    return resp.json()
