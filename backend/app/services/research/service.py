import asyncio
import time
from dataclasses import replace
from typing import Any, Dict, List, Optional, Tuple

from app.integrations.academic.base import (
    AcademicProvider,
    ProviderRequestError,
    SearchFilters,
    normalize_doi,
    normalize_title_key,
)
from app.integrations.academic.registry import build_academic_providers
from app.services.research.ranking import (
    RANKING_METHOD_LEXICAL,
    paper_has_query_support,
    rank_papers_with_method,
)
from app.schemas.paper import NormalizedPaper, ProviderError, SearchResponse

__all__ = ["ResearchSearchService", "_normalize_title_key"]


def _normalize_external_key(key: str) -> Optional[str]:
    lowered = (key or "").strip().lower()
    if not lowered:
        return None
    if "doi" in lowered:
        return "doi"
    if "arxiv" in lowered:
        return "arxiv"
    if "pmcid" in lowered or lowered in {"pmc", "pmc_id"}:
        return "pmcid"
    if "pmid" in lowered or "pubmed" in lowered:
        return "pmid"
    if "openalex" in lowered:
        return "openalex"
    if "semantic" in lowered or "corpus" in lowered or lowered in {"s2", "s2_id"}:
        return "s2"
    if "core" in lowered:
        return "core"
    return None


def _normalize_external_value(canonical: str, value: str) -> Optional[str]:
    cleaned = (value or "").strip().lower()
    if not cleaned:
        return None
    if canonical == "doi":
        return normalize_doi(value)
    if canonical == "arxiv":
        cleaned = cleaned.replace("arxiv:", "").strip()
        # Strip common arXiv version suffixes (e.g. 2401.12345v2) for matching.
        if "v" in cleaned:
            head, _, tail = cleaned.rpartition("v")
            if head and tail.isdigit() and head.count(".") == 1:
                cleaned = head
        return cleaned or None
    return cleaned


def _normalize_title_key(title: str) -> str:
    return normalize_title_key(title)


class ResearchSearchService:
    """Unified academic paper discovery service with deduplication and caching."""

    def __init__(self) -> None:
        self.providers: Dict[str, AcademicProvider] = build_academic_providers()
        self._cache: Dict[str, Tuple[float, SearchResponse]] = {}
        self._cache_ttl_seconds = 120.0
        # Optional test/tuning override for bounded per-provider call timeout.
        self.provider_call_timeout: Optional[float] = None

    def list_providers(self) -> List[Dict[str, object]]:
        items: List[Dict[str, object]] = []
        for provider in self.providers.values():
            status = provider.status() if hasattr(provider, "status") else {}
            items.append(
                {
                    "id": provider.name,
                    "name": getattr(provider, "display_name", provider.name),
                    "description": getattr(provider, "description", ""),
                    "configured": status.get("configured", True),
                    "state": status.get("state", "not_checked"),
                    "requires_api_key": getattr(provider, "requires_api_key", False),
                    "api_key_env": getattr(provider, "api_key_env", "") or None,
                }
            )
        return items

    def _merge_duplicate(self, existing: NormalizedPaper, paper: NormalizedPaper) -> None:
        # Enrich missing fields without overwriting existing ones. Metadata is
        # never fabricated: only values actually returned by a provider are used.
        if not existing.title and paper.title:
            existing.title = paper.title
        if not existing.abstract and paper.abstract:
            existing.abstract = paper.abstract
        for author in paper.authors or []:
            if (
                author
                and author not in existing.authors
                and len(existing.authors) < 30
            ):
                existing.authors.append(author)
        if existing.publication_year is None and paper.publication_year is not None:
            existing.publication_year = paper.publication_year
        if not existing.journal and paper.journal:
            existing.journal = paper.journal
        if not existing.pdf_url and paper.pdf_url:
            existing.pdf_url = paper.pdf_url
        if existing.citation_count is None and paper.citation_count is not None:
            existing.citation_count = paper.citation_count
        if not existing.doi and paper.doi:
            normalized = normalize_doi(paper.doi)
            if normalized:
                existing.doi = normalized
        if not existing.url and paper.url:
            existing.url = paper.url
        if existing.is_open_access is not True and paper.is_open_access is not None:
            existing.is_open_access = paper.is_open_access
        for ext_key, ext_val in (paper.external_ids or {}).items():
            if ext_val is not None:
                existing.external_ids.setdefault(ext_key, ext_val)
        for url in paper.full_text_urls or []:
            if url and url not in existing.full_text_urls:
                existing.full_text_urls.append(url)
        for ref in paper.references or []:
            if ref and ref not in existing.references and len(existing.references) < 50:
                existing.references.append(ref)
        for topic in paper.topics or []:
            if topic and topic not in existing.topics and len(existing.topics) < 12:
                existing.topics.append(topic)
        for metadata_key, metadata_val in (paper.metadata or {}).items():
            existing.metadata.setdefault(metadata_key, metadata_val)
        for pid in paper.providers or []:
            if pid not in existing.providers:
                existing.providers.append(pid)

    def _dedupe_aliases(self, paper: NormalizedPaper) -> List[str]:
        aliases: List[str] = []
        doi_key = normalize_doi(paper.doi)
        if doi_key:
            aliases.append(f"doi:{doi_key}")
        raw_id = (paper.id or "").strip().lower()
        if raw_id:
            aliases.append(f"id:{raw_id}")
        for key, value in (paper.external_ids or {}).items():
            if not isinstance(value, str):
                continue
            canonical = _normalize_external_key(key)
            if not canonical:
                continue
            normalized = _normalize_external_value(canonical, value)
            if not normalized:
                continue
            if canonical == "doi":
                aliases.append(f"doi:{normalized}")
            else:
                aliases.append(f"ext:{canonical}:{normalized}")
        title_key = normalize_title_key(paper.title)
        if title_key:
            aliases.append(f"title:{title_key}")
        # Deduplicate preserving order.
        seen: set = set()
        unique: List[str] = []
        for alias in aliases:
            if alias not in seen:
                seen.add(alias)
                unique.append(alias)
        return unique

    def _deduplicate(self, papers: List[NormalizedPaper]) -> List[NormalizedPaper]:
        seen_aliases: Dict[str, int] = {}
        merged: List[NormalizedPaper] = []

        for paper in papers:
            doi_key = normalize_doi(paper.doi)
            if doi_key:
                paper.doi = doi_key
            aliases = self._dedupe_aliases(paper)

            existing_idx: Optional[int] = None
            for alias in aliases:
                if alias in seen_aliases:
                    existing_idx = seen_aliases[alias]
                    break

            if existing_idx is not None:
                existing = merged[existing_idx]
                self._merge_duplicate(existing, paper)
                # Register aliases learned from both records so later records
                # can match either DOI, external ID or title form.
                for alias in aliases + self._dedupe_aliases(existing):
                    seen_aliases[alias] = existing_idx
                continue

            idx = len(merged)
            merged.append(paper)
            for alias in aliases:
                seen_aliases[alias] = idx

        return merged

    def _provider_timeout_seconds(self, provider: AcademicProvider) -> float:
        if self.provider_call_timeout is not None:
            return max(0.01, float(self.provider_call_timeout))
        base = float(getattr(provider, "timeout", 15.0) or 15.0)
        retries = max(0, int(getattr(provider, "max_retries", 2) or 0))
        retry_max = float(getattr(provider, "retry_max", 6.0) or 0.0)
        total = base * (retries + 1) + retry_max * retries + 5.0
        return max(1.0, min(total, 120.0))

    async def search(
        self,
        query: str,
        provider_ids: Optional[List[str]] = None,
        filters: Optional[SearchFilters] = None,
        use_cache: bool = True,
        filter_unrelated: bool = False,
    ) -> SearchResponse:
        filters = filters or SearchFilters()
        selected = [
            pid for pid in (provider_ids or list(self.providers.keys()))
            if pid in self.providers
        ]
        if not selected:
            selected = list(self.providers.keys())

        cache_key = (
            f"{query.lower().strip()}|{','.join(sorted(selected))}|{filters}"
            f"|filter_unrelated={int(filter_unrelated)}"
        )
        if use_cache:
            cached = self._cache.get(cache_key)
            if cached and (time.time() - cached[0]) < self._cache_ttl_seconds:
                return cached[1]

        # Gather provider pages across the requested window so the merged
        # result can be globally deduplicated, sorted and sliced.
        requested_page = filters.page
        provider_page_size = min(max(filters.page_size, 1), 25)

        async def _call_provider(pid: str, page_no: int) -> List[NormalizedPaper]:
            provider = self.providers[pid]
            coro = provider.search(
                query,
                replace(filters, page=page_no, page_size=provider_page_size),
            )
            timeout = self._provider_timeout_seconds(provider)
            return await asyncio.wait_for(coro, timeout=timeout)

        task_specs: List[Tuple[str, int]] = [
            (pid, page_no)
            for pid in selected
            for page_no in range(1, requested_page + 1)
        ]
        tasks = [_call_provider(pid, page_no) for pid, page_no in task_specs]
        raw_results = await asyncio.gather(*tasks, return_exceptions=True)

        all_papers: List[NormalizedPaper] = []
        errors: List[ProviderError] = []
        error_providers: set = set()
        last_page_counts: Dict[str, int] = {}

        for (pid, page_no), res in zip(task_specs, raw_results):
            if isinstance(res, Exception):
                if pid not in error_providers:
                    if isinstance(res, ProviderRequestError):
                        message = res.message
                    elif isinstance(res, (asyncio.TimeoutError, TimeoutError)):
                        message = (
                            "Provider request timed out before a response was "
                            "returned; partial results from other sources are shown."
                        )
                    else:
                        message = str(res) or "Provider request failed"
                    errors.append(ProviderError(provider=pid, message=message))
                    error_providers.add(pid)
                continue
            if res is None:
                res = []
            if not isinstance(res, list):
                if pid not in error_providers:
                    errors.append(
                        ProviderError(
                            provider=pid,
                            message="Provider returned an unexpected response shape.",
                        )
                    )
                    error_providers.add(pid)
                continue
            for paper in res:
                if pid not in paper.providers:
                    paper.providers.append(pid)
            all_papers.extend(res)
            if page_no == requested_page:
                last_page_counts[pid] = len(res)

        deduped = self._deduplicate(all_papers)

        if filters.author:
            author_q = filters.author.lower().strip()
            deduped = [
                p for p in deduped
                if any(author_q in a.lower() for a in p.authors)
            ]
        if filters.topic:
            topic_q = filters.topic.lower().strip()
            deduped = [
                p for p in deduped
                if any(topic_q in t.lower() for t in p.topics)
                or topic_q in (p.title or "").lower()
                or topic_q in (p.abstract or "").lower()
            ]
        if filters.open_access_only:
            deduped = [p for p in deduped if p.is_open_access or p.pdf_url]

        unrelated_filtered = 0
        ranking_method = RANKING_METHOD_LEXICAL
        if filters.sort == "relevance":
            if filter_unrelated and deduped:
                supported = [
                    p for p in deduped if paper_has_query_support(query, p)
                ]
                # Only filter when at least one relevant record exists; an
                # all-unmatched response (e.g. paraphrase-only or non-English
                # query) is kept rather than returning a misleading empty page.
                if supported and len(supported) < len(deduped):
                    unrelated_filtered = len(deduped) - len(supported)
                    deduped = supported
            deduped, ranking_method = rank_papers_with_method(query, deduped)
        elif filters.sort == "year_desc":
            deduped.sort(key=lambda p: p.publication_year or 0, reverse=True)
        elif filters.sort == "citations_desc":
            deduped.sort(key=lambda p: p.citation_count or 0, reverse=True)

        start = (requested_page - 1) * filters.page_size
        page_results = deduped[start:start + filters.page_size]
        has_more = len(deduped) > start + len(page_results) or any(
            count >= provider_page_size for count in last_page_counts.values()
        )

        response = SearchResponse(
            query=query,
            total=len(deduped),
            page=requested_page,
            page_size=filters.page_size,
            providers_queried=selected,
            provider_errors=errors,
            results=page_results,
            has_more=has_more,
            ranking_method=ranking_method,
            unrelated_results_filtered=unrelated_filtered,
        )
        if use_cache:
            self._cache[cache_key] = (time.time(), response)
        return response

    def clear_cache(self) -> None:
        self._cache.clear()
        for provider in self.providers.values():
            clear = getattr(provider, "clear_cache", None)
            if callable(clear):
                clear()

    def get_provider_statuses(
        self, provider_ids: Optional[List[str]] = None
    ) -> List[Dict[str, Any]]:
        ids = provider_ids or list(self.providers.keys())
        statuses: List[Dict[str, Any]] = []
        for pid in ids:
            provider = self.providers.get(pid)
            if provider is None:
                continue
            status = getattr(provider, "status", None)
            if callable(status):
                statuses.append(status())
            else:
                statuses.append(
                    {
                        "id": pid,
                        "name": pid,
                        "configured": getattr(provider, "configured", True),
                        "state": "not_checked",
                        "state_label": "Not checked yet",
                        "message": "No request made yet",
                    }
                )
        return statuses

    async def get_paper(self, paper_id: str) -> Optional[NormalizedPaper]:
        if ":" in paper_id:
            prefix, _ = paper_id.split(":", 1)
            prefix_map = {
                "openalex": "openalex",
                "s2": "semantic_scholar",
                "crossref": "crossref",
                "arxiv": "arxiv",
                "europe_pmc": "europe_pmc",
                "pubmed": "pubmed",
                "core": "core",
                "doaj": "doaj",
            }
            pid = prefix_map.get(prefix)
            if pid and pid in self.providers:
                return await self.providers[pid].get_paper(paper_id)

        doi = normalize_doi(paper_id)
        if doi:
            for pid in ("crossref", "openalex", "europe_pmc", "pubmed", "doaj", "semantic_scholar"):
                if pid not in self.providers:
                    continue
                try:
                    paper = await self.providers[pid].get_paper(doi)
                except Exception:
                    paper = None
                if paper:
                    return paper
        return None
