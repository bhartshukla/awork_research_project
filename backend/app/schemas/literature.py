from __future__ import annotations

from datetime import datetime, timezone
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator
from pydantic.alias_generators import to_camel


ProviderId = Literal[
    "openalex",
    "crossref",
    "semantic_scholar",
    "arxiv",
    "pubmed",
    "europe_pmc",
    "unpaywall",
]

SearchProviderId = Literal[
    "openalex",
    "crossref",
    "semantic_scholar",
    "arxiv",
    "pubmed",
    "europe_pmc",
]

ProviderRunStatus = Literal[
    "ok",
    "partial",
    "error",
    "timeout",
    "rate_limited",
    "cancelled",
    "skipped",
    "not_configured",
]

ProviderHealth = Literal["healthy", "degraded", "rate_limited", "unknown"]

OpenAccessStatus = Literal["open_access", "closed", "unknown"]

RelevanceCategory = Literal[
    "highly_relevant",
    "relevant",
    "partially_relevant",
    "weakly_relevant",
]

AccessLevel = Literal["metadata", "abstract"]

CORPUS_VERSION = "2.0"
SearchText = Annotated[str, StringConstraints(strip_whitespace=False)]


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class CamelModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        str_strip_whitespace=True,
    )


class ResearchInput(CamelModel):
    topic: SearchText = Field(min_length=1, max_length=400)
    domain: str = Field(default="", max_length=160)
    objective: str = Field(default="", max_length=500)
    keywords: str = Field(default="", max_length=240)
    context: str = Field(default="", max_length=800)


class LiteratureSearchRequest(CamelModel):
    topic: SearchText = Field(min_length=1, max_length=400)
    domain: str | None = Field(default=None, max_length=160)
    objective: str | None = Field(default=None, max_length=500)
    keywords: str | None = Field(default=None, max_length=240)
    context: str | None = Field(default=None, max_length=800)
    providers: list[ProviderId] | None = Field(default=None, max_length=7)
    per_provider_limit: int | None = Field(default=None, ge=1, le=20)
    evidence_focus: Literal["gaps"] | None = None
    evidence_terms: str | None = Field(default=None, max_length=120)
    session_id: str | None = Field(default=None, max_length=120)

    @field_validator("topic")
    @classmethod
    def validate_topic(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Research topic must not be empty.")
        return value

    def normalized_input(self) -> ResearchInput:
        return ResearchInput(
            topic=self.topic,
            domain=(self.domain or "").strip(),
            objective=(self.objective or "").strip(),
            keywords=(self.keywords or "").strip(),
            context=(self.context or "").strip(),
        )


class GeneratedQuery(CamelModel):
    id: str
    text: SearchText
    source: str
    reason: str


class ConceptTerm(CamelModel):
    term: str
    weight: int = Field(ge=1, le=5)
    source: str


class ResearchFacet(CamelModel):
    role: Literal[
        "subject", "population", "setting", "method", "period", "objective", "discipline", "data",
        "context", "exposure", "outcome", "comparator", "exclusion",
    ]
    text: str
    origin: Literal["topic", "user_context", "inferred"]


class QueryPlan(CamelModel):
    original_topic: SearchText
    normalized_input: ResearchInput
    keywords: list[str] = Field(default_factory=list)
    concepts: list[ConceptTerm] = Field(default_factory=list)
    synonyms: dict[str, list[str]] = Field(default_factory=dict)
    queries: list[GeneratedQuery] = Field(default_factory=list)
    facets: list[ResearchFacet] = Field(default_factory=list)
    interpretation_notes: list[str] = Field(default_factory=list)
    generated_at: str = Field(default_factory=utc_now_iso)


class Author(CamelModel):
    name: str
    orcid: str | None = None
    affiliations: list[str] = Field(default_factory=list)


class OpenAccessClaim(CamelModel):
    provider: ProviderId
    status: OpenAccessStatus
    evidence: str
    url: str | None = None
    license: str | None = None


class AccessInfo(CamelModel):
    record_exists: bool = True
    abstract_available: bool = False
    landing_page_url: str | None = None
    pdf_url: str | None = None
    verified_open_access: bool | None = None
    open_access_status: OpenAccessStatus = "unknown"
    open_access_claims: list[OpenAccessClaim] = Field(default_factory=list)
    license: str | None = None
    full_text_retrieved: bool = False
    full_text_note: str = (
        "Full text was not retrieved in this phase. Metadata and, where present, "
        "an abstract were read only; open-access status is reported only when a "
        "provider explicitly asserts it."
    )
    access_level: AccessLevel = "metadata"


class PublicationLink(CamelModel):
    doi: str
    relation: Literal["is_preprint_of", "has_preprint"]


class ProviderRecord(CamelModel):
    provider: ProviderId
    provider_id: str | None = None
    record_url: str | None = None
    title: str | None = None
    authors: list[str] = Field(default_factory=list)
    year: int | None = None
    publication_date: str | None = None
    venue: str | None = None
    publisher: str | None = None
    publication_type: str | None = None
    doi: str | None = None
    pmid: str | None = None
    pmcid: str | None = None
    arxiv_id: str | None = None
    openalex_id: str | None = None
    semantic_scholar_id: str | None = None
    abstract: str | None = None
    abstract_available: bool = False
    keywords: list[str] = Field(default_factory=list)
    concepts: list[str] = Field(default_factory=list)
    is_preprint: bool = False
    landing_page_url: str | None = None
    pdf_url: str | None = None
    open_access: bool | None = None
    open_access_status: OpenAccessStatus = "unknown"
    open_access_evidence: str | None = None
    license: str | None = None
    cited_by_count: int | None = None
    reference_count: int | None = None
    volume: str | None = None
    issue: str | None = None
    pages: str | None = None
    author_details: list[Author] = Field(default_factory=list)
    retrieved_at: str = Field(default_factory=utc_now_iso)
    query: str | None = None
    publication_links: list[PublicationLink] = Field(default_factory=list)


class MetadataConflictValue(CamelModel):
    provider: str
    value: str


class MetadataConflict(CamelModel):
    field: str
    values: list[MetadataConflictValue]


class PaperMetrics(CamelModel):
    cited_by_count: int | None = None
    reference_count: int | None = None
    note: str = "Metrics are provider-reported metadata and are not used for relevance ranking."


class DedupInfo(CamelModel):
    merged: bool = False
    methods: list[str] = Field(default_factory=list)
    confidence: Literal["high", "medium"] | None = None
    merged_provider_count: int = 1
    merged_record_count: int = 1
    identifiers_matched: list[str] = Field(default_factory=list)


class RetrievalQueryHit(CamelModel):
    provider: ProviderId
    query: str


class RelevanceBreakdown(CamelModel):
    title_coverage: float = 0.0
    abstract_coverage: float = 0.0
    keyword_coverage: float = 0.0
    concept_coverage: float = 0.0
    venue_coverage: float = 0.0


class RelevanceAssessment(CamelModel):
    score: float = Field(ge=0, le=100)
    category: RelevanceCategory
    label: str
    topic_match: bool | None = None
    missing_topic_terms: list[str] = Field(default_factory=list)
    evidence_level: Literal["identifier", "direct_text", "context_only", "insufficient"] | None = None
    matched_concepts: list[str] = Field(default_factory=list)
    matched_keywords: list[str] = Field(default_factory=list)
    matched_fields: list[str] = Field(default_factory=list)
    matched_terms: list[str] = Field(default_factory=list)
    retrieval_queries: list[str] = Field(default_factory=list)
    breakdown: RelevanceBreakdown = Field(default_factory=RelevanceBreakdown)
    explanation: str
    note: str = "Citations and publication recency are not used in relevance scoring."


class ProcessingInfo(CamelModel):
    normalized_at: str = Field(default_factory=utc_now_iso)
    deduplicated_at: str = Field(default_factory=utc_now_iso)
    ranked_at: str = Field(default_factory=utc_now_iso)
    corpus_version: str = CORPUS_VERSION


class RelationshipSource(CamelModel):
    provider: ProviderId
    provider_id: str | None = None
    source_url: str
    signal: str


class PaperRelationship(CamelModel):
    kind: Literal["publication_version", "possible_publication_version", "possible_shared_study"]
    confidence: Literal["provider_asserted", "candidate"]
    related_paper_id: str | None = None
    related_doi: str | None = None
    sources: list[RelationshipSource]


class Paper(CamelModel):
    id: str
    title: str
    authors: list[Author] = Field(default_factory=list)
    year: int | None = None
    publication_date: str | None = None
    venue: str | None = None
    publisher: str | None = None
    publication_type: str | None = None
    volume: str | None = None
    issue: str | None = None
    pages: str | None = None
    doi: str | None = None
    pmid: str | None = None
    pmcid: str | None = None
    arxiv_id: str | None = None
    openalex_id: str | None = None
    semantic_scholar_id: str | None = None
    abstract: str | None = None
    keywords: list[str] = Field(default_factory=list)
    concepts: list[str] = Field(default_factory=list)
    is_preprint: bool = False
    providers: list[ProviderId] = Field(default_factory=list)
    provider_records: list[ProviderRecord] = Field(default_factory=list)
    metadata_conflicts: list[MetadataConflict] = Field(default_factory=list)
    access: AccessInfo
    metrics: PaperMetrics = Field(default_factory=PaperMetrics)
    relevance: RelevanceAssessment
    retrieval_queries: list[RetrievalQueryHit] = Field(default_factory=list)
    dedup: DedupInfo = Field(default_factory=DedupInfo)
    processing: ProcessingInfo = Field(default_factory=ProcessingInfo)
    relationships: list[PaperRelationship] = Field(default_factory=list)


class ProviderStatus(CamelModel):
    provider: ProviderId
    label: str
    role: Literal["search", "doi_enrichment"]
    status: ProviderRunStatus
    message: str
    request_count: int = 0
    result_count: int = 0
    attempts: int = 0
    queries_executed: list[SearchText] = Field(default_factory=list)
    rate_limited: bool = False
    retry_after_seconds: float | None = None
    error_code: str | None = None
    started_at: str | None = None
    finished_at: str | None = None
    duration_ms: float | None = None


class DedupSummary(CamelModel):
    input_records: int = 0
    unique_papers: int = 0
    duplicates_merged: int = 0
    conflicts_detected: int = 0
    by_method: dict[str, int] = Field(default_factory=dict)
    by_confidence: dict[str, int] = Field(default_factory=dict)


class ResearchCorpus(CamelModel):
    corpus_version: str = CORPUS_VERSION
    corpus_id: str
    created_at: str = Field(default_factory=utc_now_iso)
    updated_at: str = Field(default_factory=utc_now_iso)
    input: ResearchInput
    query_plan: QueryPlan
    papers: list[Paper] = Field(default_factory=list)
    provider_statuses: list[ProviderStatus] = Field(default_factory=list)
    dedup_summary: DedupSummary = Field(default_factory=DedupSummary)
    warnings: list[str] = Field(default_factory=list)
    partial: bool = False
    total_papers: int = 0
    full_text_retrieved: bool = False


class LiteratureSearchResponse(CamelModel):
    request_id: str
    corpus: ResearchCorpus
    provider_statuses: list[ProviderStatus]
    query_plan: QueryPlan
    partial: bool
    warnings: list[str] = Field(default_factory=list)
    generated_at: str = Field(default_factory=utc_now_iso)


class ProviderInfo(CamelModel):
    id: ProviderId
    name: str
    role: Literal["search", "doi_enrichment"]
    capabilities: list[str]
    configured: bool
    config_requirements: list[str]
    rate_limit_note: str
    docs_url: str
    health: ProviderHealth = "unknown"
    last_checked_at: str | None = None
    last_status: ProviderRunStatus | None = None
    last_message: str | None = None
    last_duration_ms: float | None = None
    last_result_count: int | None = None


class ProvidersStatusResponse(CamelModel):
    request_id: str
    corpus_version: str = CORPUS_VERSION
    providers: list[ProviderInfo]
    generated_at: str = Field(default_factory=utc_now_iso)


class PaperDetailResponse(CamelModel):
    request_id: str
    paper: Paper
    resolved_from: list[ProviderId] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class ErrorDetail(CamelModel):
    code: str
    message: str
    request_id: str | None = None
    details: list[dict[str, str]] | None = None


class ErrorResponse(CamelModel):
    error: ErrorDetail
