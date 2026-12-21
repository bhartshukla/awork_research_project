import asyncio
import time
from typing import Any, Dict, List, Optional

import httpx

from app.core.config import get_settings
from app.integrations.academic.base import (
    DEFAULT_USER_AGENT,
    ProviderRequestError,
    ProviderStates,
    normalize_doi,
    utc_now_iso,
)


class UnpaywallClient:
    """Optional DOI-based open-access lookup via the official Unpaywall API."""

    name = "unpaywall"
    display_name = "Unpaywall"
    description = "Open-access location lookup by DOI (requires a contact email)"
    docs_url = "https://unpaywall.org/products/api"
    api_key_env = "UNPAYWALL_EMAIL"
    base_url = "https://api.unpaywall.org/v2"

    def __init__(self) -> None:
        self.last_state = ProviderStates.NOT_CHECKED
        self.last_message = "No request made yet"
        self.last_checked: Optional[str] = None
        self._cache: Dict[str, tuple[float, Optional[Dict[str, Any]]]] = {}

    @property
    def configured(self) -> bool:
        return bool((get_settings().UNPAYWALL_EMAIL or "").strip())

    def _set_state(self, state: str, message: str) -> None:
        self.last_state = state
        self.last_message = message
        self.last_checked = utc_now_iso()

    def clear_cache(self) -> None:
        self._cache.clear()

    def status(self) -> Dict[str, Any]:
        configured = self.configured
        state = self.last_state if configured else ProviderStates.NOT_CONFIGURED
        message = self.last_message if configured else "Optional contact email not configured (UNPAYWALL_EMAIL)."
        if not configured:
            state = ProviderStates.NOT_CONFIGURED
        return {
            "id": self.name,
            "name": self.display_name,
            "description": self.description,
            "docs_url": self.docs_url,
            "kind": "full_text",
            "configured": configured,
            "state": state,
            "state_label": ProviderStates.LABELS.get(state, state),
            "message": message,
            "requires_api_key": False,
            "api_key_env": self.api_key_env,
            "supports_full_text": True,
            "full_text_note": (
                "Looks up legal open-access locations by DOI. Requires UNPAYWALL_EMAIL; "
                "returns only open-access links reported by Unpaywall."
            ),
            "last_checked": self.last_checked,
            "latency_ms": None,
            "result_count": None,
        }

    async def lookup_oa_location(self, doi: str) -> Optional[Dict[str, Any]]:
        """Return the Unpaywall best OA location for a DOI, or None when unavailable."""
        if not self.configured:
            self._set_state(ProviderStates.NOT_CONFIGURED, "Optional contact email not configured (UNPAYWALL_EMAIL).")
            return None
        clean_doi = normalize_doi(doi)
        if not clean_doi:
            return None
        now = time.monotonic()
        cached = self._cache.get(clean_doi)
        if cached and now - cached[0] < 300.0:
            return cached[1]

        settings = get_settings()
        attempts = max(1, int(settings.PROVIDER_MAX_RETRIES) + 1)
        last_error: Optional[ProviderRequestError] = None
        for attempt in range(attempts):
            if attempt > 0:
                delay = min(
                    float(settings.PROVIDER_RETRY_BASE_SECONDS) * (2 ** (attempt - 1)),
                    float(settings.PROVIDER_RETRY_MAX_SECONDS),
                )
                await asyncio.sleep(delay)
            try:
                async with httpx.AsyncClient(
                    timeout=float(settings.PROVIDER_TIMEOUT_SECONDS),
                    headers={"User-Agent": DEFAULT_USER_AGENT},
                ) as client:
                    resp = await client.get(
                        f"{self.base_url}/{clean_doi}",
                        params={"email": settings.UNPAYWALL_EMAIL.strip()},
                    )
            except httpx.TimeoutException:
                last_error = ProviderRequestError(
                    ProviderStates.TEMPORARILY_UNAVAILABLE, "Unpaywall request timed out."
                )
                self._set_state(last_error.state, last_error.message)
                continue
            except httpx.RequestError:
                last_error = ProviderRequestError(
                    ProviderStates.TEMPORARILY_UNAVAILABLE, "Unpaywall could not be reached."
                )
                self._set_state(last_error.state, last_error.message)
                continue

            if resp.status_code == 404:
                self._set_state(ProviderStates.NO_RESULTS, "No Unpaywall record for DOI.")
                self._cache[clean_doi] = (time.monotonic(), None)
                return None
            if resp.status_code == 429:
                last_error = ProviderRequestError(
                    ProviderStates.RATE_LIMITED, "Unpaywall rate limit reached (HTTP 429).", status_code=429
                )
                self._set_state(last_error.state, last_error.message)
                if attempt < attempts - 1:
                    continue
                return None
            if resp.status_code >= 500:
                last_error = ProviderRequestError(
                    ProviderStates.TEMPORARILY_UNAVAILABLE,
                    f"Unpaywall returned HTTP {resp.status_code}.",
                    status_code=resp.status_code,
                )
                self._set_state(last_error.state, last_error.message)
                if attempt < attempts - 1:
                    continue
                return None
            if resp.status_code >= 400:
                self._set_state(ProviderStates.REQUEST_FAILED, f"Unpaywall rejected the request (HTTP {resp.status_code}).")
                return None

            try:
                data = resp.json()
            except ValueError:
                self._set_state(ProviderStates.REQUEST_FAILED, "Unpaywall returned invalid JSON.")
                return None

            raw_locations = []
            seen_location_keys: set = set()

            def add_location(loc: Any) -> None:
                if not isinstance(loc, dict) or not loc:
                    return
                key = (
                    loc.get("url_for_pdf"),
                    loc.get("url_for_landing_page") or loc.get("url"),
                )
                if key == (None, None) or key in seen_location_keys:
                    return
                seen_location_keys.add(key)
                raw_locations.append(loc)

            add_location(data.get("best_oa_location"))
            for loc in data.get("oa_locations") or []:
                add_location(loc)

            result: Optional[Dict[str, Any]] = None
            pdf_urls: list[str] = []
            summaries: List[Dict[str, Any]] = []
            for loc in raw_locations:
                pdf_url = loc.get("url_for_pdf")
                landing = loc.get("url_for_landing_page") or loc.get("url")
                if isinstance(pdf_url, str) and pdf_url and pdf_url not in pdf_urls:
                    pdf_urls.append(pdf_url)
                if not isinstance(pdf_url, str) and not isinstance(landing, str):
                    continue
                summaries.append(
                    {
                        "pdf_url": pdf_url if isinstance(pdf_url, str) else None,
                        "landing_url": landing if isinstance(landing, str) else None,
                        "license": loc.get("license"),
                        "version": loc.get("version"),
                        "host_type": loc.get("host_type"),
                    }
                )
            if data.get("is_oa") and summaries:
                primary = raw_locations[0]
                primary_pdf = primary.get("url_for_pdf")
                primary_landing = primary.get("url_for_landing_page") or primary.get("url")
                result = {
                    "pdf_url": (
                        primary_pdf
                        if isinstance(primary_pdf, str) and primary_pdf
                        else (pdf_urls[0] if pdf_urls else None)
                    ),
                    "landing_url": (
                        primary_landing if isinstance(primary_landing, str) else None
                    ),
                    "license": primary.get("license"),
                    "version": primary.get("version"),
                    "host_type": primary.get("host_type"),
                    "is_oa": True,
                    "pdf_urls": pdf_urls,
                    "locations": summaries,
                }
            self._set_state(
                ProviderStates.AVAILABLE if result else ProviderStates.NO_RESULTS,
                (
                    f"{len(summaries)} open-access location(s) found"
                    if result
                    else "No open-access location reported"
                ),
            )
            self._cache[clean_doi] = (time.monotonic(), result)
            return result
        return None

    async def lookup_oa_pdf(self, doi: str) -> Optional[str]:
        location = await self.lookup_oa_location(doi)
        if not location:
            return None
        return location.get("pdf_url") or location.get("landing_url")
