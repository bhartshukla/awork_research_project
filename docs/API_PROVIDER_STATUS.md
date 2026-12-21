# API / Provider Status

**Last updated:** 2026-12-21 (Phase 6A - Research Gap Explorer; DOAJ adapter, Shodhganga evaluation, opt-in live validation harness, validated optional AI theme/future-work interpretations)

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

| Provider | Registry ID | Configuration | Capabilities | Observed status (2026-12-21 opt-in live validation, this network) |
|---|---|---|---|---|
| OpenAlex | `openalex` | Optional `OPENALEX_API_KEY` | Metadata, abstracts, concepts, OA locations | **available**; 1 result in live health probe, 10 results in live gap analysis |
| Semantic Scholar | `semantic_scholar` | Optional `SEMANTIC_SCHOLAR_API_KEY` | Metadata, abstracts, OA PDF | **rate_limited (HTTP 429)** in live health probe; an earlier 2026-12-21 analysis also hit 429 and degraded to `partial`, while the final regression analysis returned 10 results (`available`) - variable, handled gracefully |
| Crossref | `crossref` | None (public REST) | DOI metadata | **available**; 1 result in health probe, 10 results in live gap analysis |
| arXiv | `arxiv` | None (public Atom API) | Preprint metadata | **available**; 1 result in health probe, 10 results in live gap analysis |
| Europe PMC | `europe_pmc` | None (public REST) | Metadata, abstracts, OA JATS XML full text | **available**; 1 result in health probe, 10 results in live gap analysis |
| PubMed | `pubmed` | Optional `NCBI_API_KEY`, `NCBI_EMAIL` | Metadata, abstracts (NCBI E-utilities) | **available**; 1 result in health probe, 10 results in live gap analysis |
| CORE | `core` | Optional `CORE_API_KEY` | Metadata, OA full-text links | **not_configured** on this machine (optional key unset); not required |
| DOAJ | `doaj` | None (public API v4; 2 req/s rate limit respected via 0.5 s minimum request interval) | Metadata, abstracts, keywords/subjects, publisher OA PDF links where reported | **available**; 1 result in live health probe and 10 results in live gap analysis (`retrieval augmented generation evaluation`, 2026-12-21); mocked tests and live smoke cover normalization and DOI lookup; some records expose no PDF link |
| Unpaywall | `unpaywall` | Optional `UNPAYWALL_EMAIL` (required by Unpaywall policy) | OA location lookup (`lookup_oa_location`) used as full-text fallback | **not_configured** on this machine (optional email unset); skipped gracefully |

Notes:
- Missing optional keys never block the Gap Explorer. `CORE_API_KEY` and `UNPAYWALL_EMAIL` are optional; the live run degraded with `not_configured` status.
- Free/public endpoints are used; no paid API is required. No paywall bypass, scraping of HTML landing pages, or unlicensed full-text redistribution is performed.
- Semantic Scholar HTTP 429 has been observed repeatedly from this network; the app reports `rate_limited` and returns partial results from other providers.
- `GET /api/v1/research/providers` lists provider metadata (id, name, type, description) and remains backward compatible. `GET /api/v1/gap-explorer/providers/health?probe=true` returns live state plus AI status and Unpaywall status.
- DOAJ is a public API v4 adapter (`backend/app/integrations/academic/doaj.py`) with no API key requirement; it normalizes DOI, authors, journal, year, abstract, keywords/subjects, publisher OA PDF links, and respects the documented 2 requests/second rate limit with a 0.5 s minimum request interval. It is a metadata/abstract and explicit PDF-link provider: HTML landing pages are never scraped.
- `GET /api/v1/health/services` additionally reports `europe_pmc`, `pubmed`, `core`, `doaj`, and `unpaywall` (configured/available notes).

## Shodhganga evaluation (2026-12-21)

Evaluated whether Shodhganga (INFLIBNET Indian ETD repository) should be added as an academic provider in Phase 6A.

Observed on 2026-12-21 with a plain HTTP client (`AWORK.RE/1.0` user agent, redirects followed):
- `https://shodhganga.inflibnet.ac.in/oai?verb=Identify` returned **HTTP 404** with a DSpace 5.3 "Document Not Found" HTML page (no OAI-PMH XML response).
- `https://shodhganga.inflibnet.ac.in/server/oai/request?verb=Identify` (newer DSpace OAI path) also returned **HTTP 404**.
- The site root served an **Anubis proof-of-work bot-protection challenge** page ("Making sure you're not a bot!") to the same client; `robots.txt` was accessible.
- No documented public search/REST/OAI API was found that could be queried reliably and permissibly without solving the bot challenge or scraping HTML result pages.

**Decision:** do not implement a Shodhganga provider in Phase 6A. Bypassing the anti-bot challenge or scraping HTML is out of scope for this evidence-first, no-scraping architecture, and an unverified/brittle adapter would falsely suggest availability. Revisit only if INFLIBNET publishes or permits a documented, stable OAI-PMH/API endpoint and access method; any future adapter should remain metadata-only (with explicit per-thesis full-text permissions and no bot-challenge bypass) and be validated live before being marked available.

## Full-text retrieval

`FullTextService` (`backend/app/services/gap_explorer/fulltext.py`) attempts bounded, concurrent open-access full-text fetch and parsing:
- Verbatim full text from OA PDF URLs (PyMuPDF extraction) and Europe PMC JATS XML (body sections only; reference lists excluded from body/limitations mining). DOAJ publisher PDF links and OpenAlex OA `locations` PDF links are candidate PDF URLs handled by the same safe-fetch rules.
- Safe public HTTP(S) URLs only (localhost/private ranges/file/ftp rejected).
- Bounded download size (`FULLTEXT_TIMEOUT_SECONDS`, max bytes, `FULLTEXT_MAX_CONCURRENT_DOWNLOADS`) and caching; refresh clears the full-text cache.
- Unsupported HTML landing pages are never scraped; PDF section splitting maps headings such as Limitations/Future Work and falls back to abstract-level evidence.
- Explicit states: `retrieved`, `not_available`, `too_large`, `unsupported_type`, `failed`, `not_attempted`.
- Observed live run (2026-12-21, opt-in live validation harness): 4 of 6 papers retrieved OA PDF full text (`pdf`); 18 verbatim evidence excerpts (16 full-text, 2 abstract) with complete provenance and 18 `page_number` values assigned only by exact unique PDF page-text matches (never inferred). No abstract/metadata-only excerpt is used as a full-text excerpt.
- Historical live run (2026-12-19): 6 retrieved papers, all 6 with OA PDF full text parsed (`pdf`), 44 evidence excerpts (43 full-text, 1 abstract), all 44 with complete provenance fields and no inferred page numbers. PDF extraction can contain layout artifacts (e.g., hyphenation or replacement characters) because excerpts remain verbatim.
- Code update (2026-12-21): PDF retrieval retains per-page extracted text (`pages`) and assigns optional `page_number` only on an exact unique page-text match (null otherwise); OpenAlex normalization collects additional OA `locations` PDF URLs; Unpaywall lookup exposes all OA locations/PDF URLs and full-text retrieval tries each safe candidate. The 2026-12-21 live run spanned this updated code path.

## AI (optional local Ollama)

| Service | Status | Notes |
|---|---|---|
| Ollama (local) | **unavailable** on this machine (2026-12-21 health probe: `http://localhost:11434` unreachable; model configured as `qwen2.5:1.5b`) | Gap Explorer checks availability and configured model before use. When unavailable, deterministic evidence analysis is still returned with AI status `unavailable`. Mocked AI tests cover unavailable, invalid JSON/response, request failure, rejected unsupported/overclaiming claims, validated AI-assisted gap/question suggestions, and validated optional theme/future-work interpretations (grounded in existing deterministic themes and actual future-work excerpts with provenance; deterministic outputs retained on rejection/failure). Live gap-analysis validation did not request AI (`use_ai=false`); no live model-generated AI synthesis was executed. |

## Frontend provider UI

- **Gap Explorer** (`/gap-explorer`) displays provider health from `GET /gap-explorer/providers/health` with per-provider state badges, optional live probe ("Check live provider status"), analysis-specific provider statuses/errors, and an AI status banner.
- **Discover Papers** retains its existing 4-provider search UI.

## Live provider/full-text validation harness (opt-in)

- File: `backend/tests/test_live_providers_opt_in.py`.
- Skipped by default so the normal backend test suite remains offline and deterministic. It runs real network calls only when explicitly enabled:

  ```powershell
  cd backend
  $env:RUN_LIVE_PROVIDER_TESTS = "1"
  .\.venv\Scripts\python.exe -m pytest tests/test_live_providers_opt_in.py -s -q
  ```

- Optional controls: `LIVE_TEST_TOPIC`, `LIVE_TEST_MAX_PAPERS` (default 6), `LIVE_TEST_PROVIDERS` (comma-separated subset), `LIVE_TEST_USE_AI` (`1` requests local Ollama synthesis; default off).
- The test uses pytest's isolated temporary development store (no workspace data modified) and optional provider keys from the environment if present.
- It prints JSON summaries for the provider health probe and gap analysis, then asserts live provider health, retrieval, full-text parsing, verbatim evidence provenance, corpus-scoped coverage/classification fields, exact gap labels, question linkage, and page-number safety. Public provider availability is inherently variable, so the health assertion requires DOAJ plus at least three of the public providers to respond while recording degraded providers; it does not treat transient failures as a reason to claim availability.

## Live probe evidence - final regression run (2026-12-21 opt-in harness)

Command run from `backend` with the project venv and no optional API keys configured (`RUN_LIVE_PROVIDER_TESTS=1`, default `LIVE_TEST_USE_AI=0`):

- **Result:** 2 passed (48.40 s total; 6 warnings).
- **Health probe** (14.3 s): OpenAlex, Crossref, arXiv, Europe PMC, PubMed, and DOAJ `available` (1 result each); Semantic Scholar `rate_limited` (HTTP 429); CORE and Unpaywall `not_configured`; AI unavailable (`qwen2.5:1.5b`, Ollama unreachable).
- **Gap analysis** (34.05 s): topic `retrieval augmented generation evaluation`, `max_papers=6`, full text enabled, AI not requested.
  - Status **`completed`** (no provider errors in this run); `gap_status=supported`; 6 papers returned (2024-2026), 4 with OA PDF full text retrieved, 2 abstract-only (one `not_available`, one `unsupported_type`), 0 metadata-only.
  - 18 excerpts (16 full-text, 2 abstract; 16 limitation, 2 future-work), 18 with page numbers from exact PDF page-text matches; 12 potential-gap findings (all `Explicit Gap`; types contextual/empirical/technological), 6 evidence-grounded questions.
  - Coverage analysis: 7 topics, 6 methods, 10 datasets, 4 populations, 3 publication-trend buckets, 10 underrepresented/undetected areas; scope `observed_retrieved_corpus_only`.
  - Provider statuses in analysis: openalex, semantic_scholar, crossref, arxiv, europe_pmc, pubmed, doaj `available` (10 results each); core/unpaywall `not_configured`; provider errors none.
  - AI status `not_requested`; `ai_theme_interpretations` and `ai_future_work_interpretations` were empty with zero counts as expected for `use_ai=false`.
- **Assertions passed:** all excerpts carry complete provenance fields and valid paper IDs; every page number is backed by a retrieved PDF; gap labels are exactly `Potential gap in the retrieved literature`; gap confidence is explicitly not proof; all contradictory-evidence links carry a reason and lexical-contrast note; AI interpretation arrays/counts/disclaimers and grounding checks passed.

## Live probe evidence - earlier 2026-12-21 opt-in harness run

Command run from `backend` with the project venv and no optional API keys configured (`RUN_LIVE_PROVIDER_TESTS=1`):

- **Result:** 2 passed (32.85 s total; 6 warnings).
- **Health probe** (16.21 s): OpenAlex, Crossref, arXiv, Europe PMC, PubMed, and DOAJ `available` (1 result each); Semantic Scholar `rate_limited` (HTTP 429); CORE and Unpaywall `not_configured` (optional config unset); AI unavailable (`qwen2.5:1.5b`, Ollama not reachable).
- **Gap analysis** (16.56 s): topic `retrieval augmented generation evaluation`, `max_papers=6`, full text enabled, AI not requested.
  - Status `partial` (due to Semantic Scholar 429); `gap_status=supported`; 6 papers returned (2024-2026), 4 with OA PDF full text retrieved, 2 abstract-only, 0 metadata-only.
  - 18 excerpts (16 full-text, 2 abstract; 16 limitation, 2 future-work), 18 with page numbers from exact PDF page-text matches; 12 potential-gap findings (all `Explicit Gap` class; types contextual/empirical/technological), 6 evidence-grounded questions.
  - Coverage analysis: 6 topics, 6 methods, 10 datasets, 4 populations, 3 publication-trend buckets, 10 underrepresented/undetected areas; scope `observed_retrieved_corpus_only`.
  - Provider statuses in analysis: openalex, crossref, arxiv, europe_pmc, pubmed, doaj `available` (10 results each); semantic_scholar `rate_limited`; core/unpaywall `not_configured`. Provider error: semantic_scholar HTTP 429.
- **Assertions passed:** all excerpts carry complete provenance fields and valid paper IDs; every page number is backed by a retrieved PDF; gap labels are exactly `Potential gap in the retrieved literature`; gap confidence is explicitly not proof; all contradictory-evidence links carry a reason and lexical-contrast note.

## Historical live probe evidence (2026-12-19)

Command run from `backend` using the project venv against real network providers with an in-memory repository (no workspace data modified):

- Health probe elapsed: 11.53 s. States: OpenAlex available; Semantic Scholar available; Crossref available; arXiv available; Europe PMC available; PubMed available; CORE not_configured; Unpaywall not_configured. AI: unavailable (`qwen2.5:1.5b`, Ollama not reachable).
- Analysis: topic `retrieval augmented generation evaluation`, `max_papers=6`, full text enabled, local AI requested. Elapsed: 25.66 s.
  - Status: `partial`; `gap_status=supported`; 6 papers (2024–2026), all 6 OA PDFs retrieved, 5 papers contributed evidence, 44 excerpts (41 limitation, 3 future-work), 12 deterministic potential-gap findings, 6 suggested questions.
  - Provider statuses in analysis: openalex available, semantic_scholar rate_limited, crossref available, arxiv available, europe_pmc available, pubmed no_results, core not_configured, unpaywall not_configured. Provider error: semantic_scholar HTTP 429.
  - AI status: `unavailable`, deterministic findings retained (`ai_assisted=false`).
  - Save to Notes and Create Report services executed against in-memory repositories: 12 findings + 6 questions saved to a note; report created with 5 cited papers, 5 references, 6 sections.
- These are single-run live observations from this network, not a benchmark or guarantee. Live validation did not exercise CORE, Unpaywall lookup (no email configured), or live Ollama synthesis; those remain `not_configured` / unavailable in the tested environment.
