from typing import Optional
from fastapi import APIRouter, Depends, Query
from app.core.exceptions import NotFoundException
from app.core.security import AuthenticatedUser, get_current_user
from app.integrations.academic.base import SearchFilters
from app.schemas.paper import NormalizedPaper, SearchResponse
from app.services.research.service import ResearchSearchService

router = APIRouter(prefix="/research", tags=["Academic Discovery"])
_service = ResearchSearchService()


@router.get("/providers")
async def list_providers(_: AuthenticatedUser = Depends(get_current_user)) -> dict:
    return {"providers": _service.list_providers()}


@router.get("/search", response_model=SearchResponse)
async def search_papers(
    q: str = Query(..., min_length=2, max_length=300),
    providers: Optional[str] = Query(default=None, description="Comma-separated provider IDs"),
    year_from: Optional[int] = Query(default=None, ge=1800, le=2100),
    year_to: Optional[int] = Query(default=None, ge=1800, le=2100),
    author: Optional[str] = Query(default=None, max_length=150),
    topic: Optional[str] = Query(default=None, max_length=150),
    open_access: bool = Query(default=False),
    sort: str = Query(default="relevance", pattern="^(relevance|year_desc|citations_desc)$"),
    page: int = Query(default=1, ge=1, le=50),
    page_size: int = Query(default=10, ge=1, le=25),
    _: AuthenticatedUser = Depends(get_current_user),
) -> SearchResponse:
    provider_list = [p.strip() for p in providers.split(",") if p.strip()] if providers else None
    filters = SearchFilters(
        year_from=year_from,
        year_to=year_to,
        author=author,
        topic=topic,
        open_access_only=open_access,
        sort=sort,
        page=page,
        page_size=page_size,
    )
    return await _service.search(
        q,
        provider_list,
        filters,
        filter_unrelated=sort == "relevance",
    )


@router.get("/papers/{paper_id:path}", response_model=NormalizedPaper)
async def get_paper_details(
    paper_id: str,
    _: AuthenticatedUser = Depends(get_current_user),
) -> NormalizedPaper:
    paper = await _service.get_paper(paper_id)
    if not paper:
        raise NotFoundException("Academic paper")
    return paper

