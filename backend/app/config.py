"""Runtime configuration. Secrets come from backend/.env only, never the frontend."""
import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")


def _database_url(raw: str) -> str:
    if raw.startswith("postgresql://"):
        return "postgresql+psycopg://" + raw[len("postgresql://"):]
    if raw.startswith("postgres://"):
        return "postgresql+psycopg://" + raw[len("postgres://"):]
    return raw


@dataclass(frozen=True)
class Settings:
    database_url: str
    jwt_secret: str
    cors_origins: tuple[str, ...]
    redis_url: str
    embedding_provider: str  # auto | openai | local
    embedding_model: str
    embedding_dimensions: int
    openai_api_key: str
    openai_base_url: str
    llm_provider: str  # auto | langchain | keyword
    llm_model: str
    ai_api_key: str
    ai_base_url: str

    @classmethod
    def from_env(cls, database_url: str | None = None) -> "Settings":
        default_db = f"sqlite:///{BACKEND_DIR / 'projectbridge.db'}"
        return cls(
            database_url=_database_url(database_url or os.getenv("DATABASE_URL") or default_db),
            jwt_secret=os.getenv("JWT_SECRET", "dev-only-change-me-in-production-please"),
            cors_origins=tuple(os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")),
            redis_url=os.getenv("REDIS_URL", ""),
            embedding_provider=os.getenv("EMBEDDING_PROVIDER", "auto").lower(),
            embedding_model=os.getenv("EMBEDDING_MODEL", "text-embedding-3-small"),
            embedding_dimensions=int(os.getenv("EMBEDDING_DIMENSIONS", "1536")),
            openai_api_key=os.getenv("OPENAI_API_KEY", ""),
            openai_base_url=os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1"),
            llm_provider=os.getenv("LLM_PROVIDER", "auto").lower(),
            llm_model=os.getenv("AI_MODEL", "gpt-4o-mini"),
            ai_api_key=os.getenv("AI_API_KEY", ""),
            ai_base_url=os.getenv("AI_BASE_URL", "https://api.openai.com/v1"),
        )
