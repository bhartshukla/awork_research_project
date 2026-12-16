from typing import List, Optional, Literal
from datetime import datetime, timezone
from pydantic import BaseModel, Field


class ResearchSource(BaseModel):
    """A verified, traceable research source."""

    id: str
    title: str
    authors: List[str] = Field(default_factory=list)
    publication_date: Optional[str] = None
    doi: Optional[str] = None
    original_url: Optional[str] = None
    source_type: Literal[
        "academic_paper", "government", "university", "dataset", "report", "web", "other"
    ] = "academic_paper"
    retrieved_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    verification_status: Literal["verified", "partial", "unverified"] = "unverified"
    license: Optional[str] = None
    metadata: dict = Field(default_factory=dict)


class ResearchEvidence(BaseModel):
    """A piece of evidence extracted from a source."""

    id: str
    source_id: str
    excerpt: str
    page_number: Optional[str] = None
    section: Optional[str] = None
    relevance: float = Field(default=0.5, ge=0.0, le=1.0)
    supported_claim_ids: List[str] = Field(default_factory=list)


class ResearchClaim(BaseModel):
    """A factual claim supported by evidence."""

    id: str
    claim_text: str
    evidence_ids: List[str] = Field(default_factory=list)
    confidence: float = Field(default=0.5, ge=0.0, le=1.0)
    claim_type: Literal["fact", "suggestion", "hypothesis", "interpretation"] = "suggestion"


class SourceCard(BaseModel):
    """A displayable source card for the frontend."""

    source: ResearchSource
    evidence: List[ResearchEvidence] = Field(default_factory=list)
    claims: List[ResearchClaim] = Field(default_factory=list)


class EvidenceAnswer(BaseModel):
    """An evidence-backed answer to a research query."""

    answer: str
    sources: List[SourceCard] = Field(default_factory=list)
    claims: List[ResearchClaim] = Field(default_factory=list)
    insufficient_evidence: bool = False
    insufficient_message: Optional[str] = None
    conflicting_sources: List[str] = Field(default_factory=list)
