from __future__ import annotations

import asyncio
import json
from pathlib import Path
from typing import Any

import httpx

FIXTURES = Path(__file__).parent / "fixtures"


def fixture_text(name: str) -> str:
    return (FIXTURES / name).read_text(encoding="utf-8")


def fixture_json(name: str) -> Any:
    return json.loads(fixture_text(name))


class FakeProviderRouter:
    """Deterministic httpx transport that serves the provider contract fixtures."""

    def __init__(self) -> None:
        self.calls: list[httpx.Request] = []
        self.fail_once: dict[str, int] = {}
        self.always_fail: dict[str, int] = {}
        self.delay: dict[str, float] = {}
        self.crossref_doi_missing = False
        self.no_results = False
        self.active = 0
        self.max_active = 0

    def _json(self, payload: Any, status: int = 200, headers: dict[str, str] | None = None) -> httpx.Response:
        return httpx.Response(
            status_code=status,
            content=json.dumps(payload).encode("utf-8"),
            headers={"content-type": "application/json", **(headers or {})},
        )

    async def __call__(self, request: httpx.Request) -> httpx.Response:
        self.calls.append(request)
        host = request.url.host
        self.active += 1
        self.max_active = max(self.max_active, self.active)
        try:
            return await self._respond(request, host)
        finally:
            self.active -= 1

    async def _respond(self, request: httpx.Request, host: str) -> httpx.Response:
        if host in self.delay:
            await asyncio.sleep(self.delay[host])
        if host in self.always_fail:
            return self._json({"error": "forced failure"}, status=self.always_fail[host])
        if host in self.fail_once:
            code = self.fail_once.pop(host)
            headers = {"retry-after": "0"} if code == 429 else None
            return self._json({"error": "temporary"}, status=code, headers=headers)
        if self.no_results:
            return self._json({"error": "not found"}, status=404)

        path = request.url.path
        if host == "api.openalex.org":
            payload = fixture_json("openalex_works.json")
            if path.startswith("/works/"):
                return self._json(payload["results"][0])
            return self._json(payload)
        if host == "api.crossref.org":
            payload = fixture_json("crossref_works.json")
            if path.startswith("/works/"):
                if self.crossref_doi_missing:
                    return self._json({"status": "not-found"}, status=404)
                return self._json({"status": "ok", "message": payload["message"]["items"][0]})
            return self._json(payload)
        if host == "api.semanticscholar.org":
            if path.endswith("/paper/search/match"):
                return self._json(fixture_json("semantic_scholar_match.json"))
            if path.endswith("/paper/search"):
                return self._json(fixture_json("semantic_scholar_search.json"))
            return self._json(fixture_json("semantic_scholar_match.json"))
        if host == "export.arxiv.org":
            return httpx.Response(
                status_code=200,
                text=fixture_text("arxiv_feed.xml"),
                headers={"content-type": "application/atom+xml"},
            )
        if host == "eutils.ncbi.nlm.nih.gov":
            if path.endswith("esearch.fcgi"):
                return self._json(fixture_json("pubmed_esearch.json"))
            return httpx.Response(
                status_code=200,
                text=fixture_text("pubmed_efetch.xml"),
                headers={"content-type": "application/xml"},
            )
        if host == "www.ebi.ac.uk":
            return self._json(fixture_json("europe_pmc_search.json"))
        if host == "api.unpaywall.org":
            if "does-not-exist" in path or "missing" in path:
                return self._json({"error": True, "message": "DOI not found"}, status=404)
            return self._json(fixture_json("unpaywall_doi.json"))
        return self._json({"error": "unhandled host"}, status=500)

    def transport(self) -> httpx.MockTransport:
        return httpx.MockTransport(self)
