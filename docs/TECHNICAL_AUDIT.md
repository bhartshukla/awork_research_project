# AWORK.RE — Technical Audit

**Audit date:** 2026-12-23  
**Repository state:** `main` @ `1ebd82d66e2f660340e9d37e74bf888fa3e9b47e` (matches `origin/main`); audit read-only.  
**Evidence labels:** Verified / Code-inspected only / Not tested / Blocked.

## 1. Architecture Overview

```
Browser (React SPA)
  /            LandingPage (marketing, hero topic input)
  /research    ResearchPage (form → start job → poll → report → export)
       │  axios (no auth interceptor)
       ▼
FastAPI app (backend/app/main.py)
  /api/v1/research-intelligence/*   public account-free API (in-memory jobs)
  /api/v1/health                    public health
  /api/v1/gap-explorer/*            legacy authenticated API (unused by UI)
  /api/v1/{auth,projects,papers,notes,reports,...} legacy authenticated APIs
       │
GapExplorerService
  ResearchSearchService → provider registry (OpenAlex, Semantic Scholar, Crossref,
                            arXiv, Europe PMC, PubMed, CORE, DOAJ)
  FullTextService        → metadata OA links / optional Unpaywall, SSRF-guarded fetch,
                            PDFService / JATS XML parsing, bounded extraction
  mining.py              → deterministic evidence/themes/coverage/gaps/questions,
                            contradiction mapping, AI validation
  GapAISynthesizer       → optional local Ollama
  report.py              → Markdown/JSON report builders
```

**Storage reality:** public jobs and rate-limit windows are **in-process memory only**. Public analyses are not written to Firestore, JSON store, or any workspace. Legacy authenticated APIs still use repository storage for compatibility.

## 2. Frontend Audit

### 2.1 Structure
- Entry: `frontend/src/main.tsx` → `App` → `AppRouter` (`frontend/src/app/router.tsx`).
- Routes: `/` → `LandingPage`, `/research` → `ResearchPage`, `*` → redirect `/`.
- Providers: `frontend/src/app/providers.tsx` — code-inspected, contains only router/UI providers (no AuthProvider/Firebase in current source tree).
- No old screens/components/dependencies (auth, dashboard, guest workspace, PDF workspace, etc.) remain in frontend source. Confirmed file listing.

### 2.2 Landing page
- Composes navbar, hero, how-it-works, research-intelligence capabilities, academic sources, about, FAQ, final CTA, footer.
- Hero validates topic ≥3 (max 300) and navigates `/research?topic=…&autostart=1`.
- Hash anchors handled by `LandingPage` effect (`scrollIntoView` after frame); navbar/footer link anchor hrefs as `/#section`, and Start Research → `/research`.
- Copy/disclaimers align with implementation (no invented preview data; preview explicitly labelled illustrative; PDF described as browser print; sources include optional CORE/Unpaywall disclosure; privacy/AI/FAQ explain temporary sessions and non-proof gaps).
- Mobile nav dialog manages Escape, focus, scroll lock, aria attributes (code-inspected; browser behavior **Not tested**).

### 2.3 Research flow (`features/research/`)
- `ResearchPage.tsx`:
  - Loads providers via `getResearchProviders()`.
  - Supports auto-start from query (`topic` + `autostart=1`), manual submit, reload reattach via `researchSession.ts` (sessionStorage key `awork.research.session.v1`).
  - Polls status every 1 s (via cancellable timeout promises), tracks stages, stops on completion/failure/unmount, invalidates stale pollers with `pollIdRef`.
  - Handles 404 by clearing session, showing notice, resetting to idle; 4 consecutive polling failures → failed state + retry.
  - Uses `mountedRef`/cleanup to avoid state updates after unmount.
- `ResearchForm.tsx`: controlled inputs for topic, research question, domain, keywords, year range, max papers, include full text, use AI; provider status chips; inline validation.
- `researchFormState.ts`: client validation matches backend rules (topic 3–300, question ≤1000, domain ≤120, ≤20 keywords, years 1800–2100 ordered, max papers 1–25). `buildResearchRequest` sends no account/project fields.
- `ResearchReport.tsx`: status meta, section navigation, 10 sections, provider status/error lists, coverage, papers, themes, evidence cards, gap cards, questions, references, export panel, AI status/interpretation rendering.
- `GapFindingCard.tsx`: expandable evidence trail; collapsed content kept in DOM for print (`hidden print:block`); coverage/confidence/contradictions/disclaimers.
- `EvidenceExcerptCard.tsx`, `format.ts`, `providerMeta.ts`: safe external URL/DOI formatting, provenance time display, labels.
- `ProgressStages.tsx`: displays only backend stage labels, no fabricated progress percentages (tested).
- `services/api.ts`: base URL `VITE_API_BASE_URL || http://localhost:8000/api/v1`; axios timeout 30 s default, 15 s provider/status, 60 s export; sends `X-Research-Session` only on status/export; `extractApiError` handles AppException object/string, FastAPI detail string/array, 429, network no-response; no auth interceptors or localStorage.

### 2.4 Frontend verification
- `npm test -- --run`: 22 passed / 5 files (verified).
- `npm run lint`: clean (verified).
- `npm run build`: passed, 1681 modules, JS 353.26 kB (gzip 110.32 kB), CSS 36.83 kB (gzip 7.78 kB) (verified; `tsconfig.app.tsbuildinfo` restored).
- Test setup `frontend/src/test/setup.ts`: Testing Library `asyncUtilTimeout: 5000`, cleanup + storage clears. Test files cover LandingPage, ResearchPage (11 tests incl. full report, partial/expired/error/export/reattach), form validation, API error extraction, ProgressStages.
- **Not tested:** real browser rendering/responsive, print preview, file download UX, screen reader, cross-browser.

## 3. Backend Audit

### 3.1 Public API (`backend/app/api/v1/public_research.py`)
Prefix `/research-intelligence` under `/api/v1`.

| Endpoint | Auth | Rate limit | Behavior |
|---|---|---|---|
| `GET /providers` | None | 30/60s | Returns cached/last provider states + AI availability check; **probe=False hardcoded**; 503 if `PUBLIC_RESEARCH_ENABLED=false`. |
| `POST /analyses` | None | 6/60s | Validates `PublicResearchRequest` (extra fields forbidden); checks enabled & AI allow flag; validates provider IDs; enforces max 3 active, max 200 retained; creates job + `asyncio.Task`; returns 202 `{analysis_id, session_token, status, stages, poll_interval_ms}`. |
| `GET /analyses/{id}` | `X-Research-Session` | 180/60s | Purges expired; verifies token via `secrets.compare_digest`; 404 identical for unknown/wrong/missing; returns status/stages/result/error/expiry. |
| `GET /analyses/{id}/export` | `X-Research-Session` | 30/60s | `format` regex `markdown|json` (422 otherwise); 400 if not completed; attachment headers; Markdown or JSON. |

- Jobs: `_ResearchJob` dataclass, TTL `max(30, PUBLIC_RESEARCH_JOB_TTL_SECONDS)` default 1800 s; purge on request cancels expired tasks; completed/failed results kept until expiry.
- Task exceptions: BadRequestException → safe message; generic Exception → generic safe message; cancelled → failed message.
- `run_public_analysis` rejects project_id, runs `_run_analysis` without persistence, catches unexpected failures returning safe empty result with disclaimers. Verified live that no workspace/DB writes are involved.
- Single-worker assumption is intrinsic (module-level `_jobs` dict).

### 3.2 Request validation (`schemas/public_research.py`)
- Extra fields forbidden; topic trimmed to min 3/max 300; research_question/domain stripped; keywords cleaned/deduped/truncated to 20; providers cleaned/deduped; year range checked; max_papers 1–25; default 12.
- `PublicResearchAnalysis` has `extra=ignore` and explicit fields incl. provider statuses/errors, papers, themes, coverage, coverage_analysis, evidence, limitations, future_work, gaps, questions, AI fields.
- Live verified: `{"topic":"ab"}` → HTTP 422 detail; `format=pdf` → HTTP 422.

### 3.3 Security, CORS, errors
- `core/security.py`: legacy `get_current_user` supports Firebase token or `dev-local:` tokens only when non-production and Firebase unconfigured; production disables dev-local and requires valid Firebase token. Public endpoints do not use it.
- `main.py` CORS: explicit origins default `http://localhost:5173`, `http://127.0.0.1:5173`; `allow_credentials=True`; methods GET/POST/PATCH/DELETE/OPTIONS; headers `Authorization`, `Content-Type`, `X-Research-Session` (verified preflight test in backend suite; CORS fix commit `ce0e5ae`). Production origin must be configured via env.
- Global unhandled exception handler returns generic 500 JSON without stack trace (tested).
- AppException handler returns structured `{error:{code,message,details}}`; 404 for session uses NotFoundException.
- API docs/redoc disabled when `APP_ENV=production`; config validator restricts APP_ENV to development/test/production.
- Secrets: provider errors use safe generic messages per code inspection; no API keys in payloads; optional keys read from settings.
- **Rate limiter (`core/rate_limit.py`)**: thread-safe sliding window, per-`bucket:client_host`, deque + stale sweep, max tracked keys. Tests cover 429 and Retry-After. Caveats: in-process only; `request.client.host` is the socket peer (behind reverse proxy all clients share proxy IP unless configured); no `X-Forwarded-For` trust handling.
- **SSRF protection (`fulltext.py`)**: URL validation blocks non-http(s), credentials?/private IPs/loopback/link-local (tests cover unsafe URLs and HTML rejection); downloads bounded; redirect behavior code-inspected; not pen-tested live against attacker infrastructure.
- **Privacy:** public job token stored only sessionStorage client-side, returned in JSON body; not in URL; uniform 404 avoids enumeration. No account data. Session token could appear in browser devtools/network logs as any token would; no claim of anonymity.

### 3.4 Rate limits & resource bounds
Defaults (settings/.env.example):
- Window 60 s, analyze 6, status 180, providers 30, export 30, max tracked clients 10,000.
- Max active public jobs 3; max retained 200; job TTL 1800 s.
- Provider timeout 15 s, retries 2 (total up to 3 attempts), base backoff 0.75 s, max backoff 6 s, cache TTL 300 s.
- Full-text timeout 20 s, concurrency 3, max full-text chars 160,000, section 16,000; `GAP_MAX_PAPERS=25` (schema max 25).
- Live 12-paper run completed in ~35 s, consistent with limits.

### 3.5 Configuration (`core/config.py`, `.env.example`)
- Settings via pydantic-settings, default `.env`.
- Provider keys: `OPENALEX_API_KEY`, `SEMANTIC_SCHOLAR_API_KEY`, `UNPAYWALL_EMAIL`, `CORE_API_KEY`, `NCBI_API_KEY`, `NCBI_EMAIL`.
- AI: `OLLAMA_BASE_URL`, `OLLAMA_MODEL` (`qwen2.5:1.5b`), concurrency/timeouts.
- Public flags exist with defaults enabled; `.env.example` documents them. Actual `backend/.env` has empty optional keys and no AI override; observed live CORE/Unpaywall unconfigured, Ollama unavailable.
- Firebase settings remain for legacy auth; not needed for public API.

### 3.6 Logging / observability
- `core/logging.py` logging configured; service logs warnings on analysis/provider failures without sensitive details (code-inspected). No metrics/tracing/health dashboards. **Not tested** under production load.

## 4. Provider & Evidence Pipeline Audit

### 4.1 Providers
- Registry order: OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed, CORE, DOAJ;
  Unpaywall separate full-text lookup.
- Shared `AcademicProvider` base: `_request` with timeout/retry/backoff/Retry-After, JSON handling, caching, state/message updates, safe ProviderRequestError, status dictionary, search/get_paper normalization helpers.
- Provider specifics code-inspected:
  - OpenAlex inverted abstract reconstruction; OA locations collection.
  - Crossref JATS-tag stripping, explicit PDF links only.
  - Semantic Scholar Graph API with abstract/citation/OA PDF fields; optional key.
  - arXiv Atom parsing; Europe PMC XML/JATS+PDF candidates; PubMed E-utilities XML; DOAJ API v4; CORE v3 requires key; Unpaywall v2 requires email, collects best + all OA locations, tries PDF URLs.
- Live behavior (2026-12-23): Crossref, arXiv, Europe PMC, DOAJ available with 12 results each; OpenAlex and Semantic Scholar HTTP 429; PubMed unreachable; CORE/Unpaywall not configured. Partial status/reporting verified.
- Tests: `test_academic_resilience.py` (retries, timeout, 429 Retry-After, 5xx, 4xx, cache, states, dedupe, normalization, partial merges), `test_doaj_provider.py`, `test_academic_and_citations.py`; live provider suite `test_live_providers_opt_in.py` skipped by default (2 skipped).

### 4.2 Full text & PDF provenance
- Bounded fetch/parse; rejects HTML landing pages; accepts PDF/JATS; section splitting; exact page matching for page numbers; multi-URL fallback; clean errors/status. Tests: `test_gap_explorer.py` (JATS parsing, PDF sectioning/bounds, unsafe URL/HTML rejection), `test_gap_fulltext_pages.py` (exact page provenance, contradictions with page, Unpaywall multi-location, OpenAlex OA PDFs).
- Live: 1/12 full text retrieved; extraction artifacts observed (heading/fragment) — quality issue documented in research audit.

### 4.3 Mining, coverage, gaps, AI
- Deterministic modules tested in `test_gap_classification.py`, `test_gap_contradictions.py`, `test_gap_coverage.py`, `test_evidence_pipeline.py`, `test_gap_explorer.py`.
- AI validation tested with mocked Ollama in `test_gap_explorer.py` (unavailable, invalid JSON, validated suggestions, rejected overclaims, theme/future-work interpretations). Live AI **Blocked** (Ollama unreachable).
- No live-provider tests run in default pytest suite; audit live runs provide current external evidence.

## 5. Build / Test Infrastructure

| Component | Tooling | Status |
|---|---|---|
| Backend | pytest 9.x in `.venv` (PowerShell warnings from pytest-asyncio config and Swig deprecations on stderr) | 92 passed, 2 skipped, exit 0 (verified) |
| Frontend tests | Vitest 3.2.7, jsdom, Testing Library, jest-dom | 22 passed (verified) |
| Lint | ESLint 9 (flat config likely; script `eslint .`) | clean (verified) |
| Build | `tsc -b && vite build` | passed (verified) |
| Browser E2E | none (no Playwright/Cypress dependency/scripts) | absent |
| Live provider smoke | opt-in pytest file skipped by default; audit manually executed real API | audit live verified once; CI live not tested |

## 6. Documentation & Repository Hygiene

- Current docs updated by transformation: `README.md`, `docs/PRODUCT_OVERVIEW.md`, `docs/SYSTEM_ARCHITECTURE.md`, `docs/API_DOCUMENTATION.md`, `docs/SETUP_GUIDE.md`, `docs/TRANSFORMATION_AUDIT_AND_ROADMAP.md`, `TEST_REPORT.md`.
- **Stale/legacy docs remain:** e.g., `GUEST_MODE_GUIDE.md`, `FUTURE_FIREBASE_INTEGRATION.md`, `DATABASE_SCHEMA.md`, `FEATURE_IMPLEMENTATION_STATUS.md`, `SYSTEM_DESIGN.md`, `GLOBAL_DESIGN_REFINEMENT_REPORT.md`, older landing/browser reports describe removed dashboard/guest/Firebase/workspace features. They are historical but not clearly marked superseded in all cases.
- Untracked root `favicon.png`, `logo.png` predate audit; left untouched.
- Audit docs add 8 untracked markdown files under `docs/`; not committed/pushed.

## 7. Technical Risks & Recommendations

| Risk | Severity | Detail | Mitigation |
|---|---|---|---|
| In-memory jobs/rate limits | High for scale | Single process only; restart loses jobs; multiple workers break polling; purge lazy | Shared Redis store or enforce single worker; document; add tests for TTL/cleanup at scale |
| Proxy client IP rate-limit collapse | Medium-High | `request.client.host` makes all users behind proxy share 6 analyses/min | Trusted proxy parsing or key by session/IP safely; configurable |
| Upstream provider 429/timeouts | High | Live run degraded; free APIs unpredictable | Respect Retry-After (done), polite headers/emails, caching, provider diversification, health monitoring, UI retry guidance |
| Evidence extraction noise | High (product) | Heading/fragment excerpts degrade trust | Text cleanup, filters, golden fixtures |
| Gap synthesis weaknesses | High (product) | Generic duplicate single-paper gaps | Dedupe/merge, cross-paper synthesis, better titles |
| No browser E2E | Medium | UI regressions undetected across responsive/print | Playwright + axe + viewport tests |
| Low full-text yield | High (product) | Unpaywall/CORE unconfigured; many metadata-only | Setup guidance/defaults; ranking toward evidence-rich records |
| Single backend worker assumptions | Medium | README explains; not enforced at runtime | Add startup warning/guard or shared store |
| Stale docs | Low-Medium | Confusing legacy guidance | Archive/mark superseded |
| Dependency vulnerabilities | Unknown | Not re-run this audit; prior report mentioned 5 | `npm audit` / `pip-audit` review in maintenance |
| Production CORS/config | Medium | Defaults target localhost; production domain must be set | Document/check deployment env; disable docs (already in production) |

## 8. Verification Boundaries

- The complete backend suite and frontend checks were executed; live API flow was executed via FastAPI `TestClient` in-process against real external providers (not via a separately running uvicorn server or browser). Network behavior may differ under uvicorn, proxy, or browser CORS (CORS preflight is unit-tested and header allow-list code-inspected).
- No load/stress/penetration tests or dependency audits were run in this audit.
- AI path live behavior beyond availability could not be verified (Ollama unavailable).
