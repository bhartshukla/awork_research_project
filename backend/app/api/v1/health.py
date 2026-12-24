from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from app.core.config import Settings, get_settings
from app.core.rate_limit import get_rate_limiter
from app.integrations.firebase.client import init_firebase
from app.schemas.common import (
    HealthResponse,
    ReadinessResponse,
    ServiceStatus,
    ServicesHealthResponse,
)
from app.services.ai.service import AIService
from app.services.public_research.jobs import get_job_store

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
async def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Liveness probe: process is up and serving HTTP."""
    return HealthResponse(
        status="ok",
        app_name=settings.APP_NAME,
        environment=settings.APP_ENV,
    )


@router.get("/health/live", response_model=HealthResponse)
async def liveness_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    return HealthResponse(
        status="ok",
        app_name=settings.APP_NAME,
        environment=settings.APP_ENV,
    )


@router.get("/health/ready", response_model=ReadinessResponse)
async def readiness_check() -> JSONResponse:
    """Readiness probe: shared job state and rate limiter must be usable.

    Returns only coarse component states (never hostnames, URLs or secrets).
    """
    checks: dict[str, str] = {}
    try:
        store_ok, _ = await get_job_store().health()
    except Exception:
        store_ok = False
    checks["job_store"] = "ok" if store_ok else "unavailable"
    try:
        limiter_ok, _ = await get_rate_limiter().health()
    except Exception:
        limiter_ok = False
    checks["rate_limiter"] = "ok" if limiter_ok else "unavailable"
    ready = store_ok and limiter_ok
    body = ReadinessResponse(status="ready" if ready else "not_ready", checks=checks)
    return JSONResponse(
        status_code=200 if ready else 503,
        content=body.model_dump(),
        headers={"Cache-Control": "no-store"},
    )


@router.get("/health/services", response_model=ServicesHealthResponse)
async def services_health(settings: Settings = Depends(get_settings)) -> ServicesHealthResponse:
    firebase_ok = init_firebase()
    ai_status = await AIService().status()

    services = [
        ServiceStatus(
            name="firebase_admin",
            configured=settings.is_firebase_configured,
            available=firebase_ok,
            details="Connected to Firestore" if firebase_ok else "Using local development fallback store",
        ),
        ServiceStatus(
            name="ollama_ai",
            configured=True,
            available=bool(ai_status["available"]),
            details=str(ai_status["details"]),
        ),
        ServiceStatus(
            name="openalex",
            configured=True,
            available=True,
            details="API key configured" if settings.OPENALEX_API_KEY else "Using public endpoint",
        ),
        ServiceStatus(
            name="semantic_scholar",
            configured=True,
            available=True,
            details="API key configured" if settings.SEMANTIC_SCHOLAR_API_KEY else "Using public endpoint",
        ),
        ServiceStatus(
            name="crossref",
            configured=True,
            available=True,
            details="Public REST API",
        ),
        ServiceStatus(
            name="arxiv",
            configured=True,
            available=True,
            details="Public Atom API",
        ),
        ServiceStatus(
            name="europe_pmc",
            configured=True,
            available=True,
            details="Public Europe PMC REST API (metadata, abstracts and OA JATS XML)",
        ),
        ServiceStatus(
            name="pubmed",
            configured=True,
            available=True,
            details="NCBI E-utilities with optional NCBI_API_KEY"
            if settings.NCBI_API_KEY
            else "NCBI E-utilities public endpoint (optional NCBI_API_KEY not configured)",
        ),
        ServiceStatus(
            name="core",
            configured=bool(settings.CORE_API_KEY),
            available=bool(settings.CORE_API_KEY),
            details="CORE API key configured"
            if settings.CORE_API_KEY
            else "Optional CORE_API_KEY not configured (provider reported as not_configured)",
        ),
        ServiceStatus(
            name="doaj",
            configured=True,
            available=True,
            details="Public DOAJ API v4 (no API key required)",
        ),
        ServiceStatus(
            name="unpaywall",
            configured=bool(settings.UNPAYWALL_EMAIL),
            available=bool(settings.UNPAYWALL_EMAIL),
            details="Optional UNPAYWALL_EMAIL configured for open-access lookup"
            if settings.UNPAYWALL_EMAIL
            else "Optional UNPAYWALL_EMAIL not configured (OA full-text lookup skipped)",
        ),
    ]
    return ServicesHealthResponse(status="ok", services=services)

