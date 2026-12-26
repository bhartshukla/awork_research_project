# AWORK.RE — Complete Technical Audit

**Audit date:** 2026-12-25
**Audited working tree:** `main` at commit `8901128` (`feat(landing): redesign public landing and add grounded policy pages`) plus uncommitted local hero redesign files and root PNGs (listed in §2.2). No commit or push was performed during this audit.
**Audit mode:** Read-only source audit + execution of existing tests/lint/build using already-installed dependencies. No source file was modified, no dependency installed, no credential configured, no account created. The only file created is this report.
**Verification legend:** `WORKING` · `PARTIALLY WORKING` · `NOT WORKING` · `NOT IMPLEMENTED` · `NOT VERIFIED` · `DOCUMENTATION ONLY` · `API REQUIRED` · `NO API REQUIRED`.

> **Scope honesty:** External live HTTP calls to academic providers, live Redis/Docker/multi-instance deployment, live Ollama runtime, live Firebase, live full-stack browser E2E, and production deployment were **not** exercised and are marked `NOT VERIFIED`. Source-traced behavior and mocked unit tests are marked `WORKING` only where both source and passing tests exist.

---

## 1. Executive Summary

AWORK.RE is a **public, account-free Academic Research Intelligence platform**. A React/Vite/Tailwind single-page frontend exposes five routes (`/`, `/research`, `/research-limitations`, `/privacy`, `/terms`) and talks only to four public FastAPI endpoints under `/api/v1/research-intelligence`. The backend is a modular monolith (FastAPI + Pydantic v2) that validates public research requests, enqueues/runs a bounded evidence pipeline over real academic providers (OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed, DOAJ, optionally CORE), enriches open-access full text (explicit PDF links or Unpaywall when a contact email is configured), extracts deterministic evidence/limitations/gaps, and returns a 10-section Markdown/JSON report under a one-time session token. There are no accounts, dashboard, billing, notes, chatbot or workspace in the public frontend.

**Strong points verified**
- Public research API is well-hardened: hashed session tokens + constant-time verification, identical 404 for unknown ID/wrong token, sliding-window rate limits (fail-closed 503), 64 KB body limit middleware, sanitized errors without stack traces, security headers, `Cache-Control: no-store`, request size/TTL/retention/concurrency bounds, provider validation, and AI disabled by default (`PUBLIC_RESEARCH_ALLOW_AI=False`) with public results stripped of internal AI/AI-rejection state.
- Retrieval behaviour is source-backed: providers are real HTTP clients; no fabricated papers or references; deterministic mining; optional AI synthesis is local-only (Ollama) and output is validated against retrieved evidence before display; AI failures preserve deterministic results.
- Existing automated checks pass: backend **110 passed, 2 skipped** (`pytest`, exit 0); frontend **28 tests passed** across 6 files (`vitest`, exit 0); ESLint clean; production frontend build succeeds; Playwright **7 passed, 1 skipped** (live backend spec skipped). See §10.
- Honest policy/product copy (`PolicyPage.tsx` / `policyContent.ts`): limitation, privacy and terms pages are grounded in actual implementation; no fabricated legal entity, jurisdiction or contact details.

**Key findings / risks**
1. **Legacy authenticated API remains mounted** (`backend/app/api/router.py` mounts 15 modules; 61 application routes). Only 4 routes are public; legacy `/auth/me`, `/projects`, `/papers`, `/pdf`, `/ai`, `/notes`, `/reports`, `/citations`, `/activity`, `/sources`, `/evidence`, `/gap-explorer`, `/workspace` require Firebase Admin or dev tokens. This contradicts a minimal public-only deployment surface, requires Firebase configuration to be usable in production, and is a large potential attack surface. Public frontend never calls them (`frontend/src/services/api.ts` only calls `/research-intelligence/*`).
2. **`GET /analyses/{analysis_id}` and `GET .../export` do not check `PUBLIC_RESEARCH_ENABLED`** (only `POST /analyses` and `GET /providers` do). Setting the kill switch false still lets holders of an existing analysis ID + session token poll/export until TTL expiry. Consistency/hardening gap, medium/low severity.
3. **Worker recreates shared-state objects every poll** (`run_worker_once` calls `configure_public_state(settings)` on each call in `run_forever`). With `PUBLIC_RESEARCH_JOB_STORE=redis` / Redis rate-limit backend, each poll constructs a new `RedisJobStore` / `RedisRateLimiter` and lazily opens a new Redis client; old clients are replaced without `close()`, risking connection/resource leaks in long-running workers (source-verified; live Redis `NOT VERIFIED`).
4. **Health/status overstatements**: `/health/services` calls `AIService().status()` (live Ollama probe) even though public AI is off, and reports several providers `available=True` statically without live probing. `GET /research-intelligence/providers` never probes (`probe=False`). Live source availability is therefore `NOT VERIFIED`.
5. **Production defaults in `docker-compose.yml` are demo-grade**: `CORS_ORIGINS=["http://localhost:8080"]`, `TRUST_PROXY_HEADERS=true` with `TRUSTED_PROXY_IPS=["*"]` (trusts any peer's `X-Forwarded-For`), Redis with no persistence, single worker replica, `APP_ENV=production` without real origin/TLS configuration, frontend build arg `/api/v1` (proxied through nginx). Docker/Compose execution not verified (no Docker runtime exercised).
6. **Frontend header/asset gaps**: `frontend/nginx.conf` sets only `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`; no CSP, HSTS, or Permissions-Policy on static responses. `frontend/index.html` loads Google Fonts (Arimo) from external origins; `index.html` head defaults use relative canonical/`og:url`/icons until runtime `usePageMeta` updates absolute canonical/OG URLs from `window.location.origin` or `VITE_SITE_URL`.
7. **SEO/sitemap require build-time `VITE_SITE_URL`**: build script emits `dist/sitemap.xml` and rewrites canonical/OG only when a valid public origin is set; current build skipped sitemap as expected (no `VITE_SITE_URL`). `frontend/public/robots.txt` has no Sitemap line in this state.
8. **Documentation drift**: `docs/FEATURE_IMPLEMENTATION_STATUS.md` and related archive reports describe historical interfaces (`/dashboard`, `/gap-explorer`, 44 frontend tests, 10-question FAQ, etc.) that do not match the current code (5 routes, 28 tests, current landing sections). Root `README.md` is mostly aligned and explicitly notes the legacy API remains mounted. `backend/.env.example` and `frontend/.env.example` exist; there is **no root `.env.example`**.
9. **Optional provider/feature gaps are config-gated, not missing code**: CORE requires `CORE_API_KEY`; Unpaywall requires `UNPAYWALL_EMAIL`; both unset locally → those enrichments are `API REQUIRED`/`NOT VERIFIED`. Optional public AI requires local Ollama and explicit `PUBLIC_RESEARCH_ALLOW_AI=true`; default off → `NOT VERIFIED`/disabled by design.
10. **Uncommitted hero redesign** (`HeroSection.tsx`, `HeroVisual.tsx`, `LandingNavbar.tsx`, `landing.css`) and untracked root `favicon.png`/`logo.png` are local only and were not modified. Frontend tests/build covered them locally.

**Overall production readiness:** **Not production-ready as-is**; suitable as a well-tested reference implementation/local deployment. The public workflow is functionally coherent and tested, but production hardening (proxy/CORS/origin config, TLS/headers, legacy API disposition, Redis/worker leak fix, live verification, monitoring) is required first. See §14–§15.

---

## 2. Actual Project Architecture

### 2.1 Repository layout (verified)
```
awork_research_project/
├── backend/                         # FastAPI modular monolith (Python 3.12 in Docker)
│   ├── app/
│   │   ├── main.py                  # FastAPI app, middleware, security headers, exception handlers
│   │   ├── api/router.py            # mounts 15 routers
│   │   ├── api/v1/                  # 15 route modules (public_research, health + 13 legacy)
│   │   ├── core/                    # config.py, security.py, rate_limit.py, exceptions.py, logging.py
│   │   ├── integrations/
│   │   │   ├── academic/            # base, registry + openalex, semantic_scholar, crossref, arxiv,
│   │   │   │                        # europe_pmc, pubmed, doaj, core, unpaywall
│   │   │   ├── ai/ollama.py         # local Ollama client (optional)
│   │   │   └── firebase/client.py   # optional legacy Firebase Admin init/verify
│   │   ├── repositories/store.py    # legacy UserScopedRepository: Firestore or tmp/dev_store.json
│   │   ├── schemas/                 # Pydantic v2 models (public_research, gap_explorer, etc.)
│   │   ├── services/
│   │   │   ├── public_research/     # jobs.py (memory/Redis stores), runner.py
│   │   │   ├── gap_explorer/        # service.py, fulltext.py, mining.py, ai_synthesis.py
│   │   │   ├── research_intelligence/report.py  # deterministic Markdown/JSON builders
│   │   │   ├── source_retrieval/, research/, ai/, pdf/, evidence/, etc.
│   │   ├── workers/public_research_worker.py    # optional Redis-backed worker loop
│   │   └── tmp/dev_store.json       # local dev persistence for legacy repos (gitignored area under app/)
│   ├── tests/ (19 test files)
│   ├── requirements.txt, requirements-redis.txt, .env.example
│   └── Dockerfile
├── frontend/                        # React 18 + TS + Vite 6 + Tailwind 4 SPA
│   ├── src/app/                     # App.tsx, router.tsx, providers.tsx
│   ├── src/features/landing/        # LandingPage.tsx, content.ts, landing.css, components/*
│   ├── src/features/policies/       # PolicyPage.tsx, policyContent.ts
│   ├── src/features/research/       # ResearchPage, ResearchForm, ProgressStages, ResearchReport,
│   │                                # EvidenceExcerptCard, GapFindingCard, format, providerMeta, session
│   ├── src/hooks/usePageMeta.ts     # runtime title/description/canonical/OG/Twitter updates
│   ├── src/services/api.ts          # axios client (public endpoints only)
│   ├── src/test/ (6 vitest files), e2e/ (4 Playwright specs)
│   ├── public/ (brand PNGs, robots.txt, site.webmanifest)
│   ├── scripts/generate-sitemap.mjs # post-build SEO/sitemap generation
│   ├── nginx.conf, Dockerfile, .env.example, index.html
│   └── vite.config.ts, playwright config, eslint config
├── docker-compose.yml               # redis + api + worker + frontend (nginx)
├── firebase.json, firestore.rules, firestore.indexes.json  # legacy Firebase config
├── docs/ (15 files), README.md, CODE_AUDIT_REPORT.md, TEST_REPORT.md, etc.
├── favicon.png, logo.png (untracked root copies; untouched)
└── .gitignore
```

### 2.2 Working-tree state at audit
- Branch `main`, latest commit `8901128` (`89011285e306097a3d0637655f9dd404299131c2`), pushed to `origin/main`.
- Uncommitted local changes (preserved untouched):
  - `frontend/src/features/landing/components/HeroSection.tsx` (modified)
  - `frontend/src/features/landing/components/LandingNavbar.tsx` (modified)
  - `frontend/src/features/landing/landing.css` (modified)
  - `frontend/src/features/landing/components/HeroVisual.tsx` (untracked)
  - `favicon.png`, `logo.png` (untracked root copies; sizes 760,116 and 345,500 bytes; untouched)
- Build output `frontend/dist` is generated/gitignored. `frontend/tsconfig.app.tsbuildinfo` was restored after the build check.

### 2.3 Deployment topology (declared in `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`)
- `redis` (redis:7-alpine, no declared volume/persistence, allkeys-lru).
- `api` (backend image, uvicorn 1 worker, `APP_ENV=production`, rate-limit/store backend Redis, `PUBLIC_RESEARCH_MODE=worker`, AI false, TTL 1800 s, max active 12, retained 500, trusted proxy `["*"]`, healthcheck `/api/v1/health/ready`).
- `worker` (same backend image, command `python -m app.workers.public_research_worker`, same Redis env, replicas 1).
- `frontend` (node:20 build → nginx:1.27-alpine, built with `VITE_API_BASE_URL=/api/v1`, published port 8080:80, proxies `/api/` to `api:8000` with forwarded headers and 120 s timeout).
- Compose/Docker not executed in this environment → `NOT VERIFIED`.

---

## 3. Complete Frontend Audit

**Stack (`frontend/package.json`):** React 18.3.1, react-router-dom 7.1.5, axios 1.7.9, lucide-react, Tailwind CSS 4 (`@tailwindcss/vite`), Vite 6, TypeScript, Vitest 3 + Testing Library + jsdom, Playwright 1.66.1 + `@axe-core/playwright` 4.14.1, ESLint 9.

### 3.1 Routing (`frontend/src/app/router.tsx`, `App.tsx`, `main.tsx`)
| Route | Component | Status | Evidence |
|---|---|---|---|
| `/` | `LandingPage` | WORKING | rendered/tested in `frontend/src/test/LandingPage.test.tsx`, Playwright `e2e/landing.spec.ts`, `e2e/responsive.spec.ts` |
| `/research` | `ResearchPage` | WORKING (mocked API) / live NOT VERIFIED | `frontend/src/test/ResearchPage.test.tsx`; Playwright `e2e/journey.spec.ts` mocks network |
| `/research-limitations` | `PolicyPage kind="limitations"` | WORKING | `PolicyPages.test.tsx`, `e2e/landing.spec.ts` |
| `/privacy` | `PolicyPage kind="privacy"` | WORKING | `PolicyPages.test.tsx`, `e2e/landing.spec.ts` |
| `/terms` | `PolicyPage kind="terms"` | WORKING | `PolicyPages.test.tsx` |
| `*` | `<Navigate to="/" replace />` | WORKING | router source |

No login, signup, dashboard, billing, notes, profile, chat or workspace routes exist in the current frontend. The only API calls in `frontend/src/services/api.ts` are `startResearchAnalysis` (`POST /research-intelligence/analyses`), `getResearchAnalysis` (`GET .../analyses/{id}` with `X-Research-Session`), `exportResearchAnalysis` (`GET .../export?format=markdown|json`), and error normalization helper. Default `VITE_API_BASE_URL` falls back to `http://localhost:8000/api/v1` (`frontend/src/services/api.ts:9`); Docker build sets `/api/v1`.

### 3.2 Landing page (`frontend/src/features/landing/`)
- `LandingPage.tsx` renders skip link, `LandingNavbar`, sections: `HeroSection`, `WhySection`, `HowItWorksSection`, `CapabilitiesSection`, `TransparencySection`, `SourcesSection`, `AudiencesSection`, `ComparisonSection`, `IntegritySection`, `FAQSection`, `FinalCTA`, `LandingFooter`; hash-scroll handling; `usePageMeta`. Centralized copy in `content.ts`; styling in `landing.css`.
- **Hero (uncommitted dark redesign)**: `HeroSection.tsx` has dark `#050508` surface, single `h1` "Don't just find research. Discover what research is missing.", topic form validating ≥3 chars then navigating `/research?topic=…&autostart=1`; includes labelled "Illustrative research workflow" with 5 `HERO_WORKFLOW` steps and non-fabrication disclaimer. `HeroVisual.tsx` is a decorative `aria-hidden` CSS/SVG-only visual (prismatic core + dotted streams), no external asset. Animation `@keyframes hero-prism-float` is under `prefers-reduced-motion: no-preference`; `.hero-prism` animation disabled under reduce.
- **Navbar (`LandingNavbar.tsx`, uncommitted restyle)**: sticky dark translucent header with `/logo.png` branding, anchor links (`#product`, `#how-it-works`, `#sources`, `#approach`, `#faq`), active-section scroll-spy (`aria-current="location"`), `/research` CTA, mobile dialog with focus trap, Escape dismissal, body scroll lock/restore.
- **FAQ**: 15 expandable button/answer entries asserted in `LandingPage.test.tsx`; Playwright checks accordion operation and navigation.
- **Footer/policies**: links to `/research-limitations`, `/privacy`, `/terms`; `LandingPage.test.tsx` asserts provider names (9 incl. CORE/Unpaywall mentions) and absence of dashboard/login/workspace claims.
- **Policy pages (`frontend/src/features/policies/PolicyPage.tsx`, `policyContent.ts`)**: limitations/privacy/terms rendered from structured content with nav/footer, related links, Start Research CTA, skip link, per-page `usePageMeta`; tested by `PolicyPages.test.tsx` (titles, canonical, content, links).
- **Status:** `WORKING` (verified by Vitest + Playwright + build).

### 3.3 Research workflow UI (`frontend/src/features/research/`)
- `ResearchPage.tsx`: initializes from query (`?topic=&autostart=1`), restores active session from tab-scoped `sessionStorage` (`researchSession.ts`), validates form, starts analysis, polls via `watchJob` with cleanup/cancellation guards, handles failed/expired/not-found sessions with clear messaging, strips query on start, reattaches on refresh, shows `ProgressStages`, `ResearchReport`, empty-state expectations, disclaimers (temporary/rate-limited/no account). `ResearchPage.test.tsx` covers validation, mocked journey, staged progress, expired session; `e2e/journey.spec.ts` covers full mocked browser flow + axe checks.
- `ResearchForm.tsx` + `researchFormState.ts`: topic (3–300), optional question ≤1000, keywords deduped ≤20, domain ≤120, year range 1800–2100 ordered, max_papers 1–25, provider selection (≤10) mirroring backend rules; `researchForm.test.ts` passes.
- `ProgressStages.tsx`: real stage list from job; accessible progress presentation; `ProgressStages.test.tsx`.
- `ResearchReport.tsx`: renders 10 sections from `PublicResearchAnalysis` result (Overview, Literature Landscape, Themes, Author-Reported Limitations, Future Directions, Potential Gaps, Evidence-Backed Questions, Supporting Evidence, References, Export); Markdown/JSON download via `exportResearchAnalysis` + Blob (`awork-research-report-{shortId}.{md|json}`), browser print/PDF via print CSS; `GapFindingCard.tsx`, `EvidenceExcerptCard.tsx`, `format.ts`, `providerMeta.ts`.
- **Status:** `WORKING` against mocked API (unit + Playwright); live backend end-to-end `NOT VERIFIED` (live Playwright spec skipped without `E2E_LIVE=1`).

### 3.4 SEO, metadata, assets, accessibility
- `frontend/index.html`: default title/description/OG/Twitter metadata, relative canonical `/`, relative `og:url /`, `og:image /logo.png`, relative favicon/manifest links, Google Fonts preconnect + Arimo stylesheet (external request).
- `usePageMeta.ts`: sets title, description, canonical via `VITE_SITE_URL || window.location.origin`, absolute `og:url`, `og:image` = `${origin}/logo.png`, `twitter:*`. Runtime-dependent absolute URLs; static HTML remains relative until JS runs. Production origin build config needed for sitemap/canonical consistency.
- `scripts/generate-sitemap.mjs`: post-build, resolves `VITE_SITE_URL` from env or `.env*` files; only if valid `http(s)` origin rewrites canonical/OG/`og:url` in `dist/index.html` and writes `dist/sitemap.xml` for `/`, `/research`, `/research-limitations`, `/privacy`, `/terms`; otherwise logs "Sitemap skipped". Observed during build: skipped (no `VITE_SITE_URL`).
- `frontend/public/robots.txt`: `User-agent: *`, `Allow: /`, `Disallow: /api/`; no Sitemap line in current unconfigured build. `site.webmanifest` references `/favicon.png`, `/favicon-32.png`, `/apple-touch-icon.png`.
- `frontend/src/test/LandingPage.test.tsx` / `PolicyPages.test.tsx`: assertions for nav anchors, no login/dashboard links, hero heading/copy/workflow, 9 provider names, 15 FAQs, mobile dialog open/close, policy content/canonical.
- Playwright: `e2e/landing.spec.ts` (anchor nav active state, FAQ, policies, axe checks), `e2e/responsive.spec.ts` (mobile/desktop overflow checks), `e2e/journey.spec.ts` (mocked workflow, validation, staged progress, expired session, axe), `e2e/live.spec.ts` (skipped unless `E2E_LIVE=1`; requires backend :8000 + Vite :5173).
- **Status:** `WORKING` for tested flows; real canonical/sitemap without `VITE_SITE_URL` = `NOT VERIFIED`/intentionally skipped; full WCAG audit beyond axe checks `NOT VERIFIED`.
- **Static response headers (`frontend/nginx.conf`)**: only `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`; no CSP/HSTS/Permissions-Policy; `/api/` proxy with forwarded headers; static asset caching and SPA fallback present. Gap noted in §9.

---

## 4. Complete Backend Audit

### 4.1 Application shell (`backend/app/main.py`)
- FastAPI app; docs/redoc disabled when `settings.is_production`.
- `PublicBodySizeLimitMiddleware` on `/api/v1/research-intelligence*`: rejects oversized `Content-Length` or streamed body > `PUBLIC_RESEARCH_MAX_REQUEST_BYTES` (default 65,536 bytes; min clamp 1024) with safe JSON 413 `PAYLOAD_TOO_LARGE`.
- CORS middleware (`settings.CORS_ORIGINS`, credentials allowed, methods GET/POST/PATCH/DELETE/OPTIONS, headers `Authorization`, `Content-Type`, `X-Research-Session`, `X-Request-ID`; exposes `X-Request-ID`, `Retry-After`).
- HTTP middleware adds `X-Request-ID`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`; `Cache-Control: no-store` for public prefix; HSTS in production.
- Exception handlers: `AppException`, `StarletteHTTPException` with safe request ID; catch-all logs only exception type and returns generic 500 with request ID (no stack traces).
- Lifespan: `configure_public_state(settings)`, initialize job store (fail-safe; readiness reports degraded), shutdown cancels inline tasks and closes store/limiter.
- **Status:** `WORKING` (source + backend tests).

### 4.2 Router inventory (`backend/app/api/router.py`, verified via route introspection and auth-dependency grep)
15 router modules, 61 application routes:

| Router module | Prefix/tag area | Routes | Auth (`Depends(get_current_user)`) | Status |
|---|---|---|---|---|
| `health.py` | `/health`, `/health/live`, `/health/ready`, `/health/services` | 4 | 0 | WORKING (live provider/Redis probes NOT VERIFIED) |
| `public_research.py` | `/research-intelligence` | 4 | 0 (session token) | WORKING (live providers NOT VERIFIED) |
| `auth.py` | `/auth/me` | 1 | 1 | PARTIALLY WORKING / legacy; prod needs Firebase |
| `projects.py` | `/projects` CRUD | 5 | 5 | legacy, mounted; not used by public UI |
| `research.py` | `/research/providers`, `/search/papers`, ... | 3 | 3 | legacy, mounted |
| `papers.py` | `/papers` CRUD | 5 | 5 | legacy, mounted |
| `pdf.py` | `/pdf/extract`, `/analyze`, `/analyses`, `/delete` | 4 | 4 | legacy, mounted (PyMuPDF) |
| `ai.py` | `/ai/status`, `/chat`, `/summarize`, `/analyze-paper`, `/compare-papers`, `/generate-research-questions`, `/literature-review` | 7 | 7 | legacy, mounted; local Ollama only |
| `notes.py` | `/notes` CRUD | 4 | 4 | legacy, mounted |
| `reports.py` | `/reports` list/create/draft/get/patch/delete | 6 | 6 | legacy, mounted |
| `citations.py` | `/citations/generate`, `/lookup` | 2 | 2 | legacy, mounted |
| `activity.py` | `/activity` | 1 | 1 | legacy, mounted |
| `evidence.py` | `/sources/providers`, `/sources/search`, `/sources/{source_id:path}`, `/evidence/answer` | 4 | 4 | legacy, mounted |
| `gap_explorer.py` | `/gap-explorer/*` (health, analyses CRUD/status/evidence/refresh/save-notes/create-report) | 9 | 9 | legacy, mounted; authenticated variant of evidence engine |
| `workspace.py` | `/workspace/export`, `/workspace/reset` | 2 | 2 | legacy, mounted |

Note: legacy endpoints’ existence is verified from route registration and per-router auth dependencies; their end-to-end correctness was not individually re-audited beyond shared infrastructure, so they are treated as documented/legacy surface rather than certified product features. Public frontend makes no calls to them.

### 4.3 Public Research Intelligence API (`backend/app/api/v1/public_research.py`, `backend/app/schemas/public_research.py`)
- `GET /research-intelligence/providers`: requires `PUBLIC_RESEARCH_ENABLED`; rate-limited (`providers`, default 30/60 s); returns configured providers via `GapExplorerService.provider_health(probe=False)` (no live probes). Status: `WORKING`; live source states `NOT VERIFIED`.
- `POST /research-intelligence/analyses`: requires `PUBLIC_RESEARCH_ENABLED`; rate-limited (`analyze`, default 6/60 s); validates `PublicResearchRequest` (topic 3–300 chars, question ≤1000, keywords deduped ≤20, domain ≤120, years 1800–2100 ordered, `max_papers` 1–25, providers deduped ≤10, `include_full_text=True` fixed, `use_ai=False`, `extra="forbid"`); rejects `use_ai=true` unless `PUBLIC_RESEARCH_ALLOW_AI`; validates providers via `GapExplorerService`; purges expired jobs; enforces capacity (active limit → 429 `Retry-After: 5`; retained limit/other → 503); creates job (202) with `analysis_id`, one-time `session_token` (stored only as SHA-256 hash), status/stages; worker mode enqueues (deletes job on enqueue failure) or inline mode spawns `asyncio.create_task`. Status: `WORKING` (tests + source); live provider execution `NOT VERIFIED`.
- `GET /research-intelligence/analyses/{analysis_id}`: `_require_session` verifies token in constant time; identical 404 for unknown/wrong token; rate-limited (`status`, 180/60 s); returns status, real stages, result only when completed, safe error only when failed, `expires_in_seconds`. **No `PUBLIC_RESEARCH_ENABLED` check** — see §13. No purge call here (purge happens on start/providers paths; job store enforces TTL). Status: `WORKING` with noted gap.
- `GET /research-intelligence/analyses/{analysis_id}/export`: `_require_session`; rate-limited (`export`, 30/60 s); requires completed; `format=markdown|json` enum; returns attachment `awork-research-report-{short_id}.{md|json}` with `Cache-Control: no-store`. **No `PUBLIC_RESEARCH_ENABLED` check**. Status: `WORKING` with noted gap.

### 4.4 Public job execution and shared state
- `backend/app/services/public_research/jobs.py`: `ResearchJobRecord`, `JobStore` interface, `hash_session_token` (SHA-256) and constant-time `verify_session_token`; `MemoryJobStore`; `RedisJobStore` using namespaced keys and Lua scripts for create/save/capacity, queue/leases, TTL-aligned Redis expiry; `configure_job_store`/`create_job_store`/`get_job_store`/`reset_job_store`. Tests cover memory and mocked Redis paths.
- `backend/app/core/rate_limit.py`: `SlidingWindowRateLimiter` (bounded tracked keys, memory) and `RedisRateLimiter` (Lua sliding window, async check); `configure_rate_limiter`, `get_rate_limiter`; `extract_client_ip` only honors `X-Forwarded-For` when `TRUST_PROXY_HEADERS=true` and immediate peer is in `TRUSTED_PROXY_IPS` (or `*`), uses right-most non-proxy hop. Fail-closed 503 on backend failure in `_enforce_rate_limit`.
- `backend/app/services/public_research/runner.py`: `execute_research_job` validates request, runs `run_public_analysis` with stage callback safely persisted to store, validates output schema, marks completed/failed with safe error, preserves cancellation; `run_one_worker_job` claims a queued job under lease.
- `backend/app/workers/public_research_worker.py`: `run_worker_once` (also configures public state each call — leak risk in Redis mode, §13), `run_forever` graceful SIGINT/SIGTERM, poll sleep, close on shutdown.
- **Status:** `WORKING` in memory/inline mode (unit/integration-tested with fakes); Redis/worker multi-instance mode `PARTIALLY WORKING` (source present + mocked tests; live Redis not run; per-poll reconfiguration risk).

### 4.5 Evidence / gap engine and reports
- `backend/app/services/gap_explorer/service.py`: `GapExplorerService` resolves default providers to all registered providers (`_available_provider_ids`, `_resolve_providers`; unknown IDs → 400); runs `_run_analysis` (retrieval, ranking/dedupe, bounded full-text, deterministic mining, optional local AI synthesis/validation only if requested and allowed), captures provider errors; `run_public_analysis` rejects `project_id`, strips AI internals (`GapAIStatus`, AI interpretations, `use_ai`) from public result; `provider_health(probe=False)` static/configured statuses (live probes optional only for authenticated legacy route).
- `backend/app/services/gap_explorer/mining.py`: deterministic excerpt mining, sentence splitting, limitation/future-work cues, theme/facet extraction, evidence page matching, overclaim patterns and validation of AI suggestions/interpretations against evidence. No fabrication path found in deterministic logic.
- `backend/app/services/gap_explorer/fulltext.py`: bounded open-access fetch from explicit PDF links / Unpaywall when configured; safe-public-URL checks (blocks non-public/private IP ranges), redirects handled with bounded size/time, HTML landing pages not scraped; JATS/XML and PDF text extraction via `PDFService`; caps `MAX_FULLTEXT_CHARS=160_000`, `MAX_SECTION_CHARS=16_000`.
- `backend/app/services/research_intelligence/report.py`: deterministic `build_markdown_report` / `build_json_report` with 10 sections, references, evidence excerpts, provider status, corpus coverage, explicit gap/evidence status messages, disclaimer; tested.
- `backend/app/integrations/academic/base.py`: shared `AcademicProvider` with `DEFAULT_USER_AGENT = "AWORK.RE/1.0 (mailto:research@awork.re)"`, HTTP caching, bounded retries/backoff, rate limiting, normalized error states (`configured`/status).
- **Status:** `WORKING` in tests; live retrieval/full text `NOT VERIFIED`.

---

## 5. External API Inventory

### 5.1 Academic provider audit table (individually verified in source)
All providers implement `AcademicProvider` (`backend/app/integrations/academic/base.py`) and are registered in `backend/app/integrations/academic/registry.py` (8 registry providers). `UnpaywallClient` is separate (`unpaywall.py`) and used for enrichment. Registration/call paths: `GapExplorerService._run_analysis` → provider search/full text; `SourceRetrievalService`; `ResearchSearchService`; public `/research-intelligence/*` via `GapExplorerService`. Live HTTP calls not made during audit → live availability `NOT VERIFIED`.

| Provider | Code exists | Actually called | Auth required | Env var(s) | Status | Features using it |
|---|---|---|---|---|---|---|
| **OpenAlex** | `backend/app/integrations/academic/openalex.py` | Yes — default registry provider, used by public analysis + legacy search/gap routes (call gated only by network/config; source-verified) | Optional (`OPENALEX_API_KEY` added as query param; free polite access otherwise) | `OPENALEX_API_KEY` (optional) | `WORKING` (source/tests) · live HTTP `NOT VERIFIED` | Public topic analysis retrieval (default provider), source retrieval, legacy research search & gap explorer; OA full-text links when exposed |
| **Semantic Scholar** | `semantic_scholar.py` | Yes — default registry provider | Optional (`SEMANTIC_SCHOLAR_API_KEY` sent as `x-api-key`; base `https://api.semanticscholar.org/graph/v1`) | `SEMANTIC_SCHOLAR_API_KEY` (optional) | `WORKING` (source/tests) · live `NOT VERIFIED` | Public analysis retrieval, legacy search/gap explorer; OA PDF links/full text when exposed |
| **Crossref** | `crossref.py` | Yes — default registry provider | No (`https://api.crossref.org`) | none | `WORKING` (source/tests) · live `NOT VERIFIED` | Public analysis retrieval, legacy search; full text only via explicit PDF links |
| **arXiv** | `arxiv.py` | Yes — default registry provider | No (Atom API) | none | `WORKING` (source/tests) · live `NOT VERIFIED` | Public analysis retrieval, legacy search; metadata |
| **Europe PMC** | `europe_pmc.py` | Yes — default registry provider | No (`https://www.ebi.ac.uk/europepmc/webservices/rest`) | none | `WORKING` (source/tests) · live `NOT VERIFIED` | Public analysis retrieval, legacy search; JATS/OA full-text support |
| **PubMed** | `pubmed.py` | Yes — default registry provider | No required key; optional NCBI key/email (`NCBI_API_KEY`, `NCBI_EMAIL`; email falls back to `UNPAYWALL_EMAIL`) | `NCBI_API_KEY`, `NCBI_EMAIL` (optional) | `WORKING` (source/tests) · live `NOT VERIFIED` | Public analysis retrieval, legacy search (NCBI E-utilities) |
| **DOAJ** | `doaj.py` | Yes — default registry provider | No (`https://doaj.org/api/v4`; public API v4 with min request interval) | none | `WORKING` (source/tests) · live `NOT VERIFIED` | Public analysis retrieval, legacy search; explicit PDF links only |
| **CORE** | `core.py` | Registered in default provider set; `configured` is false without key so network call is unavailable/unconfigured in this environment | **Yes** — `Authorization: Bearer` (`CORE_API_KEY`); `requires_api_key=True` | `CORE_API_KEY` | `API REQUIRED` (unconfigured here) · code `WORKING` in mocked tests · live `NOT VERIFIED` | Public analysis retrieval/full text when configured; legacy search; OA download links subject to CORE/repository licensing |
| **Unpaywall** | `unpaywall.py` | Called only when configured: `SourceRetrievalService.enrich_with_unpaywall`, `FullTextService` (and public evidence flow) | No API key; requires contact email sent as `email` query param (`https://api.unpaywall.org/v2/{doi}`) | `UNPAYWALL_EMAIL` (required to enable) | `API REQUIRED` (email unset here) · code `WORKING` in mocked tests · live `NOT VERIFIED` | DOI open-access location enrichment and OA full-text resolution in public/legacy evidence pipeline |

Provider call resolution details: `GapExplorerService._resolve_providers` defaults to all registered providers when request omits `providers` and rejects unknown IDs (400); `SourceRetrievalService` and `ResearchSearchService` similarly default to all registered providers. Provider failures become safe `ProviderError`/status entries rather than fabricated results.

### 5.2 Internal/local external dependency
| Service | Code exists | Called | Auth | Env | Status |
|---|---|---|---|---|---|
| Local Ollama runtime | `backend/app/integrations/ai/ollama.py`, `services/ai/service.py` | `AIService().status()` called by `/health/services`; synthesis called only when `use_ai` allowed/requested (public rejects by default) | No API key; local HTTP `http://localhost:11434` | `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `AI_MAX_CONCURRENT_REQUESTS`, `AI_TIMEOUT_SECONDS` | Optional; public AI `WORKING` as disabled-by-default; runtime unreachable/live `NOT VERIFIED` |
| Legacy Firebase Admin | `backend/app/integrations/firebase/client.py` | Lazy init; called by `/health/services` and `get_current_user`/legacy repositories | Service account / ADC (`FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT_PATH`) | same | Optional for public product; legacy auth in production requires config; `NOT VERIFIED` |
| Google Fonts (Arimo) | `frontend/index.html` | Browser requests at runtime | No key | none | `WORKING` in Playwright (network available in test); external privacy/CSP consideration |

---

## 6. API Key and Account Requirements

### Product-level truth
- **No account is required for the public product.** Public `/` and `/research` flows use no Firebase or login; sessions are anonymous job IDs + one-time tokens stored in tab `sessionStorage`.
- **No paid external AI API is used.** Optional AI is local Ollama only; public `PUBLIC_RESEARCH_ALLOW_AI` defaults to `False` (`backend/app/core/config.py`, `backend/.env.example`, `docker-compose.yml`).
- **No API key is required to run the public workflow.** Free providers (OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed, DOAJ) work without keys. CORE and Unpaywall are optional enhancements requiring configuration.
- **Legacy authenticated routes** (`auth`, `projects`, `papers`, `pdf`, `ai`, `notes`, `reports`, `citations`, `activity`, `evidence`, `gap_explorer`, `workspace`, legacy `/research`) require credentials (`get_current_user`) — dev-local tokens only in non-production with Firebase unconfigured; production requires valid Firebase ID tokens. They are mounted even though the public frontend does not use them.
- **Optional OpenAI/Anthropic/etc.:** none referenced anywhere (`NOT IMPLEMENTED` / not needed).
- Environment files: `backend/.env.example` documents all backend settings; `frontend/.env.example` documents `VITE_API_BASE_URL`, `VITE_APP_ENV`, `VITE_SITE_URL`. Local gitignored `backend/.env` and `frontend/.env` exist; key names only were inspected (no secret values recorded here). `frontend/.env` includes legacy `VITE_FIREBASE_*` names not referenced by current `src` code. No root `.env.example`.

---

## 7. AI and Model Audit

| Aspect | Evidence | Status |
|---|---|---|
| External AI APIs | None in `backend/requirements.txt`, `backend/app/integrations/ai`, or frontend | `NOT IMPLEMENTED` (by design) |
| Local model runtime | `OLLAMA_BASE_URL=http://localhost:11434`, `OLLAMA_MODEL=qwen2.5:1.5b` defaults (`config.py`, `.env.example`); `OllamaProvider` (`integrations/ai/ollama.py`) and `AIService` (`services/ai/service.py`) | `WORKING` as code; live runtime `NOT VERIFIED` |
| Public AI default | `PUBLIC_RESEARCH_ALLOW_AI=False` default; `POST /analyses` rejects `use_ai=true` with 400 unless enabled; compose sets false; `PublicResearchRequest.use_ai` fixed false | `WORKING` (verified tests/source); disabled by design |
| Public result sanitization | `GapExplorerService.run_public_analysis` strips `GapAIStatus`, AI interpretations, `request.use_ai`; `PublicResearchAnalysis` schema excludes internal AI state | `WORKING` (source + tests) |
| AI output grounding | `ai_synthesis.py` validates model status first; `mining.validate_ai_suggestions` / `validate_ai_interpretations` require evidence linkage, reject overclaims via `_OVERCLAIM_PATTERNS`; failures preserve deterministic output | `WORKING` (unit tests with fakes); live model behaviour `NOT VERIFIED` |
| Guardrail / prompt injection | Prompt/template in `ai_synthesis.py` + `AIService`; source-backed validation; no tool execution by model | `PARTIALLY WORKING` (code-level validation verified; adversarial live testing `NOT VERIFIED`) |
| Legacy `/ai/*` routes | 7 authenticated routes mounted (`api/v1/ai.py`); use `AIService`/Ollama | Legacy, mounted; live Ollama `NOT VERIFIED` |
| Probe side effect | `GET /health/services` calls `AIService().status()` → live Ollama check even with public AI off | `WORKING`; operational/privacy consideration (§13) |

---

## 8. Database and Persistence Audit

| Store | What is persisted | Evidence | Status |
|---|---|---|---|
| Public job store — memory (`MemoryJobStore`) | In-process job records, TTL, active/retained counters, queue | `backend/app/services/public_research/jobs.py` | `WORKING` (default local; single-process only) |
| Public job store — Redis (`RedisJobStore`) | Namespaced JSON job records, TTL-aligned expiry, atomic Lua capacity counters, queue and worker leases | `jobs.py` (~lines 295–590), `requirements-redis.txt`; tests mock Redis backend | `PARTIALLY WORKING` / source-verified; live Redis `NOT VERIFIED`. Local venv: redis package not installed (Docker image installs `requirements-redis.txt`) |
| Public rate limiter — memory / Redis | Sliding-window counters per resolved client + bucket | `backend/app/core/rate_limit.py` | Memory `WORKING`; Redis `PARTIALLY WORKING` (mock-tested, live `NOT VERIFIED`) |
| Frontend session storage | Current analysis `{analysisId, sessionToken, topic, startedAt}` in tab-scoped `sessionStorage` | `frontend/src/features/research/researchSession.ts`, `ResearchPage.tsx` | `WORKING` (tested; refresh reattachment) |
| Legacy repositories (`UserScopedRepository`) | Projects/papers/notes/reports/etc. to Firestore when configured, else local JSON `backend/tmp/dev_store.json` | `backend/app/repositories/store.py` | Legacy; Firestore `NOT VERIFIED`; local file path only for legacy routes |
| Firestore config | `firestore.rules` (owner-scoped default-deny rules), `firestore.indexes.json`, `firebase.json` | repo root | `DOCUMENTATION ONLY` for public product; unused by public workflow; deployment `NOT VERIFIED` |
| Redis container persistence | `docker-compose.yml` redis service: no volume defined, allkeys-lru; job TTL is intentional (public results temporary) | `docker-compose.yml` | `WORKING` as ephemeral cache design; durability not intended for public jobs; `NOT VERIFIED` live |
| Public data retention | Jobs expire by `PUBLIC_RESEARCH_JOB_TTL_SECONDS=1800`; purge on create/providers; no Firestore writes in public flow | `public_research.py`, `jobs.py`, `GapExplorerService.run_public_analysis` | `WORKING` (tests) |

No SQL database is used. Persistence is intentionally ephemeral for public analyses; accounts/workspaces exist only in legacy authenticated code.

---

## 9. Security Audit

### 9.1 Verified controls (positive)
- **Anonymous public API isolation**: public endpoints require no bearer auth; legacy routes require `get_current_user` (Firebase ID token; dev tokens rejected in production or when Firebase configured — `backend/app/core/security.py`). Public frontend bundles only public endpoints.
- **Session token design**: server generates high-entropy token; only SHA-256 hash stored; `hmac.compare_digest`-style constant-time verification (`jobs.py`); identical 404 for missing/wrong token/unknown ID (`_require_session`); tokens never in logs/results.
- **Request validation**: Pydantic models with `extra="forbid"`, bounded fields/lists/range (`schemas/public_research.py`); providers validated against registry; `use_ai` blocked unless explicitly enabled; output schema validated in runner.
- **Rate limiting & capacity**: sliding-window per endpoint per client IP; fail-closed 503; `429` with `Retry-After`; active/retained job limits; body size middleware 413; TTL expiry. IP extraction ignores spoofable headers unless trusted proxy list matches.
- **Error hygiene**: safe messages + request IDs; catch-all hides exception details; CORS restricted to configured origins; security headers set on all API responses (CSP `default-src 'none'; frame-ancestors 'none'`, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, HSTS in production); public responses `Cache-Control: no-store`.
- **Full-text fetch safety**: source-only URLs (explicit metadata links/Unpaywall), `is_safe_public_url` blocks private/loopback/link-local IPs, bounded redirects/size/timeouts, no landing-page scraping, capped text lengths (`fulltext.py`).
- **AI off by default** and sanitized from public output; AI synthesis validated against evidence; no user-supplied code execution.
- **Secrets**: no secret values committed; `.env` files gitignored; `.env.example` uses empty placeholders; this report captures only key names.
- **Frontend**: React escaping; no `dangerouslySetInnerHTML` observed in src; external links/anchors controlled; external Google Fonts is the only third-party browser request observed; mobile dialog focus management.

### 9.2 Gaps and risks (with severity)
| # | Finding | Evidence | Severity | Status/Recommendation |
|---|---|---|---|---|
| S1 | **Legacy authenticated API surface still mounted** (57 non-public application routes incl. PDF upload up to 20 MB, AI endpoints, Firestore-backed CRUD, gap explorer, workspace export/reset) | `backend/app/api/router.py`, per-router `Depends(get_current_user)`; `main.py` includes full `api_router` | Medium–High (attack surface/dependency burden; auth enforcement itself looks sound) | Decide: configure Firebase + keep for planned features, or disable routers via env flag in public deployments. Document clearly. |
| S2 | **Kill switch incomplete**: status/export ignore `PUBLIC_RESEARCH_ENABLED` | `public_research.py`: `if not settings.PUBLIC_RESEARCH_ENABLED` at lines 171, 192 only (providers/start); absent in status/export handlers | Medium (session holder can still finish/export after disable) | Add the same guard to status/export (return 503/404 consistent policy). |
| S3 | **Compose trusts any proxy + localhost CORS**: `TRUST_PROXY_HEADERS=true`, `TRUSTED_PROXY_IPS=["*"]`; `CORS_ORIGINS=["http://localhost:8080"]`; default Redis URL | `docker-compose.yml` lines ~28, 40 | High if deployed unchanged (rate-limit bypass via forged XFF; public origin CORS mismatch) | Set exact proxy IPs/CIDR, real frontend origins; do not use `*` behind direct internet exposure. |
| S4 | **Frontend static responses lack CSP/HSTS/Permissions-Policy**; only 3 headers in nginx | `frontend/nginx.conf` | Medium | Add headers at nginx/TLS terminator; align CSP with Vite bundle and decide Google Fonts (self-host or allow `fonts.googleapis.com`/`fonts.gstatic.com`). |
| S5 | **External Google Fonts request** in `index.html` | `index.html` preconnect + stylesheet `family=Arimo` | Low–Medium (GDPR/privacy/CSP/availability) | Self-host Arimo or document/allowlist in privacy policy/CSP. |
| S6 | **`/health/services` reveals dependency states and performs live Ollama/Firebase probes unauthenticated** | `backend/app/api/v1/health.py` | Low–Medium (info disclosure/DoS amplification via health endpoint) | Keep coarse; avoid live AI/Firebase probes in public health; monitor rate/protect at edge. |
| S7 | Health provider `available` flags are partly static (no live probes) | `health.py`, `GapExplorerService.provider_health(probe=False)` | Low (misleading ops signal) | Label states as "configured" not "healthy", or add internal authenticated probe with caching. |
| S8 | Worker per-poll store/limiter reconfiguration leaks Redis clients | `public_research_worker.py:run_worker_once` → `configure_public_state`; `jobs.py:create_job_store`, `rate_limit.py:configure_rate_limiter` (new instance each call; no close of previous) | Medium (resource exhaustion in sustained worker) | Configure once in `run_forever`/startup or reuse singleton; close old clients on swap. |
| S9 | Public `/providers` status and health expose provider configuration existence (CORE/Unpaywall configured booleans) | `provider_health(probe=False)` | Low (intentional transparency; no keys exposed) | Acceptable; confirm product decision. |
| S10 | No root `.env.example`; README references missing `docs/TESTING_STRATEGY.md` (not in docs listing) | repo root; `docs/` listing | Low (ops/doc drift) | Add root env/deploy example; fix doc links; archive stale docs. |
| S11 | Legacy local dev tokens allowed when non-production and Firebase unconfigured | `core/security.py` | Medium if `APP_ENV` mis-set | Ensure production `APP_ENV=production` (compose does) and never expose dev mode; add startup assertion for public deployments. |
| S12 | CORS `allow_credentials=True` with explicit origins is okay, but origin list is env-dependent | `main.py`, `config.py` | Low | Keep explicit list; verify production origins. |
| S13 | Frontend session token in `sessionStorage` (tab-scoped) | `researchSession.ts` | Low (XSS-dependent; no cookies used) | Acceptable; CSP helps; document. |
| S14 | Unverified HSTS at TLS terminator/proxy | nginx/Compose | Medium deployment gap | Configure TLS + HSTS at edge; verify redirects. |

No SQL injection path, no eval/exec, no shell execution from user input observed in the public backend flow.

---

## 10. Testing Results

Commands run from repo (existing dependencies only; exit codes verified):

| Check | Command | Result | Notes |
|---|---|---|---|
| Backend tests | `backend/.venv/Scripts/python.exe -m pytest -q -rs` (cwd `backend`) | **110 passed, 2 skipped, 6 warnings in 30.23s**, exit 0 | 19 test files, 112 collected. Skips: `backend/tests/test_live_providers_opt_in.py:83` and `:134` require `RUN_LIVE_PROVIDER_TESTS=1`. Warnings: pytest-asyncio loop scope unset, Starlette TestClient deprecation, SWIG. |
| Frontend unit tests | `npm test` (`vitest run`, cwd `frontend`) | **6 files, 28 tests passed** (~30 s), exit 0 | Files: `apiErrors.test.ts`, `LandingPage.test.tsx`, `PolicyPages.test.tsx`, `ProgressStages.test.tsx`, `researchForm.test.ts`, `ResearchPage.test.tsx`. |
| Frontend lint | `npm run lint` (`eslint .`) | Clean, exit 0 | — |
| Frontend production build | `npm run build` (`tsc -b && vite build && node scripts/generate-sitemap.mjs`) | Success, exit 0 | 1,690 modules; `dist/index.html` 2.36 kB, CSS 52.91 kB, JS 405.32 kB; `Sitemap skipped: set VITE_SITE_URL …` (expected without origin). `tsconfig.app.tsbuildinfo` touched then restored. |
| Playwright E2E | `npx playwright test` (cwd `frontend`) | **7 passed, 1 skipped** in 33.4 s, exit 0 | Skipped `e2e/live.spec.ts:25` because `E2E_LIVE !== '1'`. Passing specs cover landing nav/FAQ/policies/axe, responsive mobile/desktop overflow, mocked full research journey + validation + staged progress + expired session + axe. |

**NOT VERIFIED (no live run):**
- Live provider HTTP (OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed, DOAJ; CORE/Unpaywall unconfigured).
- Live Redis job store/rate limiter + worker mode/multi-instance/Docker Compose/container builds.
- Live local Ollama and optional public AI path; live Firebase auth/Firestore legacy routes.
- Full-stack Playwright with real backend (`E2E_LIVE=1`, requires backend :8000 + Vite :5173).
- Real production origin canonical/sitemap/robots output (requires `VITE_SITE_URL`).
- Load/performance/soak tests, sustained rate-limit/worker behaviour, accessibility audit beyond axe automated checks.

---

## 11. Deployment Requirements

### 11.1 Minimum for public, single-process (local/dev)
- Backend: Python 3.12 with `backend/requirements.txt` (FastAPI, uvicorn, Pydantic, httpx, firebase-admin, PyMuPDF, scikit-learn, nltk, numpy, etc.); run `uvicorn app.main:app --port 8000`.
- Frontend: Node 20, `npm ci`, `npm run dev` (Vite :5173) with `VITE_API_BASE_URL=http://localhost:8000/api/v1`.
- Defaults: memory store, memory rate limiter, inline mode, public AI off, providers unkeyed free APIs.
- Outbound HTTPS egress to provider APIs (and OA PDF hosts) required at runtime; inbound only to frontend/API.

### 11.2 Production-shaped (per `docker-compose.yml` / README)
- Redis (`redis:7-alpine`) + `requirements-redis.txt` installed in backend image; `PUBLIC_RESEARCH_JOB_STORE=redis`, `PUBLIC_RESEARCH_RATE_LIMIT_BACKEND=redis`, `PUBLIC_RESEARCH_MODE=worker`; run API with 1 uvicorn worker and ≥1 separate worker (`python -m app.workers.public_research_worker`) sharing `REDIS_URL`.
- Required env to set/replace: `APP_ENV=production` (compose sets), `DEBUG=false`, `CORS_ORIGINS=[real frontend origin(s)]` (compose has localhost:8080), `TRUSTED_PROXY_IPS` exact proxy addresses + `TRUST_PROXY_HEADERS` (compose uses `["*"]` — unsafe), `VITE_API_BASE_URL=/api/v1` build arg, `VITE_SITE_URL=https://<real-origin>` build arg so sitemap/canonical/OG emit, TLS termination in front of nginx with HSTS/security headers, `PUBLIC_RESEARCH_ALLOW_AI=false`.
- Optional: `CORE_API_KEY`, `UNPAYWALL_EMAIL`, `OPENALEX_API_KEY`, `SEMANTIC_SCHOLAR_API_KEY`, `NCBI_API_KEY`/`NCBI_EMAIL`; Ollama runtime only if AI enabled; Firebase Admin env only if keeping legacy authenticated API.
- Health probes: `/api/v1/health/live` (liveness), `/api/v1/health/ready` (store + limiter), `/api/v1/health` (basic).
- Note: `docker-compose.yml` build/pull/run **NOT VERIFIED** in this environment; Docker runtime was unavailable.

---

## 12. Missing Implementations

| Item | Status | Evidence |
|---|---|---|
| Public AI/chatbot/account/dashboard/billing/workspace | `NOT IMPLEMENTED` (intentionally out of product scope) | frontend router + README + policy content |
| Live rate-limit/store fallback beyond memory/Redis | `NOT IMPLEMENTED` | `jobs.py`, `rate_limit.py` only memory/Redis |
| Root `.env.example` / unified deployment env file | `NOT IMPLEMENTED` | root listing; `backend/.env.example`, `frontend/.env.example` exist |
| Sitemap/canonical emission without `VITE_SITE_URL` | `NOT IMPLEMENTED` by design (skips) | `generate-sitemap.mjs` |
| Frontend CSP/HSTS config in nginx | `NOT IMPLEMENTED` | `frontend/nginx.conf` |
| Kill-switch check on status/export | `NOT IMPLEMENTED` | `public_research.py` |
| Graceful worker store reuse / lifecycle fix | `NOT IMPLEMENTED` | `public_research_worker.py`, `jobs.py` |
| Live provider probes for public status/health | `NOT IMPLEMENTED` (static/default `probe=False`) | `GapExplorerService.provider_health`, `health.py` |
| Self-hosted fonts | `NOT IMPLEMENTED` (Google Fonts external) | `frontend/index.html` |
| Up-to-date feature/status docs reflecting 5-route public UI | `DOCUMENTATION ONLY` / stale | `docs/FEATURE_IMPLEMENTATION_STATUS.md` references `/dashboard`, `/gap-explorer`, 44 tests |
| CORE / Unpaywall live enablement | `API REQUIRED` (config not set) | `core.py`, `unpaywall.py`, env |
| Live verification suites in CI for Redis/Compose/providers | `NOT IMPLEMENTED`/opt-in only | skipped opt-in tests; `docker` not run; `E2E_LIVE` gate |

---

## 13. Bugs and Technical Risks

1. **Incomplete kill switch** — `GET /analyses/{id}` and `GET .../export` omit `PUBLIC_RESEARCH_ENABLED` checks (`backend/app/api/v1/public_research.py`). Impact: disabling public research does not stop polling/exports for existing sessions until TTL. Fix: apply same guard to all four public endpoints.
2. **Worker per-poll reconfiguration / Redis client leak** — `run_forever` calls `run_worker_once`, which calls `configure_public_state(settings)` every iteration (`backend/app/workers/public_research_worker.py:34-44, 55-68`), replacing `RedisJobStore` and `RedisRateLimiter` singleton objects (`jobs.py:596-601`, `rate_limit.py:211-222`). Previous instances' lazily created clients are never closed. Impact under Redis mode: connection leakage/FD growth, unnecessary overhead, abandoned clients on reload. Fix: configure once (or only when settings change), close previous instances, reuse one store/limiter; keep test-injection hooks.
3. **Production Compose defaults unsafe/mismatched** — `TRUST_PROXY_HEADERS=true` + `TRUSTED_PROXY_IPS=["*"]` (`docker-compose.yml:40`) lets any direct peer supply `X-Forwarded-For`, undermining per-IP rate limits when API isn't solely behind nginx (and even behind nginx, `*` is over-broad); `CORS_ORIGINS=["http://localhost:8080"]` (`docker-compose.yml:28`) will not match a real domain. Fix env per environment.
4. **Frontend static security headers incomplete** — `frontend/nginx.conf` has no CSP/HSTS/Permissions-Policy on HTML/JS responses; API sets its own. Fix at nginx/edge, including external font policy.
5. **Health/services probes** — unauthenticated `/health/services` triggers `AIService().status()` (Ollama HTTP) and `init_firebase()`; provider `available` booleans partly static. Risk: misleading readiness and minor probe amplification; Ollama unreachable may slow responses. Fix: coarse/cached internal status; separate optional diagnostics.
6. **Stale documentation** — `docs/FEATURE_IMPLEMENTATION_STATUS.md` and older reports describe superseded routes/flows (e.g., `/dashboard`, `/gap-explorer`, 10 FAQ) not present in the current frontend; `README.md` links `docs/TESTING_STRATEGY.md` which is not in the docs listing. Risks operator confusion. Fix: archive historical docs and publish one current source-of-truth status.
7. **SEO/runtime metadata depending on JS** — static `index.html` has relative canonical/`og:url`; real absolute origin only when `VITE_SITE_URL` set and/or JS runs. Build skips sitemap otherwise. Not a crash, but incomplete production SEO if deployer forgets `VITE_SITE_URL`.
8. **External font dependency** — Google Fonts request from `index.html` creates third-party request/CSP/privacy consideration.
9. **Live verification gap** — critical runtime paths (Redis shared state, worker lease, Docker Compose, real providers, Ollama) are only mocked/opt-in and skipped by default; they must be exercised in staging before launch.
10. **Uncommitted local work** — dark hero redesign files and root PNGs are uncommitted; need review/commit decision by owner (not performed here).

---

## 14. Production Readiness Assessment

| Area | Readiness | Rationale |
|---|---|---|
| Public frontend UX/accessibility | **Good (local)** | 5 routes, tests + Playwright + axe pass, responsive checks; static headers/fonts need hardening |
| Public API contract & input validation | **Good** | Strict schemas, body limit, errors, headers, tests; kill-switch gap on status/export |
| Session/privacy model | **Good** | Hashed tokens, no accounts, no persistence, no-store, TTL |
| Rate limiting / abuse controls | **Conditional** | Memory mode single-process only; Redis mode source-present but live unverified; Compose proxy trust must be fixed |
| Retrieval & evidence engine | **Code-complete, live unverified** | 7 free providers + optional CORE/Unpaywall; deterministic + tests; live HTTP untested |
| AI | **Safely disabled by default** | Local Ollama optional, validated against evidence; live path unverified; not required |
| Shared-state worker deployment | **Not ready until fixed/verified** | Worker reconfiguration leak risk; live Redis/worker/compose untested |
| Security hardening (deployment) | **Needs work** | CORS/proxy defaults, nginx headers, TLS/HSTS, legacy API disposition, health probe exposure |
| Ops/observability | **Partial** | Health/readiness endpoints, request IDs, structured errors; no metrics/alerting/rate-limit backend monitoring verified; Redis ephemeral/no volume (acceptable for TTL jobs but document) |
| Documentation | **Mixed** | README mostly accurate; `docs/` status files stale; missing root env/runbook links |
| Overall | **NOT production-ready as-is** | Ready for controlled staging/pilot after fixing §13 items 1–5 and completing live verification (§10 NOT VERIFIED list) |

---

## 15. Prioritized Recommendations

**P0 — Before any public production deployment**
1. Fix `docker-compose.yml` deployment values: exact `TRUSTED_PROXY_IPS` (no `*`), real `CORS_ORIGINS`, real `VITE_SITE_URL` build arg, TLS-terminating proxy with HSTS. Verify `APP_ENV=production`, `DEBUG=false`, `PUBLIC_RESEARCH_ALLOW_AI=false`.
2. Fix worker lifecycle: configure store/limiter once (not per poll) or close previous instances; add Redis-mode integration test/soak.
3. Decide legacy API: either disable/remove non-public routers in production (feature flag or lighter app) or explicitly configure Firebase and add compensating controls; do not leave 57 unauthenticated-from-frontend but mounted routes unowned.
4. Add `PUBLIC_RESEARCH_ENABLED` guard to status/export; add a test asserting all public endpoints honor it.
5. Add CSP/HSTS/Permissions-Policy at nginx/edge and resolve Google Fonts (self-host or CSP-allow + policy note).

**P1 — Before broad launch / staging sign-off**
6. Run live verification in staging: Redis job store + Redis rate limit + worker + Compose + real provider calls + live Playwright (`E2E_LIVE=1`) + `VITE_SITE_URL` build checking `dist/sitemap.xml`, canonical/OG/robots.
7. Validate external provider quotas/rate limits and polite headers; configure `UNPAYWALL_EMAIL` (and optionally `OPENALEX_API_KEY`/`SEMANTIC_SCHOLAR_API_KEY`/`NCBI_API_KEY`, `CORE_API_KEY`) and confirm terms of use; ensure provider failure UX is exercised live.
8. Harden `/health/services`: avoid unauthenticated live Ollama/Firebase probes; clarify "configured" vs "healthy"; protect diagnostics at edge/monitor.
9. Add operational monitoring/alerts (readiness failures, 429/503 rates, Redis availability, worker lease age); document Redis ephemeral retention and incident runbook.

**P2 — Quality and maintainability**
10. Reconcile docs: update `docs/FEATURE_IMPLEMENTATION_STATUS.md`/archive stale reports, fix `TESTING_STRATEGY.md` link, add root `.env.example`/deployment checklist; add CI for tests/lint/build/Playwright and opt-in live jobs.
11. Commit/review the uncommitted dark hero work and PNG assets through normal review; confirm branding/licensing and remove duplicate root PNGs if unintended.
12. Further accessibility/privacy review: manual keyboard/screen-reader check, policy update for any third-party requests (Google Fonts), retention/abuse contact wording.
13. Performance/load testing of rate-limited public endpoints and bounded full-text downloads; tune `RATE_LIMIT_*`, `PUBLIC_RESEARCH_MAX_ACTIVE_JOBS`, `FULLTEXT_*`, provider timeouts.

---

## Appendix — Final Requirement Tables

### Table A — All API keys / credentials that may be required
*(No secret values shown; only names/purposes. None are required for the default account-free public workflow.)*

| Credential / key | Service | Required? | Where configured | Used by | Current local state / status |
|---|---|---|---|---|---|
| `CORE_API_KEY` | CORE API v3 | Required **only** to enable CORE provider (otherwise provider unconfigured) | backend env (`backend/.env.example`) | `backend/app/integrations/academic/core.py` (Bearer auth); default provider set includes CORE but network call gated by `configured` | Unset → `API REQUIRED` / live `NOT VERIFIED` |
| `UNPAYWALL_EMAIL` | Unpaywall API v2 | Required **only** to enable Unpaywall OA enrichment (contact email, not a secret key) | backend env | `unpaywall.py`, `SourceRetrievalService.enrich_with_unpaywall`, `FullTextService` | Unset → `API REQUIRED` / live `NOT VERIFIED` |
| `OPENALEX_API_KEY` | OpenAlex | Optional (adds key param; free access otherwise) | backend env | `openalex.py` | Optional, unset; `WORKING` without key, live `NOT VERIFIED` |
| `SEMANTIC_SCHOLAR_API_KEY` | Semantic Scholar Graph API | Optional (`x-api-key`; free access otherwise) | backend env | `semantic_scholar.py` | Optional, unset; live `NOT VERIFIED` |
| `NCBI_API_KEY` / `NCBI_EMAIL` | PubMed E-utilities | Optional (higher limits/polite identification; email falls back to `UNPAYWALL_EMAIL`) | backend env | `pubmed.py` | Optional, unset; live `NOT VERIFIED` |
| `FIREBASE_PROJECT_ID` + `FIREBASE_SERVICE_ACCOUNT_PATH` (or ADC) | Firebase Admin / Firestore | Not needed for public product; required for legacy authenticated API in production | backend env | `integrations/firebase/client.py`, `core/security.py`, `repositories/store.py`, legacy routers | Unset locally; legacy routes in production would reject tokens; `NOT VERIFIED` |
| `VITE_FIREBASE_*` (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_APP_CHECK_SITE_KEY`) | Legacy Firebase web config | Not used by current frontend (names only in local gitignored `frontend/.env`; not referenced in `frontend/src`) | frontend env | legacy/unused | `DOCUMENTATION ONLY` / unused |
| `OLLAMA_BASE_URL`, `OLLAMA_MODEL` | Local Ollama runtime | No API key; optional local runtime only (public AI off by default) | backend env | `integrations/ai/ollama.py`, `services/ai/service.py` | Runtime unreachable/`NOT VERIFIED`; disabled for public |

### Table B — Services that need no API key
| Service | Role | Auth / requirement | Status |
|---|---|---|---|
| OpenAlex | Academic metadata/full-text links | No key required (optional key for limits) | `NO API REQUIRED` · `WORKING` code; live `NOT VERIFIED` |
| Semantic Scholar | Academic metadata/PDF links | No key required (optional key) | `NO API REQUIRED` · `WORKING` code; live `NOT VERIFIED` |
| Crossref | DOI metadata | No key | `NO API REQUIRED` · `WORKING` code; live `NOT VERIFIED` |
| arXiv | Preprint metadata | No key | `NO API REQUIRED` · `WORKING` code; live `NOT VERIFIED` |
| Europe PMC | Biomedical literature/JATS | No key | `NO API REQUIRED` · `WORKING` code; live `NOT VERIFIED` |
| PubMed (NCBI E-utilities) | Biomedical citation metadata | No key required (optional key/email) | `NO API REQUIRED` · `WORKING` code; live `NOT VERIFIED` |
| DOAJ | Open-access journal metadata | No key | `NO API REQUIRED` · `WORKING` code; live `NOT VERIFIED` |
| Unpaywall | OA location lookup | No API key, but a contact email (`UNPAYWALL_EMAIL`) must be configured | `NO API REQUIRED` (key) / `API REQUIRED` (email config) · live `NOT VERIFIED` |
| Local Ollama | Optional internal AI synthesis | No API key; local runtime only, disabled for public by default | `NO API REQUIRED` · optional, `NOT VERIFIED` live |
| Redis / nginx / static frontend hosting | Runtime infrastructure | No external API key | `NO API REQUIRED` · Docker/live `NOT VERIFIED` |

### Table C — Remaining production requirements
| # | Requirement | Why / evidence | Status |
|---|---|---|---|
| 1 | Set real production env: `CORS_ORIGINS` (replace `http://localhost:8080`), exact `TRUSTED_PROXY_IPS` (replace `["*"]`), `APP_ENV=production`, `DEBUG=false`, `PUBLIC_RESEARCH_ALLOW_AI=false` | `docker-compose.yml`, `config.py` | Required before deploy |
| 2 | Configure `VITE_SITE_URL` + `VITE_API_BASE_URL=/api/v1` at build; verify `dist/sitemap.xml`, absolute canonical/OG, robots Sitemap line | `generate-sitemap.mjs`, `usePageMeta.ts`, `index.html` | Required for SEO; currently skipped |
| 3 | TLS termination + HSTS + add CSP/Permissions-Policy to nginx static responses; resolve external Google Fonts | `frontend/nginx.conf`, `frontend/index.html` | Required hardening |
| 4 | Enable/verify Redis job store + Redis rate limiter + worker mode (`requirements-redis.txt`, `PUBLIC_RESEARCH_MODE=worker`) and fix worker per-poll reconfiguration leak | `docker-compose.yml`, `public_research_worker.py`, `jobs.py` | Required for multi-instance/production queue |
| 5 | Decide legacy API disposition: disable non-public routers in production or configure Firebase Admin + monitor | `backend/app/api/router.py` (57 legacy routes) | Required security/ownership decision |
| 6 | Add `PUBLIC_RESEARCH_ENABLED` checks to status/export | `public_research.py` | Required consistency fix |
| 7 | Harden `/health/services` (remove/authenticate live AI/Firebase probes; distinguish configured vs healthy) | `backend/app/api/v1/health.py` | Recommended/required ops hardening |
| 8 | Configure optional credentials if features desired: `UNPAYWALL_EMAIL`, `CORE_API_KEY`, `OPENALEX_API_KEY`, `SEMANTIC_SCHOLAR_API_KEY`, `NCBI_API_KEY`/`NCBI_EMAIL`; confirm provider terms/quota | integrations + `.env.example` | Optional; `API REQUIRED` for CORE/Unpaywall |
| 9 | Live staging verification: real provider calls, Redis/worker soak, Docker Compose build/run, `E2E_LIVE=1` Playwright, load/rate-limit checks, Ollama check only if AI enabled | §10 NOT VERIFIED list | Required before launch |
| 10 | Monitoring/alerting + runbook for readiness, 429/503, Redis, worker leases; document ephemeral Redis retention | `health.py`, compose | Recommended/required ops |
| 11 | Documentation cleanup: archive stale `docs/` status reports, fix README missing `docs/TESTING_STRATEGY.md`, add root env/deployment example | `README.md`, `docs/`, root listing | Recommended |
| 12 | Review/commit uncommitted hero redesign + root PNG copies per team process | `git status` | Owner action |

---

*End of audit. This report is the sole file created; no source, dependency, credential, account, commit or push was modified or performed.*
