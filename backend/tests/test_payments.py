"""Tests the Razorpay integration in app/api/routes/payments.py.

The actual Razorpay API calls (_client().order.create /
_client().utility.verify_payment_signature) are mocked — these tests verify
our own logic (access control, amount-from-order-not-client, the
razorpay_order_id binding that prevents a payment for one order being
replayed against another, already-paid rejection), not Razorpay's own
signature math. Real test-mode behavior was verified live against the
actual Razorpay sandbox during development instead."""
from unittest.mock import MagicMock, patch

import razorpay

from tests.helpers import auth_headers, register_user

VALID_ITEM = {
    "dish_id": "d-paneer-tikka",
    "portion_id": "d-paneer-tikka:full",
    "option_ids": ["d-paneer-tikka:spice:mild"],
    "quantity": 1,
}


def _place_authed_order(client, headers) -> dict:
    resp = client.post("/api/orders", json={"items": [VALID_ITEM]}, headers=headers)
    assert resp.status_code == 201, resp.text
    return resp.json()


def _place_guest_order(client) -> dict:
    resp = client.post("/api/orders/guest", json={"items": [VALID_ITEM], "customer_name": "Walk-in"})
    assert resp.status_code == 201, resp.text
    return resp.json()


def _mock_client(order_id: str = "order_abc123", verify_ok: bool = True) -> MagicMock:
    mock = MagicMock()
    mock.order.create.return_value = {"id": order_id}
    if verify_ok:
        mock.utility.verify_payment_signature.return_value = True
    else:
        mock.utility.verify_payment_signature.side_effect = razorpay.errors.SignatureVerificationError("bad signature")
    return mock


def test_create_razorpay_order_requires_authentication_for_customer_order(client, seeded_dish):
    owner = register_user(client, email="owner@example.com")
    order = _place_authed_order(client, auth_headers(owner["access_token"]))

    resp = client.post(f"/api/payments/razorpay/order/{order['id']}")
    assert resp.status_code == 404


def test_create_razorpay_order_blocks_other_customers(client, seeded_dish):
    owner = register_user(client, email="owner@example.com")
    order = _place_authed_order(client, auth_headers(owner["access_token"]))
    other = register_user(client, email="other@example.com")

    resp = client.post(f"/api/payments/razorpay/order/{order['id']}", headers=auth_headers(other["access_token"]))
    assert resp.status_code == 404


def test_create_razorpay_order_for_own_order(client, seeded_dish):
    user = register_user(client)
    order = _place_authed_order(client, auth_headers(user["access_token"]))

    with patch("app.api.routes.payments._client", return_value=_mock_client(order_id="order_abc123")):
        resp = client.post(f"/api/payments/razorpay/order/{order['id']}", headers=auth_headers(user["access_token"]))
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["razorpay_order_id"] == "order_abc123"
    assert body["amount"] == round(order["total"] * 100)
    assert body["currency"] == "INR"
    assert body["key_id"]


def test_create_razorpay_order_for_guest_order_no_auth(client, seeded_dish):
    order = _place_guest_order(client)
    with patch("app.api.routes.payments._client", return_value=_mock_client()):
        resp = client.post(f"/api/payments/razorpay/order/{order['id']}")
    assert resp.status_code == 201


def test_create_razorpay_order_amount_is_paise_from_order_total_not_client(client, seeded_dish):
    """Even though the route takes no amount in its body at all, double-check
    the conversion: order.total is in rupees, Razorpay wants paise."""
    user = register_user(client)
    order = _place_authed_order(client, auth_headers(user["access_token"]))
    mock = _mock_client()

    with patch("app.api.routes.payments._client", return_value=mock):
        client.post(f"/api/payments/razorpay/order/{order['id']}", headers=auth_headers(user["access_token"]))

    called_with = mock.order.create.call_args[0][0]
    assert called_with["amount"] == round(order["total"] * 100)
    assert called_with["currency"] == "INR"


def test_create_razorpay_order_rejects_already_paid_order(client, seeded_dish):
    user = register_user(client)
    order = _place_authed_order(client, auth_headers(user["access_token"]))
    client.patch(f"/api/orders/{order['id']}/payment", json={"payment_status": "PAID"}, headers=auth_headers(user["access_token"]))

    with patch("app.api.routes.payments._client", return_value=_mock_client()):
        resp = client.post(f"/api/payments/razorpay/order/{order['id']}", headers=auth_headers(user["access_token"]))
    assert resp.status_code == 400


def test_verify_marks_order_paid(client, seeded_dish):
    user = register_user(client)
    order = _place_authed_order(client, auth_headers(user["access_token"]))

    with patch("app.api.routes.payments._client", return_value=_mock_client(order_id="order_xyz")):
        create_resp = client.post(f"/api/payments/razorpay/order/{order['id']}", headers=auth_headers(user["access_token"]))
    rp_order_id = create_resp.json()["razorpay_order_id"]

    with patch("app.api.routes.payments._client", return_value=_mock_client(order_id=rp_order_id, verify_ok=True)):
        verify_resp = client.post("/api/payments/razorpay/verify", json={
            "order_id": order["id"], "razorpay_order_id": rp_order_id,
            "razorpay_payment_id": "pay_123", "razorpay_signature": "sig_123",
        }, headers=auth_headers(user["access_token"]))
    assert verify_resp.status_code == 200, verify_resp.text
    assert verify_resp.json()["payment_status"] == "PAID"


def test_verify_works_for_guest_order_no_auth(client, seeded_dish):
    order = _place_guest_order(client)
    with patch("app.api.routes.payments._client", return_value=_mock_client(order_id="order_guest")):
        create_resp = client.post(f"/api/payments/razorpay/order/{order['id']}")
    rp_order_id = create_resp.json()["razorpay_order_id"]

    with patch("app.api.routes.payments._client", return_value=_mock_client(order_id=rp_order_id, verify_ok=True)):
        verify_resp = client.post("/api/payments/razorpay/verify", json={
            "order_id": order["id"], "razorpay_order_id": rp_order_id,
            "razorpay_payment_id": "pay_456", "razorpay_signature": "sig_456",
        })
    assert verify_resp.status_code == 200
    assert verify_resp.json()["payment_status"] == "PAID"


def test_verify_rejects_bad_signature(client, seeded_dish):
    user = register_user(client)
    order = _place_authed_order(client, auth_headers(user["access_token"]))
    with patch("app.api.routes.payments._client", return_value=_mock_client(order_id="order_xyz")):
        create_resp = client.post(f"/api/payments/razorpay/order/{order['id']}", headers=auth_headers(user["access_token"]))
    rp_order_id = create_resp.json()["razorpay_order_id"]

    with patch("app.api.routes.payments._client", return_value=_mock_client(order_id=rp_order_id, verify_ok=False)):
        verify_resp = client.post("/api/payments/razorpay/verify", json={
            "order_id": order["id"], "razorpay_order_id": rp_order_id,
            "razorpay_payment_id": "pay_123", "razorpay_signature": "bad_sig",
        }, headers=auth_headers(user["access_token"]))
    assert verify_resp.status_code == 400

    order_after = client.get(f"/api/orders/{order['id']}", headers=auth_headers(user["access_token"])).json()
    assert order_after["payment_status"] == "UNPAID"


def test_verify_rejects_mismatched_razorpay_order_id(client, seeded_dish):
    """Regression for the replay-attack guard: a payment legitimately signed
    for a DIFFERENT Razorpay order must not be accepted for this one, even
    if the signature itself would otherwise verify fine."""
    user = register_user(client)
    order = _place_authed_order(client, auth_headers(user["access_token"]))
    with patch("app.api.routes.payments._client", return_value=_mock_client(order_id="order_real")):
        client.post(f"/api/payments/razorpay/order/{order['id']}", headers=auth_headers(user["access_token"]))

    with patch("app.api.routes.payments._client", return_value=_mock_client(order_id="order_different", verify_ok=True)):
        verify_resp = client.post("/api/payments/razorpay/verify", json={
            "order_id": order["id"], "razorpay_order_id": "order_different",
            "razorpay_payment_id": "pay_123", "razorpay_signature": "sig_123",
        }, headers=auth_headers(user["access_token"]))
    assert verify_resp.status_code == 400
    assert "doesn't match" in verify_resp.json()["detail"]


def test_verify_requires_order_to_have_a_razorpay_order_created_first(client, seeded_dish):
    user = register_user(client)
    order = _place_authed_order(client, auth_headers(user["access_token"]))

    with patch("app.api.routes.payments._client", return_value=_mock_client(verify_ok=True)):
        verify_resp = client.post("/api/payments/razorpay/verify", json={
            "order_id": order["id"], "razorpay_order_id": "order_never_created",
            "razorpay_payment_id": "pay_123", "razorpay_signature": "sig_123",
        }, headers=auth_headers(user["access_token"]))
    assert verify_resp.status_code == 400
