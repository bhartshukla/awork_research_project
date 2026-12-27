"""Research Gap Explorer orchestration service.

Retrieves real academic papers through the shared provider layer, enriches
open-access full texts within bounded resource limits, extracts verbatim
evidence with provenance, builds deterministic gap findings, optionally adds
validated local Ollama suggestions, and persists identity-scoped sessions.
"""

from __future__ import annotations

import asyncio
import hashlib
import re
import uuid
from typing import Any, Callable, Dict, List, Optional, Sequence, Tuple
from urllib.parse import urlsplit

from app.core.config import get_settings
from app.core.exceptions import BadRequestException
from app.core.logging import get_logger
from app.integrations.academic.base import (
    ProviderStates,
    SearchFilters,
    normalize_doi,
    normalize_title_key,
)
from app.integrations.academic.registry import academic_provider_ids
from app.repositories.store import UserScopedRepository, utc_now_iso
from app.schemas.citation import CitationInput, CitationStyle
from app.schemas.gap_explorer import (
    CROSS_PAPER_METHOD_NOTE,
    CROSS_PAPER_NOTE,
    EVIDENCE_DISCLAIMER,
    GAP_LABEL,
    CreateReportRequest,
    CreateReportResponse,
    CrossPaperIntelligence,
    CrossPaperSummary,
    GapAICrossPaperInterpretation,
    GapAIFutureWorkInterpretation,
    GapAIStatus,
    GapAIThemeInterpretation,
    GapAnalysisRequest,
    GapAnalysisStatusResponse,
    GapAnalysisSummary,
    GapCoverage,
    GapCoverageAnalysis,
    GapEvidenceExcerpt,
    GapFinding,
    GapPaperRecord,
    GapProgress,
    GapQuestion,
    GapTheme,
    GapTimelineStep,
    SaveFindingsRequest,
    SaveFindingsResponse,
    SupportingEvidenceResponse,
)
from app.schemas.paper import NormalizedPaper
from app.services.citations.service import CitationService
from app.services.gap_explorer.ai_synthesis import GapAISynthesizer
from app.services.gap_explorer.cross_paper import (
    build_cross_paper_analysis,
    validate_ai_cross_paper_interpretations,
)
from app.services.gap_explorer.fulltext import FullTextService, sanitize_url
from app.services.gap_explorer.mining import (
    analyze_coverage,
    attach_contradictions_to_findings,
    build_deterministic_questions,
    build_gap_findings,
    clean_excerpt,
    derive_themes,
    methodology_cue_matches,
    mine_evidence,
    parse_ai_json,
    validate_ai_interpretations,
    validate_ai_suggestions,
)
from app.services.research.ranking import relevance_score
from app.services.research.service import ResearchSearchService

logger = get_logger(__name__)


def _cross_paper_defaults() -> Dict[str, Any]:
    """Backward-compatible empty cross-paper fields for failed/initial records."""
    return {
        "paper_comparisons": [],
        "contradictions": [],
        "rejected_contradiction_candidates": [],
        "gap_validations": [],
        "validated_gaps": [],
        "cross_paper_summary": CrossPaperSummary().model_dump(),
        "cross_paper_note": CROSS_PAPER_NOTE,
        "cross_paper_method_note": CROSS_PAPER_METHOD_NOTE,
        "ai_cross_paper_interpretations": [],
    }

ERROR_PROVIDER_STATES = {
    ProviderStates.RATE_LIMITED,
    ProviderStates.TEMPORARILY_UNAVAILABLE,
    ProviderStates.REQUEST_FAILED,
}


def _provider_for(paper: NormalizedPaper) -> str:
    if paper.providers:
        return paper.providers[0]
    meta_provider = (paper.metadata or {}).get("provider") if isinstance(paper.metadata, dict) else None
    if isinstance(meta_provider, str) and meta_provider:
        return meta_provider
    return re.sub(r"\s+", "_", (paper.source or "unknown").lower())


def _canonical_url(paper: NormalizedPaper) -> Optional[str]:
    candidates = [paper.url, f"https://doi.org/{paper.doi}" if paper.doi else None, paper.pdf_url]
    for candidate in candidates:
        if isinstance(candidate, str) and re.match(r"^https?://[^\s]+$", candidate.strip()):
            return candidate.strip()
    return None


def _strip_url_for_display(url: Optional[str]) -> Optional[str]:
    return sanitize_url(url)


class GapExplorerService:
    def __init__(
        self,
        *,
        retrieval_service: Optional[ResearchSearchService] = None,
        full_text_service: Optional[FullTextService] = None,
        ai_synthesizer: Optional[GapAISynthesizer] = None,
        repo: Optional[UserScopedRepository] = None,
        notes_repo: Optional[UserScopedRepository] = None,
        reports_repo: Optional[UserScopedRepository] = None,
        projects_repo: Optional[UserScopedRepository] = None,
        citation_service: Optional[CitationService] = None,
    ) -> None:
        self.retrieval = retrieval_service or ResearchSearchService()
        self.full_text = full_text_service or FullTextService()
        self.ai = ai_synthesizer or GapAISynthesizer()
        self.repo = repo or UserScopedRepository("gap_analyses")
        self.notes_repo = notes_repo or UserScopedRepository("research_notes")
        self.reports_repo = reports_repo or UserScopedRepository("research_reports")
        self.projects_repo = projects_repo or UserScopedRepository("research_projects")
        self.citation_service = citation_service or CitationService()
        self.settings = get_settings()

    # ------------------------------------------------------------------ helpers
    def _available_provider_ids(self) -> List[str]:
        providers = getattr(self.retrieval, "providers", None)
        if isinstance(providers, dict) and providers:
            return list(providers.keys())
        return academic_provider_ids()

    def _resolve_providers(self, request: GapAnalysisRequest) -> List[str]:
        available = self._available_provider_ids()
        if request.providers:
            unknown = [pid for pid in request.providers if pid not in available]
            if unknown:
                raise BadRequestException(
                    f"Unknown academic provider(s): {', '.join(unknown)}"
                )
            selected = [pid for pid in request.providers if pid in available]
        else:
            selected = list(available)
        if not selected:
            raise BadRequestException("Select at least one supported academic provider.")
        return selected

    @staticmethod
    def _build_query(request: GapAnalysisRequest) -> str:
        parts: List[str] = [request.topic]
        parts.extend(request.keywords[:6])
        if request.domain:
            parts.append(request.domain)
        if request.research_question:
            parts.append(request.research_question[:180])
        if request.author:
            parts.append(request.author)
        if request.journal:
            parts.append(request.journal)
        if request.methodology:
            parts.append(request.methodology.replace("_", " "))
        return re.sub(r"\s+", " ", " ".join(parts)).strip()[:320]

    @staticmethod
    def _publication_type(paper: NormalizedPaper) -> str:
        """Classify a retrieved record into a broad publication type using metadata only."""
        metadata = paper.metadata or {}
        raw_values: List[str] = []
        for key in ("publication_types", "pub_type"):
            value = metadata.get(key)
            if isinstance(value, list):
                raw_values.extend(str(item) for item in value if item)
            elif value:
                raw_values.append(str(value))
        for key in ("type", "document_type"):
            value = metadata.get(key)
            if isinstance(value, str) and value:
                raw_values.append(value)
        text = " ".join(raw_values).lower().replace("_", " ").replace("-", " ")
        journal = (paper.journal or "").lower()
        source = (paper.source or "").lower()
        if (
            "preprint" in text
            or "posted content" in text
            or "posted-content" in text
            or "arxiv" in source
            or "arxiv preprint" in journal
        ):
            return "preprint"
        if "review" in text or "meta analysis" in text or "meta-analysis" in text:
            return "review"
        if "conference" in text or "proceeding" in text:
            return "conference_paper"
        if "book" in text or "chapter" in text or "monograph" in text:
            return "book_chapter"
        if "thesis" in text or "dissertation" in text:
            return "thesis"
        if (
            "journal" in text
            or "article" in text
            or "research article" in text
            or "doaj" in source
        ):
            return "journal_article"
        return "other"

    @classmethod
    def _matches_publication_filters(
        cls, paper: NormalizedPaper, request: GapAnalysisRequest
    ) -> bool:
        """Apply explicit visitor filters to a retrieved record before analysis."""
        if request.author:
            author_tokens = [
                token for token in re.split(r"[\s,]+", request.author.lower()) if token
            ]
            authors_text = " ".join(paper.authors or []).lower()
            if not author_tokens or not all(token in authors_text for token in author_tokens):
                return False
        if request.journal:
            if request.journal.lower() not in (paper.journal or "").lower():
                return False
        if request.open_access_only and paper.is_open_access is not True:
            return False
        if request.publication_type and cls._publication_type(paper) != request.publication_type:
            return False
        if request.methodology:
            metadata = paper.metadata or {}
            keywords = metadata.get("keywords")
            keyword_text = (
                " ".join(str(item) for item in keywords if isinstance(item, str))
                if isinstance(keywords, list)
                else ""
            )
            haystack = " ".join(
                [
                    paper.title or "",
                    paper.abstract or "",
                    " ".join(paper.topics or []),
                    keyword_text,
                ]
            )
            if not methodology_cue_matches(haystack, request.methodology):
                return False
        return True

    @staticmethod
    def _matches_evidence_availability(
        paper: NormalizedPaper,
        full_text: Dict[str, Any],
        availability: str,
    ) -> bool:
        """Filter by evidence actually available after retrieval checks."""
        if availability == "full_text":
            return str(full_text.get("status") or "") == "retrieved"
        if availability == "abstract":
            return bool(paper.abstract)
        return True

    def _validate_project(self, user_id: str, project_id: Optional[str]) -> None:
        if project_id:
            self.projects_repo.get_for_user(project_id, user_id)

    @staticmethod
    def _merge_duplicate(existing: NormalizedPaper, incoming: NormalizedPaper) -> None:
        if not existing.abstract and incoming.abstract:
            existing.abstract = incoming.abstract
        if not existing.pdf_url and incoming.pdf_url:
            existing.pdf_url = incoming.pdf_url
        if existing.citation_count is None and incoming.citation_count is not None:
            existing.citation_count = incoming.citation_count
        if not existing.doi and incoming.doi:
            existing.doi = normalize_doi(incoming.doi)
        if not existing.url and incoming.url:
            existing.url = incoming.url
        if existing.is_open_access is not True and incoming.is_open_access is True:
            existing.is_open_access = True
        for key, value in (incoming.external_ids or {}).items():
            existing.external_ids.setdefault(key, value)
        for url in incoming.full_text_urls or []:
            if url and url not in existing.full_text_urls:
                existing.full_text_urls.append(url)
        for ref in incoming.references or []:
            if ref and ref not in existing.references and len(existing.references) < 50:
                existing.references.append(ref)
        for topic in incoming.topics or []:
            if topic and topic not in existing.topics and len(existing.topics) < 12:
                existing.topics.append(topic)
        for metadata_key, metadata_val in (incoming.metadata or {}).items():
            existing.metadata.setdefault(metadata_key, metadata_val)
        for pid in incoming.providers or []:
            if pid not in existing.providers:
                existing.providers.append(pid)

    def _deduplicate(self, papers: Sequence[NormalizedPaper]) -> List[NormalizedPaper]:
        merged: List[NormalizedPaper] = []
        seen_dois: Dict[str, int] = {}
        seen_titles: Dict[str, int] = {}
        for paper in papers:
            doi_key = normalize_doi(paper.doi)
            if doi_key:
                paper.doi = doi_key
            title_key = normalize_title_key(paper.title)
            idx: Optional[int] = None
            if doi_key and doi_key in seen_dois:
                idx = seen_dois[doi_key]
            elif title_key and title_key in seen_titles:
                idx = seen_titles[title_key]
            if idx is not None:
                existing = merged[idx]
                self._merge_duplicate(existing, paper)
                if doi_key:
                    seen_dois[doi_key] = idx
                if title_key:
                    seen_titles[title_key] = idx
                existing_title_key = normalize_title_key(existing.title)
                if existing_title_key:
                    seen_titles[existing_title_key] = idx
                if existing.doi:
                    seen_dois[existing.doi] = idx
                continue
            new_idx = len(merged)
            merged.append(paper)
            if doi_key:
                seen_dois[doi_key] = new_idx
            if title_key:
                seen_titles[title_key] = new_idx
        return merged

    @staticmethod
    def _rank_papers(
        papers: List[NormalizedPaper], request: GapAnalysisRequest
    ) -> List[NormalizedPaper]:
        query_text = " ".join(
            [request.topic, *request.keywords, request.domain or "", request.research_question or ""]
        )
        scored: List[Tuple[float, int, NormalizedPaper]] = []
        for idx, paper in enumerate(papers):
            scored.append((relevance_score(query_text, paper), idx, paper))
        # Stable deterministic ranking; metadata/citation bonuses are bounded
        # inside relevance_score and never replace evidence relevance.
        scored.sort(key=lambda item: (-item[0], item[1]))
        return [paper for _, _, paper in scored[: request.max_papers]]

    @staticmethod
    def _provider_statuses_from_service(
        retrieval: Any, selected: List[str], provider_errors: List[Dict[str, str]]
    ) -> List[Dict[str, Any]]:
        statuses: List[Dict[str, Any]] = []
        getter = getattr(retrieval, "get_provider_statuses", None)
        if callable(getter):
            statuses = [dict(item) for item in getter(selected)]
        elif isinstance(getattr(retrieval, "providers", None), dict):
            for pid in selected:
                provider = retrieval.providers.get(pid)
                if provider is not None:
                    status = getattr(provider, "status", None)
                    if callable(status):
                        statuses.append(dict(status()))
        if not statuses:
            for pid in selected:
                error = next(
                    (e for e in provider_errors if e.get("provider") == pid), None
                )
                statuses.append(
                    {
                        "id": pid,
                        "name": pid,
                        "configured": True,
                        "state": ProviderStates.REQUEST_FAILED if error else ProviderStates.NOT_CHECKED,
                        "state_label": ProviderStates.LABELS.get(
                            ProviderStates.REQUEST_FAILED if error else ProviderStates.NOT_CHECKED,
                            "Unknown",
                        ),
                        "message": error.get("message") if error else "No status recorded.",
                    }
                )
        error_by_provider = {e.get("provider"): e.get("message") for e in provider_errors if e.get("provider")}
        for status in statuses:
            state = status.get("state") or ProviderStates.NOT_CHECKED
            status["state"] = state
            status["state_label"] = status.get("state_label") or ProviderStates.LABELS.get(state, state)
            if status.get("id") in error_by_provider and not status.get("message"):
                status["message"] = error_by_provider[status["id"]]
        return statuses

    @staticmethod
    def _timeline_step(stage: str, label: str, percent: int) -> GapTimelineStep:
        return GapTimelineStep(stage=stage, label=label, percent=percent, timestamp=utc_now_iso())

    @staticmethod
    def _emit_stage(
        on_stage: Optional[Callable[[str, str], None]], stage: str, label: str
    ) -> None:
        """Report a real pipeline checkpoint. Never invents progress percentages."""
        if on_stage is None:
            return
        try:
            on_stage(stage, label)
        except Exception:
            logger.debug("Stage callback failed for stage %s", stage)

    # ------------------------------------------------------------------ analysis
    async def _run_analysis(
        self,
        request: GapAnalysisRequest,
        *,
        refresh: bool,
        on_stage: Optional[Callable[[str, str], None]] = None,
    ) -> Dict[str, Any]:
        selected = self._resolve_providers(request)
        query = self._build_query(request)
        timeline: List[GapTimelineStep] = [
            self._timeline_step("retrieval_started", f"Started retrieval across {len(selected)} academic provider(s)", 10)
        ]
        self._emit_stage(
            on_stage,
            "retrieval_started",
            "Searching academic sources and collecting literature",
        )

        filters = SearchFilters(
            year_from=request.year_from,
            year_to=request.year_to,
            page=1,
            page_size=min(max(request.max_papers, 10), 25),
            sort="relevance",
        )
        if refresh:
            clear_cache = getattr(self.retrieval, "clear_cache", None)
            if callable(clear_cache):
                clear_cache()
        try:
            response = await self.retrieval.search(
                query, selected, filters, use_cache=not refresh
            )
        except Exception as exc:
            logger.warning("Gap Explorer retrieval failed: %s", type(exc).__name__)
            self._emit_stage(
                on_stage, "analysis_failed", "Academic retrieval failed before literature could be collected"
            )
            now = utc_now_iso()
            timeline.append(
                self._timeline_step("analysis_failed", "Retrieval failed before any papers could be analyzed", 100)
            )
            progress = GapProgress(
                stage="failed",
                percent=100,
                message="Academic retrieval failed before any papers could be analyzed.",
                timeline=timeline,
            )
            message = "Academic retrieval failed before any papers could be retrieved. No gap analysis was produced."
            return {
                "status": "failed",
                "gap_status": "insufficient_evidence",
                "evidence_status_message": message,
                "overview": message,
                "corpus_note": EVIDENCE_DISCLAIMER,
                "progress": progress.model_dump(),
                "retrieved_at": now,
                "completed_at": now,
                "providers_requested": selected,
                "provider_statuses": self._provider_statuses_from_service(
                    self.retrieval, selected, []
                ),
                "provider_errors": [{"provider": "retrieval", "message": "Academic retrieval request failed."}],
                "papers": [],
                "themes": [],
                "coverage": GapCoverage(
                    providers_requested=selected,
                    note=EVIDENCE_DISCLAIMER,
                ).model_dump(),
                "coverage_analysis": GapCoverageAnalysis().model_dump(),
                "evidence": [],
                "limitations": [],
                "future_work": [],
                "gaps": [],
                "questions": [],
                "ai_theme_interpretations": [],
                "ai_future_work_interpretations": [],
                **_cross_paper_defaults(),
                "ai": GapAIStatus(
                    requested=request.use_ai,
                    model=getattr(self.ai, "model", ""),
                    status="not_requested" if not request.use_ai else "skipped_no_evidence",
                    details="No papers were retrieved; AI synthesis was not run.",
                ).model_dump(),
            }

        provider_errors = [
            err.model_dump() if hasattr(err, "model_dump") else dict(err)
            for err in (response.provider_errors or [])
        ]
        provider_statuses = self._provider_statuses_from_service(
            self.retrieval, selected, provider_errors
        )
        raw_papers = list(response.results or [])
        for paper in raw_papers:
            if not paper.providers:
                paper.providers = [_provider_for(paper)]
        deduped = self._deduplicate(raw_papers)
        filtered_papers = [
            paper
            for paper in deduped
            if self._matches_publication_filters(paper, request)
        ]
        ranked = self._rank_papers(filtered_papers, request)
        retrieved_at = utc_now_iso()
        self._emit_stage(
            on_stage,
            "retrieval_completed",
            f"Reviewing {len(ranked)} retrieved studies",
        )
        timeline.append(
            self._timeline_step(
                "retrieval_completed",
                f"Retrieved and deduplicated {len(ranked)} paper(s) from provider responses"
                + (
                    f" after applying filters to {len(deduped)} candidate(s)"
                    if len(filtered_papers) != len(deduped)
                    else ""
                ),
                35,
            )
        )

        configured_statuses = [
            status
            for status in provider_statuses
            if status.get("configured", True) and status.get("id") not in {"unpaywall"}
        ]
        degraded_statuses = [
            status for status in configured_statuses if status.get("state") in ERROR_PROVIDER_STATES
        ]

        # Full-text retrieval for selected papers (bounded concurrency inside service).
        full_text_results: List[Dict[str, Any]] = []
        if ranked:
            tasks = [
                self.full_text.retrieve(paper, include_full_text=request.include_full_text)
                for paper in ranked
            ]
            gathered = await asyncio.gather(*tasks, return_exceptions=True)
            for item in gathered:
                if isinstance(item, Exception):
                    full_text_results.append(
                        {
                            "status": "failed",
                            "format": None,
                            "text": "",
                            "sections": {},
                            "pages": [],
                            "chars": 0,
                            "source_url": None,
                            "error": "Full-text retrieval failed unexpectedly.",
                        }
                    )
                else:
                    full_text_results.append(dict(item))
        self._emit_stage(
            on_stage,
            "fulltext_completed",
            (
                "Examining available full text and abstracts"
                if request.include_full_text
                else "Full-text retrieval disabled; extracting evidence from abstracts and metadata"
            ),
        )
        timeline.append(
            self._timeline_step(
                "fulltext_completed",
                (
                    f"Full-text retrieval checked for {len(ranked)} paper(s)"
                    if request.include_full_text
                    else "Reviewing available abstracts and metadata"
                ),
                55,
            )
        )

        unpaywall_status: Optional[Dict[str, Any]] = None
        get_unpaywall = getattr(self.full_text, "get_unpaywall_status", None)
        if callable(get_unpaywall):
            try:
                unpaywall_status = get_unpaywall()
            except Exception:
                unpaywall_status = None
        if unpaywall_status and not any(
            s.get("id") == unpaywall_status.get("id") for s in provider_statuses
        ):
            provider_statuses.append(dict(unpaywall_status))

        extracted_at = utc_now_iso()
        paper_records: List[GapPaperRecord] = []
        limitations: List[GapEvidenceExcerpt] = []
        future_work: List[GapEvidenceExcerpt] = []
        seen_evidence_ids: set = set()
        full_texts_by_paper: Dict[str, str] = {}
        pages_by_paper: Dict[str, List[Dict[str, Any]]] = {}

        analysis_pairs = list(zip(ranked, full_text_results))
        if request.evidence_availability:
            analysis_pairs = [
                (paper, ft)
                for paper, ft in analysis_pairs
                if self._matches_evidence_availability(
                    paper, ft, request.evidence_availability
                )
            ]

        for paper, ft in analysis_pairs:
            provider = _provider_for(paper)
            ft_status = str(ft.get("status") or "failed")
            ft_attempted = ft_status in {"retrieved", "failed", "too_large", "unsupported_type"}
            abstract_available = bool(paper.abstract)
            if ft_status == "retrieved":
                analysis_level = "full_text"
                full_texts_by_paper[paper.id] = str(ft.get("text") or "")
                if ft.get("format") == "pdf":
                    pages_by_paper[paper.id] = [
                        page for page in (ft.get("pages") or []) if isinstance(page, dict)
                    ]
            elif abstract_available:
                analysis_level = "abstract"
            else:
                analysis_level = "metadata"

            paper_limitations, paper_future = mine_evidence(
                paper,
                {
                    "status": ft_status,
                    "text": ft.get("text") or "",
                    "sections": ft.get("sections") or {},
                    "pages": ft.get("pages") or [],
                    "format": ft.get("format"),
                },
                extracted_at,
            )
            for ev in paper_limitations + paper_future:
                if ev.id not in seen_evidence_ids:
                    seen_evidence_ids.add(ev.id)
            limitations.extend(paper_limitations)
            future_work.extend(paper_future)

            paper_records.append(
                GapPaperRecord(
                    id=paper.id,
                    title=paper.title,
                    abstract=paper.abstract,
                    authors=list(paper.authors or []),
                    publication_year=paper.publication_year,
                    doi=paper.doi.lower() if paper.doi else None,
                    source=paper.source,
                    journal=paper.journal,
                    citation_count=paper.citation_count,
                    url=_canonical_url(paper),
                    pdf_url=paper.pdf_url,
                    is_open_access=paper.is_open_access,
                    topics=list(paper.topics or []),
                    providers=list(paper.providers or [provider]),
                    external_ids=dict(paper.external_ids or {}),
                    first_provider=provider,
                    retrieved_at=retrieved_at,
                    abstract_available=abstract_available,
                    full_text_attempted=ft_attempted,
                    full_text_status=ft_status,
                    full_text_source=_strip_url_for_display(ft.get("source_url")),
                    full_text_format=ft.get("format"),
                    full_text_chars=int(ft.get("chars") or 0),
                    full_text_error=(ft.get("error") if ft_status != "retrieved" else None),
                    analysis_level=analysis_level,
                    evidence_count=len(paper_limitations) + len(paper_future),
                    limitation_count=len(paper_limitations),
                    future_work_count=len(paper_future),
                    reference_count=len(paper.references or []),
                    metadata=dict(paper.metadata or {}),
                )
            )

        all_evidence = list(limitations) + list(future_work)
        papers_by_id = {record.id: record for record in paper_records}
        themes = derive_themes(paper_records)
        coverage_analysis = analyze_coverage(paper_records, full_texts_by_paper)
        gaps = build_gap_findings(
            limitations, future_work, corpus_size=len(paper_records)
        )
        questions = build_deterministic_questions(gaps)
        self._emit_stage(
            on_stage,
            "evidence_extracted",
            "Examining author-reported limitations and future directions",
        )
        timeline.append(
            self._timeline_step(
                "evidence_extracted",
                f"Extracted {len(limitations)} limitation excerpt(s) and {len(future_work)} future-work excerpt(s)",
                70,
            )
        )
        timeline.append(
            self._timeline_step(
                "coverage_analyzed",
                (
                    f"Analyzed coverage across {coverage_analysis.corpus_size} paper(s): "
                    f"{len(coverage_analysis.methods)} method facet(s), "
                    f"{len(coverage_analysis.datasets)} dataset facet(s), "
                    f"{len(coverage_analysis.populations)} population facet(s)"
                ),
                75,
            )
        )
        self._emit_stage(
            on_stage,
            "coverage_analyzed",
            f"Organizing research themes and coverage across {coverage_analysis.corpus_size} studies",
        )
        self._emit_stage(
            on_stage,
            "gaps_derived",
            "Identifying potential research gaps and evidence-backed questions",
        )
        timeline.append(
            self._timeline_step(
                "gaps_derived",
                f"Derived {len(themes)} theme(s), {len(gaps)} evidence-backed gap(s) and {len(questions)} question(s)",
                80,
            )
        )

        # Deterministic cross-paper comparison and contradiction detection.
        # Computed before optional AI synthesis so AI can only interpret
        # deterministic cross-paper findings, never invent them.
        base_cross_paper = build_cross_paper_analysis(
            paper_records,
            full_texts_by_paper,
            limitations,
            future_work,
            gaps,
            questions,
            extracted_at=extracted_at,
            full_text_pages=pages_by_paper,
            corpus_size=len(paper_records),
        )

        # Optional local Ollama synthesis, strictly validated against evidence.
        ai_status = GapAIStatus(
            requested=request.use_ai,
            model=str(getattr(self.ai, "model", "") or ""),
        )
        ai_theme_interpretations: List[GapAIThemeInterpretation] = []
        ai_future_work_interpretations: List[GapAIFutureWorkInterpretation] = []
        ai_cross_paper_interpretations: List[GapAICrossPaperInterpretation] = []
        ai_cross_paper_payload: Optional[Dict[str, Any]] = None
        if request.use_ai:
            ai_status.checked = True
            try:
                ai_available, ai_details = await self.ai.check_status()
            except Exception:
                ai_available, ai_details = False, "Local AI status check failed."
            ai_status.available = bool(ai_available)
            ai_status.details = str(ai_details or "")
            if not ai_available:
                ai_status.status = "unavailable"
                ai_status.error = str(ai_details or "Local AI model is unavailable.")
            elif not all_evidence:
                ai_status.status = "skipped_no_evidence"
                ai_status.details = (
                    f"{ai_status.details} Skipped synthesis because no limitation or "
                    "future-work evidence excerpts were extracted."
                ).strip()
            else:
                payload = self._build_ai_payload(
                    request,
                    paper_records,
                    themes,
                    limitations,
                    future_work,
                    gaps,
                    base_cross_paper,
                )
                try:
                    raw = await self.ai.generate(payload)
                except Exception as exc:
                    ai_status.status = "request_failed"
                    safe_message = getattr(exc, "message", None) or f"Local AI request failed ({type(exc).__name__})."
                    ai_status.error = str(safe_message)[:300]
                else:
                    try:
                        parsed = parse_ai_json(raw)
                    except Exception:
                        ai_status.status = "invalid_response"
                        ai_status.error = "Local AI response was not valid JSON matching the required structure."
                        snippet, _ = clean_excerpt(str(raw or "(empty response)"), 220)
                        from app.schemas.gap_explorer import GapAIRejectedClaim

                        ai_status.rejected_claims.append(
                            GapAIRejectedClaim(claim=snippet, reason="invalid_json")
                        )
                    else:
                        ai_cross_paper_payload = parsed
                        accepted_gaps, accepted_questions, rejected = validate_ai_suggestions(
                            parsed,
                            papers_by_id,
                            limitations,
                            future_work,
                            corpus_size=len(paper_records),
                            existing_gaps=gaps,
                        )
                        (
                            accepted_themes,
                            accepted_future_work,
                            rejected_interpretations,
                        ) = validate_ai_interpretations(
                            parsed,
                            papers_by_id,
                            limitations,
                            future_work,
                            themes,
                        )
                        ai_status.rejected_claims = list(rejected) + list(
                            rejected_interpretations
                        )
                        ai_theme_interpretations = accepted_themes
                        ai_future_work_interpretations = accepted_future_work
                        if (
                            accepted_gaps
                            or accepted_questions
                            or accepted_themes
                            or accepted_future_work
                        ):
                            gaps.extend(accepted_gaps)
                            questions.extend(accepted_questions)
                            ai_status.used = True
                            ai_status.status = "used"
                        else:
                            ai_status.used = False
                            ai_status.status = "no_valid_suggestions"
                        ai_status.suggestion_count = len(accepted_gaps)
                        ai_status.question_count = len(accepted_questions)
                        ai_status.theme_interpretation_count = len(accepted_themes)
                        ai_status.future_work_interpretation_count = len(
                            accepted_future_work
                        )
        else:
            ai_status.status = "not_requested"
            ai_status.details = "Local AI synthesis was not requested; deterministic evidence analysis only."

        # Map lexical contradictory/complicating excerpts from the retrieved corpus
        # onto every accepted finding (deterministic and AI-assisted).
        gaps = attach_contradictions_to_findings(
            gaps,
            papers_by_id,
            limitations,
            future_work,
            full_texts_by_paper,
            extracted_at=extracted_at,
            full_text_pages=pages_by_paper,
        )

        # Genuine cross-paper analysis over the final findings (including any
        # validated AI-suggested candidates, still labelled as AI suggestions).
        cross_paper = build_cross_paper_analysis(
            paper_records,
            full_texts_by_paper,
            limitations,
            future_work,
            gaps,
            questions,
            extracted_at=extracted_at,
            full_text_pages=pages_by_paper,
            corpus_size=len(paper_records),
        )
        if ai_cross_paper_payload is not None:
            (
                accepted_cross_paper,
                rejected_cross_paper,
            ) = validate_ai_cross_paper_interpretations(
                ai_cross_paper_payload,
                papers_by_id,
                cross_paper,
            )
            ai_cross_paper_interpretations = accepted_cross_paper
            ai_status.rejected_claims = list(ai_status.rejected_claims) + list(
                rejected_cross_paper
            )
            ai_status.cross_paper_interpretation_count = len(accepted_cross_paper)
            if accepted_cross_paper and not ai_status.used:
                ai_status.used = True
                ai_status.status = "used"

        self._emit_stage(
            on_stage,
            "ai_checked" if request.use_ai else "ai_skipped",
            (
                "Validating evidence links and findings"
                if request.use_ai
                else "Finalizing your report"
            ),
        )
        timeline.append(
            self._timeline_step(
                "ai_checked" if request.use_ai else "ai_skipped",
                (
                    "Validating evidence links and findings"
                    if request.use_ai
                    else "Finalizing your report"
                ),
                90,
            )
        )

        evidence_paper_ids = {ev.paper_id for ev in all_evidence}
        papers_full_text = sum(1 for p in paper_records if p.full_text_status == "retrieved")
        papers_metadata_only = sum(1 for p in paper_records if p.analysis_level == "metadata")
        papers_abstract_only = sum(
            1 for p in paper_records if p.analysis_level == "abstract"
        )
        years = [p.publication_year for p in paper_records if p.publication_year]
        coverage = GapCoverage(
            scope="observed_retrieved_corpus_only",
            note=EVIDENCE_DISCLAIMER,
            corpus_size=len(paper_records),
            papers_with_abstract=sum(1 for p in paper_records if p.abstract_available),
            papers_full_text_retrieved=papers_full_text,
            papers_abstract_only=papers_abstract_only,
            papers_metadata_only=papers_metadata_only,
            full_text_requested=request.include_full_text,
            full_text_attempted=sum(1 for p in paper_records if p.full_text_attempted),
            full_text_failed=sum(1 for p in paper_records if p.full_text_status == "failed"),
            full_text_not_available=sum(
                1 for p in paper_records if p.full_text_status == "not_available"
            ),
            full_text_too_large=sum(1 for p in paper_records if p.full_text_status == "too_large"),
            full_text_unsupported=sum(
                1 for p in paper_records if p.full_text_status == "unsupported_type"
            ),
            open_access_papers=sum(1 for p in paper_records if p.is_open_access),
            providers_requested=selected,
            providers_available=sum(
                1 for s in configured_statuses if s.get("state") == ProviderStates.AVAILABLE
            ),
            providers_failed=len(degraded_statuses),
            providers_not_configured=sum(
                1
                for s in provider_statuses
                if s.get("id") in selected and not s.get("configured", True)
            ),
            years_min=min(years) if years else None,
            years_max=max(years) if years else None,
            evidence_total=len(all_evidence),
            evidence_full_text=sum(1 for ev in all_evidence if ev.access_level == "full_text"),
            evidence_abstract=sum(1 for ev in all_evidence if ev.access_level == "abstract"),
            evidence_metadata=sum(1 for ev in all_evidence if ev.access_level == "metadata"),
            limitation_excerpts=len(limitations),
            future_work_excerpts=len(future_work),
            papers_with_limitations_or_future_work=len(evidence_paper_ids),
            gaps_supported=len(gaps),
            ai_assisted_gaps=sum(1 for gap in gaps if gap.ai_assisted),
            questions_total=len(questions),
            ai_assisted_questions=sum(1 for q in questions if q.ai_assisted),
        )

        if not paper_records:
            selected_statuses = [
                s for s in provider_statuses if s.get("id") in selected
            ]
            configured_selected = [
                s for s in selected_statuses if s.get("configured", True)
            ]
            degraded_configured = [
                s
                for s in configured_selected
                if s.get("state") in ERROR_PROVIDER_STATES
            ]
            if not configured_selected:
                status = "failed"
                status_note = (
                    "None of the selected providers are configured for this deployment; "
                    "no papers were retrieved."
                )
            elif degraded_configured and len(degraded_configured) == len(configured_selected):
                status = "failed"
                status_note = (
                    "All configured selected providers were unavailable, rate limited or "
                    "failed to respond; no papers were retrieved."
                )
            else:
                status = "no_results"
                status_note = (
                    "No academic papers matched this query in the selected providers' results."
                )
                if degraded_configured:
                    status_note += (
                        " Some providers were unavailable or rate limited, so results may be "
                        "incomplete."
                    )
            gap_status = "insufficient_evidence"
            evidence_message = (
                f"{status_note} No evidence-backed limitations, future-work statements, gaps or "
                "research questions could be generated."
            )
            overview = (
                f"No papers were retrieved for \"{request.topic}\". {status_note} "
                "Coverage statement: nothing is claimed about the wider literature."
            )
        else:
            status = "partial" if (degraded_statuses or provider_errors) else "completed"
            if gaps:
                gap_status = "supported"
                evidence_message = (
                    f"{len(gaps)} potential gap(s) in the retrieved literature derived from "
                    f"{len(all_evidence)} author-stated excerpt(s) across "
                    f"{len(evidence_paper_ids)} of {len(paper_records)} retrieved paper(s). "
                    "This reflects only the retrieved corpus."
                )
            else:
                gap_status = "insufficient_evidence"
                evidence_message = (
                    f"Insufficient explicit evidence: no explicit author-stated limitations or "
                    f"future-work statements were found in the retrieved abstracts/full texts "
                    f"of {len(paper_records)} paper(s). No evidence-backed gaps or questions "
                    "were generated; the observed corpus does not provide enough explicit "
                    "evidence for a potential gap."
                )
            year_span = ""
            if coverage.years_min and coverage.years_max:
                year_span = (
                    f" ({coverage.years_min})"
                    if coverage.years_min == coverage.years_max
                    else f" ({coverage.years_min}-{coverage.years_max})"
                )
            partial_prefix = (
                "Partial results: some selected providers failed or were rate limited; "
                "findings reflect only the providers that responded. "
                if status == "partial"
                else ""
            )
            ai_note = ""
            if request.use_ai:
                if ai_status.status == "used":
                    ai_note = (
                        f" Local AI synthesis added {ai_status.suggestion_count} validated gap "
                        f"suggestion(s), {ai_status.question_count} question suggestion(s), "
                        f"{ai_status.theme_interpretation_count} theme interpretation(s), "
                        f"{ai_status.future_work_interpretation_count} future-work interpretation(s) "
                        f"and {ai_status.cross_paper_interpretation_count} cross-paper interpretation(s) "
                        f"({len(ai_status.rejected_claims)} claim(s) rejected)."
                    )
                elif ai_status.status == "unavailable":
                    ai_note = " Local AI synthesis was unavailable; deterministic evidence analysis is shown."
                elif ai_status.status in {"invalid_response", "request_failed"}:
                    ai_note = " Local AI synthesis failed validation; deterministic evidence analysis is shown."
            overview = (
                f"{partial_prefix}Analyzed {len(paper_records)} retrieved paper(s){year_span} for "
                f"\"{request.topic}\". Observed corpus: {coverage.papers_with_abstract} with abstracts, "
                f"{papers_full_text} with retrieved open-access full text, "
                f"{papers_abstract_only} abstract-only and {papers_metadata_only} metadata-only. "
                f"Extracted {len(limitations)} author-stated limitation excerpt(s) and "
                f"{len(future_work)} future-work excerpt(s) from {len(evidence_paper_ids)} paper(s). "
                f"{evidence_message}{ai_note} {EVIDENCE_DISCLAIMER}"
            )

        timeline.append(
            self._timeline_step(
                "completed",
                "Analysis completed and evidence trail finalized",
                100,
            )
        )
        final_progress = GapProgress(
            stage="completed",
            percent=100,
            message=evidence_message,
            timeline=timeline,
        )
        completed_at = utc_now_iso()
        self._emit_stage(
            on_stage,
            "completed",
            f"Finalizing your report: {len(paper_records)} study(ies), {len(gaps)} potential gap(s), {len(questions)} question(s)",
        )

        return {
            "status": status,
            "gap_status": gap_status,
            "evidence_status_message": evidence_message,
            "overview": overview,
            "corpus_note": EVIDENCE_DISCLAIMER,
            "progress": final_progress.model_dump(),
            "retrieved_at": retrieved_at,
            "completed_at": completed_at,
            "providers_requested": selected,
            "provider_statuses": provider_statuses,
            "provider_errors": provider_errors,
            "papers": [p.model_dump() for p in paper_records],
            "themes": [t.model_dump() for t in themes],
            "coverage": coverage.model_dump(),
            "coverage_analysis": coverage_analysis.model_dump(),
            "evidence": [e.model_dump() for e in all_evidence],
            "limitations": [e.model_dump() for e in limitations],
            "future_work": [e.model_dump() for e in future_work],
            "gaps": [g.model_dump() for g in gaps],
            "questions": [q.model_dump() for q in questions],
            "paper_comparisons": [
                c.model_dump() for c in cross_paper.paper_comparisons
            ],
            "contradictions": [
                c.model_dump() for c in cross_paper.contradictions
            ],
            "rejected_contradiction_candidates": [
                r.model_dump()
                for r in cross_paper.rejected_contradiction_candidates
            ],
            "gap_validations": [
                v.model_dump() for v in cross_paper.gap_validations
            ],
            "validated_gaps": [
                v.model_dump() for v in cross_paper.validated_gaps
            ],
            "cross_paper_summary": cross_paper.summary.model_dump(),
            "cross_paper_note": cross_paper.note,
            "cross_paper_method_note": cross_paper.method_note,
            "ai_theme_interpretations": [
                t.model_dump() for t in ai_theme_interpretations
            ],
            "ai_future_work_interpretations": [
                f.model_dump() for f in ai_future_work_interpretations
            ],
            "ai_cross_paper_interpretations": [
                i.model_dump() for i in ai_cross_paper_interpretations
            ],
            "ai": ai_status.model_dump(),
        }

    def _build_ai_payload(
        self,
        request: GapAnalysisRequest,
        papers: Sequence[GapPaperRecord],
        themes: Sequence[GapTheme],
        limitations: Sequence[GapEvidenceExcerpt],
        future_work: Sequence[GapEvidenceExcerpt],
        gaps: Sequence[GapFinding],
        cross_paper: Optional[CrossPaperIntelligence] = None,
    ) -> Dict[str, Any]:
        excerpt_items = list(limitations) + list(future_work)
        payload = {
            "topic": request.topic,
            "research_question": request.research_question,
            "keywords": request.keywords,
            "domain": request.domain,
            "papers": [
                {
                    "paper_id": p.id,
                    "title": p.title,
                    "year": p.publication_year,
                    "access_level": p.analysis_level,
                    "topics": list(p.topics[:6]),
                }
                for p in papers[:25]
            ],
            "observed_themes": [
                {
                    "theme_id": t.id,
                    "label": t.label,
                    "terms": list(t.terms[:8]),
                    "paper_ids": list(t.paper_ids),
                    "basis": t.basis,
                }
                for t in themes[:8]
            ],
            "evidence_excerpts": [
                {
                    "paper_id": ev.paper_id,
                    "paper_title": ev.paper_title,
                    "section": ev.section,
                    "access_level": ev.access_level,
                    "excerpt": clean_excerpt(ev.excerpt, 340)[0],
                }
                for ev in excerpt_items[:24]
            ],
            "future_work_excerpts": [
                {
                    "evidence_id": ev.id,
                    "paper_id": ev.paper_id,
                    "paper_title": ev.paper_title,
                    "section": ev.section,
                    "access_level": ev.access_level,
                    "excerpt": clean_excerpt(ev.excerpt, 340)[0],
                }
                for ev in future_work[:12]
            ],
            "deterministic_gap_titles": [g.title for g in gaps[:10]],
        }
        if cross_paper is not None:
            payload["cross_paper_contradictions"] = [
                {
                    "target_id": item.id,
                    "claim": item.claim,
                    "paper_ids": list(item.paper_ids),
                    "matched_terms": list(item.matched_terms[:8]),
                    "excerpts": [
                        clean_excerpt(item.finding_a, 180)[0],
                        clean_excerpt(item.finding_b, 180)[0],
                    ],
                }
                for item in cross_paper.contradictions[:5]
            ]
            payload["cross_paper_validated_gaps"] = [
                {
                    "target_id": item.id,
                    "gap_id": item.gap_id,
                    "title": item.title,
                    "paper_ids": [
                        paper.paper_id for paper in item.supporting_papers
                    ],
                    "evidence_excerpts": [
                        {
                            "paper_id": ev.paper_id,
                            "excerpt": clean_excerpt(ev.excerpt, 220)[0],
                        }
                        for ev in item.supporting_excerpts[:6]
                    ],
                }
                for item in cross_paper.validated_gaps[:5]
            ]
        return payload

    # ------------------------------------------------------------------ public API
    async def run_public_analysis(
        self,
        request: GapAnalysisRequest,
        *,
        on_stage: Optional[Callable[[str, str], None]] = None,
    ) -> Dict[str, Any]:
        """Run the evidence analysis for an anonymous public visitor.

        Nothing is persisted to any user workspace, repository or database.
        The caller keeps the returned record in bounded temporary memory only.
        """
        if request.project_id:
            raise BadRequestException("Public analyses do not support project_id.")
        self._resolve_providers(request)
        started_at = utc_now_iso()
        analysis_id = str(uuid.uuid4())
        try:
            results = await self._run_analysis(request, refresh=False, on_stage=on_stage)
        except BadRequestException:
            raise
        except Exception as exc:
            logger.warning("Public research analysis failed: %s", type(exc).__name__)
            now = utc_now_iso()
            message = (
                "The analysis failed before completion. No findings were produced."
            )
            results = {
                "status": "failed",
                "gap_status": "insufficient_evidence",
                "evidence_status_message": message,
                "overview": message,
                "corpus_note": EVIDENCE_DISCLAIMER,
                "progress": GapProgress(
                    stage="failed",
                    percent=100,
                    message=message,
                    timeline=[
                        GapTimelineStep(
                            stage="failed",
                            label="Analysis failed before completion",
                            timestamp=now,
                            percent=100,
                        )
                    ],
                ).model_dump(),
                "retrieved_at": started_at,
                "completed_at": now,
                "providers_requested": self._safe_selected_providers(request),
                "provider_statuses": [],
                "provider_errors": [],
                "papers": [],
                "themes": [],
                "coverage": GapCoverage().model_dump(),
                "coverage_analysis": GapCoverageAnalysis().model_dump(),
                "evidence": [],
                "limitations": [],
                "future_work": [],
                "gaps": [],
                "questions": [],
                "ai_theme_interpretations": [],
                "ai_future_work_interpretations": [],
                **_cross_paper_defaults(),
                "ai": GapAIStatus(
                    requested=request.use_ai,
                    model=str(getattr(self.ai, "model", "") or ""),
                    status="not_requested" if not request.use_ai else "skipped_no_evidence",
                    details="Analysis failed before AI synthesis.",
                ).model_dump(),
            }
        # Public output is result-centric: never expose internal model names,
        # endpoints, AI configuration or raw validation diagnostics.
        public_results = dict(results)
        public_results["ai"] = GapAIStatus().model_dump()
        public_results["ai_theme_interpretations"] = []
        public_results["ai_future_work_interpretations"] = []
        public_results["ai_cross_paper_interpretations"] = []
        public_request = request.model_dump()
        public_request.pop("use_ai", None)
        return {
            "id": analysis_id,
            "createdAt": started_at,
            "updatedAt": utc_now_iso(),
            "request": public_request,
            **public_results,
        }

    async def start_analysis(
        self, user_id: str, request: GapAnalysisRequest
    ) -> Dict[str, Any]:
        self._resolve_providers(request)
        self._validate_project(user_id, request.project_id)
        created_stamp = utc_now_iso()
        initial_progress = GapProgress(
            stage="running",
            percent=5,
            message="Analysis started: retrieving academic papers and checking full-text availability.",
            timeline=[
                GapTimelineStep(
                    stage="queued",
                    label="Analysis started",
                    timestamp=created_stamp,
                    percent=5,
                )
            ],
        )
        created = self.repo.create_for_user(
            user_id,
            {
                "request": request.model_dump(),
                "status": "running",
                "gap_status": "insufficient_evidence",
                "evidence_status_message": "",
                "overview": "",
                "corpus_note": EVIDENCE_DISCLAIMER,
                "progress": initial_progress.model_dump(),
                "analysis_version": 1,
                "retrieved_at": None,
                "completed_at": None,
                "providers_requested": [],
                "provider_statuses": [],
                "provider_errors": [],
                "papers": [],
                "themes": [],
                "coverage": GapCoverage().model_dump(),
                "coverage_analysis": GapCoverageAnalysis().model_dump(),
                "evidence": [],
                "limitations": [],
                "future_work": [],
                "gaps": [],
                "questions": [],
                "ai_theme_interpretations": [],
                "ai_future_work_interpretations": [],
                **_cross_paper_defaults(),
                "ai": GapAIStatus(requested=request.use_ai).model_dump(),
                "saved_note_ids": [],
                "created_report_ids": [],
                "refresh_count": 0,
            },
        )
        analysis_id = created["id"]
        try:
            results = await self._run_analysis(request, refresh=False)
        except Exception as exc:
            logger.warning("Gap Explorer analysis failed: %s", type(exc).__name__)
            now = utc_now_iso()
            results = {
                "status": "failed",
                "gap_status": "insufficient_evidence",
                "evidence_status_message": "The analysis failed before completion. No findings were produced.",
                "overview": "The analysis failed before completion. No findings were produced.",
                "corpus_note": EVIDENCE_DISCLAIMER,
                "progress": GapProgress(
                    stage="failed",
                    percent=100,
                    message="The analysis failed before completion. No findings were produced.",
                    timeline=[
                        GapTimelineStep(
                            stage="failed",
                            label="Analysis failed before completion",
                            timestamp=now,
                            percent=100,
                        )
                    ],
                ).model_dump(),
                "retrieved_at": created_stamp,
                "completed_at": now,
                "providers_requested": self._safe_selected_providers(request),
                "provider_statuses": [],
                "provider_errors": [],
                "papers": [],
                "themes": [],
                "coverage": GapCoverage().model_dump(),
                "coverage_analysis": GapCoverageAnalysis().model_dump(),
                "evidence": [],
                "limitations": [],
                "future_work": [],
                "gaps": [],
                "questions": [],
                "ai_theme_interpretations": [],
                "ai_future_work_interpretations": [],
                **_cross_paper_defaults(),
                "ai": GapAIStatus(
                    requested=request.use_ai,
                    model=str(getattr(self.ai, "model", "") or ""),
                    status="not_requested" if not request.use_ai else "skipped_no_evidence",
                    details="Analysis failed before AI synthesis.",
                ).model_dump(),
            }
        return self.repo.update_for_user(analysis_id, user_id, results)

    def _safe_selected_providers(self, request: GapAnalysisRequest) -> List[str]:
        available = self._available_provider_ids()
        if request.providers:
            return [pid for pid in request.providers if pid in available]
        return list(available)

    def list_analyses(self, user_id: str) -> List[Dict[str, Any]]:
        records = self.repo.list_for_user(user_id)
        summaries: List[Dict[str, Any]] = []
        for record in records:
            req = record.get("request") or {}
            summaries.append(
                GapAnalysisSummary(
                    id=record.get("id", ""),
                    topic=str(req.get("topic") or "Untitled analysis"),
                    research_question=req.get("research_question"),
                    status=record.get("status", "completed"),
                    gap_status=record.get("gap_status", "insufficient_evidence"),
                    papers_count=len(record.get("papers") or []),
                    gaps_count=len(record.get("gaps") or []),
                    questions_count=len(record.get("questions") or []),
                    evidence_count=len(record.get("evidence") or []),
                    analysis_version=int(record.get("analysis_version") or 1),
                    retrieved_at=record.get("retrieved_at"),
                    createdAt=record.get("createdAt", ""),
                    updatedAt=record.get("updatedAt", ""),
                    ai_status=str((record.get("ai") or {}).get("status") or "not_requested"),
                ).model_dump()
            )
        return summaries

    def get_analysis(self, user_id: str, analysis_id: str) -> Dict[str, Any]:
        return self.repo.get_for_user(analysis_id, user_id)

    def get_status(self, user_id: str, analysis_id: str) -> Dict[str, Any]:
        record = self.repo.get_for_user(analysis_id, user_id)
        progress_raw = record.get("progress") or {}
        progress = GapProgress(**progress_raw) if progress_raw else GapProgress()
        ai = GapAIStatus(**(record.get("ai") or {}))
        return GapAnalysisStatusResponse(
            id=record.get("id", analysis_id),
            status=record.get("status", "completed"),
            gap_status=record.get("gap_status", "insufficient_evidence"),
            progress=progress,
            stage=progress.stage,
            percent=progress.percent,
            message=progress.message or record.get("evidence_status_message", ""),
            analysis_version=int(record.get("analysis_version") or 1),
            retrieved_at=record.get("retrieved_at"),
            completed_at=record.get("completed_at"),
            updated_at=record.get("updatedAt", ""),
            papers_count=len(record.get("papers") or []),
            evidence_count=len(record.get("evidence") or []),
            gaps_count=len(record.get("gaps") or []),
            questions_count=len(record.get("questions") or []),
            providers_requested=list(record.get("providers_requested") or []),
            provider_statuses=list(record.get("provider_statuses") or []),
            provider_errors=list(record.get("provider_errors") or []),
            ai=ai,
            evidence_status_message=record.get("evidence_status_message", ""),
        ).model_dump()

    def get_supporting_evidence(self, user_id: str, analysis_id: str) -> Dict[str, Any]:
        record = self.repo.get_for_user(analysis_id, user_id)
        req = record.get("request") or {}
        coverage_raw = record.get("coverage") or {}
        coverage = GapCoverage(**coverage_raw) if coverage_raw else GapCoverage()
        return SupportingEvidenceResponse(
            analysis_id=record.get("id", analysis_id),
            topic=str(req.get("topic") or ""),
            retrieved_at=record.get("retrieved_at"),
            coverage=coverage,
            coverage_analysis=GapCoverageAnalysis(
                **(record.get("coverage_analysis") or {})
            ),
            evidence=[GapEvidenceExcerpt(**e) for e in (record.get("evidence") or [])],
            limitations=[GapEvidenceExcerpt(**e) for e in (record.get("limitations") or [])],
            future_work=[GapEvidenceExcerpt(**e) for e in (record.get("future_work") or [])],
            papers=[GapPaperRecord(**p) for p in (record.get("papers") or [])],
            disclaimer=EVIDENCE_DISCLAIMER,
        ).model_dump()

    async def refresh_analysis(self, user_id: str, analysis_id: str) -> Dict[str, Any]:
        existing = self.repo.get_for_user(analysis_id, user_id)
        request = GapAnalysisRequest(**(existing.get("request") or {}))
        fresh_clear = getattr(self.full_text, "clear_cache", None)
        if callable(fresh_clear):
            fresh_clear()
        results = await self._run_analysis(request, refresh=True)
        merged = {
            **results,
            "analysis_version": int(existing.get("analysis_version") or 1) + 1,
            "refresh_count": int(existing.get("refresh_count") or 0) + 1,
            "saved_note_ids": list(existing.get("saved_note_ids") or []),
            "created_report_ids": list(existing.get("created_report_ids") or []),
        }
        return self.repo.update_for_user(analysis_id, user_id, merged)

    # ------------------------------------------------------------------ save/report
    def _select_supported_gaps(
        self, record: Dict[str, Any], finding_ids: Optional[List[str]]
    ) -> List[Dict[str, Any]]:
        gaps = list(record.get("gaps") or [])
        supported = [
            gap
            for gap in gaps
            if gap.get("label") == GAP_LABEL
            and isinstance(gap.get("evidence"), list)
            and len(gap.get("evidence") or []) > 0
        ]
        if finding_ids is not None:
            wanted = {str(fid) for fid in finding_ids}
            selected = [gap for gap in supported if gap.get("id") in wanted]
            if not selected:
                raise BadRequestException(
                    "No supported findings matched the requested finding_ids. "
                    "Only findings with verified evidence excerpts can be saved."
                )
            return selected
        if not supported:
            raise BadRequestException(
                "This analysis has no evidence-backed findings to save. "
                "Insufficient evidence cannot be converted into findings."
            )
        return supported

    @staticmethod
    def _evidence_markdown(ev: Dict[str, Any]) -> str:
        lines = [f"  - Excerpt: \"{ev.get('excerpt', '')}\""]
        lines.append(f"    - Paper: {ev.get('paper_title', 'Untitled Work')} (paper ID: {ev.get('paper_id', '')})")
        lines.append(f"    - DOI: {ev.get('doi') or 'not available'}")
        lines.append(f"    - Provider: {ev.get('provider', '')}")
        lines.append(f"    - Canonical URL: {ev.get('canonical_url') or 'not available'}")
        lines.append(f"    - Year: {ev.get('year') if ev.get('year') is not None else 'not available'}")
        lines.append(f"    - Section: {ev.get('section', '')}")
        lines.append(f"    - Access level: {ev.get('access_level', '')}")
        lines.append(
            f"    - Page number: {ev.get('page_number') if ev.get('page_number') is not None else 'not available (not inferred)'}"
        )
        lines.append(f"    - Extracted at: {ev.get('extracted_at', '')}")
        lines.append(f"    - Extraction method: {ev.get('extraction_method', '')}")
        return "\n".join(lines)

    @staticmethod
    def _finding_detail_lines(gap: Dict[str, Any]) -> List[str]:
        evidence_coverage = gap.get("evidence_coverage") or {}
        lines: List[str] = [
            f"- Gap class: {gap.get('gap_class_label') or gap.get('gap_class', 'explicit')} "
            f"({gap.get('gap_class', 'explicit')}) — {gap.get('gap_class_note', '')}",
            f"- Gap type: {gap.get('gap_type_label') or gap.get('gap_type', 'empirical')} "
            f"({gap.get('gap_type', 'empirical')})",
            f"- Support: {gap.get('support_count', 0)} paper(s); "
            f"{len(gap.get('evidence') or [])} excerpt(s); "
            f"evidence strength: {gap.get('evidence_strength', 'limited')}; "
            "confidence is not proof",
            f"- Confidence explanation: {gap.get('confidence_explanation', '')}",
        ]
        if evidence_coverage:
            lines.append(
                "- Evidence coverage: "
                f"{evidence_coverage.get('supporting_papers_count', 0)} of "
                f"{evidence_coverage.get('corpus_size', 0)} retrieved paper(s) "
                f"({evidence_coverage.get('coverage_label', 'limited')}); "
                f"{evidence_coverage.get('supporting_excerpts_count', 0)} excerpt(s) = "
                f"{evidence_coverage.get('full_text_excerpts', 0)} full-text, "
                f"{evidence_coverage.get('abstract_excerpts', 0)} abstract-level, "
                f"{evidence_coverage.get('metadata_excerpts', 0)} metadata-level; "
                f"contradictory mapped: "
                f"{evidence_coverage.get('contradictory_evidence_count', 0)}; "
                f"scope: {evidence_coverage.get('scope', 'retrieved_corpus_only')}."
            )
        supporting_papers = gap.get("supporting_papers") or []
        if supporting_papers:
            lines.append("- Supporting papers:")
            for paper in supporting_papers:
                lines.append(
                    f"  - {paper.get('paper_title') or 'Untitled'} "
                    f"(paper ID: {paper.get('paper_id')}; "
                    f"DOI: {paper.get('doi') or 'not available'}; "
                    f"provider(s): {', '.join(paper.get('providers') or []) or 'unknown'}; "
                    f"canonical URL: {paper.get('canonical_url') or 'not available'}; "
                    f"year: {paper.get('year') if paper.get('year') is not None else 'not available'}; "
                    f"evidence IDs: {', '.join(paper.get('evidence_ids') or []) or 'none'}; "
                    f"access levels: {', '.join(paper.get('access_levels') or []) or 'unknown'}; "
                    f"extraction methods: {', '.join(paper.get('extraction_methods') or []) or 'unknown'})"
                )
        contradictions = gap.get("contradictory_evidence") or []
        if contradictions:
            lines.append("- Contradictory evidence mapped in the retrieved corpus:")
            for item in contradictions:
                lines.append(
                    f"  - Reason: {item.get('reason', '')}; "
                    f"matched terms: {', '.join(item.get('matched_terms') or []) or 'none'}; "
                    f"note: {item.get('note', '')}"
                )
                lines.append(
                    GapExplorerService._evidence_markdown(item.get("evidence") or {})
                )
        else:
            lines.append(
                "- Contradictory evidence: none mapped in the retrieved corpus "
                "(this is not evidence of consensus beyond the retrieved corpus)."
            )
        return lines

    @staticmethod
    def _coverage_analysis_lines(record: Dict[str, Any], heading: str) -> List[str]:
        analysis = record.get("coverage_analysis") or {}
        if not analysis:
            return []
        corpus_size = int(analysis.get("corpus_size") or 0)

        def facet_line(facets: List[Dict[str, Any]]) -> str:
            if not facets:
                return "None detected in the retrieved corpus."
            parts: List[str] = []
            for facet in facets[:10]:
                ids = ", ".join(facet.get("paper_ids") or []) or "no supporting paper IDs"
                parts.append(
                    f"{facet.get('label', 'Unlabelled facet')} "
                    f"({facet.get('paper_count', 0)}/{corpus_size} retrieved paper(s); "
                    f"paper IDs: {ids}; basis: {facet.get('basis', 'not recorded')})"
                )
            return "; ".join(parts)

        trends = analysis.get("publication_trends") or []
        trend_text = (
            "; ".join(
                f"{item.get('year')}: {item.get('paper_count', 0)} paper(s)"
                for item in trends
            )
            if trends
            else "No publication years available in retrieved metadata."
        )
        lines = [
            heading,
            f"- Scope: {analysis.get('scope', 'observed_retrieved_corpus_only')} ({corpus_size} retrieved paper(s))",
            f"- Topics: {facet_line(analysis.get('topics') or [])}",
            f"- Methods: {facet_line(analysis.get('methods') or [])}",
            f"- Datasets: {facet_line(analysis.get('datasets') or [])}",
            f"- Populations: {facet_line(analysis.get('populations') or [])}",
            f"- Publication-year distribution: {trend_text}",
            f"- Publication trend note: {analysis.get('publication_trend_note', '')}",
            f"- Under-represented within retrieved corpus: {facet_line(analysis.get('underrepresented_areas') or [])}",
            f"- Coverage note: {analysis.get('note', '')}",
            f"- Method note: {analysis.get('method_note', '')}",
            "",
        ]
        return lines

    @staticmethod
    def _ai_theme_lines(record: Dict[str, Any], heading: str = "##") -> List[str]:
        items = record.get("ai_theme_interpretations") or []
        if not items:
            return []
        lines = [
            f"{heading} AI-Assisted Theme Interpretations (verify against cited papers)",
            "_AI-assisted interpretations of observed themes in the retrieved corpus only; "
            "they are not findings, not proof of a gap, and not evidence of global absence._",
        ]
        for item in items:
            lines.append(
                f"- **{item.get('theme_label', '')}** (theme: {item.get('theme_id', '')}; "
                f"papers: {', '.join(item.get('paper_ids') or []) or 'none'}; "
                f"matched terms: {', '.join(item.get('matched_terms') or []) or 'none'}): "
                f"{item.get('interpretation', '')}"
            )
        disclaimer = next(
            (str(item.get("disclaimer")) for item in items if item.get("disclaimer")),
            "",
        )
        if disclaimer:
            lines.append(f"- Disclaimer: {disclaimer}")
        return lines

    @staticmethod
    def _ai_future_work_lines(record: Dict[str, Any], heading: str = "##") -> List[str]:
        items = record.get("ai_future_work_interpretations") or []
        if not items:
            return []
        lines = [
            f"{heading} AI-Assisted Future-Work Interpretations (verify against cited excerpts)",
            "_AI-assisted interpretations of author-stated future-work excerpts in the "
            "retrieved corpus only; they are not author claims, findings, or proof of global "
            "absence._",
        ]
        for item in items:
            lines.append(
                f"- {item.get('interpretation', '')} "
                f"(papers: {', '.join(item.get('paper_ids') or []) or 'none'}; "
                f"matched terms: {', '.join(item.get('matched_terms') or []) or 'none'})"
            )
            evidence_items = item.get("evidence") or []
            if evidence_items:
                lines.append("  - Cited author-stated future-work excerpts:")
                for ev in evidence_items:
                    lines.append(GapExplorerService._evidence_markdown(ev))
        disclaimer = next(
            (str(item.get("disclaimer")) for item in items if item.get("disclaimer")),
            "",
        )
        if disclaimer:
            lines.append(f"- Disclaimer: {disclaimer}")
        return lines

    @staticmethod
    def _cross_paper_markdown(record: Dict[str, Any], heading: str = "##") -> List[str]:
        comparisons = record.get("paper_comparisons") or []
        contradictions = record.get("contradictions") or []
        rejected = record.get("rejected_contradiction_candidates") or []
        validations = record.get("gap_validations") or []
        validated_gaps = record.get("validated_gaps") or []
        summary = record.get("cross_paper_summary") or {}
        if not (
            comparisons
            or contradictions
            or rejected
            or validations
            or validated_gaps
            or int(summary.get("papers_compared") or 0) > 0
        ):
            return []
        lines = [
            f"{heading} Cross-Paper Intelligence (retrieved corpus only)",
            "_Cross-paper comparison, contradiction screening and gap validation reflect "
            "only the retrieved corpus and accessible excerpts. Fields that are not "
            "reported are marked Unknown and are not evidence of absence._",
            f"- Scope: {summary.get('scope', 'observed_retrieved_corpus_only')}; "
            f"papers compared: {summary.get('papers_compared', len(comparisons))}; "
            f"potential contradictions: {summary.get('contradiction_count', len(contradictions))}; "
            f"wording-only candidates rejected: {summary.get('rejected_wording_only_count', 0)}; "
            f"gap validations: {summary.get('gap_validation_count', len(validations))}; "
            f"validated gaps: {summary.get('validated_gap_count', len(validated_gaps))}.",
        ]
        if comparisons:
            lines.append("### Paper comparison")
            for comp in comparisons[:12]:
                unknown = ", ".join(comp.get("unknown_fields") or []) or "none"
                fields = (
                    ("objectives", "objectives"),
                    ("research_questions", "research questions"),
                    ("methodology", "methodology"),
                    ("datasets_samples", "datasets/samples"),
                    ("context_geography", "context/geography"),
                    ("findings_conclusions", "findings"),
                    ("author_limitations", "author limitations"),
                    ("future_directions", "future directions"),
                )
                parts = []
                for key, label in fields:
                    value = (comp.get(key) or {}).get("value") or "Unknown"
                    parts.append(f"{label}: {value}")
                lines.append(
                    f"- {comp.get('title') or 'Untitled'} (paper ID: {comp.get('paper_id')}; "
                    f"access: {comp.get('access_level')}; Unknown fields: {unknown}) - "
                    + "; ".join(parts)
                )
        if contradictions:
            lines.append("### Potential cross-paper contradictions")
            for item in contradictions:
                lines.append(
                    f"- {item.get('claim')} (confidence: {item.get('confidence')}; "
                    f"papers: {', '.join(item.get('paper_ids') or []) or 'none'})"
                )
                lines.append(f"  - Finding A: \"{item.get('finding_a', '')}\"")
                lines.append(f"  - Finding B: \"{item.get('finding_b', '')}\"")
                for diff in item.get("methodological_differences") or []:
                    lines.append(f"  - Method difference: {diff}")
                for diff in item.get("contextual_differences") or []:
                    lines.append(f"  - Context/dataset difference: {diff}")
                lines.append(f"  - Explanation: {item.get('explanation', '')}")
                lines.append(f"  - Confidence: {item.get('confidence_explanation', '')}")
        if rejected:
            lines.append("### Rejected contradiction candidates")
            for item in rejected:
                lines.append(
                    f"- Not treated as a contradiction ({item.get('reason')}) between "
                    f"{', '.join(item.get('paper_ids') or []) or 'unknown papers'}: "
                    f"{item.get('detail', '')}"
                )
        if validations:
            lines.append("### Gap validation in the retrieved corpus")
            for item in validations:
                lines.append(
                    f"- {item.get('gap_title')} (status: {item.get('validation_status')}; "
                    f"validated: {item.get('validated')}; evidence strength: "
                    f"{item.get('evidence_strength')}; independent papers: "
                    f"{item.get('independent_paper_count')}; traceability: {item.get('traceability')}; "
                    f"corpus support ratio: {item.get('corpus_support_ratio')}; years: "
                    f"{item.get('year_span')}; contradictions linked: "
                    f"{item.get('contradiction_finding_count', 0)} + "
                    f"{item.get('contradictory_evidence_count', 0)} mapped)"
                )
                for criterion in item.get("criteria") or []:
                    mark = "met" if criterion.get("passed") else "not met"
                    lines.append(
                        f"  - [{mark}] {criterion.get('label')}: {criterion.get('detail')}"
                    )
                lines.append(f"  - Evidence strength: {item.get('evidence_strength_explanation', '')}")
                lines.append(f"  - Conclusion: {item.get('conclusion', '')}")
        if validated_gaps:
            lines.append("### Validated potential gaps in the retrieved corpus")
            for item in validated_gaps:
                lines.append(
                    f"- {item.get('title')} (label: {item.get('label', GAP_LABEL)}; "
                    f"validated gap ID: {item.get('id')}; gap ID: {item.get('gap_id')}; "
                    f"origin: {'AI-assisted suggestion - not evidence' if item.get('ai_assisted') else 'deterministic evidence analysis'})"
                )
                lines.append(f"  - Explanation: {item.get('explanation', '')}")
                lines.append(f"  - Methodological context: {item.get('methodological_context', '')}")
                lines.append(f"  - Evidence strength: {item.get('evidence_strength_explanation', '')}")
                lines.append(f"  - Research opportunity: {item.get('research_opportunity', '')}")
                lines.append(f"  - Why it matters: {item.get('why_it_matters', '')}")
                lines.append(
                    "  - Linked questions: "
                    + (
                        "; ".join(
                            q.get("question", "")
                            for q in (item.get("linked_questions") or [])
                        )
                        or "none"
                    )
                )
                lines.append(
                    "  - Contradictions linked: "
                    + (
                        "; ".join(
                            c.get("claim", "")
                            for c in (item.get("contradictions") or [])
                        )
                        or "none"
                    )
                )
                for ev in item.get("supporting_excerpts") or []:
                    lines.append(GapExplorerService._evidence_markdown(ev))
        disclaimer = record.get("cross_paper_note") or ""
        if disclaimer:
            lines.append(f"- Note: {disclaimer}")
        if record.get("cross_paper_method_note"):
            lines.append(f"- Method: {record.get('cross_paper_method_note')}")
        return lines

    def _findings_markdown(
        self,
        record: Dict[str, Any],
        selected_gaps: List[Dict[str, Any]],
        *,
        include_questions: bool,
    ) -> str:
        req = record.get("request") or {}
        coverage = record.get("coverage") or {}
        lines: List[str] = [
            f"# Research Gap Explorer: {req.get('topic', 'Untitled analysis')}",
            "",
            "> **Potential gaps in the retrieved literature.** This note is derived only from the "
            "retrieved corpus for this analysis and is not a global literature review or proof "
            "that research is absent.",
            "",
            "## Scope & Observed Coverage",
            f"- Analysis ID: {record.get('id', '')} (version {record.get('analysis_version', 1)})",
            f"- Research question: {req.get('research_question') or 'not provided'}",
            f"- Keywords: {', '.join(req.get('keywords') or []) or 'none provided'}",
            f"- Domain: {req.get('domain') or 'not provided'}",
            f"- Retrieved at: {record.get('retrieved_at') or 'not recorded'}",
            f"- Corpus: {coverage.get('corpus_size', 0)} retrieved paper(s); "
            f"{coverage.get('papers_with_abstract', 0)} with abstracts; "
            f"{coverage.get('papers_full_text_retrieved', 0)} with retrieved full text; "
            f"{coverage.get('papers_abstract_only', 0)} abstract-only; "
            f"{coverage.get('papers_metadata_only', 0)} metadata-only.",
            f"- Evidence: {coverage.get('limitation_excerpts', 0)} author-stated limitation excerpt(s); "
            f"{coverage.get('future_work_excerpts', 0)} future-work excerpt(s); "
            f"{coverage.get('evidence_full_text', 0)} full-text; {coverage.get('evidence_abstract', 0)} abstract-level.",
            f"- Gap status: {record.get('gap_status', 'insufficient_evidence')} — "
            f"{record.get('evidence_status_message', '')}",
            "",
        ]
        lines.extend(
            self._coverage_analysis_lines(
                record, "## Observed Coverage Analysis (retrieved corpus only)"
            )
        )
        ai_theme_lines = self._ai_theme_lines(record, "##")
        if ai_theme_lines:
            lines.extend(ai_theme_lines)
            lines.append("")
        ai_future_lines = self._ai_future_work_lines(record, "##")
        if ai_future_lines:
            lines.extend(ai_future_lines)
            lines.append("")
        cross_paper_lines = self._cross_paper_markdown(record, "##")
        if cross_paper_lines:
            lines.extend(cross_paper_lines)
            lines.append("")
        lines.append("## Potential Gaps in the Retrieved Literature")
        for index, gap in enumerate(selected_gaps, start=1):
            origin = (
                "AI-assisted synthesis (verify against cited evidence)"
                if gap.get("ai_assisted")
                else "deterministic evidence analysis"
            )
            lines.append(f"### {index}. {gap.get('title', 'Potential gap')}")
            lines.append(f"- Label: {gap.get('label', GAP_LABEL)}")
            lines.append(f"- Origin: {origin}")
            lines.extend(self._finding_detail_lines(gap))
            lines.append(f"- Description: {gap.get('description', '')}")
            lines.append("- Evidence with provenance:")
            for ev in gap.get("evidence") or []:
                lines.append(self._evidence_markdown(ev))
            lines.append("")

        if include_questions:
            questions = list(record.get("questions") or [])
            lines.append("## Suggested Research Questions")
            if questions:
                lines.append(
                    "_Questions are suggestions for further investigation, not findings. "
                    "AI-assisted questions are labelled and must be verified._"
                )
                for question in questions:
                    lines.append(
                        f"- {question.get('question', '')} "
                        f"[{question.get('label', 'Suggested research question')}; "
                        f"papers: {', '.join(question.get('paper_ids') or []) or 'none'}]"
                    )
            else:
                lines.append("- No research questions were generated because no evidence-backed gaps were found.")
            lines.append("")

        lines.append("## Corpus & Analysis Limitations")
        lines.append(
            f"- {coverage.get('note', EVIDENCE_DISCLAIMER)}"
        )
        lines.append(
            f"- Full-text retrieval attempted: {coverage.get('full_text_attempted', 0)}; "
            f"retrieved: {coverage.get('papers_full_text_retrieved', 0)}; "
            f"failed: {coverage.get('full_text_failed', 0)}; "
            f"not available: {coverage.get('full_text_not_available', 0)}; "
            f"oversized: {coverage.get('full_text_too_large', 0)}; "
            f"unsupported type: {coverage.get('full_text_unsupported', 0)}."
        )
        lines.append(
            "- Metadata-only papers contribute to corpus counts but never to excerpt-based findings."
        )
        return "\n".join(lines).strip() + "\n"

    async def save_findings_to_notes(
        self, user_id: str, analysis_id: str, payload: SaveFindingsRequest
    ) -> Dict[str, Any]:
        record = self.repo.get_for_user(analysis_id, user_id)
        selected_gaps = self._select_supported_gaps(record, payload.finding_ids)
        project_id = payload.project_id
        if project_id:
            self._validate_project(user_id, project_id)
        elif (record.get("request") or {}).get("project_id"):
            project_id = (record.get("request") or {}).get("project_id")
            try:
                self._validate_project(user_id, project_id)
            except Exception:
                project_id = None
        req = record.get("request") or {}
        topic = str(req.get("topic") or "Research gaps")
        title = payload.title or f"Gap Explorer: {topic}"
        title = title.strip()[:300] or "Gap Explorer notes"
        content = self._findings_markdown(
            record, selected_gaps, include_questions=payload.include_questions
        )
        tags = ["gap-explorer", "evidence-backed"]
        if req.get("domain"):
            tags.append(str(req["domain"])[:60])
        if any(gap.get("ai_assisted") for gap in selected_gaps) or record.get(
            "ai_theme_interpretations"
        ) or record.get("ai_future_work_interpretations") or record.get(
            "ai_cross_paper_interpretations"
        ):
            tags.append("ai-assisted")
        note = self.notes_repo.create_for_user(
            user_id,
            {
                "title": title,
                "content": content,
                "tags": tags,
                "project_id": project_id,
                "paper_id": None,
            },
        )
        saved_ids = [gap.get("id") for gap in selected_gaps if gap.get("id")]
        note_ids = list(record.get("saved_note_ids") or [])
        if note["id"] not in note_ids:
            note_ids.append(note["id"])
        self.repo.update_for_user(analysis_id, user_id, {"saved_note_ids": note_ids})
        return SaveFindingsResponse(
            analysis_id=analysis_id,
            note=note,
            saved_finding_ids=saved_ids,
            saved_question_count=len(record.get("questions") or [])
            if payload.include_questions
            else 0,
        ).model_dump()

    async def create_report_from_findings(
        self, user_id: str, analysis_id: str, payload: CreateReportRequest
    ) -> Dict[str, Any]:
        record = self.repo.get_for_user(analysis_id, user_id)
        selected_gaps = self._select_supported_gaps(record, payload.finding_ids)
        project_id = payload.project_id
        if project_id:
            self._validate_project(user_id, project_id)
        elif (record.get("request") or {}).get("project_id"):
            project_id = (record.get("request") or {}).get("project_id")
            try:
                self._validate_project(user_id, project_id)
            except Exception:
                project_id = None

        req = record.get("request") or {}
        topic = str(req.get("topic") or "Research gaps")
        papers_by_id = {p.get("id"): p for p in (record.get("papers") or [])}
        cited_ids: List[str] = []
        for gap in selected_gaps:
            for ev in gap.get("evidence") or []:
                pid = ev.get("paper_id")
                if pid and pid not in cited_ids:
                    cited_ids.append(pid)

        references: List[str] = []
        for pid in cited_ids:
            paper = papers_by_id.get(pid)
            if not paper:
                continue
            try:
                citation = self.citation_service.generate(
                    CitationInput(
                        title=paper.get("title"),
                        authors=paper.get("authors") or [],
                        publication_year=paper.get("publication_year"),
                        journal=paper.get("journal"),
                        doi=paper.get("doi"),
                        url=paper.get("url"),
                    ),
                    [CitationStyle.APA7],
                )
                if citation.citations:
                    references.append(citation.citations[0].formatted)
            except Exception:
                ref = f"{paper.get('title') or 'Untitled Work'} ({paper.get('publication_year') or 'n.d.'})."
                if paper.get("doi"):
                    ref += f" https://doi.org/{paper['doi']}"
                elif paper.get("url"):
                    ref += f" {paper['url']}"
                references.append(ref)

        coverage = record.get("coverage") or {}
        themes = record.get("themes") or []
        limitations = record.get("limitations") or []
        future_work = record.get("future_work") or []
        ai = record.get("ai") or {}

        literature_lines = [
            record.get("overview") or "",
            "",
            "### Observed Themes (retrieved corpus only)",
        ]
        if themes:
            for theme in themes:
                literature_lines.append(
                    f"- {theme.get('label')}: {theme.get('paper_count', 0)} paper(s) "
                    f"(basis: {str(theme.get('basis', '')).replace('_', ' ')})"
                )
        else:
            literature_lines.append("- No recurring indexed topics were available in the retrieved metadata.")
        ai_theme_lines = self._ai_theme_lines(record, "###")
        if ai_theme_lines:
            literature_lines.append("")
            literature_lines.extend(ai_theme_lines)
        literature_lines.append("")
        literature_lines.extend(
            self._coverage_analysis_lines(
                record, "### Observed Coverage Analysis (retrieved corpus only)"
            )
        )

        gap_lines: List[str] = [
            "> **Potential gaps in the retrieved literature.** These findings are derived only "
            "from the retrieved corpus and are not a claim of global absence.",
            "",
        ]
        for index, gap in enumerate(selected_gaps, start=1):
            origin = (
                "AI-assisted synthesis (verify against cited evidence)"
                if gap.get("ai_assisted")
                else "deterministic evidence analysis"
            )
            gap_lines.append(f"### {index}. {gap.get('title', 'Potential gap')}")
            gap_lines.append(f"- Label: {gap.get('label', GAP_LABEL)}")
            gap_lines.append(f"- Origin: {origin}")
            gap_lines.extend(self._finding_detail_lines(gap))
            gap_lines.append(f"- Description: {gap.get('description', '')}")
            gap_lines.append("- Evidence with provenance:")
            for ev in gap.get("evidence") or []:
                gap_lines.append(self._evidence_markdown(ev))
            gap_lines.append("")
        cross_paper_lines = self._cross_paper_markdown(record, "###")
        if cross_paper_lines:
            gap_lines.extend(cross_paper_lines)
            gap_lines.append("")

        limitations_lines = [
            "### Author-Stated Limitations (verbatim excerpts)",
        ]
        if limitations:
            for ev in limitations:
                limitations_lines.append(self._evidence_markdown(ev))
        else:
            limitations_lines.append(
                "- No explicit author-stated limitation excerpts were extracted from the retrieved corpus."
            )
        limitations_lines.extend(
            [
                "",
                "### Analysis Limitations",
                f"- {coverage.get('note', EVIDENCE_DISCLAIMER)}",
                f"- Corpus size: {coverage.get('corpus_size', 0)}; metadata-only: "
                f"{coverage.get('papers_metadata_only', 0)}; abstract-only: "
                f"{coverage.get('papers_abstract_only', 0)}; full text retrieved: "
                f"{coverage.get('papers_full_text_retrieved', 0)}.",
                "- Some full texts may be unavailable, oversized, unsupported or behind paywalls; "
                "such papers were analyzed only at abstract or metadata level.",
            ]
        )

        future_lines = ["### Author-Stated Future Work (verbatim excerpts)"]
        if future_work:
            for ev in future_work:
                future_lines.append(self._evidence_markdown(ev))
        else:
            future_lines.append(
                "- No explicit future-work excerpts were extracted from the retrieved corpus."
            )
        ai_future_lines = self._ai_future_work_lines(record, "###")
        if ai_future_lines:
            future_lines.extend(["", *ai_future_lines])
        if payload.include_questions:
            future_lines.extend(["", "### Suggested Research Questions (suggestions, not findings)"])
            questions = record.get("questions") or []
            if questions:
                for question in questions:
                    future_lines.append(
                        f"- {question.get('question', '')} "
                        f"[{question.get('label', 'Suggested research question')}; "
                        f"papers: {', '.join(question.get('paper_ids') or []) or 'none'}]"
                    )
            else:
                future_lines.append("- No research questions were generated.")

        methodology_lines = [
            f"- Providers requested: {', '.join(record.get('providers_requested') or []) or 'none'}",
            f"- Retrieved at: {record.get('retrieved_at') or 'not recorded'}",
            f"- Analysis version: {record.get('analysis_version', 1)}",
            "- Evidence extraction methods: verbatim excerpts from author-stated limitations/"
            "future-work sections or explicit cue sentences in abstracts/full text; metadata-only "
            "records never contribute excerpt-based findings.",
            f"- Local AI status: {ai.get('status', 'not_requested')}"
            + (f" ({ai.get('details')})" if ai.get("details") else ""),
            f"- AI rejected claims: {len(ai.get('rejected_claims') or [])}",
            f"- AI theme interpretations retained (verify against cited papers): "
            f"{len(record.get('ai_theme_interpretations') or [])}",
            f"- AI future-work interpretations retained (verify against cited excerpts): "
            f"{len(record.get('ai_future_work_interpretations') or [])}",
            f"- AI cross-paper interpretations retained (verify against cited excerpts; not proof): "
            f"{len(record.get('ai_cross_paper_interpretations') or [])}",
            "- Cross-paper comparison, contradiction screening and gap validation are "
            "deterministic over the retrieved corpus only; unknown fields stay Unknown and "
            "are never treated as evidence of absence. Cross-paper criteria: "
            "independent_papers, evidence_traceability, repeated_signal, contradiction_screen, "
            "year_coverage, method_context_diversity, corpus_support.",
            "- AI-assisted interpretations, suggestions and questions are optional outputs "
            "validated against cited evidence; they are not proof of a research gap or of "
            "global absence.",
        ]

        conclusion_lines = [
            record.get("evidence_status_message") or "",
            "",
            coverage.get("note", EVIDENCE_DISCLAIMER),
            "Suggested next step: inspect the cited excerpts and validate each potential gap "
            "against the full paper and broader literature before treating it as a research gap.",
        ]

        section_specs = {
            "literature_review": ("Literature Review & Observed Themes", "\n".join(literature_lines)),
            "findings": ("Potential Gaps in the Retrieved Literature", "\n".join(gap_lines)),
            "limitations": ("Author-Stated Limitations & Analysis Limitations", "\n".join(limitations_lines)),
            "future_scope": ("Future Work & Suggested Research Questions", "\n".join(future_lines)),
            "methodology": ("Retrieval & Evidence Methodology", "\n".join(methodology_lines)),
            "conclusion": ("Conclusion", "\n".join(conclusion_lines)),
        }
        selected_sections = [
            "literature_review",
            "findings",
            "limitations",
            "future_scope",
            "methodology",
            "conclusion",
        ]
        sections = [
            {
                "key": key,
                "title": section_specs[key][0],
                "content": section_specs[key][1],
                "is_ai_draft": False,
            }
            for key in selected_sections
        ]
        title = payload.title or f"Research Gap Report: {topic}"
        title = title.strip()[:400] or "Research Gap Report"
        report = self.reports_repo.create_for_user(
            user_id,
            {
                "title": title,
                "project_id": project_id,
                "paper_ids": cited_ids,
                "selected_sections": selected_sections,
                "sections": sections,
                "references": references,
            },
        )
        report_ids = list(record.get("created_report_ids") or [])
        if report["id"] not in report_ids:
            report_ids.append(report["id"])
        self.repo.update_for_user(analysis_id, user_id, {"created_report_ids": report_ids})
        return CreateReportResponse(
            analysis_id=analysis_id,
            report=report,
            cited_paper_ids=cited_ids,
            supported_finding_ids=[gap.get("id") for gap in selected_gaps if gap.get("id")],
        ).model_dump()

    # ------------------------------------------------------------------ provider health
    async def provider_health(self, *, probe: bool = False) -> Dict[str, Any]:
        selected = self._available_provider_ids()
        if probe:
            providers = getattr(self.retrieval, "providers", None)
            if isinstance(providers, dict) and providers:
                async def _probe(provider: Any) -> None:
                    try:
                        await provider.search("research", SearchFilters(page=1, page_size=1))
                    except Exception:
                        pass

                await asyncio.gather(*[_probe(p) for p in providers.values()])
        statuses = self._provider_statuses_from_service(self.retrieval, selected, [])
        get_unpaywall = getattr(self.full_text, "get_unpaywall_status", None)
        if callable(get_unpaywall):
            try:
                unpaywall_status = get_unpaywall()
            except Exception:
                unpaywall_status = None
            if unpaywall_status and not any(s.get("id") == unpaywall_status.get("id") for s in statuses):
                statuses.append(dict(unpaywall_status))

        ai_available = False
        ai_details = "Local AI status check is unavailable."
        check = getattr(self.ai, "check_status", None)
        if callable(check):
            try:
                ai_available, ai_details = await check()
            except Exception:
                ai_available, ai_details = False, "Local AI status check failed."
        return {
            "checked_at": utc_now_iso(),
            "probed": probe,
            "providers": statuses,
            "ai": {
                "available": bool(ai_available),
                "model": str(getattr(self.ai, "model", "") or ""),
                "details": str(ai_details or ""),
            },
            "states": dict(ProviderStates.LABELS),
            "note": (
                "Provider states reflect the last request made by this backend process. "
                "Use probe=true to send a lightweight live request to each configured provider."
            ),
        }


__all__ = ["GapExplorerService"]
