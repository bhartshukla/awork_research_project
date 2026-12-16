from typing import Any, Dict, List, Optional
import httpx
from app.core.config import get_settings
from app.integrations.academic.base import AcademicProvider, SearchFilters
from app.schemas.paper import NormalizedPaper


def _reconstruct_inverted_abstract(inverted_index: Optional[Dict[str, List[int]]]) -> Optional[str]:
    if not inverted_index or not isinstance(inverted_index, dict):
        return None
    words: Dict[int, str] = {}
    for word, positions in inverted_index.items():
        if isinstance(positions, list):
            for pos in positions:
                words[pos] = word
    if not words:
        return None
    return " ".join(words[idx] for idx in sorted(words.keys()))


class OpenAlexProvider(AcademicProvider):
    name = "openalex"
    base_url = "https://api.openalex.org"

    def _normalize(self, work: Dict[str, Any]) -> NormalizedPaper:
        raw_id = work.get("id", "")
        short_id = raw_id.split("/")[-1] if raw_id else ""
        doi_raw = work.get("doi")
        doi = doi_raw.replace("https://doi.org/", "") if isinstance(doi_raw, str) else None

        authors: List[str] = []
        for authorship in work.get("authorships", []) or []:
            author_obj = authorship.get("author") or {}
            name = author_obj.get("display_name")
            if name:
                authors.append(name)

        primary_loc = work.get("primary_location") or {}
        source_obj = primary_loc.get("source") or {}
        journal = source_obj.get("display_name")
        pdf_url = primary_loc.get("pdf_url") or (work.get("open_access") or {}).get("oa_url")
        oa_info = work.get("open_access") or {}
        is_oa = oa_info.get("is_oa")

        topics = [
            t.get("display_name")
            for t in (work.get("topics") or [])[:5]
            if isinstance(t, dict) and t.get("display_name")
        ]

        return NormalizedPaper(
            id=f"openalex:{short_id}" if short_id else f"openalex:{doi or work.get('title', '')[:24]}",
            title=work.get("title") or "Untitled Work",
            abstract=_reconstruct_inverted_abstract(work.get("abstract_inverted_index")),
            authors=authors,
            publication_year=work.get("publication_year"),
            doi=doi,
            source="OpenAlex",
            journal=journal,
            citation_count=work.get("cited_by_count"),
            url=raw_id or (f"https://doi.org/{doi}" if doi else None),
            pdf_url=pdf_url,
            is_open_access=is_oa,
            topics=topics,
        )

    async def search(
        self, query: str, filters: Optional[SearchFilters] = None
    ) -> List[NormalizedPaper]:
        settings = get_settings()
        filters = filters or SearchFilters()
        params: Dict[str, Any] = {
            "search": query,
            "page": filters.page,
            "per-page": min(filters.page_size, 25),
        }
        if settings.OPENALEX_API_KEY:
            params["api_key"] = settings.OPENALEX_API_KEY

        filter_parts: List[str] = []
        if filters.year_from and filters.year_to:
            filter_parts.append(f"publication_year:{filters.year_from}-{filters.year_to}")
        elif filters.year_from:
            filter_parts.append(f"publication_year:>{filters.year_from - 1}")
        elif filters.year_to:
            filter_parts.append(f"publication_year:<{filters.year_to + 1}")
        if filters.open_access_only:
            filter_parts.append("is_oa:true")
        if filter_parts:
            params["filter"] = ",".join(filter_parts)

        if filters.sort == "year_desc":
            params["sort"] = "publication_year:desc"
        elif filters.sort == "citations_desc":
            params["sort"] = "cited_by_count:desc"

        headers = {"User-Agent": "AWORK.RE/1.0 (mailto:research@awork.re)"}
        async with httpx.AsyncClient(timeout=15.0, headers=headers) as client:
            resp = await client.get(f"{self.base_url}/works", params=params)
            resp.raise_for_status()
            data = resp.json()

        return [self._normalize(w) for w in (data.get("results") or [])]

    async def get_paper(self, identifier: str) -> Optional[NormalizedPaper]:
        clean_id = identifier.replace("openalex:", "")
        if clean_id.startswith("10."):
            clean_id = f"https://doi.org/{clean_id}"
        settings = get_settings()
        params: Dict[str, Any] = {}
        if settings.OPENALEX_API_KEY:
            params["api_key"] = settings.OPENALEX_API_KEY

        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(f"{self.base_url}/works/{clean_id}", params=params)
            if resp.status_code == 404:
                return None
            resp.raise_for_status()
            return self._normalize(resp.json())

