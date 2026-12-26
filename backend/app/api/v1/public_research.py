"""Public, account-free Research Intelligence API.

Visitors can analyse a research topic without authentication. Each analysis
runs as a temporary job protected by a random session token and expires
automatically. Job state, capacity limits, rate limits and optional worker
queue/lease state live behind shared-state abstractions so correctness does not
depend on a single process-local dictionary.
"""

from __future__ import annotations

import asyncio
import json
import secrets
import time
import uuid
from typing import Any, Dict, Optional, Set

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, status
from fastapi.responses import Response

from app.core.config import Settings, get_settings
from app.core.exceptions import AppException, BadRequestException, NotFoundException
from app.core.logging import get_logger
from app.core.rate_limit import (
    extract_client_ip,
    get_rate_limiter,
    rate_limiter,
    reset_rate_limiter_to_memory,
)
from app.schemas.public_research import (
    PublicResearchAnalysis,
    PublicResearchAssistanceRequest,
    PublicResearchAssistanceResponse,
    PublicResearchAssistanceStatus,
    PublicResearchJobStart,
    PublicResearchJobStatus,
    PublicResearchRequest,
    ResearchStage,
)
from app.services.ai.service import AIService
from app.services.gap_explorer.service import GapExplorerService
from app.services.public_research.assistance import build_assistance_request
from app.services.public_research.jobs import (
    ResearchJobRecord,
    configure_job_store,
    get_job_store,
    hash_session_token,
    reset_job_store,
    verify_session_token,
)
from app.services.public_research.runner import execute_research_job
from app.services.research_intelligence.report import (
    build_json_report,
    build_markdown_report,
)

logger = get_logger(__name__)

router = APIRouter(prefix="/research-intelligence", tags=["Public Research Intelligence"])
_service = GapExplorerService()
_assistance_ai = AIService()


def get_public_service() -> GapExplorerService:
    """Dependency provider so tests can inject controlled retrieval/AI doubles."""
    return _service


def get_public_assistance_service() -> AIService:
    """Optional contextual AI assistance using the existing local Ollama service."""
    return _assistance_ai


# Tracks only in-process background asyncio tasks, never job correctness state.
_inline_tasks: Dict[str, asyncio.Task[Any]] = {}


def reset_public_jobs() -> None:
    """Cancel in-process tasks and replace the active store with fresh memory."""
    for task in list(_inline_tasks.values()):
        if not task.done():
            task.cancel()
    _inline_tasks.clear()
    reset_job_store()
    reset_rate_limiter_to_memory()


def configure_public_state(settings: Settings) -> None:
    """Configure shared-state backends. Called at startup (and by tests)."""
    configure_job_store(settings)
    from app.core.rate_limit import configure_rate_limiter

    configure_rate_limiter(settings)


async def shutdown_public_state() -> None:
    for task in list(_inline_tasks.values()):
        if not task.done():
            task.cancel()
    if _inline_tasks:
        await asyncio.gather(*_inline_tasks.values(), return_exceptions=True)
    _inline_tasks.clear()
    try:
        await get_job_store().close()
    except Exception:
        pass
    try:
        await get_rate_limiter().close()
    except Exception:
        pass


async def _enforce_rate_limit(
    request: Request, settings: Settings, bucket: str, limit: int
) -> None:
    if not settings.RATE_LIMIT_ENABLED:
        return
    client = extract_client_ip(request, settings)
    try:
        allowed, retry_after = await get_rate_limiter().acheck(
            f"{bucket}:{client}",
            limit=limit,
            window_seconds=float(settings.RATE_LIMIT_WINDOW_SECONDS),
            max_tracked_keys=settings.RATE_LIMIT_MAX_TRACKED_CLIENTS,
        )
    except Exception:
        # Fail closed with a safe retryable response when the shared limiter
        # backend is unreachable (never expose backend details).
        raise AppException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "RATE_LIMIT_UNAVAILABLE",
            "The research service is temporarily unavailable. Please retry shortly.",
        )
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many requests. Please wait briefly and try again.",
            headers={"Retry-After": str(retry_after)},
        )


async def _require_session(
    analysis_id: str, session_token: Optional[str]
) -> ResearchJobRecord:
    try:
        job = await get_job_store().get(analysis_id)
    except Exception:
        raise AppException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "JOB_STATE_UNAVAILABLE",
            "The research service is temporarily unavailable. Please retry shortly.",
        )
    if job is None or not verify_session_token(job, session_token):
        # Identical response for unknown id and wrong token avoids enumeration.
        raise NotFoundException("Analysis session")
    return job


def _stages(job: ResearchJobRecord) -> list[ResearchStage]:
    return [ResearchStage(key=s["key"], label=s["label"]) for s in job.stages]


async def _run_inline_job(
    job: ResearchJobRecord, service: GapExplorerService, store: Any
) -> None:
    try:
        await execute_research_job(store, job, service)
    finally:
        _inline_tasks.pop(job.analysis_id, None)


@router.get("/providers")
async def public_provider_health(
    request: Request,
    settings: Settings = Depends(get_settings),
    service: GapExplorerService = Depends(get_public_service),
) -> Dict[str, Any]:
    await _enforce_rate_limit(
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
    await _enforce_rate_limit(
        request, settings, "analyze", settings.RATE_LIMIT_ANALYZE_PER_WINDOW
    )
    if payload.use_ai and not settings.PUBLIC_RESEARCH_ALLOW_AI:
        raise BadRequestException(
            "Optional local AI synthesis is not enabled for public analyses."
        )

    gap_request = payload.to_gap_request()
    service._resolve_providers(gap_request)  # validate provider ids before queueing

    store = get_job_store()
    try:
        await store.purge_expired()
    except Exception:
        raise AppException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "JOB_STATE_UNAVAILABLE",
            "The research service is temporarily unavailable. Please retry shortly.",
        )

    worker_mode = settings.PUBLIC_RESEARCH_MODE == "worker"
    now = time.time()
    session_token = secrets.token_urlsafe(32)
    job = ResearchJobRecord(
        analysis_id=str(uuid.uuid4()),
        session_token_hash=hash_session_token(session_token),
        request=payload.model_dump(mode="json"),
        expires_at=now + max(30, settings.PUBLIC_RESEARCH_JOB_TTL_SECONDS),
        status="queued" if worker_mode else "running",
        created_at=now,
        updated_at=now,
        attempts=0,
    )
    outcome = await store.create(
        job,
        max_active=settings.PUBLIC_RESEARCH_MAX_ACTIVE_JOBS,
        max_retained=settings.PUBLIC_RESEARCH_MAX_RETAINED_JOBS,
    )
    if outcome == "active_limit":
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many analyses are running right now. Please retry shortly.",
            headers={"Retry-After": "5"},
        )
    if outcome == "retained_limit":
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The research service is busy. Please retry shortly.",
            headers={"Retry-After": "5"},
        )
    if outcome != "ok":
        raise AppException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "JOB_STATE_UNAVAILABLE",
            "The research service is temporarily unavailable. Please retry shortly.",
        )

    if worker_mode:
        try:
            await store.enqueue(job.analysis_id)
        except Exception:
            await store.delete(job.analysis_id)
            raise AppException(
                status.HTTP_503_SERVICE_UNAVAILABLE,
                "JOB_STATE_UNAVAILABLE",
                "The research service is temporarily unavailable. Please retry shortly.",
            )
    else:
        task = asyncio.create_task(_run_inline_job(job, service, store))
        _inline_tasks[job.analysis_id] = task

    return PublicResearchJobStart(
        analysis_id=job.analysis_id,
        session_token=session_token,
        status=job.status,
    )


@router.get("/assistance/status", response_model=PublicResearchAssistanceStatus)
async def public_assistance_status(
    settings: Settings = Depends(get_settings),
) -> PublicResearchAssistanceStatus:
    enabled = bool(
        settings.PUBLIC_RESEARCH_ENABLED and settings.PUBLIC_RESEARCH_ALLOW_AI
    )
    return PublicResearchAssistanceStatus(
        enabled=enabled,
        model=settings.OLLAMA_MODEL if enabled else "",
    )


@router.post(
    "/analyses/{analysis_id}/assistance",
    response_model=PublicResearchAssistanceResponse,
)
async def public_analysis_assistance(
    analysis_id: str,
    payload: PublicResearchAssistanceRequest,
    request: Request,
    x_research_session: Optional[str] = Header(default=None, alias="X-Research-Session"),
    settings: Settings = Depends(get_settings),
    ai_service: AIService = Depends(get_public_assistance_service),
) -> PublicResearchAssistanceResponse:
    if not settings.PUBLIC_RESEARCH_ENABLED:
        raise AppException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "PUBLIC_RESEARCH_DISABLED",
            "Public research intelligence is currently disabled.",
        )
    if not settings.PUBLIC_RESEARCH_ALLOW_AI:
        raise AppException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "AI_ASSISTANCE_DISABLED",
            "Optional AI assistance is not enabled for public analyses.",
        )
    await _enforce_rate_limit(
        request, settings, "assistance", settings.RATE_LIMIT_ASSISTANCE_PER_WINDOW
    )
    job = await _require_session(analysis_id, x_research_session)
    if job.status != "completed" or not job.result:
        raise BadRequestException("Optional AI assistance requires a completed analysis.")
    try:
        chat_request, _ = build_assistance_request(
            payload.action,
            payload.target_id,
            payload.instruction,
            job.result,
        )
    except BadRequestException:
        raise
    except Exception:
        raise BadRequestException("Assistance context could not be prepared for this analysis.")
    try:
        response = await ai_service.chat(chat_request)
    except Exception:
        logger.warning("Public AI assistance failed for analysis %s", analysis_id[:8])
        raise AppException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "AI_ASSISTANCE_UNAVAILABLE",
            "Optional AI assistance is temporarily unavailable.",
        )
    return PublicResearchAssistanceResponse(
        action=payload.action,
        target_id=payload.target_id,
        **response.model_dump(),
    )


@router.get("/analyses/{analysis_id}", response_model=PublicResearchJobStatus)
async def get_public_analysis(
    analysis_id: str,
    request: Request,
    x_research_session: Optional[str] = Header(default=None, alias="X-Research-Session"),
    settings: Settings = Depends(get_settings),
) -> PublicResearchJobStatus:
    await _enforce_rate_limit(
        request, settings, "status", settings.RATE_LIMIT_STATUS_PER_WINDOW
    )
    job = await _require_session(analysis_id, x_research_session)
    remaining = max(0, int(job.expires_at - time.time()))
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
    await _enforce_rate_limit(
        request, settings, "export", settings.RATE_LIMIT_EXPORT_PER_WINDOW
    )
    job = await _require_session(analysis_id, x_research_session)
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
                "Content-Disposition": f'attachment; filename="awork-research-report-{short_id}.json"',
                "Cache-Control": "no-store",
            },
        )
    markdown = build_markdown_report(job.result)
    return Response(
        content=markdown,
        media_type="text/markdown; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="awork-research-report-{short_id}.md"',
            "Cache-Control": "no-store",
        },
    )
