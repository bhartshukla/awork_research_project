from __future__ import annotations

from typing import Any
from urllib.parse import quote

from app.core.config import Settings
from app.providers.base import ProviderAdapter, ProviderError, ProviderHttpClient
from app.schemas.literature import (
    Author,
    OpenAccessStatus,
    ProviderRecord,
    utc_now_iso,
)
from app.services.normalization import (
    clean_text,
    normalize_doi,
    parse_year,
    strip_markup,
)

_BASE_URL = "https://api.unpaywall.org/v2"


class UnpaywallAdapter(ProviderAdapter):
    provider = "unpaywall"
    label = "Unpaywall"
    role = "doi_enrichment"
    capabilities = ["doi_lookup", "open_access_lookup"]
    docs_url = "https://unpaywall.org/products/api"
    rate_limit_note = (
        "Unpaywall requires a contact email on every request. The backend uses "
        "UNPAYWALL_EMAIL (or AWORK_CONTACT_EMAIL), looks up only a bounded "
        "number of DOIs per retrieval, and spaces requests."
    )
    config_requirements = [
        "UNPAYWALL_EMAIL or AWORK_CONTACT_EMAIL (required for Unpaywall lookups)",
    ]
    max_queries = 0

    def __init__(self, settings: Settings, *, transport: Any = None) -> None:
        super().__init__(settings, transport=transport)
        self.http = ProviderHttpClient(
            self.provider,
            settings,
            base_url=_BASE_URL,
            headers={"Accept": "application/json"},
            min_interval_seconds=0.2,
            transport=transport,
        )

    def is_configured(self) -> bool:
        return bool(self.settings.unpaywall_email_value)

    def configuration_message(self) -> str | None:
        if self.is_configured():
            return None
        return (
            "Unpaywall is skipped because UNPAYWALL_EMAIL (or AWORK_CONTACT_EMAIL) "
            "is not configured on the backend."
        )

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
        # Unpaywall is not a search provider; the orchestrator uses lookup_doi.
        return []

    async def lookup_doi(self, doi: str) -> ProviderRecord | None:
        email = self.settings.unpaywall_email_value
        normalized = normalize_doi(doi)
        if not email or not normalized:
            return None
        try:
            payload = await self.http.get_json(
                f"/{quote(normalized, safe='/')}", params={"email": email}
            )
        except ProviderError as error:
            if error.status_code == 404:
                return None
            raise
        if not isinstance(payload, dict):
            return None
        return self._to_record(payload)

    def _to_record(self, item: dict[str, Any]) -> ProviderRecord | None:
        doi = normalize_doi(item.get("doi"))
        title = strip_markup(item.get("title"))
        if not title:
            return None
        z_authors = item.get("z_authors")
        authors: list[Author] = []
        if isinstance(z_authors, list):
            for raw_author in z_authors:
                if not isinstance(raw_author, dict):
                    continue
                given = clean_text(raw_author.get("given"))
                family = clean_text(raw_author.get("family"))
                name = " ".join(part for part in (given, family) if part)
                if name:
                    authors.append(Author(name=name))

        best = item.get("best_oa_location")
        best_location = best if isinstance(best, dict) else None
        landing_page_url = None
        pdf_url = None
        license_value = None
        if best_location:
            landing_page_url = clean_text(
                best_location.get("url_for_landing_page")
            ) or clean_text(best_location.get("url"))
            pdf_url = clean_text(best_location.get("url_for_pdf"))
            license_value = clean_text(best_location.get("license"))
        doi_url = clean_text(item.get("doi_url")) or (
            f"https://doi.org/{doi}" if doi else None
        )
        landing_page_url = landing_page_url or doi_url

        is_oa = item.get("is_oa")
        oa_status_raw = clean_text(item.get("oa_status"))
        open_access: bool | None
        open_access_status: OpenAccessStatus = "unknown"
        if isinstance(is_oa, bool):
            open_access = is_oa
            open_access_status = "open_access" if is_oa else "closed"
        else:
            open_access = None
        evidence: str | None = None
        if isinstance(is_oa, bool):
            evidence = f"Unpaywall is_oa={str(is_oa).lower()}"
            if oa_status_raw:
                evidence += f" (oa_status={oa_status_raw})"
        genre = clean_text(item.get("genre"))
        publication_type = genre
        is_preprint = (genre or "").lower() in {"preprint", "posted-content"}
        publication_date = clean_text(item.get("published_date"))
        year = parse_year(item.get("year")) or parse_year(publication_date)
        record_url = (
            f"https://doi.org/{doi}" if doi else doi_url
        )

        return ProviderRecord(
            provider="unpaywall",
            provider_id=doi,
            record_url=record_url,
            title=title,
            authors=[author.name for author in authors],
            author_details=authors,
            year=year,
            publication_date=publication_date,
            venue=clean_text(item.get("journal_name")),
            publisher=clean_text(item.get("publisher")),
            publication_type=publication_type,
            doi=doi,
            abstract=None,
            abstract_available=False,
            keywords=[],
            concepts=[],
            is_preprint=is_preprint,
            landing_page_url=landing_page_url,
            pdf_url=pdf_url,
            open_access=open_access,
            open_access_status=open_access_status,
            open_access_evidence=evidence,
            license=license_value,
            cited_by_count=None,
            reference_count=None,
            retrieved_at=utc_now_iso(),
            query=None,
        )
