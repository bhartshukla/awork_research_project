import asyncio
import re
import time
from typing import Dict, List, Optional, Tuple
from app.integrations.academic.arxiv import ArxivProvider
from app.integrations.academic.base import AcademicProvider, SearchFilters
from app.integrations.academic.crossref import CrossrefProvider
from app.integrations.academic.openalex import OpenAlexProvider
from app.integrations.academic.semantic_scholar import SemanticScholarProvider
from app.schemas.paper import NormalizedPaper, ProviderError, SearchResponse


def _normalize_title_key(title: str) -> str:
    return re.sub(r"[^a-z0-9]", "", title.lower())


class ResearchSearchService:
    """Unified academic paper discovery service with deduplication and caching."""

    def __init__(self) -> None:
        self.providers: Dict[str, AcademicProvider] = {
            "openalex": OpenAlexProvider(),
            "semantic_scholar": SemanticScholarProvider(),
            "crossref": CrossrefProvider(),
            "arxiv": ArxivProvider(),
        }
        self._cache: Dict[str, Tuple[float, SearchResponse]] = {}
        self._cache_ttl_seconds = 120.0

    def list_providers(self) -> List[Dict[str, str]]:
        return [
            {"id": "openalex", "name": "OpenAlex", "description": "Open scholarly metadata, authors, citations, and OA links"},
            {"id": "semantic_scholar", "name": "Semantic Scholar", "description": "AI-indexed research papers, abstracts, and citation counts"},
            {"id": "crossref", "name": "Crossref", "description": "DOI registry and publisher publication metadata"},
            {"id": "arxiv", "name": "arXiv", "description": "Open-access scientific preprints in CS, physics, math, and more"},
        ]

    def _deduplicate(self, papers: List[NormalizedPaper]) -> List[NormalizedPaper]:
        seen_dois: Dict[str, int] = {}
        seen_titles: Dict[str, int] = {}
        merged: List[NormalizedPaper] = []

        for paper in papers:
            doi_key = paper.doi.lower().strip() if paper.doi else None
            title_key = _normalize_title_key(paper.title)

            existing_idx: Optional[int] = None
            if doi_key and doi_key in seen_dois:
                existing_idx = seen_dois[doi_key]
            elif title_key and title_key in seen_titles:
                existing_idx = seen_titles[title_key]

            if existing_idx is not None:
                existing = merged[existing_idx]
                # Enrich missing fields without overwriting existing ones
                if not existing.abstract and paper.abstract:
                    existing.abstract = paper.abstract
                if not existing.pdf_url and paper.pdf_url:
                    existing.pdf_url = paper.pdf_url
                if existing.citation_count is None and paper.citation_count is not None:
                    existing.citation_count = paper.citation_count
                if not existing.doi and paper.doi:
                    existing.doi = paper.doi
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
    ) -> SearchResponse:
        filters = filters or SearchFilters()
        selected = [
            pid for pid in (provider_ids or list(self.providers.keys()))
            if pid in self.providers
        ]
        if not selected:
            selected = list(self.providers.keys())

        cache_key = f"{query.lower().strip()}|{','.join(sorted(selected))}|{filters}"
        cached = self._cache.get(cache_key)
        if cached and (time.time() - cached[0]) < self._cache_ttl_seconds:
            return cached[1]

        tasks = [self.providers[pid].search(query, filters) for pid in selected]
        raw_results = await asyncio.gather(*tasks, return_exceptions=True)

        all_papers: List[NormalizedPaper] = []
        errors: List[ProviderError] = []

        for pid, res in zip(selected, raw_results):
            if isinstance(res, Exception):
                errors.append(ProviderError(provider=pid, message=str(res) or "Provider request failed"))
            else:
                all_papers.extend(res)

        deduped = self._deduplicate(all_papers)

        # Post-filters for author and topic across heterogeneous APIs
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

        if filters.sort == "year_desc":
            deduped.sort(key=lambda p: p.publication_year or 0, reverse=True)
        elif filters.sort == "citations_desc":
            deduped.sort(key=lambda p: p.citation_count or 0, reverse=True)

        response = SearchResponse(
            query=query,
            total=len(deduped),
            page=filters.page,
            page_size=filters.page_size,
            providers_queried=selected,
            provider_errors=errors,
            results=deduped,
        )
        self._cache[cache_key] = (time.time(), response)
        return response

    async def get_paper(self, paper_id: str) -> Optional[NormalizedPaper]:
        if ":" in paper_id:
            prefix, _ = paper_id.split(":", 1)
            prefix_map = {
                "openalex": "openalex",
                "s2": "semantic_scholar",
                "crossref": "crossref",
                "arxiv": "arxiv",
            }
            pid = prefix_map.get(prefix)
            if pid and pid in self.providers:
                return await self.providers[pid].get_paper(paper_id)

        # Fallback: treat as DOI via Crossref then OpenAlex
        if paper_id.startswith("10."):
            paper = await self.providers["crossref"].get_paper(paper_id)
            if paper:
                return paper
            return await self.providers["openalex"].get_paper(paper_id)
        return None

