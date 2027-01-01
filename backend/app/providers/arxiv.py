from __future__ import annotations

import re
import xml.etree.ElementTree as ET
from typing import Any

from app.core.config import Settings
from app.providers.base import ProviderAdapter, ProviderError, ProviderHttpClient
from app.schemas.literature import Author, ProviderRecord, utc_now_iso
from app.services.normalization import (
    clean_text,
    normalize_arxiv_id,
    normalize_doi,
    parse_year,
    strip_markup,
)

_BASE_URL = "https://export.arxiv.org"
_ATOM = "http://www.w3.org/2005/Atom"
_ARXIV = "http://arxiv.org/schemas/atom"
_NS = {"a": _ATOM, "arxiv": _ARXIV}
_STOPWORDS = {
    "a",
    "an",
    "and",
    "are",
    "as",
    "at",
    "be",
    "by",
    "for",
    "from",
    "in",
    "into",
    "is",
    "of",
    "on",
    "or",
    "the",
    "their",
    "to",
    "using",
    "via",
    "with",
}


def _query_terms(query: str) -> list[str]:
    tokens = re.findall(r"[A-Za-z0-9][A-Za-z0-9\-]+", query)
    terms: list[str] = []
    seen: set[str] = set()
    for token in tokens:
        lowered = token.lower()
        if lowered in _STOPWORDS or len(lowered) < 2:
            continue
        if lowered in seen:
            continue
        seen.add(lowered)
        terms.append(token)
        if len(terms) >= 6:
            break
    return terms


def _build_search_query(query: str) -> str:
    terms = _query_terms(query)
    if not terms:
        terms = [query.strip()]
    return " AND ".join(f'all:"{term.replace(chr(34), "")}"' for term in terms)


class ArxivAdapter(ProviderAdapter):
    provider = "arxiv"
    label = "arXiv"
    role = "search"
    capabilities = ["search", "identifier_lookup"]
    docs_url = "https://info.arxiv.org/help/api/index.html"
    rate_limit_note = (
        "Public arXiv API. arXiv asks clients to avoid rapid repeated calls; "
        "the adapter spaces requests by at least 3 seconds and executes one "
        "query per retrieval run."
    )
    config_requirements = []
    max_queries = 1

    def __init__(self, settings: Settings, *, transport: Any = None) -> None:
        super().__init__(settings, transport=transport)
        self.http = ProviderHttpClient(
            self.provider,
            settings,
            base_url=_BASE_URL,
            headers={"Accept": "application/atom+xml"},
            min_interval_seconds=3.0,
            max_concurrent_requests=1,
            transport=transport,
        )

    def is_configured(self) -> bool:
        return True

    def reset_stats(self) -> None:
        self.http.reset_stats()
        super().reset_stats()

    def request_stats(self):
        return self.http.stats

    async def aclose(self) -> None:
        await self.http.aclose()

    async def search(
        self, query: str, *, limit: int, query_id: str | None = None
    ) -> list[ProviderRecord]:
        text = await self.http.get_text(
            "/api/query",
            params={
                "search_query": _build_search_query(query),
                "start": "0",
                "max_results": str(max(1, min(limit, 25))),
            },
        )
        return self._parse_feed(text, query=query)

    async def lookup_identifier(
        self, identifier_type: str, value: str
    ) -> list[ProviderRecord]:
        if identifier_type != "arxiv":
            return []
        arxiv_id = normalize_arxiv_id(value)
        if not arxiv_id:
            return []
        text = await self.http.get_text(
            "/api/query", params={"id_list": arxiv_id, "max_results": "1"}
        )
        return self._parse_feed(text, query=None)

    def _parse_feed(self, text: str, *, query: str | None) -> list[ProviderRecord]:
        try:
            root = ET.fromstring(text)
        except ET.ParseError as exc:
            raise ProviderError(
                "invalid_response",
                "arXiv returned a feed that could not be parsed as XML.",
            ) from exc
        if root.tag != f"{{{_NS['a']}}}feed":
            raise ProviderError("invalid_response", "arXiv did not return an Atom feed.")
        records: list[ProviderRecord] = []
        for entry in root.findall("a:entry", _NS):
            record = self._entry_to_record(entry, query=query)
            if record is not None:
                records.append(record)
        return records

    def _entry_to_record(
        self, entry: ET.Element, *, query: str | None
    ) -> ProviderRecord | None:
        raw_id = entry.findtext("a:id", default="", namespaces=_NS)
        arxiv_id = normalize_arxiv_id(raw_id)
        title = strip_markup(entry.findtext("a:title", default="", namespaces=_NS))
        if not title:
            return None
        abstract = strip_markup(entry.findtext("a:summary", default="", namespaces=_NS))
        if abstract:
            abstract = abstract[:8000]
        published = clean_text(entry.findtext("a:published", default="", namespaces=_NS))
        publication_date = published[:10] if published and len(published) >= 10 else None
        year = parse_year(publication_date)
        authors: list[Author] = []
        for author_node in entry.findall("a:author", _NS):
            name = clean_text(author_node.findtext("a:name", default="", namespaces=_NS))
            if name:
                authors.append(Author(name=name))
        categories: list[str] = []
        for category in entry.findall("a:category", _NS):
            term = clean_text(category.attrib.get("term"))
            if term and term not in categories:
                categories.append(term)
        primary = entry.find("arxiv:primary_category", _NS)
        primary_term = clean_text(primary.attrib.get("term")) if primary is not None else None
        concepts = ([primary_term] if primary_term else []) + [
            category for category in categories if category != primary_term
        ]

        doi = normalize_doi(entry.findtext("arxiv:doi", default="", namespaces=_NS))
        abs_url = clean_text(raw_id)
        if arxiv_id:
            abs_url = f"https://arxiv.org/abs/{arxiv_id}"
        pdf_url = f"https://arxiv.org/pdf/{arxiv_id}" if arxiv_id else None
        for link in entry.findall("a:link", _NS):
            href = clean_text(link.attrib.get("href"))
            title_attr = (link.attrib.get("title") or "").lower()
            content_type = (link.attrib.get("type") or "").lower()
            if href and (title_attr == "pdf" or content_type == "application/pdf"):
                pdf_url = href
        if arxiv_id:
            abs_url = f"https://arxiv.org/abs/{arxiv_id}"
            pdf_url = f"https://arxiv.org/pdf/{arxiv_id}"

        return ProviderRecord(
            provider="arxiv",
            provider_id=arxiv_id,
            record_url=abs_url,
            title=title,
            authors=[author.name for author in authors],
            author_details=authors,
            year=year,
            publication_date=publication_date,
            venue="arXiv",
            publisher="arXiv",
            publication_type="preprint",
            doi=doi,
            arxiv_id=arxiv_id,
            abstract=abstract,
            abstract_available=bool(abstract),
            keywords=categories[:10],
            concepts=concepts[:10],
            is_preprint=True,
            landing_page_url=abs_url or (f"https://doi.org/{doi}" if doi else None),
            pdf_url=pdf_url,
            open_access=True,
            open_access_status="open_access",
            open_access_evidence="arXiv record is an open-access preprint hosted on arXiv",
            license=None,
            cited_by_count=None,
            reference_count=None,
            retrieved_at=utc_now_iso(),
            query=query,
        )
