from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel, Field

from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.source import (
    EvidenceAnswer,
    ResearchClaim,
    ResearchEvidence,
    ResearchSource,
    SourceCard,
)
from app.services.evidence.service import EvidencePipelineService

router = APIRouter(tags=["Evidence & Source Retrieval"])
_evidence_pipeline = EvidencePipelineService()


class EvidenceSearchRequest(BaseModel):
    query: str = Field(..., min_length=3, max_length=500)
    provider_ids: Optional[List[str]] = None
    max_sources: int = Field(default=8, ge=1, le=25)
    task_type: str = Field(default="general")


class EvidenceChatRequest(BaseModel):
    query: str = Field(..., min_length=3, max_length=2000)
    provider_ids: Optional[List[str]] = None
    max_sources: int = Field(default=8, ge=1, le=25)
    user_context: Optional[str] = Field(default=None, max_length=8000)
    task_type: str = Field(default="general")


class SourceLookupResponse(BaseModel):
    source: Optional[ResearchSource] = None


@router.get("/sources/providers", response_model=List[Dict[str, str]])
async def list_source_providers(
    _: AuthenticatedUser = Depends(get_current_user),
) -> List[Dict[str, str]]:
    """List available source retrieval providers."""
    return _evidence_pipeline.source_service.list_providers()


@router.post("/sources/search", response_model=List[ResearchSource])
async def search_sources(
    payload: EvidenceSearchRequest,
    _: AuthenticatedUser = Depends(get_current_user),
) -> List[ResearchSource]:
    """Search academic sources without generating an answer."""
    return await _evidence_pipeline.source_service.search_sources(
        query=payload.query,
        provider_ids=payload.provider_ids,
    )


@router.get("/sources/{source_id:path}", response_model=SourceLookupResponse)
async def get_source(
    source_id: str,
    _: AuthenticatedUser = Depends(get_current_user),
) -> SourceLookupResponse:
    """Fetch a single source by provider ID or DOI."""
    source = await _evidence_pipeline.source_service.get_source(source_id)
    return SourceLookupResponse(source=source)


@router.post("/evidence/answer", response_model=EvidenceAnswer)
async def evidence_answer(
    payload: EvidenceChatRequest,
    _: AuthenticatedUser = Depends(get_current_user),
) -> EvidenceAnswer:
    """
    Generate an evidence-backed answer to a research query.
    Implements the mandatory source-first pipeline.
    """
    return await _evidence_pipeline.process(
        query=payload.query,
        provider_ids=payload.provider_ids,
        max_sources=payload.max_sources,
        user_context=payload.user_context,
        task_type=payload.task_type,
    )
