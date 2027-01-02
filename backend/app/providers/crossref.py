from __future__ import annotations

from typing import Any
from urllib.parse import quote

from app.core.config import Settings
from app.providers.base import ProviderAdapter, ProviderError, ProviderHttpClient
from app.schemas.literature import Author, ProviderRecord, utc_now_iso
from app.services.normalization import (
    clean_text,
    extract_year_from_date_parts,
    normalize_doi,
    normalize_orcid,
    parse_year,
    strip_markup,
)

_BASE_URL = "https://api.crossref.org"


def _first_text(value: Any) -> str | None:
    if isinstance(value, list):
        for item in value:
            text = clean_text(item) if isinstance(item, str) else None
            if text:
                return text
        return None
    return clean_text(value) if isinstance(value, str) else None


def _date_from_parts(value: Any) -> str | None:
    if not isinstance(value, dict):
        return None
    parts = value.get("date-parts")
    if not isinstance(parts, list) or not parts or not isinstance(parts[0], list):
        return None
    numbers = [part for part in parts[0] if isinstance(part, int)]
    if not numbers:
        return None
    year = numbers[0]
    month = numbers[1] if len(numbers) > 1 else 1
    day = numbers[2] if len(numbers) > 2 else 1
    if not (1 <= month <= 12 and 1 <= day <= 31):
        return f"{year:04d}"
    return f"{year:04d}-{month:02d}-{day:02d}"


def _authors(item: dict[str, Any]) -> list[Author]:
    raw_authors = item.get("author")
    authors: list[Author] = []
    if not isinstance(raw_authors, list):
        return authors
    for raw in raw_authors:
        if not isinstance(raw, dict):
            continue
        given = clean_text(raw.get("given"))
        family = clean_text(raw.get("family"))
        literal = clean_text(raw.get("name"))
        name = " ".join(part for part in (given, family) if part) or literal
        if not name:
            continue
        orcid = normalize_orcid(raw.get("ORCID"))
        affiliations: list[str] = []
        raw_affiliations = raw.get("affiliation")
        if isinstance(raw_affiliations, list):
            for affiliation in raw_affiliations:
                if isinstance(affiliation, dict):
                    aff_name = clean_text(affiliation.get("name"))
                elif isinstance(affiliation, str):
                    aff_name = clean_text(affiliation)
                else:
                    aff_name = None
                if aff_name and aff_name not in affiliations:
                    affiliations.append(aff_name)
        authors.append(Author(name=name, orcid=orcid, affiliations=affiliations[:5]))
    return authors


def _pdf_link(item: dict[str, Any]) -> str | None:
    links = item.get("link")
    if not isinstance(links, list):
        return None
    for link in links:
        if not isinstance(link, dict):
            continue
        content_type = str(link.get("content-type") or "").lower()
        url = clean_text(link.get("URL"))
        if url and "pdf" in content_type:
            return url
    return None


def _license(item: dict[str, Any]) -> str | None:
    licenses = item.get("license")
    if not isinstance(licenses, list):
        return None
    for entry in licenses:
        if isinstance(entry, dict):
            url = clean_text(entry.get("URL"))
            if url:
                return url
    return None


class CrossrefAdapter(ProviderAdapter):
    provider = "crossref"
    label = "Crossref"
    role = "search"
    capabilities = ["search", "doi_lookup"]
    docs_url = "https://www.crossref.org/documentation/retrieve-metadata/rest-api/"
    rate_limit_note = (
        "Public REST API. Polite-pool mailto and User-Agent are sent when "
        "CROSSREF_MAILTO or AWORK_CONTACT_EMAIL is configured. Bursts can "
        "return HTTP 429, so requests use bounded exponential backoff."
    )
    config_requirements = [
        "CROSSREF_MAILTO or AWORK_CONTACT_EMAIL (optional but strongly recommended)",
    ]
    max_queries = 1
    supports_pagination = True

    def __init__(self, settings: Settings, *, transport: Any = None) -> None:
        super().__init__(settings, transport=transport)
        headers = {"Accept": "application/json"}
        if settings.crossref_mailto_value:
            headers["User-Agent"] = (
                f"AWORK.RE/{settings.version} (mailto:{settings.crossref_mailto_value})"
            )
        self.http = ProviderHttpClient(
            self.provider,
            settings,
            base_url=_BASE_URL,
            headers=headers,
            min_interval_seconds=0.4,
            transport=transport,
        )

    def is_configured(self) -> bool:
        return True

    def _common_params(self) -> dict[str, str]:
        mailto = self.settings.crossref_mailto_value
        return {"mailto": mailto} if mailto else {}

    def reset_stats(self) -> None:
        self.http.reset_stats()

    def request_stats(self):
        return self.http.stats

    async def aclose(self) -> None:
        await self.http.aclose()

    async def search(
        self, query: str, *, limit: int, query_id: str | None = None, page: int = 1,
    ) -> list[ProviderRecord]:
        params = self._common_params()
        params.update(
            {
                "query.bibliographic": query,
                "rows": str(max(1, min(limit, 25))),
            }
        )
        if page > 1:
            params["offset"] = str((page - 1) * max(1, min(limit, 25)))
        payload = await self.http.get_json("/works", params=params)
        message = payload.get("message") if isinstance(payload, dict) else None
        items = message.get("items") if isinstance(message, dict) else None
        if not isinstance(items, list):
            raise ProviderError("invalid_response", "Crossref returned an unreadable works list.")
        records: list[ProviderRecord] = []
        for item in items:
            record = self._to_record(item, query=query)
            if record is not None:
                records.append(record)
        return records

    async def lookup_doi(self, doi: str) -> ProviderRecord | None:
        normalized = normalize_doi(doi)
        if not normalized:
            return None
        params = self._common_params()
        payload = await self.http.get_json(
            f"/works/{quote(normalized, safe='/')}", params=params
        )
        message = payload.get("message") if isinstance(payload, dict) else None
        if isinstance(message, dict):
            return self._to_record(message, query=None)
        return None

    def _to_record(self, item: Any, *, query: str | None) -> ProviderRecord | None:
        if not isinstance(item, dict):
            return None
        title = strip_markup(_first_text(item.get("title")))
        if not title:
            return None
        doi = normalize_doi(item.get("DOI"))
        authors = _authors(item)
        publication_date = (
            _date_from_parts(item.get("published"))
            or _date_from_parts(item.get("issued"))
            or _date_from_parts(item.get("created"))
        )
        year = extract_year_from_date_parts(
            (item.get("published") or {}).get("date-parts")
        ) or extract_year_from_date_parts(
            (item.get("issued") or {}).get("date-parts")
        ) or parse_year(publication_date)

        venue = _first_text(item.get("container-title")) or _first_text(
            item.get("short-container-title")
        )
        publisher = clean_text(item.get("publisher"))
        publication_type = clean_text(item.get("type"))
        is_preprint = (publication_type or "").lower() in {"posted-content"}

        resource = item.get("resource") if isinstance(item.get("resource"), dict) else {}
        primary_resource = (
            resource.get("primary") if isinstance(resource.get("primary"), dict) else {}
        )
        url = clean_text(item.get("URL"))
        resource_url = clean_text(primary_resource.get("URL"))
        doi_url = f"https://doi.org/{doi}" if doi else None
        landing_page_url = resource_url or url or doi_url
        record_url = (
            f"https://api.crossref.org/works/{doi}" if doi else landing_page_url
        )
        pdf_url = _pdf_link(item)
        abstract = strip_markup(item.get("abstract"))
        if abstract:
            abstract = abstract[:8000]
        subjects = item.get("subject")
        keywords = [
            clean_text(subject)
            for subject in subjects
            if isinstance(subject, str) and clean_text(subject)
        ][:12] if isinstance(subjects, list) else []

        cited_by = item.get("is-referenced-by-count")
        cited_by_count = cited_by if isinstance(cited_by, int) else None
        references = item.get("reference-count")
        reference_count = references if isinstance(references, int) else None

        relation = item.get("relation")
        publication_links = []
        if isinstance(relation, dict):
            for key in ("is-preprint-of", "has-preprint"):
                entries = relation.get(key)
                if not isinstance(entries, list):
                    continue
                for entry in entries[:20]:
                    if not isinstance(entry, dict) or entry.get("id-type") != "doi":
                        continue
                    target = entry.get("id")
                    related_doi = normalize_doi(target) if isinstance(target, str) else None
                    if related_doi and related_doi != doi:
                        publication_links.append({"doi": related_doi, "relation": key.replace("-", "_")})

        return ProviderRecord(
            provider="crossref",
            provider_id=doi,
            record_url=record_url,
            title=title,
            authors=[author.name for author in authors],
            author_details=authors,
            year=year,
            publication_date=publication_date,
            venue=venue,
            publisher=publisher,
            publication_type=publication_type,
            doi=doi,
            abstract=abstract,
            abstract_available=bool(abstract),
            keywords=keywords,
            concepts=[],
            is_preprint=is_preprint,
            landing_page_url=landing_page_url,
            pdf_url=pdf_url,
            open_access=None,
            open_access_status="unknown",
            open_access_evidence=None,
            license=_license(item),
            cited_by_count=cited_by_count,
            reference_count=reference_count,
            volume=clean_text(item.get("volume")),
            issue=clean_text(item.get("issue")),
            pages=clean_text(item.get("page")),
            retrieved_at=utc_now_iso(),
            query=query,
            publication_links=publication_links,
        )
