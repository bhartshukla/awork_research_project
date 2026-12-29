from __future__ import annotations

import asyncio
import uuid

from fastapi import APIRouter, Query, Request

from app.core.config import Settings
from app.core.errors import AppError
from app.providers.registry import ProviderRegistry
from app.schemas.literature import (
    CORPUS_VERSION,
    LiteratureSearchRequest,
    LiteratureSearchResponse,
    PaperDetailResponse,
    ProvidersStatusResponse,
    utc_now_iso,
)
from app.services import orchestrator

router = APIRouter(tags=["literature"])


def _request_id(request: Request) -> str:
    return getattr(request.state, "request_id", None) or request.headers.get(
        "x-request-id"
    ) or uuid.uuid4().hex


def _settings(request: Request) -> Settings:
    return request.app.state.settings


def _registry(request: Request) -> ProviderRegistry:
    return request.app.state.provider_registry


@router.post("/literature/search", response_model=LiteratureSearchResponse)
async def literature_search(
    payload: LiteratureSearchRequest, request: Request
) -> LiteratureSearchResponse:
    """Run a live, bounded multi-provider literature retrieval."""

    cancel_event = asyncio.Event()

    async def watch_disconnect() -> None:
        try:
            while not cancel_event.is_set():
                if await request.is_disconnected():
                    cancel_event.set()
                    return
                await asyncio.sleep(0.25)
        except asyncio.CancelledError:
            return
        except Exception:
            return

    watcher = asyncio.create_task(watch_disconnect())
    try:
        return await orchestrator.run_literature_search(
            request=payload,
            registry=_registry(request),
            settings=_settings(request),
            request_id=_request_id(request),
            cancel_event=cancel_event,
        )
    finally:
        watcher.cancel()
        await asyncio.gather(watcher, return_exceptions=True)


@router.get("/providers/status", response_model=ProvidersStatusResponse)
async def providers_status(request: Request) -> ProvidersStatusResponse:
    """Report registry configuration and recent process-local health."""

    registry = _registry(request)
    return ProvidersStatusResponse(
        request_id=_request_id(request),
        corpus_version=CORPUS_VERSION,
        providers=registry.status_list(),
        generated_at=utc_now_iso(),
    )


@router.get("/papers/doi/{doi:path}", response_model=PaperDetailResponse)
async def paper_by_doi(doi: str, request: Request) -> PaperDetailResponse:
    """Resolve a live paper record by DOI across configured providers."""

    return await orchestrator.resolve_paper_by_doi(
        doi=doi,
        registry=_registry(request),
        settings=_settings(request),
        request_id=_request_id(request),
    )


@router.get("/papers/{paper_id:path}", response_model=PaperDetailResponse)
async def paper_detail(paper_id: str, request: Request) -> PaperDetailResponse:
    """Resolve a live paper record by DOI or provider-prefixed identifier."""

    return await orchestrator.resolve_paper_by_identifier(
        paper_id=paper_id,
        registry=_registry(request),
        settings=_settings(request),
        request_id=_request_id(request),
    )


@router.get("/literature/sessions/{session_id}")
async def literature_session(session_id: str, request: Request) -> None:
    """Server-side sessions are intentionally not stored.

    Research sessions and corpora are persisted in the browser's IndexedDB.
    This endpoint exists only to return an honest, safe response instead of a
    fabricated session payload. The frontend never calls it for normal restore.
    """

    cleaned = session_id.strip()
    raise AppError(
        status_code=404,
        code="server_sessions_not_stored",
        message=(
            "AWORK.RE does not persist research sessions on the server. "
            "Sessions and corpora are stored in this browser's IndexedDB and "
            "restored locally. Refresh/reopen the workspace in the same browser "
            "to restore a saved session."
        ),
    )
