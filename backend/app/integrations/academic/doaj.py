from typing import Any, Dict, List, Optional
from urllib.parse import quote, urlsplit

from app.integrations.academic.base import (
    AcademicProvider,
    ProviderRequestError,
    ProviderStates,
    SearchFilters,
    normalize_doi,
)
from app.schemas.paper import NormalizedPaper


def _is_http_url(value: Any) -> bool:
    return isinstance(value, str) and value.strip().lower().startswith(("http://", "https://"))


def _looks_like_pdf(url: str) -> bool:
    try:
        path = urlsplit(url).path.lower()
    except ValueError:
        return url.lower().split("?", 1)[0].endswith(".pdf")
    return path.endswith(".pdf")


class DoajProvider(AcademicProvider):
    """Directory of Open Access Journals article metadata via the public DOAJ API v4."""

    name = "doaj"
    display_name = "DOAJ"
    description = "Directory of Open Access Journals metadata, abstracts and OA full-text links"
    docs_url = "https://doaj.org/api/v4/docs"
    supports_full_text = True
    full_text_note = (
        "DOAJ records may expose publisher-hosted open-access PDF links. Only explicit "
        "PDF links are considered; HTML landing pages are never scraped."
    )
    base_url = "https://doaj.org/api/v4"
    # DOAJ documents a rate limit of two requests per second on all API routes.
    min_request_interval = 0.5

    def _normalize(self, item: Dict[str, Any]) -> NormalizedPaper:
        bib = item.get("bibjson") if isinstance(item.get("bibjson"), dict) else {}
        raw_id = str(item.get("id") or "").strip() or None
        raw_title = bib.get("title") or "Untitled Work"

        year: Optional[int] = None
        raw_year = bib.get("year")
        if raw_year is not None and str(raw_year)[:4].isdigit():
            year = int(str(raw_year)[:4])

        identifiers = bib.get("identifier") if isinstance(bib.get("identifier"), list) else []
        doi: Optional[str] = None
        issns: List[str] = []
        for identifier in identifiers:
            if not isinstance(identifier, dict):
                continue
            id_type = str(identifier.get("type") or "").strip().lower()
            value = str(identifier.get("id") or "").strip()
            if not value:
                continue
            if id_type == "doi" and not doi:
                doi = normalize_doi(value)
            elif id_type in {"eissn", "pissn", "issn"} and value not in issns:
                issns.append(value)
        if not doi:
            for identifier in identifiers:
                if isinstance(identifier, dict):
                    candidate = normalize_doi(identifier.get("id"))
                    if candidate:
                        doi = candidate
                        break

        authors: List[str] = []
        for author in bib.get("author") or []:
            name = ""
            if isinstance(author, str):
                name = author.strip()
            elif isinstance(author, dict):
                name = str(
                    author.get("name")
                    or author.get("fullName")
                    or " ".join(
                        part
                        for part in (
                            author.get("given") or author.get("firstName"),
                            author.get("family") or author.get("lastName"),
                        )
                        if part
                    )
                    or ""
                ).strip()
            if name:
                authors.append(name)

        journal_obj = bib.get("journal")
        journal = None
        if isinstance(journal_obj, dict):
            raw_journal = journal_obj.get("title")
            journal = str(raw_journal).strip() if raw_journal else None
        elif isinstance(journal_obj, str):
            journal = journal_obj.strip() or None

        pdf_urls: List[str] = []
        landing_links: List[str] = []
        for link in bib.get("link") or []:
            if not isinstance(link, dict):
                continue
            url = link.get("url")
            if not _is_http_url(url):
                continue
            url = str(url).strip()
            link_type = str(link.get("type") or "").strip().lower()
            content_type = str(link.get("content_type") or "").strip().upper()
            if link_type and link_type != "fulltext":
                continue
            if content_type == "PDF" or _looks_like_pdf(url):
                if url not in pdf_urls:
                    pdf_urls.append(url)
            else:
                if content_type == "HTML" or not landing_links:
                    if url not in landing_links:
                        landing_links.append(url)

        if doi:
            canonical_url = f"https://doi.org/{doi}"
        elif raw_id:
            canonical_url = f"https://doaj.org/article/{raw_id}"
        elif landing_links:
            canonical_url = landing_links[0]
        elif pdf_urls:
            canonical_url = pdf_urls[0]
        else:
            canonical_url = None

        topics: List[str] = []
        for keyword in bib.get("keywords") or []:
            if isinstance(keyword, str) and keyword.strip() and keyword.strip() not in topics:
                topics.append(keyword.strip())
        for subject in bib.get("subject") or []:
            if isinstance(subject, dict):
                term = subject.get("term")
                if isinstance(term, str) and term.strip() and term.strip() not in topics:
                    topics.append(term.strip())
            elif isinstance(subject, str) and subject.strip() and subject.strip() not in topics:
                topics.append(subject.strip())

        external_ids: Dict[str, str] = {}
        if raw_id:
            external_ids["doaj"] = raw_id
        if doi:
            external_ids["doi"] = doi
        for issn in issns[:2]:
            external_ids.setdefault("issn", issn)
        journal_issns: List[str] = []
        journal_languages: List[str] = []
        journal_country = None
        publisher = None
        if isinstance(journal_obj, dict):
            for issn in journal_obj.get("issns") or []:
                if isinstance(issn, str) and issn.strip() and issn not in journal_issns:
                    journal_issns.append(issn.strip())
            for language in journal_obj.get("language") or []:
                if isinstance(language, str) and language.strip() and language not in journal_languages:
                    journal_languages.append(language.strip())
            raw_country = journal_obj.get("country")
            journal_country = str(raw_country).strip() if raw_country else None
            raw_publisher = journal_obj.get("publisher")
            publisher = str(raw_publisher).strip() if raw_publisher else None
        if journal_issns and "issn" not in external_ids:
            external_ids["issn"] = journal_issns[0]

        raw_title_text = str(raw_title).strip() or "Untitled Work"
        return NormalizedPaper(
            id=f"doaj:{raw_id}" if raw_id else f"doaj:{normalize_doi(doi) or raw_title_text[:24]}",
            title=raw_title_text,
            abstract=bib.get("abstract") or None,
            authors=authors,
            publication_year=year,
            doi=doi,
            source="DOAJ",
            journal=journal,
            citation_count=None,
            url=canonical_url,
            pdf_url=pdf_urls[0] if pdf_urls else None,
            is_open_access=True,
            topics=topics[:8],
            external_ids=external_ids,
            full_text_urls=pdf_urls[:4],
            references=[],
            providers=["doaj"],
            metadata={
                "publisher": publisher,
                "journal_country": journal_country,
                "journal_languages": journal_languages[:5],
                "issns": journal_issns[:4],
                "keywords": topics[:12],
                "doaj_last_updated": item.get("last_updated"),
                "landing_links": landing_links[:3],
            },
        )

    async def _search(self, query: str, filters: SearchFilters) -> List[NormalizedPaper]:
        cleaned = (query or "").strip()
        if not cleaned:
            return []
        page = max(1, filters.page)
        page_size = min(max(filters.page_size, 1), 25)
        params: Dict[str, Any] = {"page": page, "pageSize": page_size}
        url = f"{self.base_url}/search/articles/{quote(cleaned, safe='')}"
        data = await self._get_json(url, params=params)
        items = data.get("results") if isinstance(data, dict) else []
        results = [
            self._normalize(item)
            for item in (items or [])
            if isinstance(item, dict)
        ]
        if filters.year_from:
            results = [
                p for p in results
                if p.publication_year is None or p.publication_year >= filters.year_from
            ]
        if filters.year_to:
            results = [
                p for p in results
                if p.publication_year is None or p.publication_year <= filters.year_to
            ]
        if filters.author:
            needle = filters.author.lower().strip()
            results = [
                p for p in results if any(needle in author.lower() for author in p.authors)
            ]
        if filters.sort == "year_desc":
            results.sort(key=lambda p: p.publication_year or 0, reverse=True)
        return results

    async def _get_paper(self, identifier: str) -> Optional[NormalizedPaper]:
        clean = (identifier or "").strip()
        if clean.lower().startswith("doaj:"):
            clean = clean.split(":", 1)[1].strip()
        if not clean:
            return None
        doi = normalize_doi(clean)
        if doi:
            url = f"{self.base_url}/search/articles/{quote(f'doi:{doi}', safe='')}"
            data = await self._get_json(url, params={"page": 1, "pageSize": 1})
            items = data.get("results") if isinstance(data, dict) else []
            if not items or not isinstance(items[0], dict):
                return None
            return self._normalize(items[0])
        response = await self._request(
            "GET", f"{self.base_url}/articles/{quote(clean, safe='')}"
        )
        if response.status_code == 404:
            return None
        try:
            data = response.json()
        except ValueError as exc:
            raise ProviderRequestError(
                ProviderStates.REQUEST_FAILED, "DOAJ returned invalid JSON."
            ) from exc
        return self._normalize(data) if isinstance(data, dict) else None
