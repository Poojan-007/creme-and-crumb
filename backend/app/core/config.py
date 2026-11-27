from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # Defaults to a local SQLite file so the API runs with zero setup.
    # Point this at a Postgres URL (e.g. postgresql+psycopg://user:pass@host/db)
    # for production — no code changes needed, only this env var.
    database_url: str = "sqlite:///./app.db"

    secret_key: str = "dev-secret-change-me"
    access_token_expire_minutes: int = 60 * 24 * 7  # 7 days

    # Powers the real chatbot agent (app/services/chat_agent.py) via langchain-google-genai.
    google_api_key: str = ""

    # Razorpay TEST MODE keys — powers app/api/routes/payments.py. key_id is
    # also handed to the frontend (public, safe); key_secret stays server-side.
    razorpay_key_id: str = ""
    razorpay_key_secret: str = ""

    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    # Mirrors frontend/src/mocks/cafe.ts (cafeInfo.taxPercent) — keep in sync.
    tax_percent: float = 5.0


settings = Settings()
