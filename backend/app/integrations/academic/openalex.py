from typing import Any, Dict, List, Optional

from app.core.config import get_settings
from app.integrations.academic.base import (
    AcademicProvider,
    ProviderRequestError,
    ProviderStates,
    SearchFilters,
    normalize_doi,
    normalize_title_key,
)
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
    display_name = "OpenAlex"
    description = "Open scholarly metadata, authors, citations, references and open-access links"
    docs_url = "https://docs.openalex.org/"
    api_key_env = "OPENALEX_API_KEY"
    supports_full_text = True
    full_text_note = (
        "Provides open-access location metadata. Full text is only retrieved when an "
        "open-access PDF/text URL is exposed and accessible."
    )
    base_url = "https://api.openalex.org"

    def _normalize(self, work: Dict[str, Any]) -> NormalizedPaper:
        raw_id = work.get("id", "")
        short_id = raw_id.split("/")[-1] if raw_id else ""
        doi = normalize_doi(work.get("doi"))
        ids = work.get("ids") or {}

        authors: List[str] = []
        for authorship in work.get("authorships", []) or []:
            author_obj = (authorship or {}).get("author") or {}
            name = author_obj.get("display_name")
            if name:
                authors.append(name)

        primary_loc = work.get("primary_location") or {}
        best_oa = work.get("best_oa_location") or {}
        source_obj = primary_loc.get("source") or {}
        journal = source_obj.get("display_name")
        oa_info = work.get("open_access") or {}
        oa_url = oa_info.get("oa_url")
        pdf_candidates = [
            primary_loc.get("pdf_url"),
            best_oa.get("pdf_url"),
            oa_url,
        ]
        pdf_url = next((u for u in pdf_candidates if isinstance(u, str) and u), None)
        is_oa = oa_info.get("is_oa")
        if is_oa is None:
            is_oa = bool(best_oa.get("is_oa"))

        topics = [
            t.get("display_name")
            for t in (work.get("topics") or [])[:5]
            if isinstance(t, dict) and t.get("display_name")
        ]
        if not topics:
            topics = [
                c.get("display_name")
                for c in (work.get("concepts") or [])[:5]
                if isinstance(c, dict) and c.get("display_name")
            ]

        full_text_urls: List[str] = []
        raw_locations = [best_oa, primary_loc]
        for location in work.get("locations") or []:
            if isinstance(location, dict):
                raw_locations.append(location)
        candidate_urls: List[Any] = [
            best_oa.get("pdf_url"),
            primary_loc.get("pdf_url"),
            pdf_url,
        ]
        for location in raw_locations:
            candidate_urls.append(location.get("pdf_url"))
        for candidate in candidate_urls:
            if isinstance(candidate, str) and candidate and candidate not in full_text_urls:
                full_text_urls.append(candidate)

        external_ids: Dict[str, str] = {}
        if short_id:
            external_ids["openalex"] = short_id
        for key in ("pmid", "pmcid"):
            raw = ids.get(key)
            if isinstance(raw, str) and raw:
                external_ids[key] = raw.rsplit("/", 1)[-1]

        refs = [
            r if isinstance(r, str) else str(r)
            for r in (work.get("referenced_works") or [])[:50]
        ]

        landing = primary_loc.get("landing_page_url")
        canonical = (
            f"https://doi.org/{doi}"
            if doi
            else landing or raw_id or None
        )

        return NormalizedPaper(
            id=f"openalex:{short_id}" if short_id else f"openalex:{doi or normalize_title_key(work.get('title'))[:24]}",
            title=work.get("title") or "Untitled Work",
            abstract=_reconstruct_inverted_abstract(work.get("abstract_inverted_index")),
            authors=authors,
            publication_year=work.get("publication_year"),
            doi=doi,
            source="OpenAlex",
            journal=journal,
            citation_count=work.get("cited_by_count"),
            url=canonical,
            pdf_url=pdf_url,
            is_open_access=is_oa,
            topics=topics,
            external_ids=external_ids,
            full_text_urls=full_text_urls,
            references=refs,
            providers=["openalex"],
            metadata={"type": work.get("type"), "language": work.get("language")},
        )

    async def _search(self, query: str, filters: SearchFilters) -> List[NormalizedPaper]:
        settings = get_settings()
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

        data = await self._get_json(f"{self.base_url}/works", params=params)
        return [self._normalize(w) for w in (data.get("results") or []) if isinstance(w, dict)]

    async def _get_paper(self, identifier: str) -> Optional[NormalizedPaper]:
        clean_id = identifier.replace("openalex:", "").strip()
        if clean_id.startswith("https://openalex.org/"):
            clean_id = clean_id.rsplit("/", 1)[-1]
        doi = normalize_doi(clean_id)
        if doi:
            clean_id = f"https://doi.org/{doi}"
        settings = get_settings()
        params: Dict[str, Any] = {}
        if settings.OPENALEX_API_KEY:
            params["api_key"] = settings.OPENALEX_API_KEY
        response = await self._request(
            "GET", f"{self.base_url}/works/{clean_id}", params=params
        )
        if response.status_code == 404:
            return None
        try:
            return self._normalize(response.json())
        except ValueError as exc:
            raise ProviderRequestError(
                ProviderStates.REQUEST_FAILED, "OpenAlex returned invalid JSON."
            ) from exc
