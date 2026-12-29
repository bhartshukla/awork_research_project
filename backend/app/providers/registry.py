from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable

import httpx

from app.core.config import Settings
from app.providers.arxiv import ArxivAdapter
from app.providers.base import ProviderAdapter
from app.providers.crossref import CrossrefAdapter
from app.providers.europe_pmc import EuropePmcAdapter
from app.providers.openalex import OpenAlexAdapter
from app.providers.pubmed import PubMedAdapter
from app.providers.semantic_scholar import SemanticScholarAdapter
from app.providers.unpaywall import UnpaywallAdapter
from app.schemas.literature import (
    ProviderHealth,
    ProviderId,
    ProviderInfo,
    ProviderRunStatus,
    ProviderStatus,
)


@dataclass
class HealthSnapshot:
    health: ProviderHealth = "unknown"
    last_checked_at: str | None = None
    last_status: ProviderRunStatus | None = None
    last_message: str | None = None
    last_duration_ms: float | None = None
    last_result_count: int | None = None


def _health_for_status(status: ProviderRunStatus) -> ProviderHealth:
    if status in {"ok", "partial"}:
        return "healthy"
    if status == "rate_limited":
        return "rate_limited"
    if status in {"error", "timeout"}:
        return "degraded"
    return "unknown"


class ProviderRegistry:
    """Central registry of academic provider adapters and in-memory health.

    Health snapshots are process-local and intentionally not durable; research
    sessions and corpora live in the browser's IndexedDB.
    """

    def __init__(self, settings: Settings, adapters: Iterable[ProviderAdapter]) -> None:
        self.settings = settings
        self._adapters: dict[ProviderId, ProviderAdapter] = {}
        for adapter in adapters:
            self._adapters[adapter.provider] = adapter
        self._health: dict[ProviderId, HealthSnapshot] = {}

    def all(self) -> list[ProviderAdapter]:
        return list(self._adapters.values())

    def search_adapters(self) -> list[ProviderAdapter]:
        return [adapter for adapter in self._adapters.values() if adapter.role == "search"]

    def get(self, provider: ProviderId) -> ProviderAdapter | None:
        return self._adapters.get(provider)

    def record_status(self, status: ProviderStatus) -> None:
        snapshot = self._health.setdefault(status.provider, HealthSnapshot())
        snapshot.last_checked_at = status.finished_at or status.started_at
        snapshot.last_status = status.status
        snapshot.last_message = status.message
        snapshot.last_duration_ms = status.duration_ms
        snapshot.last_result_count = status.result_count
        if status.status not in {"skipped", "not_configured", "cancelled"}:
            snapshot.health = _health_for_status(status.status)

    def record_statuses(self, statuses: Iterable[ProviderStatus]) -> None:
        for status in statuses:
            self.record_status(status)

    def status_list(self) -> list[ProviderInfo]:
        providers: list[ProviderInfo] = []
        for adapter in self._adapters.values():
            snapshot = self._health.get(adapter.provider, HealthSnapshot())
            providers.append(
                ProviderInfo(
                    id=adapter.provider,
                    name=adapter.label,
                    role=adapter.role,
                    capabilities=list(adapter.capabilities),
                    configured=adapter.is_configured(),
                    config_requirements=list(adapter.config_requirements),
                    rate_limit_note=adapter.rate_limit_note,
                    docs_url=adapter.docs_url,
                    health=snapshot.health,
                    last_checked_at=snapshot.last_checked_at,
                    last_status=snapshot.last_status,
                    last_message=snapshot.last_message,
                    last_duration_ms=snapshot.last_duration_ms,
                    last_result_count=snapshot.last_result_count,
                )
            )
        return providers

    async def aclose(self) -> None:
        for adapter in self._adapters.values():
            try:
                await adapter.aclose()
            except Exception:
                pass


def build_registry(
    settings: Settings,
    *,
    transport: httpx.AsyncBaseTransport | None = None,
) -> ProviderRegistry:
    """Build the registry in the required integration order."""

    adapters: list[ProviderAdapter] = [
        OpenAlexAdapter(settings, transport=transport),
        CrossrefAdapter(settings, transport=transport),
        SemanticScholarAdapter(settings, transport=transport),
        ArxivAdapter(settings, transport=transport),
        PubMedAdapter(settings, transport=transport),
        EuropePmcAdapter(settings, transport=transport),
        UnpaywallAdapter(settings, transport=transport),
    ]
    return ProviderRegistry(settings, adapters)
