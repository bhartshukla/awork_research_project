from fastapi import APIRouter, Depends
from app.core.exceptions import NotFoundException
from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.citation import (
    CitationGenerateRequest,
    CitationLookupRequest,
    CitationResponse,
)
from app.schemas.paper import NormalizedPaper
from app.services.citations.service import CitationService

router = APIRouter(prefix="/citations", tags=["Citations"])
_service = CitationService()


@router.post("/generate", response_model=CitationResponse)
async def generate_citations(
    payload: CitationGenerateRequest,
    _: AuthenticatedUser = Depends(get_current_user),
) -> CitationResponse:
    return _service.generate(payload.paper, payload.styles)


@router.post("/lookup", response_model=NormalizedPaper)
async def lookup_doi(
    payload: CitationLookupRequest,
    _: AuthenticatedUser = Depends(get_current_user),
) -> NormalizedPaper:
    paper = await _service.lookup_by_doi(payload.doi)
    if not paper:
        raise NotFoundException("DOI metadata")
    return paper

