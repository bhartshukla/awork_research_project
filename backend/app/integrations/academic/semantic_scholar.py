from typing import Any, Dict, List, Optional
import httpx
from app.core.config import get_settings
from app.integrations.academic.base import AcademicProvider, SearchFilters
from app.schemas.paper import NormalizedPaper


class SemanticScholarProvider(AcademicProvider):
    name = "semantic_scholar"
    base_url = "https://api.semanticscholar.org/graph/v1"
    fields = "paperId,title,abstract,authors,year,citationCount,externalIds,url,openAccessPdf,venue,fieldsOfStudy,isOpenAccess"

    def _normalize(self, item: Dict[str, Any]) -> NormalizedPaper:
        ext_ids = item.get("externalIds") or {}
        doi = ext_ids.get("DOI")
        authors = [a.get("name") for a in (item.get("authors") or []) if a.get("name")]
        oa_pdf = item.get("openAccessPdf") or {}
        pdf_url = oa_pdf.get("url") if isinstance(oa_pdf, dict) else None
        topics = [t for t in (item.get("fieldsOfStudy") or []) if isinstance(t, str)]

        return NormalizedPaper(
            id=f"s2:{item.get('paperId', '')}",
            title=item.get("title") or "Untitled Work",
            abstract=item.get("abstract"),
            authors=authors,
            publication_year=item.get("year"),
            doi=doi,
            source="Semantic Scholar",
            journal=item.get("venue") or None,
            citation_count=item.get("citationCount"),
            url=item.get("url"),
            pdf_url=pdf_url,
            is_open_access=item.get("isOpenAccess"),
            topics=topics,
        )

    async def search(
        self, query: str, filters: Optional[SearchFilters] = None
    ) -> List[NormalizedPaper]:
        settings = get_settings()
        filters = filters or SearchFilters()
        offset = max(0, (filters.page - 1) * filters.page_size)
        params: Dict[str, Any] = {
            "query": query,
            "offset": offset,
            "limit": min(filters.page_size, 25),
            "fields": self.fields,
        }
        if filters.year_from or filters.year_to:
            y_from = str(filters.year_from) if filters.year_from else ""
            y_to = str(filters.year_to) if filters.year_to else ""
            params["year"] = f"{y_from}-{y_to}"
        if filters.open_access_only:
            params["openAccessPdf"] = ""

        headers: Dict[str, str] = {}
        if settings.SEMANTIC_SCHOLAR_API_KEY:
            headers["x-api-key"] = settings.SEMANTIC_SCHOLAR_API_KEY

        async with httpx.AsyncClient(timeout=15.0, headers=headers) as client:
            resp = await client.get(f"{self.base_url}/paper/search", params=params)
            resp.raise_for_status()
            data = resp.json()

        results = [self._normalize(item) for item in (data.get("data") or [])]
        if filters.sort == "year_desc":
            results.sort(key=lambda x: x.publication_year or 0, reverse=True)
        elif filters.sort == "citations_desc":
            results.sort(key=lambda x: x.citation_count or 0, reverse=True)
        return results

    async def get_paper(self, identifier: str) -> Optional[NormalizedPaper]:
        clean_id = identifier.replace("s2:", "")
        settings = get_settings()
        headers: Dict[str, str] = {}
        if settings.SEMANTIC_SCHOLAR_API_KEY:
            headers["x-api-key"] = settings.SEMANTIC_SCHOLAR_API_KEY

        async with httpx.AsyncClient(timeout=15.0, headers=headers) as client:
            resp = await client.get(
                f"{self.base_url}/paper/{clean_id}", params={"fields": self.fields}
            )
            if resp.status_code == 404:
                return None
            resp.raise_for_status()
            return self._normalize(resp.json())

