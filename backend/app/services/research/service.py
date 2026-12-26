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
from app.services.research.ranking import rank_papers
from app.schemas.paper import NormalizedPaper, ProviderError, SearchResponse

__all__ = ["ResearchSearchService", "_normalize_title_key"]


def _normalize_title_key(title: str) -> str:
    return normalize_title_key(title)


class ResearchSearchService:
    """Unified academic paper discovery service with deduplication and caching."""

    def __init__(self) -> None:
        self.providers: Dict[str, AcademicProvider] = build_academic_providers()
        self._cache: Dict[str, Tuple[float, SearchResponse]] = {}
        self._cache_ttl_seconds = 120.0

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
        # Enrich missing fields without overwriting existing ones.
        if not existing.abstract and paper.abstract:
            existing.abstract = paper.abstract
        if not existing.pdf_url and paper.pdf_url:
            existing.pdf_url = paper.pdf_url
        if existing.citation_count is None and paper.citation_count is not None:
            existing.citation_count = paper.citation_count
        if not existing.doi and paper.doi:
            existing.doi = normalize_doi(paper.doi)
        if not existing.url and paper.url:
            existing.url = paper.url
        if existing.is_open_access is not True and paper.is_open_access is True:
            existing.is_open_access = True
        for ext_key, ext_val in (paper.external_ids or {}).items():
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

    def _deduplicate(self, papers: List[NormalizedPaper]) -> List[NormalizedPaper]:
        seen_dois: Dict[str, int] = {}
        seen_titles: Dict[str, int] = {}
        merged: List[NormalizedPaper] = []

        for paper in papers:
            doi_key = normalize_doi(paper.doi)
            if doi_key:
                paper.doi = doi_key
            title_key = normalize_title_key(paper.title)

            existing_idx: Optional[int] = None
            if doi_key and doi_key in seen_dois:
                existing_idx = seen_dois[doi_key]
            elif title_key and title_key in seen_titles:
                existing_idx = seen_titles[title_key]

            if existing_idx is not None:
                existing = merged[existing_idx]
                self._merge_duplicate(existing, paper)
                # Register aliases learned from the merged record.
                if doi_key:
                    seen_dois[doi_key] = existing_idx
                if title_key:
                    seen_titles[title_key] = existing_idx
                existing_title_key = normalize_title_key(existing.title)
                if existing_title_key:
                    seen_titles[existing_title_key] = existing_idx
                if existing.doi:
                    seen_dois[existing.doi] = existing_idx
                continue

            idx = len(merged)
            merged.append(paper)
            if doi_key:
                seen_dois[doi_key] = idx
            if title_key:
                seen_titles[title_key] = idx

        return merged

    async def search(
        self,
        query: str,
        provider_ids: Optional[List[str]] = None,
        filters: Optional[SearchFilters] = None,
        use_cache: bool = True,
    ) -> SearchResponse:
        filters = filters or SearchFilters()
        selected = [
            pid for pid in (provider_ids or list(self.providers.keys()))
            if pid in self.providers
        ]
        if not selected:
            selected = list(self.providers.keys())

        cache_key = f"{query.lower().strip()}|{','.join(sorted(selected))}|{filters}"
        if use_cache:
            cached = self._cache.get(cache_key)
            if cached and (time.time() - cached[0]) < self._cache_ttl_seconds:
                return cached[1]

        # Gather provider pages across the requested window so the merged
        # result can be globally deduplicated, sorted and sliced.
        requested_page = filters.page
        provider_page_size = min(max(filters.page_size, 1), 25)
        task_specs: List[Tuple[str, int]] = [
            (pid, page_no)
            for pid in selected
            for page_no in range(1, requested_page + 1)
        ]
        tasks = [
            self.providers[pid].search(
                query,
                replace(filters, page=page_no, page_size=provider_page_size),
            )
            for pid, page_no in task_specs
        ]
        raw_results = await asyncio.gather(*tasks, return_exceptions=True)

        all_papers: List[NormalizedPaper] = []
        errors: List[ProviderError] = []
        error_providers: set = set()
        last_page_counts: Dict[str, int] = {}

        for (pid, page_no), res in zip(task_specs, raw_results):
            if isinstance(res, Exception):
                if pid not in error_providers:
                    message = (
                        res.message
                        if isinstance(res, ProviderRequestError)
                        else (str(res) or "Provider request failed")
                    )
                    errors.append(ProviderError(provider=pid, message=message))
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

        if filters.sort == "relevance":
            deduped = rank_papers(query, deduped)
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
