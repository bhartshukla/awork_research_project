# Testing Strategy — AWORK.RE

## 1. Test Pyramid & Commands

Run from repository root unless noted.

### Backend unit/integration (pytest)

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -q --disable-warnings
```

Covers:
- Gap Explorer pipeline/evidence quality: noise filtering, verbatim/original-excerpt provenance, theme explanation/share/recurring, specific deduped gap titles, gap class/type/strength/confidence-not-proof, deterministic question links/direction, contradictory evidence, AI validation/rejection, insufficient-evidence behavior, partial/all-provider failure handling, public stage labels and public result sanitization.
- Public API integration: no-auth start/poll/export, Markdown/JSON exports and exact 10 sections, session token protection and uniform 404s, input validation, provider failure/empty results, rate-limit 429 + Retry-After, expiry/purge, export hides internal AI details, CORS preflight allows session header, safe 500 JSON, request IDs.
- Shared state/security: memory job-store limits/expiry/token hashing, worker mode queue/claim/stage persistence, proxy IP trust and spoof resistance, readiness degradation without internals leak, security headers, body-size 413, public health endpoints, concurrent create active-cap enforcement, limiter outage fail-closed 503, mocked Redis job store (create outcomes, get/hash, enqueue/claim lease exclusion, expiry deletion, health failure) and mocked Redis rate limiter (Lua result handling/health), backend selection/reset.
- Legacy test suite remains passing for compatibility routes.

Current baseline (run after latest changes): **110 passed, 2 skipped, 6 warnings** (skips are legacy tests requiring optional/external setup as documented in suite; warnings include pytest-asyncio loop-scope deprecation). No failures.

### Frontend unit/component (Vitest + Testing Library)

```powershell
cd frontend
npm test
npm run lint
npm run build
```

Covers: landing navigation/no account destinations, hero validation/navigation, report section headings exact names, no internal AI/model/provider-control copy, stage labels without percentages, session reattach/expiry/clear, form validation/submission payload omitting `use_ai`, export error/success, provider-failure report notice, form state request mapping.

Current baseline: **5 test files, 22 tests passed**; ESLint clean; production build (`tsc -b && vite build`) succeeds.

### Real-browser E2E (Playwright + Chromium + axe)

```powershell
cd frontend
npm run test:e2e          # builds, previews on :4173, runs mocked API journey/a11y/mobile
# Optional live full-stack:
#   backend: .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
#   frontend: npm run dev -- --host localhost --port 5173
$env:E2E_LIVE="1"; npm run test:e2e:live
```

Playwright projects:
- `chromium-desktop` (1440×900): mocked-API journey (`e2e/journey.spec.ts`) and gated live journey (`e2e/live.spec.ts`).
- `chromium-mobile` (Pixel 7): responsive overflow check (`e2e/responsive.spec.ts`).

Verified runs:
- Mocked suite: **4 passed** (journey 3 + mobile 1): homepage→report full journey with exact headings, partial provider warning, gap evidence expand, references, Markdown download; validation + expired session; axe WCAG A/AA zero violations on homepage and report; mobile no horizontal overflow.
- Live suite: **1 passed** in Chromium against real FastAPI backend + Vite dev server (real retrieval, real report render, no internal strings). Passed in ~49s with network available; results depend on external source availability/rate limits.

## 2. Security Test Coverage

Automated:
- Uniform 404 for unknown id/missing token/wrong token; token hash-only persistence; constant-time verification.
- Body >64KB → 413 safe JSON; invalid `X-Request-ID` replaced; headers present; 500 safe JSON; no `redis`/secret leak in readiness/limiter outage.
- Proxy spoof resistance; rate limits and Retry-After; CORS header allowance.
- Public response/export strips `use_ai`, model name, AI interpretations/status keys.
- Mocked Redis paths ensure limits/leases/expiry logic without external service.

Recommended target-environment tests (not possible locally without infra):
- TLS/HSTS behind real reverse proxy; WAF/edge limits.
- Full-text URL SSRF probes against blocked metadata/private targets in a controlled network.
- Redis auth/TLS/network isolation tests.
- Dependency/container scanning (`pip-audit`, `npm audit`, Trivy/Grype).
- Prompt-injection red-team if optional AI is enabled internally.

## 3. Scalability/Concurrency Coverage

Automated:
- 10 concurrent creates on `MemoryJobStore` with cap 3 → exactly 3 accepted, 7 active-limit.
- Worker mode queue/claim/lease exclusion/stage persistence (memory store).
- Mocked Redis create limits/claim lease exclusion/expired payload deletion/health failure.
- Readiness 503 on degraded store/limiter.

Requires real infrastructure (unverified locally):
- Redis integration tests against live Redis 7 (same tests pointed at real client, multi-API-instance polling/export).
- Multi-instance API behind nginx/HAProxy/ALB with readiness draining and no sticky sessions.
- Multiple worker processes competing on live Redis queue, crash/lease expiry recovery.
- Sustained load/latency test (e.g., k6/Locust) for analyze/status mixes; measure provider quota behavior and Redis memory under retention cap.
- Docker Compose smoke test (`docker compose up --build`), healthchecks, frontend proxy path.

## 4. Unverified / Missing Tooling & Honest Boundaries

- **Docker/Redis/LB:** unavailable in this workspace; compose/Redis code paths are implemented and mock-tested only. Must run the real-infra checklist before claiming production readiness.
- **Visual regression:** no screenshot baseline suite; Playwright captures screenshots/traces on failure only.
- **Cross-browser:** Chromium only; Firefox/WebKit not run.
- **Print/PDF:** print CSS exists; automated PDF snapshot/visual verification not run.
- **External provider reliability:** live tests can be affected by OpenAlex/Semantic Scholar 429s, PubMed/Europe PMC availability; live E2E passed in the recorded run but is network-dependent.
- **Optional AI quality:** Ollama unreachable locally; AI paths tested with deterministic fakes (no live model quality verification).
- **CORE/Unpaywall enrichment:** requires `CORE_API_KEY`/`UNPAYWALL_EMAIL`; unset locally.
- **Load/performance/soak:** not run.
- **Accessibility:** automated axe on Chromium desktop + keyboard-operable controls tested; screen-reader manual audit not run.

## 5. CI Recommendation

```yaml
# conceptual pipeline
backend-tests: pytest -q (backend/)
backend-lint: ruff/flake8 optional
frontend: npm ci && npm test && npm run lint && npm run build
e2e-mocked: npx playwright install --with-deps chromium && npm run test:e2e
e2e-live: (nightly/allowed network) start uvicorn + vite dev, E2E_LIVE=1 npm run test:e2e:live
integration-infra: docker compose up -d; run Redis/LB tests; docker compose down -v
```
