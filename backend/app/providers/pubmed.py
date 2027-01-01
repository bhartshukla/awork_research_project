from __future__ import annotations

import re
import xml.etree.ElementTree as ET
from typing import Any

from app.core.config import Settings
from app.providers.base import ProviderAdapter, ProviderError, ProviderHttpClient
from app.schemas.literature import Author, ProviderRecord, utc_now_iso
from app.services.normalization import (
    clean_text,
    normalize_doi,
    normalize_orcid,
    parse_year,
    strip_markup,
)

_BASE_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils"
_MONTHS = {
    "jan": 1,
    "feb": 2,
    "mar": 3,
    "apr": 4,
    "may": 5,
    "jun": 6,
    "jul": 7,
    "aug": 8,
    "sep": 9,
    "oct": 10,
    "nov": 11,
    "dec": 12,
}


def _node_text(node: ET.Element | None) -> str | None:
    if node is None:
        return None
    return clean_text("".join(node.itertext()))


def _parse_month(value: str | None) -> int | None:
    if not value:
        return None
    cleaned = value.strip().lower()
    if cleaned.isdigit():
        month = int(cleaned)
        return month if 1 <= month <= 12 else None
    return _MONTHS.get(cleaned[:3])


def _publication_date(article: ET.Element) -> tuple[str | None, int | None]:
    pub_date = article.find("./MedlineCitation/Article/Journal/JournalIssue/PubDate")
    if pub_date is not None:
        year = parse_year(_node_text(pub_date.find("Year")))
        month = _parse_month(_node_text(pub_date.find("Month")))
        day_text = _node_text(pub_date.find("Day"))
        day = int(day_text) if day_text and day_text.isdigit() else None
        if year is None:
            medline_date = _node_text(pub_date.find("MedlineDate"))
            if medline_date:
                match = re.search(r"(19|20)\d{2}", medline_date)
                year = int(match.group(0)) if match else None
        if year:
            month_value = month or 1
            day_value = day if day is not None and 1 <= day <= 31 else 1
            if month is None:
                return f"{year:04d}", year
            return f"{year:04d}-{month_value:02d}-{day_value:02d}", year
    article_date = article.find("./MedlineCitation/Article/ArticleDate")
    if article_date is not None:
        year = parse_year(_node_text(article_date.find("Year")))
        month = _parse_month(_node_text(article_date.find("Month"))) or 1
        day_text = _node_text(article_date.find("Day"))
        day = int(day_text) if day_text and day_text.isdigit() else 1
        if year:
            return f"{year:04d}-{month:02d}-{day:02d}", year
    return None, None


def _authors(article: ET.Element) -> list[Author]:
    authors: list[Author] = []
    author_list = article.find("./MedlineCitation/Article/AuthorList")
    if author_list is None:
        return authors
    for node in author_list.findall("Author"):
        last_name = _node_text(node.find("LastName"))
        fore_name = _node_text(node.find("ForeName"))
        initials = _node_text(node.find("Initials"))
        collective = _node_text(node.find("CollectiveName"))
        name = (
            " ".join(part for part in (fore_name or initials, last_name) if part)
            if last_name
            else collective
        )
        if not name:
            continue
        orcid = None
        for identifier in node.findall("Identifier"):
            if (identifier.attrib.get("Source") or "").upper() == "ORCID":
                orcid = normalize_orcid(identifier.text)
                break
        affiliations: list[str] = []
        for affiliation in node.findall("./AffiliationInfo/Affiliation"):
            text = _node_text(affiliation)
            if text and text not in affiliations:
                affiliations.append(text)
        authors.append(
            Author(name=name, orcid=orcid, affiliations=affiliations[:5])
        )
    return authors


def _abstract(article: ET.Element) -> str | None:
    abstract_node = article.find("./MedlineCitation/Article/Abstract")
    if abstract_node is None:
        return None
    sections: list[str] = []
    for section in abstract_node.findall("AbstractText"):
        text = strip_markup("".join(section.itertext()))
        if not text:
            continue
        label = clean_text(section.attrib.get("Label"))
        sections.append(f"{label}: {text}" if label else text)
    combined = clean_text(" ".join(sections))
    return combined[:8000] if combined else None


class PubMedAdapter(ProviderAdapter):
    provider = "pubmed"
    label = "PubMed"
    role = "search"
    capabilities = ["search", "doi_lookup", "identifier_lookup"]
    docs_url = "https://www.ncbi.nlm.nih.gov/books/NBK25501/"
    rate_limit_note = (
        "NCBI E-utilities allow about 3 requests/second without a key and 10 "
        "requests/second with NCBI_API_KEY. Every request identifies tool and "
        "email (when configured) and requests are spaced accordingly."
    )
    config_requirements = [
        "NCBI_API_KEY (optional; raises NCBI rate limits)",
        "PUBMED_EMAIL or AWORK_CONTACT_EMAIL (recommended for E-utilities identification)",
    ]
    max_queries = 2

    def __init__(self, settings: Settings, *, transport: Any = None) -> None:
        super().__init__(settings, transport=transport)
        self.http = ProviderHttpClient(
            self.provider,
            settings,
            base_url=_BASE_URL,
            headers={"Accept": "application/json, application/xml"},
            min_interval_seconds=0.11 if settings.ncbi_api_key else 0.36,
            transport=transport,
        )

    def is_configured(self) -> bool:
        return True

    def _common_params(self) -> dict[str, str]:
        params: dict[str, str] = {"tool": "awork-re"}
        email = self.settings.pubmed_email_value
        if email:
            params["email"] = email
        if self.settings.ncbi_api_key:
            params["api_key"] = self.settings.ncbi_api_key
        return params

    def reset_stats(self) -> None:
        self.http.reset_stats()
        super().reset_stats()

    def request_stats(self):
        return self.http.stats

    async def aclose(self) -> None:
        await self.http.aclose()

    async def _search_pmids(self, term: str, limit: int) -> list[str]:
        params = self._common_params()
        params.update(
            {
                "db": "pubmed",
                "term": term,
                "retmode": "json",
                "retmax": str(max(1, min(limit, 25))),
                "sort": "relevance",
            }
        )
        payload = await self.http.get_json("/esearch.fcgi", params=params)
        result = payload.get("esearchresult") if isinstance(payload, dict) else None
        id_list = result.get("idlist") if isinstance(result, dict) else None
        if not isinstance(id_list, list):
            raise ProviderError("invalid_response", "PubMed returned an unreadable identifier list.")
        return [str(pmid) for pmid in id_list if str(pmid).strip()]

    async def _fetch_pmids(
        self, pmids: list[str], *, query: str | None
    ) -> list[ProviderRecord]:
        if not pmids:
            return []
        params = self._common_params()
        params.update(
            {
                "db": "pubmed",
                "id": ",".join(pmids),
                "retmode": "xml",
            }
        )
        text = await self.http.get_text("/efetch.fcgi", params=params)
        try:
            root = ET.fromstring(text)
        except ET.ParseError as exc:
            raise ProviderError(
                "invalid_response",
                "PubMed returned a response that could not be parsed as XML.",
            ) from exc
        if root.tag != "PubmedArticleSet" or root.find(".//ERROR") is not None:
            raise ProviderError("invalid_response", "PubMed did not return a readable article set.")
        records: list[ProviderRecord] = []
        for article in root.findall(".//PubmedArticle"):
            record = self._article_to_record(article, query=query)
            if record is not None:
                records.append(record)
        return records

    async def search(
        self, query: str, *, limit: int, query_id: str | None = None
    ) -> list[ProviderRecord]:
        pmids = await self._search_pmids(query, limit)
        return await self._fetch_pmids(pmids, query=query)

    async def lookup_doi(self, doi: str) -> ProviderRecord | None:
        normalized = normalize_doi(doi)
        if not normalized:
            return None
        pmids = await self._search_pmids(f"{normalized}[DOI]", 1)
        records = await self._fetch_pmids(pmids[:1], query=None)
        return records[0] if records else None

    async def lookup_identifier(
        self, identifier_type: str, value: str
    ) -> list[ProviderRecord]:
        if identifier_type not in {"pubmed", "pmid"}:
            return []
        cleaned = "".join(character for character in value if character.isdigit())
        if not cleaned:
            return []
        return await self._fetch_pmids([cleaned[:12]], query=None)

    def _article_to_record(
        self, article: ET.Element, *, query: str | None
    ) -> ProviderRecord | None:
        title_node = article.find("./MedlineCitation/Article/ArticleTitle")
        title = strip_markup(
            "".join(title_node.itertext()) if title_node is not None else None
        )
        if not title:
            return None
        pmid = _node_text(article.find("./MedlineCitation/PMID"))
        pmcid: str | None = None
        doi: str | None = None
        for identifier in article.findall("./PubmedData/ArticleIdList/ArticleId"):
            id_type = (identifier.attrib.get("IdType") or "").lower()
            text = clean_text(identifier.text)
            if not text:
                continue
            if id_type == "doi" and not doi:
                doi = normalize_doi(text)
            elif id_type == "pmc" and not pmcid:
                pmcid = text if text.upper().startswith("PMC") else f"PMC{text}"
        if not doi:
            for location in article.findall("./MedlineCitation/Article/ELocationID"):
                if (location.attrib.get("EIdType") or "").lower() == "doi":
                    doi = normalize_doi(location.text)
                    if doi:
                        break

        journal = article.find("./MedlineCitation/Article/Journal")
        journal_title = _node_text(journal.find("Title")) if journal is not None else None
        journal_abbrev = (
            _node_text(journal.find("ISOAbbreviation")) if journal is not None else None
        )
        venue = journal_title or journal_abbrev
        publication_date, year = _publication_date(article)
        authors = _authors(article)
        abstract = _abstract(article)
        publication_types = [
            _node_text(node)
            for node in article.findall(
                "./MedlineCitation/Article/PublicationTypeList/PublicationType"
            )
        ]
        publication_type = next((value for value in publication_types if value), None)
        is_preprint = any(
            "preprint" in (value or "").lower() for value in publication_types
        ) or any(
            token in (venue or "").lower()
            for token in ("medrxiv", "biorxiv", "arxiv", "research square")
        )

        keywords = [
            _node_text(node)
            for node in article.findall("./MedlineCitation/KeywordList/Keyword")
            if _node_text(node)
        ][:12]
        concepts = [
            _node_text(node)
            for node in article.findall(
                "./MedlineCitation/MeshHeadingList/MeshHeading/DescriptorName"
            )
            if _node_text(node)
        ][:12]

        volume = _node_text(article.find("./MedlineCitation/Article/Journal/JournalIssue/Volume"))
        issue = _node_text(article.find("./MedlineCitation/Article/Journal/JournalIssue/Issue"))
        pages = _node_text(article.find("./MedlineCitation/Article/Pagination/MedlinePgn"))
        landing_page_url = (
            f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/" if pmid else None
        )
        record_url = landing_page_url

        return ProviderRecord(
            provider="pubmed",
            provider_id=pmid,
            record_url=record_url,
            title=title,
            authors=[author.name for author in authors],
            author_details=authors,
            year=year,
            publication_date=publication_date,
            venue=venue,
            publisher=None,
            publication_type=publication_type,
            doi=doi,
            pmid=pmid,
            pmcid=pmcid,
            abstract=abstract,
            abstract_available=bool(abstract),
            keywords=[value for value in keywords if value],
            concepts=[value for value in concepts if value],
            is_preprint=is_preprint,
            landing_page_url=landing_page_url,
            pdf_url=None,
            open_access=None,
            open_access_status="unknown",
            open_access_evidence=None,
            license=None,
            cited_by_count=None,
            reference_count=None,
            volume=volume,
            issue=issue,
            pages=pages,
            retrieved_at=utc_now_iso(),
            query=query,
        )
