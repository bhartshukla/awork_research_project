from functools import lru_cache
from typing import List
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "AWORK.RE"
    APP_ENV: str = "development"
    DEBUG: bool = True

    API_V1_PREFIX: str = "/api/v1"
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ]

    FIREBASE_PROJECT_ID: str = ""
    FIREBASE_SERVICE_ACCOUNT_PATH: str = ""

    OPENALEX_API_KEY: str = ""
    SEMANTIC_SCHOLAR_API_KEY: str = ""
    UNPAYWALL_EMAIL: str = ""
    CORE_API_KEY: str = ""
    NCBI_API_KEY: str = ""
    NCBI_EMAIL: str = ""

    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "qwen2.5:1.5b"
    OLLAMA_TIMEOUT: float = 60.0
    OLLAMA_MAX_CONCURRENCY: int = 1

    MAX_UPLOAD_SIZE_MB: int = 20
    AI_MAX_CONCURRENT_REQUESTS: int = 1
    AI_TIMEOUT_SECONDS: int = 60

    # Academic provider resilience (bounded retries/backoff, caching, timeouts)
    PROVIDER_TIMEOUT_SECONDS: float = 15.0
    PROVIDER_MAX_RETRIES: int = 2
    PROVIDER_RETRY_BASE_SECONDS: float = 0.75
    PROVIDER_RETRY_MAX_SECONDS: float = 6.0
    PROVIDER_CACHE_TTL_SECONDS: float = 300.0
    FULLTEXT_TIMEOUT_SECONDS: float = 20.0
    FULLTEXT_MAX_CONCURRENT_DOWNLOADS: int = 3
    GAP_MAX_PAPERS: int = 25

    # Public, account-free Research Intelligence API
    PUBLIC_RESEARCH_ENABLED: bool = True
    # Optional AI is internal/off by default for the public surface.
    PUBLIC_RESEARCH_ALLOW_AI: bool = False
    PUBLIC_RESEARCH_MAX_ACTIVE_JOBS: int = 3
    PUBLIC_RESEARCH_JOB_TTL_SECONDS: int = 1800
    PUBLIC_RESEARCH_MAX_RETAINED_JOBS: int = 200
    # Shared-state architecture: "memory" for single process/dev/tests,
    # "redis" for multi-instance/load-balanced deployments.
    PUBLIC_RESEARCH_JOB_STORE: str = "memory"
    PUBLIC_RESEARCH_RATE_LIMIT_BACKEND: str = "memory"
    PUBLIC_RESEARCH_MODE: str = "inline"
    PUBLIC_RESEARCH_WORKER_POLL_SECONDS: float = 1.0
    PUBLIC_RESEARCH_JOB_LEASE_SECONDS: int = 300
    PUBLIC_RESEARCH_REDIS_PREFIX: str = "awork:public"
    PUBLIC_RESEARCH_MAX_REQUEST_BYTES: int = 65536
    REDIS_URL: str = "redis://localhost:6379/0"
    TRUST_PROXY_HEADERS: bool = False
    TRUSTED_PROXY_IPS: List[str] = Field(default_factory=list)

    # Sliding-window rate limits for public endpoints (per client)
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_WINDOW_SECONDS: int = 60
    RATE_LIMIT_ANALYZE_PER_WINDOW: int = 6
    RATE_LIMIT_STATUS_PER_WINDOW: int = 180
    RATE_LIMIT_PROVIDERS_PER_WINDOW: int = 30
    RATE_LIMIT_EXPORT_PER_WINDOW: int = 30
    RATE_LIMIT_CONTACT_PER_WINDOW: int = 5
    RATE_LIMIT_ASSISTANCE_PER_WINDOW: int = 12
    RATE_LIMIT_MAX_TRACKED_CLIENTS: int = 10000

    @field_validator("APP_ENV")
    @classmethod
    def validate_app_env(cls, v: str) -> str:
        allowed = {"development", "test", "production"}
        val = v.lower().strip()
        if val not in allowed:
            raise ValueError(f"APP_ENV must be one of {allowed}")
        return val

    @field_validator("PUBLIC_RESEARCH_JOB_STORE")
    @classmethod
    def validate_job_store(cls, v: str) -> str:
        val = (v or "memory").lower().strip()
        if val not in {"memory", "redis"}:
            raise ValueError("PUBLIC_RESEARCH_JOB_STORE must be 'memory' or 'redis'")
        return val

    @field_validator("PUBLIC_RESEARCH_RATE_LIMIT_BACKEND")
    @classmethod
    def validate_rate_limit_backend(cls, v: str) -> str:
        val = (v or "memory").lower().strip()
        if val not in {"memory", "redis"}:
            raise ValueError("PUBLIC_RESEARCH_RATE_LIMIT_BACKEND must be 'memory' or 'redis'")
        return val

    @field_validator("PUBLIC_RESEARCH_MODE")
    @classmethod
    def validate_processing_mode(cls, v: str) -> str:
        val = (v or "inline").lower().strip()
        if val not in {"inline", "worker"}:
            raise ValueError("PUBLIC_RESEARCH_MODE must be 'inline' or 'worker'")
        return val

    @property
    def is_production(self) -> bool:
        return self.APP_ENV == "production"

    @property
    def is_firebase_configured(self) -> bool:
        return bool(self.FIREBASE_PROJECT_ID or self.FIREBASE_SERVICE_ACCOUNT_PATH)

    @property
    def max_upload_size_bytes(self) -> int:
        return self.MAX_UPLOAD_SIZE_MB * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()

