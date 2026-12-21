# API / Provider Status

**Last updated:** 2026-12-19 (Phase 6A — Research Gap Explorer)

This document describes provider states, configuration requirements, and observed status. Provider health is indicative, not a guarantee of future availability.

## States

| State | Meaning |
|---|---|
| **available** | Configured and responded successfully (results or an empty valid response) |
| **no_results** | Request succeeded but returned no matching results |
| **rate_limited** | HTTP 429 / quota exceeded; retry-after honored where provided |
| **temporarily_unavailable** | Network error, timeout, or HTTP 5xx after bounded retries |
| **not_configured** | Optional credentials/config missing; provider skipped gracefully |
| **partial_results** | Some providers returned results while others were degraded |
| **request_failed** | Request failed for another reason (e.g., invalid response) |
| **not_checked** | Health has not yet been checked |

The shared provider layer in `backend/app/integrations/academic/base.py` applies bounded timeouts, bounded exponential-backoff retries, rate-limit handling, GET caching (TTL), provider state tracking, and semantic cache bypass for refresh. GET cache hits mark the provider `available` with a "Cached response used" message.

## Academic providers (backend)

| Provider | Registry ID | Configuration | Capabilities | Observed status (2026-12-19 live probe, this network) |
|---|---|---|---|---|
| OpenAlex | `openalex` | Optional `OPENALEX_API_KEY` | Metadata, abstracts, concepts, OA locations | **available**; returned results in health probe and actual analysis |
| Semantic Scholar | `semantic_scholar` | Optional `SEMANTIC_SCHOLAR_API_KEY` | Metadata, abstracts, OA PDF | **available** during health probe; returned **rate_limited (HTTP 429)** during the live analysis run |
| Crossref | `crossref` | None (public REST) | DOI metadata | **available** |
| arXiv | `arxiv` | None (public Atom API) | Preprint metadata | **available** |
| Europe PMC | `europe_pmc` | None (public REST) | Metadata, abstracts, OA JATS XML full text | **available** |
| PubMed | `pubmed` | Optional `NCBI_API_KEY`, `NCBI_EMAIL` | Metadata, abstracts (NCBI E-utilities) | **available** during health probe; **no_results** for the live analysis query |
| CORE | `core` | Optional `CORE_API_KEY` | Metadata, OA full-text links | **not_configured** on this machine (optional key unset); not required |
| Unpaywall | `unpaywall` | Optional `UNPAYWALL_EMAIL` (required by Unpaywall policy) | OA location lookup (`lookup_oa_location`) used as full-text fallback | **not_configured** on this machine (optional email unset); skipped gracefully |

Notes:
- Missing optional keys never block the Gap Explorer. `CORE_API_KEY` and `UNPAYWALL_EMAIL` are optional; the live run degraded with `not_configured` status.
- Free/public endpoints are used; no paid API is required. No paywall bypass, scraping of HTML landing pages, or unlicensed full-text redistribution is performed.
- Semantic Scholar HTTP 429 has been observed repeatedly from this network; the app reports `rate_limited` and returns partial results from other providers.
- `GET /api/v1/research/providers` lists provider metadata (id, name, type, description) and remains backward compatible. `GET /api/v1/gap-explorer/providers/health?probe=true` returns live state plus AI status and Unpaywall status.
- `GET /api/v1/health/services` additionally reports `europe_pmc`, `pubmed`, `core`, and `unpaywall` (configured/available notes).

## Full-text retrieval

`FullTextService` (`backend/app/services/gap_explorer/fulltext.py`) attempts bounded, concurrent open-access full-text fetch and parsing:
- Verbatim full text from OA PDF URLs (PyMuPDF extraction) and Europe PMC JATS XML (body sections only; reference lists excluded from body/limitations mining).
- Safe public HTTP(S) URLs only (localhost/private ranges/file/ftp rejected).
- Bounded download size (`FULLTEXT_TIMEOUT_SECONDS`, max bytes, `FULLTEXT_MAX_CONCURRENT_DOWNLOADS`) and caching; refresh clears the full-text cache.
- Unsupported HTML landing pages are never scraped; PDF section splitting maps headings such as Limitations/Future Work and falls back to abstract-level evidence.
- Explicit states: `retrieved`, `not_available`, `too_large`, `unsupported_type`, `failed`, `not_attempted`.
- Observed live run (2026-12-19): 6 retrieved papers, all 6 with OA PDF full text parsed (`pdf`), 44 evidence excerpts (43 full-text, 1 abstract), all 44 with complete provenance fields and no inferred page numbers. PDF extraction can contain layout artifacts (e.g., hyphenation or replacement characters) because excerpts remain verbatim.
- Code update (2026-12-21, mocked tests only, live run not repeated): PDF retrieval now retains per-page extracted text (`pages`) and assigns optional `page_number` only on an exact unique page-text match (null otherwise); OpenAlex normalization collects additional OA `locations` PDF URLs; Unpaywall lookup exposes all OA locations/PDF URLs and full-text retrieval tries each safe candidate. Existing 2026-12-19 live observations above predate this change.

## AI (optional local Ollama)

| Service | Status | Notes |
|---|---|---|
| Ollama (local) | **unavailable** on this machine (2026-12-19: `http://localhost:11434` unreachable, no `ollama` binary/process) | Gap Explorer checks availability and configured model before use. When unavailable, deterministic evidence analysis is still returned with AI status `unavailable`. Mocked AI tests cover unavailable, invalid JSON/response, request failure, rejected unsupported claims, and validated AI-assisted suggestions. No live model-generated AI synthesis was executed. |

## Frontend provider UI

- **Gap Explorer** (`/gap-explorer`) displays provider health from `GET /gap-explorer/providers/health` with per-provider state badges, optional live probe ("Check live provider status"), analysis-specific provider statuses/errors, and an AI status banner.
- **Discover Papers** retains its existing 4-provider search UI.

## Live probe evidence (2026-12-19)

Command run from `backend` using the project venv against real network providers with an in-memory repository (no workspace data modified):

- Health probe elapsed: 11.53 s. States: OpenAlex available; Semantic Scholar available; Crossref available; arXiv available; Europe PMC available; PubMed available; CORE not_configured; Unpaywall not_configured. AI: unavailable (`qwen2.5:1.5b`, Ollama not reachable).
- Analysis: topic `retrieval augmented generation evaluation`, `max_papers=6`, full text enabled, local AI requested. Elapsed: 25.66 s.
  - Status: `partial`; `gap_status=supported`; 6 papers (2024–2026), all 6 OA PDFs retrieved, 5 papers contributed evidence, 44 excerpts (41 limitation, 3 future-work), 12 deterministic potential-gap findings, 6 suggested questions.
  - Provider statuses in analysis: openalex available, semantic_scholar rate_limited, crossref available, arxiv available, europe_pmc available, pubmed no_results, core not_configured, unpaywall not_configured. Provider error: semantic_scholar HTTP 429.
  - AI status: `unavailable`, deterministic findings retained (`ai_assisted=false`).
  - Save to Notes and Create Report services executed against in-memory repositories: 12 findings + 6 questions saved to a note; report created with 5 cited papers, 5 references, 6 sections.
- These are single-run live observations from this network, not a benchmark or guarantee. No live full-text run validated CORE, Unpaywall lookup (no email configured), or live Ollama synthesis.
