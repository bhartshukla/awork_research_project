from typing import Any, Dict, List, Optional

from app.core.config import get_settings
from app.integrations.academic.base import (
    AcademicProvider,
    ProviderRequestError,
    ProviderStates,
    SearchFilters,
    normalize_doi,
)
from app.schemas.paper import NormalizedPaper


class SemanticScholarProvider(AcademicProvider):
    name = "semantic_scholar"
    display_name = "Semantic Scholar"
    description = "AI-indexed research papers, abstracts, citation metrics and open-access PDFs"
    docs_url = "https://www.semanticscholar.org/product/api"
    api_key_env = "SEMANTIC_SCHOLAR_API_KEY"
    supports_full_text = True
    full_text_note = (
        "Returns openAccessPdf links where exposed. Full text is retrieved only from "
        "those open-access links; abstracts are used when no PDF is accessible."
    )
    base_url = "https://api.semanticscholar.org/graph/v1"
    fields = (
        "paperId,title,abstract,authors,year,citationCount,referenceCount,"
        "externalIds,url,openAccessPdf,venue,publicationVenue,fieldsOfStudy,"
        "isOpenAccess,publicationDate,publicationTypes"
    )

    def _normalize(self, item: Dict[str, Any]) -> NormalizedPaper:
        ext_ids = item.get("externalIds") or {}
        doi = normalize_doi(ext_ids.get("DOI"))
        authors = [a.get("name") for a in (item.get("authors") or []) if a.get("name")]
        oa_pdf = item.get("openAccessPdf") or {}
        pdf_url = oa_pdf.get("url") if isinstance(oa_pdf, dict) else None
        topics = [t for t in (item.get("fieldsOfStudy") or []) if isinstance(t, str)]

        external_ids: Dict[str, str] = {}
        for key in ("PubMed", "ArXiv", "CorpusId", "MAG"):
            value = ext_ids.get(key)
            if value is not None and str(value).strip():
                external_ids[key.lower()] = str(value).strip()

        full_text_urls = [pdf_url] if isinstance(pdf_url, str) and pdf_url else []
        venue = item.get("venue") or ((item.get("publicationVenue") or {}).get("name"))

        return NormalizedPaper(
            id=f"s2:{item.get('paperId', '')}",
            title=item.get("title") or "Untitled Work",
            abstract=item.get("abstract"),
            authors=authors,
            publication_year=item.get("year"),
            doi=doi,
            source="Semantic Scholar",
            journal=venue,
            citation_count=item.get("citationCount"),
            url=item.get("url"),
            pdf_url=pdf_url,
            is_open_access=item.get("isOpenAccess") if item.get("isOpenAccess") is not None else bool(pdf_url),
            topics=topics,
            external_ids=external_ids,
            full_text_urls=full_text_urls,
            providers=["semantic_scholar"],
            metadata={
                "reference_count": item.get("referenceCount"),
                "publication_date": item.get("publicationDate"),
                "publication_types": item.get("publicationTypes") or [],
            },
        )

    async def _search(self, query: str, filters: SearchFilters) -> List[NormalizedPaper]:
        settings = get_settings()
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

        try:
            data = await self._get_json(
                f"{self.base_url}/paper/search", params=params, headers=headers
            )
        except ProviderRequestError:
            raise

        results = [
            self._normalize(item) for item in (data.get("data") or []) if isinstance(item, dict)
        ]
        if filters.sort == "year_desc":
            results.sort(key=lambda x: x.publication_year or 0, reverse=True)
        elif filters.sort == "citations_desc":
            results.sort(key=lambda x: x.citation_count or 0, reverse=True)
        return results

    async def _get_paper(self, identifier: str) -> Optional[NormalizedPaper]:
        clean_id = identifier.replace("s2:", "").strip()
        settings = get_settings()
        headers: Dict[str, str] = {}
        if settings.SEMANTIC_SCHOLAR_API_KEY:
            headers["x-api-key"] = settings.SEMANTIC_SCHOLAR_API_KEY
        response = await self._request(
            "GET",
            f"{self.base_url}/paper/{clean_id}",
            params={"fields": self.fields},
            headers=headers,
        )
        if response.status_code == 404:
            return None
        try:
            return self._normalize(response.json())
        except ValueError as exc:
            raise ProviderRequestError(
                ProviderStates.REQUEST_FAILED, "Semantic Scholar returned invalid JSON."
            ) from exc
