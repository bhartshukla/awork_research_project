import asyncio
import time
from typing import Any, Dict, Optional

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

            best = data.get("best_oa_location") or {}
            result: Optional[Dict[str, Any]] = None
            if data.get("is_oa") and isinstance(best, dict):
                pdf_url = best.get("url_for_pdf")
                landing = best.get("url_for_landing_page") or best.get("url")
                if pdf_url or landing:
                    result = {
                        "pdf_url": pdf_url,
                        "landing_url": landing,
                        "license": best.get("license"),
                        "version": best.get("version"),
                        "host_type": best.get("host_type"),
                        "is_oa": True,
                    }
            self._set_state(
                ProviderStates.AVAILABLE if result else ProviderStates.NO_RESULTS,
                "Open-access location found" if result else "No open-access location reported",
            )
            self._cache[clean_doi] = (time.monotonic(), result)
            return result
        return None

    async def lookup_oa_pdf(self, doi: str) -> Optional[str]:
        location = await self.lookup_oa_location(doi)
        if not location:
            return None
        return location.get("pdf_url") or location.get("landing_url")
