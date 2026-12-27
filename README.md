# Crème & Crumb

An AI-driven smart café ordering and management system — a full-stack web app that lets customers browse the menu, customize dishes, pay online, and get AI-powered dish recommendations through a chatbot, while giving café staff tools to manage orders, inventory, and tables.

## Features

- **Customer ordering** — browse a 37-dish vegetarian menu with real pricing, nutrition info, and customizations (portions, add-ons), place orders, and track them live.
- **Guest / QR-table ordering** — scan a table's QR code and order without creating an account.
- **AI chatbot** — a Gemini-powered (via LangChain) conversational assistant that recommends dishes based on budget, taste, and cuisine preferences, backed by deterministic catalog logic so it never recommends a dish that doesn't exist or isn't in stock.
- **Payments** — real Razorpay integration (test mode) for UPI/Card, with signature verification on the backend.
- **Staff dashboard** — kitchen order board, inventory/stock management, table/QR management, order status lifecycle (`NEW → PREPARING → READY → COMPLETED`).
- **Rewards & offers** — customer reward points and promotional offers with eligibility rules.

## Tech Stack

**Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router 7, Zustand, Framer Motion, Recharts

**Backend:** FastAPI, SQLAlchemy 2.0, Alembic, Pydantic v2, PostgreSQL

**AI:** LangChain + Google Gemini (`langchain-google-genai`) for natural-language intent extraction

**Payments:** Razorpay (test mode)

**Auth:** JWT (PyJWT) + bcrypt

## Project Structure

```
backend/      FastAPI backend (API, database models, chatbot service, tests)
frontend/     React + TypeScript frontend (pages, components, services)
requirements.txt / requirements.lock.txt   Python dependencies
PROGRESS.md   Detailed development log
```

## Running Locally

### Backend

```bash
# Start Postgres (self-hosted, no password needed)
cd ".tools/postgres"
./bin/pg_ctl -D data -l logfile -o "-p 5432 -k /tmp" start

cd "Crème & Crumb"
source venv/bin/activate
pip install -r requirements.txt
cd backend
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend reads the backend URL from `VITE_API_BASE_URL` (see `frontend/.env`, defaults to `http://localhost:8000`).

See `backend/README.md` and `PROGRESS.md` for full API details and development history.
