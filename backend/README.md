# Backend

FastAPI + SQLAlchemy + Alembic. Uses the project's root `venv` and `requirements.txt`.

## Run it

```bash
# Start Postgres (once per reboot — see Database section below)
cd "Crème & Crumb/.tools/postgres"
./bin/pg_ctl -D data -l logfile -o "-p 5432 -k /tmp" start

cd "Crème & Crumb"
source venv/bin/activate
pip install -r requirements.txt        # first time, or after requirements.txt changes
cd backend
alembic upgrade head                   # creates/updates all tables
python -m app.seed_demo_data           # (optional, once) seeds the app's existing demo customer logins
python -m app.seed_catalog_data        # (optional, once) seeds the app's existing dish/ingredient catalog
python -m app.backfill_customization_nutrition  # (only if seed_catalog_data ran before nutrition deltas existed)
python -m app.backfill_dish_photos     # (only if seed_catalog_data ran before the 26 newer dishes had photos)
python -m app.seed_staff_data          # (optional, once) seeds the 7 demo staff logins (password: demo1234)
python -m app.seed_table_data          # (optional, once) seeds the 10 demo tables/QR tokens
uvicorn app.main:app --reload --port 8000
```

Frontend reads `VITE_API_BASE_URL` (see `frontend/.env`, defaults to `http://localhost:8000`) — just run the frontend dev server as usual alongside this.

## What's here so far

- `POST /api/auth/register` — creates a customer account (name, email, password), signs them in (returns a session token). Passwords are hashed with bcrypt before storage; duplicate emails and weak passwords are rejected.
- `POST /api/auth/login` — verifies email/password, returns a session token (JWT, 7-day expiry).
- `GET /api/auth/me` — returns the account for the current session token (`Authorization: Bearer <token>`). The frontend calls this once on load to restore a signed-in customer after a page refresh.
- `GET /api/dishes`, `GET /api/dishes/{id}` — full catalog (37 dishes, all vegetarian): pricing, cuisine/taste/dietary tags, nutrition (real columns, not guessed), portions, customization groups/options, and an `available` flag computed live from ingredient stock (mirrors the frontend's `catalogService.isDishActuallyAvailable`) rather than a hand-set value that can go stale. No dish ships hard-coded as out of stock — that's a kitchen/staff-tooling concern, not a catalog one; availability only ever comes from real ingredient numbers.
- `GET /api/ingredients` — stock levels behind the above availability check.
- `POST /api/dishes/{id}/price` — recomputes a customization's price **and nutrition** from the real portion/option records (auth not required; this just validates a selection, it doesn't charge anything). Each customization option carries its own nutrition delta (e.g. "Side of Fries" really does add ~320 calories) — these are estimated figures, same basis as a dish's own nutrition, not fabricated ad hoc.
- `POST /api/orders` (auth) — places an order: every line is re-priced and re-validated server-side the same way as `/price` (never trusts the cart's own numbers), rejects unavailable dishes, computes tax/total, and updates the customer's `total_orders`/`total_spend`/`reward_points`. If `table_id` is given and matches a real table, that table is marked `OCCUPIED` with `active_order_id` pointing at the new order.
- `POST /api/orders/guest` (no auth) — same validation/pricing, for a QR table scan or "continue as guest" checkout: no account, just a `customer_name` typed in. No reward points (nothing to credit them to). Links a table the same way `POST /api/orders` does.
- `GET /api/orders` (auth) — the signed-in customer's own order history.
- `GET /api/orders/{id}` (auth optional) — one order. A signed-in customer can only reach their own orders (404, not 403, for anyone else's — an id never reveals whose it is). An anonymous caller (no token) can only reach **guest** orders (`customer_id is null`) — the order id itself is the credential there, same trust model the frontend's old mock guest flow already used. A customer token never unlocks a guest order and vice versa.
- `PATCH /api/orders/{id}/payment` (auth optional, same access rule as above) — records a payment result; superseded for UPI/Card by the real Razorpay verification flow below, but still used directly for CASH (pay-at-counter, no gateway involved).
- `GET /api/tables/verify/{token}` (no auth) — validates a scanned QR token; an unknown or disabled token never establishes an ordering session.
- `GET /api/health` — liveness check.

### Payments

- `POST /api/payments/razorpay/order/{order_id}` (auth optional, same access rule as the order endpoints above) — creates a real Razorpay order (test mode) for the given order, amount always computed from the order's own stored `total` in paise, never anything the client could pass. Returns the Razorpay order id, amount, and the **public** key id (safe to send to the frontend — the key *secret* never leaves the backend). Rejects if the order is already `PAID`.
- `POST /api/payments/razorpay/verify` (same access rule) — takes the `razorpay_order_id`/`razorpay_payment_id`/`razorpay_signature` Razorpay's checkout widget hands back, and only marks the order `PAID` after two checks: (1) the signature is cryptographically valid (`razorpay.utility.verify_payment_signature`, using the key secret), and (2) the `razorpay_order_id` being verified matches the one **we** created for **this specific order** (`Order.razorpay_order_id`) — without this second check, a legitimately-signed payment made for a different, cheaper order could be replayed here to mark an expensive order paid for free; the signature alone doesn't prove *which* order was paid for.
- Test mode: `razorpay.com` → Test Mode toggle → Settings → API Keys. Real gateway UI, real (sandboxed) card/UPI flows, zero actual money moves. Verified live end-to-end with Razorpay's documented India test card (`5267 3181 8797 5449`, OTP `1234`) — their generic international test card (`4111 1111 1111 1111`) gets rejected by an India test account ("international cards are not supported"), which is itself a sign the integration is really talking to Razorpay, not faking anything.

### Staff side

- `POST /api/staff/auth/login` — staff session (JWT, same 7-day expiry, but tagged with a `type: "staff"` claim so a staff token can never be used on a customer-only endpoint or vice versa). Disabled accounts (`active=False`) get a `403`, not a silent login.
- `GET /api/staff/auth/me` — current staff profile.
- `GET /api/staff/orders?status=` (any staff) — every real order, optionally filtered by status.
- `PATCH /api/staff/orders/{id}/status` (any staff) — forward-only `NEW → PREPARING → READY → COMPLETED`; skipping a step is rejected; the acting staff member always comes from the auth token, never the request body.
- `POST /api/staff/orders/{id}/cancel` (any staff) — requires a reason; blocked once an order is `COMPLETED`.
- `GET /api/staff/orders/audit?order_id=` — the status/cancel history behind an order (who did what, when).
- `POST /api/staff/ingredients/{id}/stock-movements` (any staff) — records a restock/consumption/wastage/adjustment and updates the ingredient's live `available` figure in the same request; rejects a zero quantity and rejects anything that would take stock below zero.
- `GET /api/staff/ingredients/stock-movements?ingredient_id=` — the movement history behind that.
- `GET/POST /api/staff/tables`, `PATCH /api/staff/tables/{id}/status`, `PATCH /api/staff/tables/{id}/qr-enabled`, `POST /api/staff/tables/{id}/regenerate-qr` — table and QR-code management. A table can't be marked `AVAILABLE` while it still has an active order attached — and it doesn't need to be done by hand either: marking an order `COMPLETED` or `CANCELLED` automatically releases whichever table it was linked to.

### Chatbot

- `POST /api/chat/turn` (no auth — guests use the chatbot too) — one turn of the café-discovery conversation. Body: `{state, user_text}`; returns `{state, messages}`, the exact same `ConversationState`/`ConversationMessage` wire shape the frontend's previous rule-based stand-in (`aiService.ts`) already used, so no frontend page needed to change.
  - Real LLM (Gemini, via `langchain-google-genai`, model `gemini-3.5-flash-lite`) does the natural-language understanding — budget/mood/cuisine/refinement extraction from free text — and genuinely outperforms the old keyword-regex it replaced (e.g. correctly excludes "Spicy" from "something not too spicy", which substring matching on the word "spicy" would have gotten wrong).
  - The model's structured output is **only ever used to extract intent**, never to decide what dishes exist or are recommended — `app/services/chat_catalog.py` (ported from the frontend's `catalogService.ts`) does the actual dish lookup against the real database, so the agent can never hallucinate a dish that isn't real or isn't actually available. All the honesty/stage-transition/budget-threshold logic from the original is deterministic Python, not left to the model.
  - `gemini-flash-latest` (a "thinking"-enabled model) was tried first and took 60–90s+ per call — unusable for a live chat turn; `gemini-3.5-flash-lite` responds in 2–3s.

Customer login/registration/session, the dish/ingredient/nutrition catalog, customization pricing, the full customer order flow (place → pay → view), staff login + the kitchen/receptionist/inventory/table core loop, the real LLM-backed chatbot, **and now guest/QR-table ordering**, are all real. A real order placed by a customer or a guest now shows up on the kitchen board, can be advanced through its real status lifecycle, and the customer's own live-tracking page picks that up via polling (`frontend/src/services/orderService.ts`'s `subscribeToOrder`) — no more getting stuck at `NEW` forever. Scanning a table's QR code verifies against the real `tables` table, and placing an order there really occupies that table until the order is completed or cancelled.

`Order.customer_id` is nullable — a guest order simply has none, with `is_guest` computed from that (`customer_id is null`) rather than a separate flag that could drift out of sync. `orderService.ts`'s old `ord-` mock-order code path (the in-memory array, `orderSeq`, etc.) is now unused by `createOrder` — every new order, guest or not, is real — but stays in the file for `getOrders`/`updateOrderStatus`/`cancelOrder`/`getAuditLog`'s mock branch, which the admin dashboard pages below still use. Payment (UPI/Card) is now real too — Razorpay test mode, not a simulated coin-flip (`frontend/src/services/paymentService.ts`'s old `Math.random() > 0.08` is gone).

**Still mock, deliberately deferred**: admin dashboards beyond the inventory/tables pages above (analytics, payments, promotions, rewards, reviews, CRM, settings, staff management/CRUD).

## Database

Real Postgres 18, running locally and self-contained under `.tools/postgres/` — the actual PostgreSQL binaries (no Homebrew/Docker/system install needed), with its data in `.tools/postgres/data/`. Trust auth locally, so no password.

```bash
cd "Crème & Crumb/.tools/postgres"
./bin/pg_ctl -D data -l logfile -o "-p 5432 -k /tmp" start   # start
./bin/pg_ctl -D data stop                                     # stop
```

`DATABASE_URL` in `backend/.env` points at it (`postgresql+psycopg://postgres@127.0.0.1:5432/creme_and_crumb`). Pointing this at a different Postgres later (e.g. a managed one once this gets deployed) is just an env var change — no code changes needed. SQLite also still works as a lighter-weight fallback (see the commented line in `.env.example`) if you ever want zero-process local dev again.

## Migrations

```bash
alembic revision --autogenerate -m "describe the change"
alembic upgrade head
```

## Tests

`tests/` covers the business logic built up across auth, catalog pricing/customization, nutrition, stock-derived availability, the customer order lifecycle, the staff core loop (staff auth, order status transitions, inventory movements, table management), the chatbot's conversation logic, guest/QR-table ordering, and the Razorpay payment integration (`test_payments.py` — access control, amount-from-order-not-client, already-paid rejection, the razorpay-order-id replay-attack guard) — 111 tests total. Runs against a dedicated `creme_and_crumb_test` database (same local Postgres instance, created once below) so it never touches your real data, and each test's writes are wiped after it runs.

Payment tests mock the actual Razorpay API calls (`_client().order.create` / `_client().utility.verify_payment_signature`) — same reasoning as the chat tests: verify our own logic, not Razorpay's signature math, keeping the suite fast/free/deterministic. Real test-mode behavior was verified live against the actual Razorpay sandbox instead (see Payments section above).

Chat tests (`test_chat.py`) mock out the actual Gemini call (`extract_intent`) and verify the deterministic business logic around it (stage transitions, honesty rules, message shapes) — they don't hit the real API, so they stay fast, free, and deterministic. The real model behavior was verified live against the actual endpoint during development instead.

```bash
# One-time: create the test database (same local Postgres instance)
python -c "import psycopg; psycopg.connect('postgresql://postgres@127.0.0.1:5432/postgres', autocommit=True).cursor().execute('CREATE DATABASE creme_and_crumb_test;')"

pytest            # from backend/, with venv active and Postgres running
```
