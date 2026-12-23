"""Public, account-free Research Intelligence API.

Visitors can analyse a research topic without authentication. Each analysis
runs as a temporary in-memory job protected by a random session token and
expires automatically. Nothing is written to a user workspace or database.
"""

from __future__ import annotations

import asyncio
import json
import secrets
import time
import uuid
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, status
from fastapi.responses import Response

from app.core.config import Settings, get_settings
from app.core.exceptions import AppException, BadRequestException, NotFoundException
from app.core.logging import get_logger
from app.core.rate_limit import rate_limiter
from app.schemas.public_research import (
    PublicResearchAnalysis,
    PublicResearchJobStart,
    PublicResearchJobStatus,
    PublicResearchRequest,
    ResearchStage,
)
from app.services.gap_explorer.service import GapExplorerService
from app.services.research_intelligence.report import (
    build_json_report,
    build_markdown_report,
)

logger = get_logger(__name__)

router = APIRouter(prefix="/research-intelligence", tags=["Public Research Intelligence"])
_service = GapExplorerService()


def get_public_service() -> GapExplorerService:
    """Dependency provider so tests can inject controlled retrieval/AI doubles."""
    return _service


@dataclass
class _ResearchJob:
    analysis_id: str
    session_token: str
    request: PublicResearchRequest
    expires_mono: float
    status: str = "running"
    stages: List[Dict[str, str]] = field(default_factory=list)
    result: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
    task: Optional[asyncio.Task] = None


_jobs: Dict[str, _ResearchJob] = {}


def reset_public_jobs() -> None:
    """Clear temporary jobs (used by tests and shutdown hooks)."""
    for job in list(_jobs.values()):
        if job.task is not None and not job.task.done():
            job.task.cancel()
    _jobs.clear()


def _purge_expired(now: Optional[float] = None) -> None:
    current = time.monotonic() if now is None else now
    expired = [jid for jid, job in _jobs.items() if job.expires_mono <= current]
    for jid in expired:
        job = _jobs.pop(jid, None)
        if job and job.task is not None and not job.task.done():
            job.task.cancel()


def _client_key(request: Request) -> str:
    host = request.client.host if request.client else "unknown"
    return (host or "unknown").strip()[:120]


def _enforce_rate_limit(
    request: Request, settings: Settings, bucket: str, limit: int
) -> None:
    if not settings.RATE_LIMIT_ENABLED:
        return
    allowed, retry_after = rate_limiter.check(
        f"{bucket}:{_client_key(request)}",
        limit=limit,
        window_seconds=float(settings.RATE_LIMIT_WINDOW_SECONDS),
        max_tracked_keys=settings.RATE_LIMIT_MAX_TRACKED_CLIENTS,
    )
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many requests. Please wait briefly and try again.",
            headers={"Retry-After": str(retry_after)},
        )


def _require_session(analysis_id: str, session_token: Optional[str]) -> _ResearchJob:
    job = _jobs.get(analysis_id)
    token = (session_token or "").strip()
    if job is None or not token or not secrets.compare_digest(job.session_token, token):
        # Same response for unknown id and wrong token to avoid enumeration.
        raise NotFoundException("Analysis session")
    return job


def _stages(job: _ResearchJob) -> List[ResearchStage]:
    return [ResearchStage(key=s["key"], label=s["label"]) for s in job.stages]


async def _execute_job(job: _ResearchJob, service: GapExplorerService) -> None:
    def on_stage(key: str, label: str) -> None:
        job.stages.append({"key": str(key), "label": str(label)})

    try:
        raw_result = await service.run_public_analysis(
            job.request.to_gap_request(), on_stage=on_stage
        )
        validated = PublicResearchAnalysis(**raw_result)
        job.result = validated.model_dump()
        job.status = "completed"
    except BadRequestException as exc:
        job.status = "failed"
        job.error = exc.message
    except asyncio.CancelledError:
        job.status = "failed"
        job.error = "The analysis was cancelled."
        raise
    except Exception as exc:  # noqa: BLE001 - generic safe error for visitors
        logger.warning("Public research analysis failed: %s", type(exc).__name__)
        job.status = "failed"
        job.error = "The research analysis could not be completed. Please try again."


@router.get("/providers")
async def public_provider_health(
    request: Request,
    settings: Settings = Depends(get_settings),
    service: GapExplorerService = Depends(get_public_service),
) -> Dict[str, Any]:
    _enforce_rate_limit(
        request, settings, "providers", settings.RATE_LIMIT_PROVIDERS_PER_WINDOW
    )
    if not settings.PUBLIC_RESEARCH_ENABLED:
        raise AppException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "PUBLIC_RESEARCH_DISABLED",
            "Public research intelligence is currently disabled.",
        )
    # Live probing is intentionally not exposed to anonymous visitors.
    return await service.provider_health(probe=False)


@router.post(
    "/analyses",
    response_model=PublicResearchJobStart,
    status_code=status.HTTP_202_ACCEPTED,
)
async def start_public_analysis(
    payload: PublicResearchRequest,
    request: Request,
    settings: Settings = Depends(get_settings),
    service: GapExplorerService = Depends(get_public_service),
) -> PublicResearchJobStart:
    if not settings.PUBLIC_RESEARCH_ENABLED:
        raise AppException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "PUBLIC_RESEARCH_DISABLED",
            "Public research intelligence is currently disabled.",
        )
    _enforce_rate_limit(
        request, settings, "analyze", settings.RATE_LIMIT_ANALYZE_PER_WINDOW
    )
    if payload.use_ai and not settings.PUBLIC_RESEARCH_ALLOW_AI:
        raise BadRequestException(
            "Optional local AI synthesis is not enabled for public analyses."
        )

    gap_request = payload.to_gap_request()
    service._resolve_providers(gap_request)  # validate provider ids before queueing

    _purge_expired()
    active = sum(1 for job in _jobs.values() if job.status == "running")
    if active >= max(1, settings.PUBLIC_RESEARCH_MAX_ACTIVE_JOBS):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many analyses are running right now. Please retry shortly.",
            headers={"Retry-After": "5"},
        )
    if len(_jobs) >= max(1, settings.PUBLIC_RESEARCH_MAX_RETAINED_JOBS):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The research service is busy. Please retry shortly.",
            headers={"Retry-After": "5"},
        )

    now = time.monotonic()
    job = _ResearchJob(
        analysis_id=str(uuid.uuid4()),
        session_token=secrets.token_urlsafe(32),
        request=payload,
        expires_mono=now + max(30, settings.PUBLIC_RESEARCH_JOB_TTL_SECONDS),
    )
    _jobs[job.analysis_id] = job
    job.task = asyncio.create_task(_execute_job(job, service))
    return PublicResearchJobStart(
        analysis_id=job.analysis_id,
        session_token=job.session_token,
        status="running",
    )


@router.get("/analyses/{analysis_id}", response_model=PublicResearchJobStatus)
async def get_public_analysis(
    analysis_id: str,
    request: Request,
    x_research_session: Optional[str] = Header(default=None, alias="X-Research-Session"),
    settings: Settings = Depends(get_settings),
) -> PublicResearchJobStatus:
    _enforce_rate_limit(
        request, settings, "status", settings.RATE_LIMIT_STATUS_PER_WINDOW
    )
    _purge_expired()
    job = _require_session(analysis_id, x_research_session)
    remaining = max(0, int(job.expires_mono - time.monotonic()))
    return PublicResearchJobStatus(
        analysis_id=job.analysis_id,
        status=job.status,
        stages=_stages(job),
        result=job.result if job.status == "completed" else None,
        error=job.error if job.status == "failed" else None,
        expires_in_seconds=remaining,
    )


@router.get("/analyses/{analysis_id}/export")
async def export_public_analysis(
    analysis_id: str,
    request: Request,
    format: str = Query(default="markdown", pattern="^(markdown|json)$"),
    x_research_session: Optional[str] = Header(default=None, alias="X-Research-Session"),
    settings: Settings = Depends(get_settings),
) -> Response:
    _enforce_rate_limit(
        request, settings, "export", settings.RATE_LIMIT_EXPORT_PER_WINDOW
    )
    _purge_expired()
    job = _require_session(analysis_id, x_research_session)
    if job.status != "completed" or not job.result:
        raise BadRequestException("The analysis is not ready for export.")
    short_id = analysis_id[:8]
    if format == "json":
        report = build_json_report(job.result)
        payload = json.dumps(report, indent=2, ensure_ascii=False)
        return Response(
            content=payload,
            media_type="application/json; charset=utf-8",
            headers={
                "Content-Disposition": f'attachment; filename="awork-research-report-{short_id}.json"'
            },
        )
    markdown = build_markdown_report(job.result)
    return Response(
        content=markdown,
        media_type="text/markdown; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="awork-research-report-{short_id}.md"'
        },
    )
