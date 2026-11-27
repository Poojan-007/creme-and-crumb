# Crème & Crumb — Frontend

AI-first café ordering & management UI. React + TypeScript + Vite + Tailwind.
Every screen is wired to a **mock service layer** (`src/services/`) that
mirrors the contract a real FastAPI/LangGraph backend should expose — swap a
function body for a `fetch()` call and no page needs to change.

## Running it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build (tsc -b && vite build)
npm run lint       # oxlint
```

No backend is required to explore the UI — `src/mocks/` holds realistic
sample data (dishes, orders, tables, staff, inventory, offers, reviews,
analytics) and `src/services/` adds simulated latency, validation and
occasional failure so every loading/error/empty state is exercised honestly
rather than mocked separately.

**Demo logins** (password `demo1234` for both):
- Customer: `ananya.rao@example.com` (has order history, rewards, a pending review)
- Staff: see the account list shown on `/staff/login` (Receptionist, Kitchen, Admin, Owner roles)

**Try the AI ordering flow**: `/discover` (public) or `/table/qr-t01-9f3a` (QR
table flow). Type a budget, a mood ("something spicy"), or a direct dish name
("I want pani puri") — the rule-based engine in `src/services/aiService.ts`
handles all three per the required conversation rules.

## Architecture

- **Design system** (`src/design-system/`): tokens-driven component library —
  buttons, inputs, chips, chat bubbles, dish cards, status pills, tables,
  modals/drawers, toasts, skeleton/empty/error/success states, illustrations.
  All colors/type/radii trace back to `tailwind.config.js` + `src/styles/tokens.css`.
- **Services** (`src/services/`): the backend contract. Each file is the
  integration point for one domain (catalog, AI conversation, orders,
  payments, auth, inventory, offers, rewards, reviews, staff, analytics,
  tables, settings, business assistant). Comments mark where real backend
  validation/authorization is expected to live.
- **Stores** (`src/store/`): zustand — cart, conversation, auth, toasts.
- **Layouts** (`src/layouts/`): PublicLayout, AuthLayout, ConversationShell
  (mobile chat shell shared by public + QR ordering), StaffLayout (shared
  receptionist/admin sidebar shell), KitchenLayout (high-contrast, minimal).
- **Pages** (`src/pages/`): grouped `public/ auth/ qr/ ordering/ account/
  receptionist/ kitchen/ admin/` — one file per screen, see the checklist below.

## Screen checklist (40/40)

Audit note: this build started from an **empty repository** — there was no
existing app to redesign, so this is a from-scratch implementation of the
40-screen spec rather than a redesign of prior code. All 40 are implemented
with real loading/error/empty states, client-side validation, and
mock-service calls shaped like the real backend contract.

**Public (1–3)** Landing · AI Discovery · Dish Details — ✅ all complete.
Landing leads with "Find My Food", not a menu grid; discovery enforces
budget-first-then-skippable preference questions and direct-dish short-circuit.

**Auth (4–6)** Login · Signup · Forgot Password — ✅ complete, plus a Staff
Login screen (not in the original 40, added because receptionist/kitchen/admin
need their own entry point).

**QR (7–8)** Table Welcome · QR Ordering — ✅ complete. Table tokens are
verified against `tableService`; an invalid/disabled token never establishes
a session.

**Ordering flow (9–15)** Customization · Cart · Guest-or-Login · Offers &
Rewards · Checkout · Payment · Confirmation — ✅ complete. Cart/checkout
totals are recomputed by the service layer (`revalidateCart`, `createOrder`),
never trusted from client state; payment only shows success after a
simulated verified callback, with idempotent duplicate-callback handling.

**Account (16–20)** Profile · My Orders · Live Tracking · Rewards · Order
Review — ✅ complete. Live tracking subscribes to the same in-memory order
store the Kitchen Board writes to, so a status change on one screen reflects
live on the other — the same pattern a real WebSocket feed would produce.

**Receptionist (21–25)** Dashboard · Orders · Tables · Payments & Bills ·
Customers — ✅ complete. Cash payments require an explicit staff
confirmation; online payments are explicitly *not* staff-confirmable.

**Kitchen (26)** Kitchen Board — ✅ complete. High-contrast theme, large
touch targets, order-age timers, ingredient-shortage warnings per item, no
waiter-approval step between AI/QR order and kitchen.

**Admin (27–40)** Dashboard · Orders · Dish Catalog · Tables & QR · Offers &
Promotions · Rewards Admin · CRM & Insights · Payment Admin · Reviews Admin ·
Analytics & AI Insights · Staff & Roles · AI Business Assistant · Settings ·
Inventory — ✅ complete. Analytics and the AI Business Assistant explicitly
label every figure as **measured / calculated / AI-hypothesis** and show an
insufficient-data state rather than inventing numbers. Inventory is its own
screen (not a dashboard widget) with restock/wastage/adjustment movements,
per-ingredient dependency lists, and low-stock warnings that feed both the
admin dashboard and the kitchen board.

## What's mocked vs. real

- **Real**: all UI states, client-side validation, routing, component
  library, responsive layout, accessibility basics (focus rings, labels,
  keyboard-operable modals), the AI conversation's rule logic.
- **Mocked, by design, pending a backend**: persistence (in-memory arrays
  reset on reload), payment gateway (simulated 1.4s round trip, ~92% success
  rate), the LangGraph agent itself (`aiService.ts`/`businessAssistantService.ts`
  are rule-based stand-ins with the same call contract an agent endpoint
  would expose), QR codes (a deterministic stylized pattern, not a
  scannable real QR — swap `QrPreview` for a real renderer fed by the
  verified backend token).

## Known gaps / next steps

- No test suite yet (no test runner installed in this pass).
- Bundle isn't code-split (single ~250KB gzip chunk) — fine for this stage,
  worth revisiting with route-level `lazy()` once a backend is attached.
- Figma organization (Part 8 of the brief) wasn't produced — no Figma
  integration is connected in this environment; said so rather than claiming it.
- Real-time order status currently relies on same-session in-memory
  pub/sub (`subscribeToOrder`) rather than a WebSocket — matches the UI
  contract, needs a live swap when the backend exists.
