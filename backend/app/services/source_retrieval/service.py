import asyncio
import re
import httpx
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from app.core.config import get_settings
from app.core.exceptions import ServiceUnavailableException, BadRequestException
from app.core.logging import get_logger
from app.integrations.academic.arxiv import ArxivProvider
from app.integrations.academic.base import AcademicProvider, SearchFilters
from app.integrations.academic.crossref import CrossrefProvider
from app.integrations.academic.openalex import OpenAlexProvider
from app.integrations.academic.semantic_scholar import SemanticScholarProvider
from app.integrations.academic.unpaywall import UnpaywallClient
from app.schemas.paper import NormalizedPaper
from app.schemas.source import ResearchSource, ResearchEvidence, ResearchClaim

logger = get_logger(__name__)

SOURCE_TYPE_MAP: Dict[str, str] = {
    "openalex": "academic_paper",
    "semantic_scholar": "academic_paper",
    "crossref": "academic_paper",
    "arxiv": "academic_paper",
    "unpaywall": "academic_paper",
}


class SourceRetrievalService:
    """
    Centralized source retrieval and validation architecture.

    Wraps all academic providers, normalizes results into ResearchSource
    objects, validates metadata, and provides evidence-ready source records.
    """

    def __init__(self) -> None:
        self.providers: Dict[str, AcademicProvider] = {
            "openalex": OpenAlexProvider(),
            "semantic_scholar": SemanticScholarProvider(),
            "crossref": CrossrefProvider(),
            "arxiv": ArxivProvider(),
        }
        self.unpaywall = UnpaywallClient()
        self._cache: Dict[str, Tuple[float, Any]] = {}
        self._cache_ttl_seconds = 300.0
        self.last_errors: List[Dict[str, str]] = []

    def list_providers(self) -> List[Dict[str, str]]:
        return [
            {"id": "openalex", "name": "OpenAlex", "type": "academic_paper",
             "description": "Open scholarly metadata, authors, citations, and OA locations"},
            {"id": "semantic_scholar", "name": "Semantic Scholar", "type": "academic_paper",
             "description": "AI-indexed research papers, abstracts, and citation counts"},
            {"id": "crossref", "name": "Crossref", "type": "academic_paper",
             "description": "DOI registry and publisher publication metadata"},
            {"id": "arxiv", "name": "arXiv", "type": "academic_paper",
             "description": "Open-access scientific preprints"},
        ]

    async def search_sources(
        self,
        query: str,
        provider_ids: Optional[List[str]] = None,
        filters: Optional[SearchFilters] = None,
    ) -> List[ResearchSource]:
        """
        Search across configured academic providers and return validated ResearchSource objects.
        Partial provider failures are captured and do not fail the entire search.
        """
        filters = filters or SearchFilters()
        selected = [
            pid for pid in (provider_ids or list(self.providers.keys()))
            if pid in self.providers
        ]
        if not selected:
            selected = list(self.providers.keys())

        self.last_errors = []
        cache_key = f"sources|{query.lower().strip()}|{','.join(sorted(selected))}|{filters}"
        cached = self._cache.get(cache_key)
        if cached and (datetime.now(timezone.utc).timestamp() - cached[0]) < self._cache_ttl_seconds:
            return cached[1]

        tasks = [self.providers[pid].search(query, filters) for pid in selected]
        raw_results = await asyncio.gather(*tasks, return_exceptions=True)

        sources: List[ResearchSource] = []
        seen_dois: set = set()
        seen_titles: set = set()
        provider_errors: List[Dict[str, str]] = []

        for pid, res in zip(selected, raw_results):
            if isinstance(res, Exception):
                logger.warning("Provider %s failed during source search: %s", pid, res)
                provider_errors.append({"provider": pid, "message": str(res) or "Provider request failed"})
                continue
            for paper in res:
                source = self._paper_to_source(paper, pid)
                # Deduplicate by DOI then title
                doi_key = source.doi.lower().strip() if source.doi else None
                title_key = re.sub(r"[^a-z0-9]", "", source.title.lower())
                if doi_key and doi_key in seen_dois:
                    continue
                if title_key and title_key in seen_titles:
                    continue
                if doi_key:
                    seen_dois.add(doi_key)
                if title_key:
                    seen_titles.add(title_key)
                sources.append(source)

        self.last_errors = provider_errors
        self._cache[cache_key] = (datetime.now(timezone.utc).timestamp(), sources)
        return sources

    async def get_source(self, source_id: str) -> Optional[ResearchSource]:
        """Fetch a single source by provider ID (e.g. 'openalex:W123', 'arxiv:2101.00001', '10.xxxx/xxx')."""
        if ":" in source_id:
            prefix, _ = source_id.split(":", 1)
            prefix_map = {
                "openalex": "openalex",
                "s2": "semantic_scholar",
                "crossref": "crossref",
                "arxiv": "arxiv",
            }
            pid = prefix_map.get(prefix)
            if pid and pid in self.providers:
                paper = await self.providers[pid].get_paper(source_id)
                if paper:
                    return self._paper_to_source(paper, pid)
        # Fallback: treat as DOI via Crossref then OpenAlex
        if source_id.startswith("10."):
            paper = await self.providers["crossref"].get_paper(source_id)
            if paper:
                return self._paper_to_source(paper, "crossref")
            paper = await self.providers["openalex"].get_paper(source_id)
            if paper:
                return self._paper_to_source(paper, "openalex")
        return None

    async def enrich_with_unpaywall(self, source: ResearchSource) -> ResearchSource:
        """Enrich a source with open-access PDF location from Unpaywall (if configured)."""
        settings = get_settings()
        if not settings.UNPAYWALL_EMAIL or not source.doi:
            return source
        try:
            pdf_url = await self.unpaywall.lookup_oa_pdf(source.doi)
            if pdf_url and self.validate_source_url(pdf_url):
                if not source.original_url:
                    source.original_url = pdf_url
                source.metadata["unpaywall_pdf_url"] = pdf_url
                source.verification_status = self._verification_status(source.doi, source.original_url)
        except Exception as exc:
            logger.warning("Unpaywall enrichment failed for %s: %s", source.doi, exc)
        return source

    def _paper_to_source(self, paper: NormalizedPaper, provider_id: str) -> ResearchSource:
        source_type = SOURCE_TYPE_MAP.get(provider_id, "academic_paper")
        source_id = paper.id or f"{provider_id}:{paper.title[:24]}"
        publication_year = paper.publication_year
        pub_date = str(publication_year) if publication_year else None
        doi = paper.doi.strip() if paper.doi else None
        original_url = paper.url or paper.pdf_url
        if not self.validate_source_url(original_url):
            original_url = None
        if doi and not original_url and self.validate_doi(doi):
            doi_url = f"https://doi.org/{doi}"
            if self.validate_source_url(doi_url):
                original_url = doi_url
        verification_status = self._verification_status(doi, original_url)

        return ResearchSource(
            id=source_id,
            title=paper.title or "Untitled Work",
            authors=paper.authors,
            publication_date=pub_date,
            doi=doi,
            original_url=original_url,
            source_type=source_type,
            verification_status=verification_status,
            metadata={
                "provider": provider_id,
                "source": paper.source,
                "journal": paper.journal,
                "citation_count": paper.citation_count,
                "is_open_access": paper.is_open_access,
                "pdf_url": paper.pdf_url,
                "topics": paper.topics,
                "abstract": paper.abstract,
                "verification_basis": "doi+url_metadata_syntax_only",
            },
        )

    def validate_source_url(self, url: Optional[str]) -> bool:
        """Basic validation that a source URL is well-formed."""
        if not url:
            return False
        return bool(re.match(r"^https?://[^\s/$.?#].[^\s]*$", url.strip()))

    def validate_doi(self, doi: Optional[str]) -> bool:
        """Basic DOI syntax validation (does not resolve the DOI)."""
        if not doi:
            return False
        return bool(re.match(r"^10\.\d{4,9}/\S+$", doi.strip(), re.IGNORECASE))

    def _verification_status(self, doi: Optional[str], url: Optional[str]) -> str:
        """Metadata-level validation only; never implies full-text verification."""
        doi_ok = self.validate_doi(doi)
        url_ok = self.validate_source_url(url)
        if doi_ok and url_ok:
            return "verified"
        if doi_ok or url_ok:
            return "partial"
        return "unverified"

    def extract_evidence_excerpt(self, text: str, query_terms: List[str]) -> Tuple[str, Optional[int]]:
        """
        Extract a relevant excerpt from source text around query terms.
        Returns (excerpt, approximate_page_or_position).
        """
        if not text:
            return "", None
        lowered = text.lower()
        best_pos = -1
        best_term = ""
        for term in query_terms:
            pos = lowered.find(term.lower())
            if pos != -1 and (best_pos == -1 or pos < best_pos):
                best_pos = pos
                best_term = term
        if best_pos == -1:
            # Return first 300 chars as fallback
            return text[:300].strip(), None
        start = max(0, best_pos - 150)
        end = min(len(text), best_pos + 150)
        excerpt = text[start:end].strip()
        return excerpt, None
