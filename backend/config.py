from datetime import date, datetime
from pathlib import Path
from typing import Literal
from uuid import UUID
from zoneinfo import ZoneInfo

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent
BUSINESS_TZ = ZoneInfo("Asia/Shanghai")
DEMO_DEVICE = UUID(int=0)

LLM_ENDPOINTS = {
    "openai": "https://api.openai.com/v1",
    "deepseek": "https://api.deepseek.com",
    "gemini": "https://generativelanguage.googleapis.com/v1beta/openai",
}


def business_date() -> date:
    return datetime.now(BUSINESS_TZ).date()


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", env_file_encoding="utf-8", extra="ignore")

    provider_mode: Literal["mock", "live"] | None = None
    amadeus_client_id: SecretStr | None = None
    amadeus_client_secret: SecretStr | None = None
    serpapi_api_key: SecretStr | None = None
    database_path: Path = BACKEND_DIR / "airpulse.sqlite3"
    scheduler_enabled: bool = True
    cors_origins: list[str] = ["http://localhost:3000", "http://localhost:8081"]
    expo_access_token: SecretStr | None = None
    llm_provider: Literal["openai", "deepseek", "gemini"] = "openai"
    llm_base_url: str | None = None
    llm_model: str | None = None
    llm_api_key: SecretStr | None = None
    agent_rate_limit_per_minute: int = 10
    agent_rate_limit_per_day: int = 60
