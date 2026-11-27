# Crème & Crumb — Progress Log

AI-Driven Smart Café Management & Autonomous QR Ordering System. This file tracks what's actually been built, end to end, so it's possible to pick the project back up without re-deriving context from chat history.

## Stack

- **Frontend**: React 19 + TypeScript, Vite, React Router 7, Zustand (state), Tailwind CSS, Framer Motion, Recharts.
- **Backend**: FastAPI + SQLAlchemy 2.0 + Alembic, Pydantic v2, pydantic-settings.
- **Database**: Real PostgreSQL 18, self-hosted locally under `.tools/postgres/` (no Homebrew/Docker/system install) — started with `pg_ctl`, no password (trust auth).
- **Auth**: JWT (PyJWT) + bcrypt (direct library, not passlib — passlib's bcrypt wrapper is broken against bcrypt ≥ 4.1).

## 1. Starting point

The frontend began as a 40-screen master UI/UX build from a single prompt: customer ordering flow, staff/kitchen/admin dashboards, AI chatbot discovery, analytics — all running on **mock data only** (`frontend/src/mocks/*.ts`), no backend at all.

## 2. Backend build-out (from scratch)

Built incrementally, strictly scoped to what was explicitly asked each time — no silent scope expansion.

- **Database**: Started on SQLite (zero-setup default), then switched to real PostgreSQL per explicit instruction. Postgres runs as a self-contained local binary (no system install) via `pg_ctl`, with `DATABASE_URL` in `backend/.env` the only thing that would need to change to point at a managed Postgres later.
- **Auth** (`/api/auth/*`): register, login, `/me`. Passwords hashed with bcrypt directly (not passlib). JWT session tokens, 7-day expiry. Duplicate emails and weak passwords rejected.
- **Dish/ingredient/nutrition catalog** (`/api/dishes`, `/api/dishes/{id}`, `/api/ingredients`): real Postgres-backed catalog — pricing, cuisine/taste/dietary tags, **real nutrition columns** (not fictional/guessed values), portions, customization groups/options. Availability is computed **live from ingredient stock** (`available - reserved <= 0`), never a static per-dish flag.
- **Customization price + nutrition validation** (`POST /api/dishes/{id}/price`): server-side source of truth — recomputes price *and* nutrition from the dish's real portion/option records, never trusts whatever the client already displayed. Shared by both the price-preview endpoint and order creation, so an order can never be priced on rules the catalog doesn't also enforce.
- **Nutrition-per-customization**: each `CustomizationOption` carries its own `calories_delta` / `protein_delta_g` / `carbs_delta_g` / `fat_delta_g` — e.g. "Side of Fries" genuinely adds ~320 calories now, not just price. If a dish has no base nutrition logged, adjusted nutrition stays `None` rather than inventing a baseline.
- **Orders** (`POST/GET /api/orders`, `GET/PATCH /api/orders/{id}`): full lifecycle — place (re-validates every line server-side, rejects unavailable dishes, computes tax/total), list own orders, fetch one (404s — never 403s — if it belongs to someone else, so an id never leaks whose order it is), update payment status. Places updates to the customer's `total_orders` / `total_spend` / `reward_points` directly.

### What's still mock (as things stood before section 8 below)

Staff login and everything staff-side (kitchen board, receptionist, admin) is **not** wired to the backend — a real order placed by a customer is invisible to the kitchen board and never progresses past `NEW` status. Guest/table (QR) checkout also still uses the old mock flow, since there's no customer account to attach a real order to. The frontend's `orderService.ts` is where this line is drawn: real orders get an `rord-` id prefix, legacy mock orders keep `ord-`, and shared pages (payment, confirmation, tracking) branch on that prefix internally so the UI components themselves need no changes.

(This gap — orders stuck at `NEW` forever — is what section 8 below fixes for the core staff loop.)

## 3. Menu expansion

- Started at 12–13 dishes. Expanded to **37 dishes** total (30 new added, 5 non-veg removed along the way).
- **Made fully vegetarian**: removed Crispy Chicken Burger, Chicken Tikka Masala, Tandoori Chicken, Pepperoni Pizza, BBQ Chicken Burger, plus the "Grilled Chicken" option from Caesar Salad and Alfredo Pasta — across both the backend seed data and the frontend mocks, including associated ingredients (`ing-chicken`), stock-movement demo rows, and a review that referenced the removed chicken burger.
- **No dish ships hard-coded `available: false`** — availability is purely a function of real ingredient stock. Deciding what's out of stock is a kitchen/staff-tooling concern, not something baked into catalog seed data.
- Verified no placed orders referenced the removed dishes before deleting them (no FK/data-loss risk).

## 4. Dish photos

All 37 dishes now have real photos (previously 11 had sourced photography, 26 fell back to an emoji icon).

- Sourced a specific, relevant photo per dish from **Wikimedia Commons** (freely licensed), using their search/image-info API with a proper descriptive User-Agent (per Commons' own robot policy — not a browser spoof).
- Found that the live dish pages read from the **real Postgres-backed API**, not the frontend mock file — so fixing this required updating both `frontend/src/mocks/dishes.ts` *and* the backend's `seed_catalog_data.py`, plus a one-off `backend/app/backfill_dish_photos.py` script to patch the already-seeded database rows (same pattern as the existing nutrition backfill script).
- One dish (Hot Chocolate) needed a substitute source after the first match had a URL-encoding quirk — still a real, accurate photo of the drink.

## 5. Bug fixes

- **Chatbot taste-matching** ("Molten Lava Cake showing under spicy"): investigated and confirmed already correctly filtering to genuine taste matches; re-verified live after the menu expansion with no regression.
- **Home page "+Add" button not working**: the "Popular right now" carousel rendered `DishRecommendationCard` without an `onAdd` prop, so clicks silently no-opped. Fixed by wiring `quickAddOrCustomize`, matching the pattern already correct on the other two pages that render the same card. Verified live: dishes with required customization route to `/customize/:dishId`; dishes without one add straight to cart with a success toast.

## 6. Local hosting notes

- Claude.ai hosted artifact links **cannot** reach the local backend (browser Private Network Access policy blocks a public page from calling `localhost`) — this is a hard, unfixable-from-the-frontend-side limitation. Registration, login, and orders only work when running the app locally at `http://localhost:5173` with the backend at `http://localhost:8000`.

## 7. Backend test suite

Added `backend/tests/` — 41 tests (pytest) covering the business logic built above, run against a dedicated `creme_and_crumb_test` Postgres database so they never touch real data:

- **`test_auth.py`** — register/login, duplicate-email rejection (case-insensitive), weak password/phone validation, the "same error whether email exists or not" security property, `/me` auth guard.
- **`test_dishes.py`** — catalog listing/lookup, stock-derived availability (ingredient exhausted → unavailable even if the dish's own flag is on; manual flag still overrides stock), customization pricing (portion deltas, required-group/multi-select/unavailable-option rejections), nutrition deltas actually shifting calories/macros per add-on.
- **`test_orders.py`** — auth requirement, tax/total math, server-side re-validation of unavailable dishes/bad customizations, reward-points/spend updates, ownership checks (one customer can never see or pay another's order).

Run with `pytest` from `backend/` (see `backend/README.md` for one-time test-database setup).

## 8. Staff core loop (staff auth, kitchen, receptionist, inventory, tables)

Requested as "do all backend now" for the staff side, scoped down (by explicit choice) to the core functional loop first — admin dashboards beyond inventory/tables (analytics, payments, promotions, rewards, reviews, CRM, settings, staff CRUD) deferred to a later phase.

- **Staff auth** (`/api/staff/auth/*`): separate JWT token type (`type: "staff"` claim) from customer tokens — a staff token can't be used on customer endpoints and vice versa, verified both directions. 7 demo staff accounts seeded (`backend/app/seed_staff_data.py`) mirroring `frontend/src/mocks/staff.ts` exactly (Owner/Admin/2×Receptionist/2×Kitchen/1 disabled). Disabled accounts get a `403` on login, not a silent pass.
- **Kitchen order lifecycle** (`/api/staff/orders/*`): forward-only status chain `NEW → PREPARING → READY → COMPLETED` — skipping a step is rejected server-side; cancel requires a reason and is blocked once `COMPLETED`; every status change writes an audit-trail row (`OrderEvent`) attributing the action to whichever staff member is actually authenticated, never a client-supplied name.
- **Inventory** (`/api/staff/ingredients/{id}/stock-movements`): records a signed stock movement (restock/consumption/wastage/adjustment/etc.) and updates the ingredient's live `available` figure in the same request; rejects a zero quantity and rejects taking stock below zero — both enforced server-side, not just in the UI.
- **Tables** (`/api/staff/tables/*`): CRUD + QR-token regeneration + enable/disable; a table can't be marked `AVAILABLE` while it still has a real order attached.
- **The actual gap this closes**: a real order placed by a customer now appears on the kitchen board, kitchen staff can advance it through its real lifecycle, and the **customer's own live-tracking page now polls and reflects that change within ~6 seconds** — previously `subscribeToOrder` was a hard no-op for real orders, so a customer would never see a status change without manually refreshing. Verified live end-to-end: placed an order via API, advanced it NEW→PREPARING→READY on the real Kitchen Board UI (logged in as a seeded Kitchen account), watched the customer's tracking page (logged in as that customer, in a separate tab) update automatically with no manual refresh.
- **Frontend wiring**: same service-layer-only pattern as the rest of this project — `KitchenBoard.tsx` and the receptionist `Orders`/`Inventory`/`Tables` pages needed zero component changes, only their underlying `orderService.ts`/`inventoryService.ts`/`tableService.ts` functions were swapped from mock arrays to real API calls (new `getStaffOrders` added alongside the existing, still-mock `getOrders` used by not-yet-wired admin pages, so nothing there regressed).
- **Tests**: 34 new backend tests (`test_staff_auth.py`, `test_staff_orders.py`, `test_inventory.py`, `test_tables.py`) — 75 total now. Verified live in the browser too, not just via pytest: kitchen board, inventory restock through the actual UI (toast + persisted + visible in movement history), table QR enable/disable through the actual UI (persisted, confirmed via a direct API read).
- **QR-scan-to-order itself was still mock at this point** (fixed in section 10 below) — table *management* (status, QR enable/disable, regeneration) was already real.

## 9. Real LLM chatbot (Gemini)

Requested alongside the staff backend. `aiService.ts` used to be an explicit "rule-based stand-in for the LangGraph conversation agent" (its own header comment) — regex/keyword extraction over real catalog data, no LLM involved. Now real:

- `backend/app/services/chat_agent.py` — Gemini (`langchain-google-genai`, model `gemini-3.5-flash-lite`) does the natural-language understanding (budget/mood/cuisine/refinement extraction from free text) via one structured-output call per turn. New endpoint `POST /api/chat/turn` mirrors the old `processTurn(state, userText) -> {state, messages}` contract exactly, so `useConversation.ts` and every chat-using page needed **zero changes** — only `aiService.ts`'s implementation swapped from regex to a real API call.
- **Deliberate design split**: the LLM only ever extracts *intent* (what the customer meant); it never decides what dishes exist or gets recommended. `backend/app/services/chat_catalog.py` (ported from the frontend's `catalogService.ts`) does the actual dish lookup against the real database — so the agent can't hallucinate a dish that isn't real or isn't actually available. All the honesty rules ("only claim a match when every stated criterion is met"), the minimum-budget check, stage transitions, and exact message/quick-reply copy stayed deterministic Python, ported 1:1 from the original JS — not left to the model's judgment.
- **Real upgrade over the old regex, proven live**: "something not too spicy but cheesy, maybe 250 bucks" correctly extracted budget=250, tastes=[Cheesy] — correctly *excluding* Spicy despite the word appearing, something pure substring-matching regex would have gotten wrong (it would have matched "spicy" regardless of the "not too" in front of it).
- **Model selection matters**: `gemini-flash-latest` (a "thinking"-enabled model) was tried first and took 60–90s+ per call — unusable for a live chat turn, and the first attempt actually hung the whole backend (a stuck request exhausted the thread pool, requiring a server restart). Switched to `gemini-3.5-flash-lite`, which responds in 2–3s.
- Tests (`backend/tests/test_chat.py`, 10 tests) mock the actual Gemini call and verify the deterministic logic around it — fast, free, no real API calls in the test suite. Real model behavior was verified live against the actual endpoint and in the browser UI instead (multi-turn conversations, direct-dish detection, negation handling, below-minimum-budget rejection — all confirmed working with real dish data and real photos rendering).

## 10. Guest / QR-table ordering

Requested as "make scan table qr working." Previously, scanning a table's QR code verified against the real `tables` table (section 8), but actually placing an order as a guest still fell through to the old in-memory mock — a guest's order never showed up on the kitchen board, and the table never actually got marked occupied.

- **`Order.customer_id` made nullable** (small migration — loosening a constraint, no data-loss risk) — a guest order simply has none; `is_guest` is computed from that rather than tracked as a separate flag that could drift out of sync.
- **`POST /api/orders/guest`** (no auth) — same server-side pricing/validation/availability checks as the authenticated `POST /api/orders` (the line-pricing logic was factored into a shared helper so both paths can't drift apart), just with a typed-in `customer_name` instead of an account. No reward points (nothing to credit them to).
- **`GET /api/tables/verify/{token}`** (no auth, new) — real QR verification: unknown token, or a disabled/QR-off table, both correctly rejected before any ordering session starts.
- **Table auto-link / auto-release**: placing an order (guest *or* authenticated) at a real `table_id` marks that table `OCCUPIED` with `active_order_id` pointing at the new order; marking the order `COMPLETED` or `CANCELLED` (via the existing staff endpoints) automatically releases it back to `AVAILABLE` — no manual staff step needed to free up a table.
- **Guest access to their own order, no login**: `GET /api/orders/{id}` and `PATCH /api/orders/{id}/payment` now accept an optional auth token. A signed-in customer still only reaches their own orders (404 for anyone else's). An anonymous caller can only reach orders that are themselves guest orders — the order id is the credential there, same trust model the old mock flow already used. Verified both directions don't leak: a guest token can't see a real customer's order, and a customer's token doesn't incidentally unlock a guest order either.
- **Frontend**: `tableService.ts`'s `verifyTableToken` and `orderService.ts`'s `createOrder` both now call the real backend for every path (guest included) — `orderService.ts`'s old mock-array order creation (`orderSeq`, `ord-` ids) is fully retired from `createOrder`, though the mock array itself stays in the file since `getOrders`/`updateOrderStatus`/`cancelOrder`/`getAuditLog` still serve the not-yet-wired admin dashboard pages off it.
- **14 new tests** (`test_guest_ordering.py`) — 99 total now. Verified live end-to-end in the browser: scanned a real table's QR code, ordered as a guest through the actual chat → cart → checkout flow, confirmed the resulting order was real (`rord-` id, not the old mock `ord-`), confirmed the table showed `OCCUPIED` with the right `active_order_id`, advanced it through the kitchen board to `COMPLETED`, confirmed the table auto-released back to `AVAILABLE`.
- **One testing gotcha worth remembering**: a hard browser-level navigation (changing the address bar / a full page load) resets all in-memory frontend state, including the cart's table context — Zustand here has no persistence middleware. A real customer never does this mid-order (they stay within the SPA), but it's worth knowing if a future manual test seems to "lose" the table unexpectedly.

## 11. Real payment (Razorpay, test mode)

Requested as "make working of payment also." Previously `paymentService.ts`'s `initiateAndVerifyPayment` was 100% fake — a timed delay and a `Math.random() > 0.08` coin-flip, no gateway involved at all, even though the resulting payment *status* was already being persisted for real to the database.

- **Why Razorpay test mode, not a plain "simulate success" flag**: a real payment gateway can't be wired without a merchant account, which requires KYC only the account owner can complete — Claude can't sign up for one. Test mode (real gateway, real widget, published test cards, zero actual money) is the closest thing to "genuinely working" achievable here.
- **`POST /api/payments/razorpay/order/{id}`**: creates a real Razorpay order. Amount is always computed server-side from the order's own stored `total` (in paise) — never anything the client could pass, same "server is the only source of truth for money" rule used everywhere else in this app (order pricing, customization costs). Rejects if already `PAID`.
- **`POST /api/payments/razorpay/verify`**: only marks an order `PAID` after (1) cryptographically verifying the Razorpay signature with the key secret, and (2) confirming the `razorpay_order_id` being verified is the one **we** created for **this specific order** (`Order.razorpay_order_id`, new column) — without step 2, a legitimately-signed payment made for a different (cheaper) order could be replayed to mark an expensive one paid for free. Both access-controlled the same way as the order endpoints (works for guest orders too, via the optional-auth id-is-the-credential rule from section 10).
- **Frontend**: `paymentService.ts`'s `initiateAndVerifyPayment` now loads Razorpay's actual checkout.js widget, opens their real payment UI, and resolves based on the backend's verified response — `PaymentPage.tsx` needed zero changes (same contract-preserving pattern used throughout this whole project). CASH is unchanged — pay-at-counter never needed a gateway.
- **11 new tests** (`test_payments.py`, mocking the Razorpay API calls themselves — same reasoning as the chat tests, keeps the suite fast/free/deterministic) — 111 total now.
- **Verified live, real Razorpay sandbox, not just mocks**: placed a real order, opened the actual Razorpay Checkout widget (showed the "Test Mode" banner, the café's branding, the real ₹ amount), discovered their generic international test card (`4111 1111 1111 1111`) gets rejected by an India test account ("international cards are not supported" — itself proof this is genuinely talking to Razorpay, not faking anything), retried with their documented India test card (`5267 3181 8797 5449`) plus the test OTP (`1234`) through a simulated bank 3D-Secure screen, got a real `pay_...` transaction id back, and confirmed via a fresh API call that the order's `payment_status` was `PAID` — verified by signature, not assumed.

## Current known limitations (as of this writing)

- Admin dashboards beyond inventory/tables (analytics, payments, promotions, rewards, reviews, CRM, settings, staff account CRUD): mock data only.
- No deployment/hosting yet — runs locally only.
- No frontend test suite yet (backend only, by explicit choice — frontend/e2e testing wasn't requested).
- Payment is real but test-mode only — going live would need the account owner to complete Razorpay's KYC and switch the stored keys from test (`rzp_test_...`) to live.
