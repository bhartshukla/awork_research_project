from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class NormalizedPaper(BaseModel):
    """Shared internal academic paper model across all providers."""

    id: str
    title: str
    abstract: Optional[str] = None
    authors: List[str] = Field(default_factory=list)
    publication_year: Optional[int] = None
    doi: Optional[str] = None
    source: str
    journal: Optional[str] = None
    citation_count: Optional[int] = None
    url: Optional[str] = None
    pdf_url: Optional[str] = None
    is_open_access: Optional[bool] = None
    topics: List[str] = Field(default_factory=list)
    # Optional additive fields used by full-text retrieval and Gap Explorer.
    # Defaults keep the existing discovery/library contract backwards compatible.
    external_ids: Dict[str, str] = Field(default_factory=dict)
    full_text_urls: List[str] = Field(default_factory=list)
    references: List[str] = Field(default_factory=list)
    providers: List[str] = Field(default_factory=list)
    metadata: Dict[str, Any] = Field(default_factory=dict)


class ProviderError(BaseModel):
    provider: str
    message: str


class SearchResponse(BaseModel):
    query: str
    total: int
    page: int
    page_size: int
    providers_queried: List[str]
    provider_errors: List[ProviderError] = Field(default_factory=list)
    results: List[NormalizedPaper]
    has_more: bool = False
    # Transparent reporting of ranking/filtering so callers never infer a
    # semantic model was used when only deterministic lexical matching ran.
    ranking_method: str = "deterministic_lexical"
    unrelated_results_filtered: int = 0


class SavedPaperCreate(BaseModel):
    id: Optional[str] = None
    title: str = Field(..., min_length=1, max_length=1000)
    abstract: Optional[str] = None
    authors: List[str] = Field(default_factory=list)
    publication_year: Optional[int] = None
    doi: Optional[str] = None
    source: str = "manual"
    journal: Optional[str] = None
    citation_count: Optional[int] = None
    url: Optional[str] = None
    pdf_url: Optional[str] = None
    is_open_access: Optional[bool] = None
    topics: List[str] = Field(default_factory=list)
    project_ids: List[str] = Field(default_factory=list)
    tags: List[str] = Field(default_factory=list)
    notes: str = ""
    is_read: bool = False
    is_important: bool = False


class SavedPaperUpdate(BaseModel):
    project_ids: Optional[List[str]] = None
    tags: Optional[List[str]] = None
    notes: Optional[str] = None
    is_read: Optional[bool] = None
    is_important: Optional[bool] = None


class SavedPaperResponse(SavedPaperCreate):
    id: str
    userId: str
    createdAt: str
    updatedAt: str

