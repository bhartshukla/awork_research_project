import asyncio
import hashlib
import json
import re
import time
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

import httpx

from app.core.config import get_settings
from app.schemas.paper import NormalizedPaper

DEFAULT_USER_AGENT = "AWORK.RE/1.0 (mailto:research@awork.re)"


class ProviderStates:
    """Canonical provider states surfaced by the API and UI."""

    AVAILABLE = "available"
    RATE_LIMITED = "rate_limited"
    TEMPORARILY_UNAVAILABLE = "temporarily_unavailable"
    NOT_CONFIGURED = "not_configured"
    NO_RESULTS = "no_results"
    PARTIAL_RESULTS = "partial_results"
    REQUEST_FAILED = "request_failed"
    NOT_CHECKED = "not_checked"

    LABELS = {
        AVAILABLE: "Available",
        RATE_LIMITED: "Rate limited",
        TEMPORARILY_UNAVAILABLE: "Temporarily unavailable",
        NOT_CONFIGURED: "Not configured",
        NO_RESULTS: "No results",
        PARTIAL_RESULTS: "Partial results",
        REQUEST_FAILED: "Request failed",
        NOT_CHECKED: "Not checked yet",
    }


class ProviderRequestError(Exception):
    """Safe provider error that never includes API keys or full request URLs."""

    def __init__(
        self,
        state: str,
        message: str,
        status_code: Optional[int] = None,
        retry_after: Optional[float] = None,
    ) -> None:
        super().__init__(message)
        self.state = state
        self.message = message
        self.status_code = status_code
        self.retry_after = retry_after


_DOI_PREFIX = re.compile(r"^(?:https?://(?:dx\.)?doi\.org/|doi:\s*)", re.IGNORECASE)
_DOI_PATTERN = re.compile(r"^10\.\d{4,9}/\S+$", re.IGNORECASE)


def normalize_doi(doi: Optional[str]) -> Optional[str]:
    """Normalize DOI forms to bare canonical lower-case DOI, or None if invalid."""
    if not doi or not isinstance(doi, str):
        return None
    cleaned = _DOI_PREFIX.sub("", doi.strip()).strip().rstrip(".,;")
    if not _DOI_PATTERN.match(cleaned):
        return None
    return cleaned.lower()


def normalize_title_key(title: Optional[str]) -> str:
    return re.sub(r"[^a-z0-9]", "", (title or "").lower())


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@dataclass
class SearchFilters:
    year_from: Optional[int] = None
    year_to: Optional[int] = None
    author: Optional[str] = None
    topic: Optional[str] = None
    open_access_only: bool = False
    sort: str = "relevance"  # relevance | year_desc | citations_desc
    page: int = 1
    page_size: int = 10


class AcademicProvider:
    """
    Central provider contract with bounded retries, timeout/cache handling and
    observable status. Concrete providers implement ``_search``/``_get_paper``
    and call ``_request`` so every external call shares the same resilience.

    Existing lightweight test doubles may still override ``search``/``get_paper``
    directly; this class no longer raises NotImplementedError at import time.
    """

    name: str = "base"
    display_name: str = "Base"
    description: str = ""
    docs_url: str = ""
    requires_api_key: bool = False
    api_key_env: str = ""
    supports_full_text: bool = False
    full_text_note: str = "Metadata and abstracts where available."
    provider_kind: str = "academic"
    min_request_interval: float = 0.0

    def __init__(self) -> None:
        settings = get_settings()
        self.timeout = float(getattr(settings, "PROVIDER_TIMEOUT_SECONDS", 15.0))
        self.cache_ttl = float(getattr(settings, "PROVIDER_CACHE_TTL_SECONDS", 300.0))
        self.max_retries = max(0, int(getattr(settings, "PROVIDER_MAX_RETRIES", 2)))
        self.retry_base = float(getattr(settings, "PROVIDER_RETRY_BASE_SECONDS", 0.75))
        self.retry_max = float(getattr(settings, "PROVIDER_RETRY_MAX_SECONDS", 6.0))
        self._cache: Dict[str, Tuple[float, httpx.Response]] = {}
        self._transport: Optional[httpx.AsyncBaseTransport] = None
        self._rate_lock: Optional[asyncio.Lock] = None
        self._last_request_monotonic: float = 0.0
        self.last_state: str = ProviderStates.NOT_CHECKED
        self.last_message: str = "No request made yet"
        self.last_checked: Optional[str] = None
        self.last_latency_ms: Optional[float] = None
        self.last_result_count: Optional[int] = None
        self._started_at: float = 0.0

    @property
    def configured(self) -> bool:
        return True

    @property
    def not_configured_message(self) -> str:
        if self.api_key_env:
            return f"Optional API key not configured ({self.api_key_env})."
        return "Provider is not configured for this deployment."

    def clear_cache(self) -> None:
        """Drop cached GET responses (used by explicit refresh operations)."""
        self._cache.clear()

    def _now(self) -> str:
        return utc_now_iso()

    def _set_state(
        self,
        state: str,
        message: str,
        *,
        result_count: Optional[int] = None,
    ) -> None:
        self.last_state = state
        self.last_message = message
        self.last_checked = self._now()
        if self._started_at:
            self.last_latency_ms = round((time.perf_counter() - self._started_at) * 1000.0, 1)
        if result_count is not None:
            self.last_result_count = result_count

    def status(self) -> Dict[str, Any]:
        configured = bool(self.configured)
        state = self.last_state if configured else ProviderStates.NOT_CONFIGURED
        message = self.last_message if configured else self.not_configured_message
        if not configured:
            state = ProviderStates.NOT_CONFIGURED
        return {
            "id": self.name,
            "name": self.display_name,
            "description": self.description,
            "docs_url": self.docs_url,
            "kind": self.provider_kind,
            "configured": configured,
            "state": state,
            "state_label": ProviderStates.LABELS.get(state, state),
            "message": message,
            "requires_api_key": self.requires_api_key,
            "api_key_env": self.api_key_env or None,
            "supports_full_text": self.supports_full_text,
            "full_text_note": self.full_text_note,
            "last_checked": self.last_checked,
            "latency_ms": self.last_latency_ms,
            "result_count": self.last_result_count,
        }

    def _cache_key(
        self,
        method: str,
        url: str,
        params: Optional[Dict[str, Any]],
        json_body: Optional[Dict[str, Any]],
        headers: Optional[Dict[str, str]],
    ) -> str:
        # Hash headers too, without persisting their values in cache keys.
        header_digest = ""
        if headers:
            safe_headers = json.dumps(sorted((str(k), str(v)) for k, v in headers.items()))
            header_digest = hashlib.sha1(safe_headers.encode("utf-8")).hexdigest()[:10]
        raw = json.dumps(
            {"m": method, "u": url, "p": params or {}, "j": json_body, "h": header_digest},
            sort_keys=True,
            default=str,
        )
        return hashlib.sha1(raw.encode("utf-8")).hexdigest()

    def _read_cache(self, key: str) -> Optional[httpx.Response]:
        entry = self._cache.get(key)
        if not entry:
            return None
        cached_at, response = entry
        if time.monotonic() - cached_at > self.cache_ttl:
            self._cache.pop(key, None)
            return None
        return response

    def _write_cache(self, key: str, response: httpx.Response) -> None:
        # Bound cache size to avoid unbounded memory growth in long-lived workers.
        if len(self._cache) > 128:
            oldest_key = min(self._cache.items(), key=lambda item: item[1][0])[0]
            self._cache.pop(oldest_key, None)
        self._cache[key] = (time.monotonic(), response)

    async def _backoff(self, seconds: float) -> None:
        if seconds > 0:
            await asyncio.sleep(seconds)

    async def _respect_rate_limit(self) -> None:
        if self.min_request_interval <= 0:
            return
        if self._rate_lock is None:
            self._rate_lock = asyncio.Lock()
        async with self._rate_lock:
            elapsed = time.monotonic() - self._last_request_monotonic
            wait = self.min_request_interval - elapsed
            if wait > 0:
                await self._backoff(wait)
            self._last_request_monotonic = time.monotonic()

    @staticmethod
    def _retry_after_seconds(response: httpx.Response) -> Optional[float]:
        raw = response.headers.get("Retry-After")
        if not raw:
            return None
        try:
            return max(0.0, float(raw))
        except ValueError:
            return None

    async def _request(
        self,
        method: str,
        url: str,
        *,
        params: Optional[Dict[str, Any]] = None,
        headers: Optional[Dict[str, str]] = None,
        json_body: Optional[Dict[str, Any]] = None,
        use_cache: bool = True,
    ) -> httpx.Response:
        """Execute a provider request with retries, cache and safe state tracking."""
        method = method.upper()
        cache_key = self._cache_key(method, url, params, json_body, headers)
        if method == "GET" and use_cache:
            cached = self._read_cache(cache_key)
            if cached is not None:
                self._set_state(ProviderStates.AVAILABLE, "Cached response used")
                return cached

        merged_headers = {"User-Agent": DEFAULT_USER_AGENT, "Accept": "application/json"}
        if headers:
            merged_headers.update(headers)

        attempts = self.max_retries + 1
        last_error: Optional[ProviderRequestError] = None
        for attempt in range(attempts):
            if attempt > 0:
                delay = min(self.retry_base * (2 ** (attempt - 1)), self.retry_max)
                if last_error and last_error.retry_after is not None:
                    delay = min(max(delay, last_error.retry_after), self.retry_max)
                await self._backoff(delay)
            await self._respect_rate_limit()
            try:
                client_kwargs: Dict[str, Any] = {
                    "timeout": self.timeout,
                    "headers": merged_headers,
                    "follow_redirects": True,
                }
                if self._transport is not None:
                    client_kwargs["transport"] = self._transport
                async with httpx.AsyncClient(**client_kwargs) as client:
                    response = await client.request(
                        method,
                        url,
                        params=params,
                        json=json_body,
                    )
            except httpx.TimeoutException:
                last_error = ProviderRequestError(
                    ProviderStates.TEMPORARILY_UNAVAILABLE,
                    "Provider request timed out.",
                )
                self._set_state(last_error.state, last_error.message)
                continue
            except httpx.RequestError:
                last_error = ProviderRequestError(
                    ProviderStates.TEMPORARILY_UNAVAILABLE,
                    "Provider could not be reached.",
                )
                self._set_state(last_error.state, last_error.message)
                continue

            status_code = response.status_code
            if status_code == 429:
                retry_after = self._retry_after_seconds(response)
                last_error = ProviderRequestError(
                    ProviderStates.RATE_LIMITED,
                    "Provider rate limit reached (HTTP 429).",
                    status_code=429,
                    retry_after=retry_after,
                )
                self._set_state(last_error.state, last_error.message)
                if attempt < attempts - 1:
                    continue
                raise last_error
            if status_code >= 500:
                last_error = ProviderRequestError(
                    ProviderStates.TEMPORARILY_UNAVAILABLE,
                    f"Provider returned HTTP {status_code}.",
                    status_code=status_code,
                )
                self._set_state(last_error.state, last_error.message)
                if attempt < attempts - 1:
                    continue
                raise last_error
            if status_code == 404:
                # 404 is a valid lookup outcome handled by get_paper.
                self._set_state(ProviderStates.NO_RESULTS, "No matching record found.")
                return response
            if status_code >= 400:
                last_error = ProviderRequestError(
                    ProviderStates.REQUEST_FAILED,
                    f"Provider rejected the request (HTTP {status_code}).",
                    status_code=status_code,
                )
                self._set_state(last_error.state, last_error.message)
                raise last_error

            self._set_state(ProviderStates.AVAILABLE, "Request succeeded")
            if method == "GET" and use_cache:
                self._write_cache(cache_key, response)
            return response

        raise last_error or ProviderRequestError(
            ProviderStates.REQUEST_FAILED, "Provider request failed."
        )

    async def _get_json(
        self,
        url: str,
        *,
        params: Optional[Dict[str, Any]] = None,
        headers: Optional[Dict[str, str]] = None,
    ) -> Any:
        response = await self._request("GET", url, params=params, headers=headers)
        try:
            return response.json()
        except ValueError as exc:
            raise ProviderRequestError(
                ProviderStates.REQUEST_FAILED, "Provider returned invalid JSON."
            ) from exc

    async def _post_json(
        self,
        url: str,
        *,
        json_body: Dict[str, Any],
        headers: Optional[Dict[str, str]] = None,
    ) -> Any:
        response = await self._request("POST", url, headers=headers, json_body=json_body)
        try:
            return response.json()
        except ValueError as exc:
            raise ProviderRequestError(
                ProviderStates.REQUEST_FAILED, "Provider returned invalid JSON."
            ) from exc

    async def _search(
        self, query: str, filters: SearchFilters
    ) -> List[NormalizedPaper]:
        raise NotImplementedError

    async def _get_paper(self, identifier: str) -> Optional[NormalizedPaper]:
        raise NotImplementedError

    async def search(
        self, query: str, filters: Optional[SearchFilters] = None
    ) -> List[NormalizedPaper]:
        if not self.configured:
            self._set_state(ProviderStates.NOT_CONFIGURED, self.not_configured_message)
            return []
        self._started_at = time.perf_counter()
        try:
            results = await self._search(query, filters or SearchFilters())
        except ProviderRequestError as exc:
            self._set_state(exc.state, exc.message)
            raise
        except Exception as exc:  # parsing or unexpected provider failures
            safe = f"Provider response could not be processed ({type(exc).__name__})."
            self._set_state(ProviderStates.REQUEST_FAILED, safe)
            raise ProviderRequestError(ProviderStates.REQUEST_FAILED, safe) from exc
        if not results:
            self._set_state(ProviderStates.NO_RESULTS, "No results returned", result_count=0)
        else:
            self._set_state(
                ProviderStates.AVAILABLE,
                f"{len(results)} result(s) returned",
                result_count=len(results),
            )
        return results

    async def get_paper(self, identifier: str) -> Optional[NormalizedPaper]:
        if not self.configured:
            self._set_state(ProviderStates.NOT_CONFIGURED, self.not_configured_message)
            return None
        self._started_at = time.perf_counter()
        try:
            paper = await self._get_paper(identifier)
        except ProviderRequestError as exc:
            self._set_state(exc.state, exc.message)
            raise
        except Exception as exc:
            safe = f"Provider response could not be processed ({type(exc).__name__})."
            self._set_state(ProviderStates.REQUEST_FAILED, safe)
            raise ProviderRequestError(ProviderStates.REQUEST_FAILED, safe) from exc
        if paper is None:
            self._set_state(ProviderStates.NO_RESULTS, "No matching record found", result_count=0)
        else:
            self._set_state(ProviderStates.AVAILABLE, "Record retrieved", result_count=1)
        return paper
