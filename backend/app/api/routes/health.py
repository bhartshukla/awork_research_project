from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Request

from app.core.config import Settings
from app.schemas.health import HealthResponse, ServiceInfoResponse

router = APIRouter(tags=["system"])


def _settings_for(request: Request) -> Settings:
    return request.app.state.settings


@router.get("/health", response_model=HealthResponse)
async def health(request: Request) -> HealthResponse:
    """Liveness endpoint for deployment and provider health checks."""

    settings = _settings_for(request)
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.version,
        environment=settings.environment,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


@router.get("", response_model=ServiceInfoResponse, include_in_schema=False)
async def service_info(request: Request) -> ServiceInfoResponse:
    settings = _settings_for(request)
    return ServiceInfoResponse(
        name=settings.app_name,
        version=settings.version,
        documentation="/docs" if settings.docs_enabled else None,
    )
