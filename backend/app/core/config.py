from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache


def _parse_origins(raw: str | None) -> tuple[str, ...]:
    default = "http://localhost:5173,http://127.0.0.1:5173"
    value = raw if raw is not None else default
    origins = tuple(origin.strip() for origin in value.split(",") if origin.strip())
    return origins or ("http://localhost:5173",)


def _optional_env(name: str) -> str | None:
    value = (os.getenv(name) or "").strip()
    return value or None


def _email(name: str) -> str | None:
    value = _optional_env(name)
    return value if value and "@" in value else None


def _float_env(name: str, default: float, minimum: float, maximum: float) -> float:
    raw = _optional_env(name)
    if not raw:
        return default
    try:
        value = float(raw)
    except ValueError:
        return default
    return max(minimum, min(maximum, value))


def _int_env(name: str, default: int, minimum: int, maximum: int) -> int:
    raw = _optional_env(name)
    if not raw:
        return default
    try:
        value = int(raw)
    except ValueError:
        return default
    return max(minimum, min(maximum, value))


@dataclass(frozen=True)
class Settings:
    """Runtime configuration read from server-side environment variables.

    Provider credentials are server-side only. Nothing here is ever exposed to
    the browser build through VITE_* variables, and settings are never logged.
    """

    app_name: str
    version: str
    environment: str
    cors_origins: tuple[str, ...]

    # Shared polite-pool / contact configuration.
    contact_email: str | None = None

    # Provider-specific optional credentials and contact settings.
    openalex_api_key: str | None = None
    openalex_mailto: str | None = None
    crossref_mailto: str | None = None
    semantic_scholar_api_key: str | None = None
    ncbi_api_key: str | None = None
    pubmed_email: str | None = None
    unpaywall_email: str | None = None
    kaggle_api_token: str | None = None
    assistant_url: str | None = None
    assistant_model: str | None = None
    assistant_token: str | None = None
    ollama_base_url: str | None = "http://127.0.0.1:11434"
    ollama_model: str = "qwen3:4b-instruct"
    contact_inbox: str | None = None
    frontend_dir: str | None = None

    # Retrieval runtime bounds.
    provider_timeout_seconds: float = 12.0
    provider_max_retries: int = 2
    provider_retry_backoff_seconds: float = 0.8
    search_concurrency: int = 4
    search_deadline_seconds: float = 35.0
    per_provider_limit: int = 20
    max_results: int = 120
    queries_per_provider: int = 2
    unpaywall_max_lookups: int = 5

    @property
    def docs_enabled(self) -> bool:
        return self.environment.lower() not in {"production", "prod"}

    @property
    def openalex_mailto_value(self) -> str | None:
        return self.openalex_mailto or self.contact_email

    @property
    def crossref_mailto_value(self) -> str | None:
        return self.crossref_mailto or self.contact_email

    @property
    def pubmed_email_value(self) -> str | None:
        return self.pubmed_email or self.contact_email

    @property
    def unpaywall_email_value(self) -> str | None:
        return self.unpaywall_email or self.contact_email

    @property
    def polite_user_agent(self) -> str:
        contact = self.contact_email or self.crossref_mailto or self.openalex_mailto
        suffix = f" (mailto:{contact})" if contact else ""
        return f"AWORK.RE/{self.version}{suffix}"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings(
        app_name=os.getenv("AWORK_APP_NAME", "AWORK.RE API"),
        version=os.getenv("AWORK_VERSION", "0.2.0"),
        environment=os.getenv("AWORK_ENVIRONMENT", "development"),
        cors_origins=_parse_origins(os.getenv("AWORK_CORS_ORIGINS")),
        contact_email=_email("AWORK_CONTACT_EMAIL"),
        openalex_api_key=_optional_env("OPENALEX_API_KEY"),
        openalex_mailto=_email("OPENALEX_MAILTO"),
        crossref_mailto=_email("CROSSREF_MAILTO"),
        semantic_scholar_api_key=_optional_env("SEMANTIC_SCHOLAR_API_KEY"),
        ncbi_api_key=_optional_env("NCBI_API_KEY"),
        pubmed_email=_email("PUBMED_EMAIL"),
        unpaywall_email=_email("UNPAYWALL_EMAIL"),
        kaggle_api_token=_optional_env("KAGGLE_API_TOKEN"),
        assistant_url=_optional_env("AWORK_ASSISTANT_URL"),
        assistant_model=_optional_env("AWORK_ASSISTANT_MODEL"),
        assistant_token=_optional_env("AWORK_ASSISTANT_TOKEN"),
        ollama_base_url=None if _optional_env("AWORK_OLLAMA_ENABLED") == "false" else (
            _optional_env("AWORK_OLLAMA_URL") or "http://127.0.0.1:11434"
        ),
        ollama_model=_optional_env("AWORK_OLLAMA_MODEL") or "qwen3:4b-instruct",
        contact_inbox=_optional_env("AWORK_CONTACT_INBOX"),
        frontend_dir=_optional_env("AWORK_FRONTEND_DIR"),
        provider_timeout_seconds=_float_env(
            "AWORK_PROVIDER_TIMEOUT_SECONDS", 12.0, 1.0, 60.0
        ),
        provider_max_retries=_int_env("AWORK_PROVIDER_MAX_RETRIES", 3, 0, 5),
        provider_retry_backoff_seconds=_float_env(
            "AWORK_PROVIDER_RETRY_BACKOFF_SECONDS", 0.8, 0.1, 10.0
        ),
        search_concurrency=_int_env("AWORK_SEARCH_CONCURRENCY", 4, 1, 7),
        search_deadline_seconds=_float_env(
            "AWORK_SEARCH_DEADLINE_SECONDS", 35.0, 5.0, 120.0
        ),
        per_provider_limit=_int_env("AWORK_PER_PROVIDER_LIMIT", 20, 1, 20),
        max_results=_int_env("AWORK_MAX_RESULTS", 120, 1, 200),
        queries_per_provider=_int_env("AWORK_QUERIES_PER_PROVIDER", 2, 1, 3),
        unpaywall_max_lookups=_int_env("AWORK_UNPAYWALL_MAX_LOOKUPS", 5, 0, 20),
    )
