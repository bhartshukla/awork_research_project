# API / Provider Status

This document describes the **intended** provider states and current notes. Update as integrations change.

## States
- **Available** — configured and returning results in normal operation
- **Not configured** — missing credentials/config
- **Temporarily unavailable** — network/provider outage
- **Rate limited** — HTTP 429 / quota exceeded
- **Unsupported** — not implemented for this deployment
- **Failed** — unexpected error

## Academic providers (backend)
| Provider | Typical status | Notes |
|----------|----------------|-------|
| OpenAlex | Often Available; may be Rate limited | Primary open catalog. HTTP 429 observed during 2026-12-17 evidence probe; search degrades gracefully. |
| Semantic Scholar | Available / Rate limited | May require API key for higher limits; HTTP 429 observed during 2026-12-17 evidence probe |
| Crossref | Available | DOI metadata |
| arXiv | Available | Preprints (Atom/API) |
| Unpaywall | Not configured / Available if email/key set | Requires `UNPAYWALL_EMAIL` per policy |

## AI
| Service | Status | Notes |
|---------|--------|------|
| Ollama (local) | Optional | If not running, AI endpoints return graceful unavailable messages |

## Frontend “provider status” UI
If not yet implemented in the UI, this should be added as a centralized indicator (settings/header) showing per-provider health based on backend responses.