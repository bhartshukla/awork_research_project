# AWORK.RE — Test and Verification Report

**Audit date:** 2026-12-23  
**Repository:** `main` @ `1ebd82d66e2f660340e9d37e74bf888fa3e9b47e` (matches `origin/main`)  
**Labels:** Verified / Code-inspected only / Not tested / Blocked  
**E2E statuses:** PASS / FAIL / PARTIAL / NOT TESTED / BLOCKED

## 1. Commands Run

All commands were executed unchanged against the current checkout. No source files were modified. `npm run build` touched tracked `frontend/tsconfig.app.tsbuildinfo`, which was restored with `git checkout -- frontend/tsconfig.app.tsbuildinfo`; final `git status` shows only the pre-existing untracked `favicon.png`, `logo.png` plus the 8 new audit reports under `docs/`.

### 1.1 Backend tests

Command (repo root):

```powershell
backend\.venv\Scripts\python.exe -m pytest backend\tests -q
```

Result: **`92 passed, 2 skipped, 6 warnings in 14.64s`**, exit code **0**.

Warnings (environmental/preexisting, not test failures):
- `pytest_asyncio` config option `asyncio_default_fixture_loop_scope` unset deprecation warning.
- Starlette TestClient `anyio.abc.BlockingPortal` alias deprecation.
- Swig built-in type deprecation warnings (`SwigPyPacked`, `SwigPyObject`, `swigvarlink`) from environment packages.

Skipped tests: 2 opt-in live provider tests in `backend/tests/test_live_providers_opt_in.py` (real external provider health/analysis tests; skipped by default). Live provider validation was instead performed manually in section 3.

Coverage inspected from test files (not an exhaustive line-coverage report):
- `test_public_research.py` (15 tests): public provider health without auth, full public lifecycle/evidence, session protection, Markdown/JSON exports, validation, partial provider failure, all-provider failure no fabrication, rate limit 429 with Retry-After, AI disabled flag, expiry purge, CORS preflight `X-Research-Session`, unhandled error safe JSON.
- `test_gap_explorer.py` (14): JATS/PDF parsing, bounds, SSRF/HTML rejection, mining provenance, dedupe/enrichment/gaps, insufficient evidence, partial/all-failure states, AI unavailable/invalid/valid/validation, interpretations, legacy API lifecycle/ownership/export.
- `test_gap_classification.py`, `test_gap_contradictions.py`, `test_gap_coverage.py`, `test_gap_fulltext_pages.py`, `test_evidence_pipeline.py`.
- `test_academic_resilience.py`, `test_doaj_provider.py`, `test_academic_and_citations.py`.
- `test_health_and_auth.py`, `test_hardening.py`, `test_projects_and_isolation.py`, `test_pdf_and_ai.py`, `test_source_retrieval.py`, `test_guest_mode.py`.
- Total: 92 passed, 2 skipped. No failures/errors.

### 1.2 Frontend tests

Command (`frontend`):

```powershell
npm test -- --run
```

Result: **5 files passed, 22 tests passed** (26.22 s), exit code **0**.

| File | Tests | Focus |
|---|---:|---|
| `src/test/LandingPage.test.tsx` | 3 | Public nav with no login/account/dashboard destinations; hero topic validation/navigation to `/research?topic=...&autostart=1`; FAQ/evidence copy. |
| `src/test/ResearchPage.test.tsx` | 11 | Auto-start full report; reload reattach via sessionStorage; Markdown/JSON export with header and print; export error; partial/failed/expired/error states; gap expansion; progress from backend; provider status failure tolerated. |
| `src/test/researchForm.test.ts` | 3 | Form validation and request building (no account/workspace fields). |
| `src/test/apiErrors.test.ts` | 3 | API error extraction, network/rate-limit messages, 404 session detection. |
| `src/test/ProgressStages.test.tsx` | 2 | Only real stage labels, no fabricated percentages; starting state. |

### 1.3 ESLint

Command (`frontend`): `npm run lint`  
Result: **clean, exit code 0**, no errors/warnings.

### 1.4 Production build

Command (`frontend`): `npm run build` (`tsc -b && vite build`)  
Result: **passed, exit code 0** (7.68 s).

- 1681 modules transformed.
- `dist/index.html` 2.20 kB (gzip 0.77 kB).
- CSS `index-CX5Tl8zt.css` 36.83 kB (gzip 7.78 kB).
- JS `index-DEDVif-S.js` 353.26 kB (gzip 110.32 kB).
- No build errors.

Side effect: `frontend/tsconfig.app.tsbuildinfo` modified; restored to committed version after verification.

## 2. Environment / External Dependency Checks

| Check | Status | Detail |
|---|---|---|
| Ollama endpoint `http://localhost:11434/api/tags` | **FAIL / BLOCKED** | Could not connect to remote server (no Ollama process). |
| Direct OpenAlex HTTP probe (`api.openalex.org`) | **PARTIAL/FAIL** | PowerShell request returned HTTP 429 Too Many Requests. |
| Live providers through public API | **PARTIAL** | 4 available, 2 rate-limited, 1 unreachable, 2 optional not configured (see section 3). |
| Backend `.env` | Verified config | `APP_ENV=development`; optional provider keys and Unpaywall email empty; Ollama default URL/model. |
| Browser tooling availability | **BLOCKED / NOT TESTED** | No Playwright/Cypress in repo; no real browser E2E run performed in this audit. |

## 3. Live End-to-End Verification (Real Providers)

Method: isolated in-process FastAPI `TestClient` script outside the repository, against the real public API and real external HTTP providers. Public jobs are in-memory and do not persist data; no dev store/workspace was written. Scripts were temporary files under the OS temp directory.

Topic: **`Artificial Intelligence in Early Mental Health Detection`**

### 3.1 Main journey run (`max_papers=12`, `include_full_text=true`, `use_ai=false`)

| Journey Step | Status | Evidence |
|---|---|---|
| Start analysis / validate input | **PASS** | HTTP 202; returned `analysis_id`, random `session_token`, `status=running`, `poll_interval_ms=1000`. |
| Job polling & real stage progress | **PASS** | 12 polls (~34.8 s); final job `completed`; 8 real stages reported; no fake percentages. |
| Session isolation | **PASS** | No token, wrong token, unknown analysis ID each returned HTTP 404 with identical body; export without session 404. |
| Real literature discovery | **PARTIAL** | 12 unique real papers (2016–2026); Crossref, arXiv, Europe PMC, DOAJ available (12 each reported); OpenAlex 429, Semantic Scholar 429, PubMed unreachable; CORE/Unpaywall not configured. Analysis `status=partial`, `gap_status=supported`. |
| Full-text retrieval | **PARTIAL** | 1/12 full text retrieved (`crossref:10.2147/jmdh.s559626`); 11 `not_available`; 3 abstracts, 8 metadata-only. |
| Author-reported limitations | **PARTIAL** | 6 excerpts extracted (5 full-text, 1 abstract? coverage says 11 full-text/1 abstract across total; limitations include relevant statements). Relevant evidence found, but some meta/fragment text observed. |
| Future directions | **PARTIAL** | 6 excerpts extracted; relevant abstract excerpt found (`"Future research should focus on longitudinal outcome studies..."`), but also heading artifact `"Future Research Directions"` and a broken fragment `"tions for stakeholders..."`. |
| Themes / landscape | **PASS** | 8 themes returned; coverage + coverage_analysis keys populated (topics/methods/datasets/populations/trends/underrepresented areas). Theme labels not captured in saved script sample — UI tests cover label rendering. |
| Potential research gaps | **PARTIAL** | 8 candidate gaps with labels/evidence/coverage; sampled classes `explicit`; 1 multi-paper + multiple single-paper findings; generic/overlapping titles; all corpus-scoped. Flagship concept works; synthesis quality limited. |
| Evidence-linked research questions | **PASS** | 6 questions, deterministic, each with 2–3 linked evidence excerpts; no unsupported questions. |
| Evidence inspection (API payload) | **PASS** | 12 evidence excerpts with paper id, section, access level, extraction method, provider, links; gap records carry supporting papers/evidence/coverage. UI expansion verified by RTL tests, real browser not tested. |
| Export Markdown | **PASS** | HTTP 200; `text/markdown; charset=utf-8`; attachment `awork-research-report-b38b23ab.md`; 55,470 chars; 10 numbered top-level sections; contains topic and evidence. |
| Export JSON | **PASS** | HTTP 200; `application/json; charset=utf-8`; 18 top-level keys; 12 references; notice/disclaimer; evidence preserved. |
| PDF export | **PARTIAL / NOT TESTED** | Server `format=pdf` returns HTTP 422 (unsupported by design); UI uses browser print, verified only in jsdom test (window.print), **not browser-tested**. |
| Temporary session expiry/404 UX | **PASS** | Backend 404 verified live; frontend 404 clearing/notice verified by RTL test (real 1800 s wait not performed). |
| No persistence of public analyses | **PASS (code + live design)** | `run_public_analysis` does not write repository stores; jobs held in `_jobs` dict; no data files created by audit scripts; public jobs in-memory. |

### 3.2 Provider detail (main run)

| Provider | State | Message | Result count |
|---|---|---|---|
| openalex | `rate_limited` | Provider rate limit reached (HTTP 429). | — |
| semantic_scholar | `rate_limited` | Provider rate limit reached (HTTP 429). | — |
| crossref | `available` | 12 result(s) returned | 12 |
| arxiv | `available` | 12 result(s) returned | 12 |
| europe_pmc | `available` | 12 result(s) returned | 12 |
| pubmed | `temporarily_unavailable` | Provider could not be reached. | — |
| core | `not_configured` | Optional API key not configured (CORE_API_KEY). | — |
| doaj | `available` | 12 result(s) returned | 12 |
| unpaywall | `not_configured` | Optional contact email not configured (UNPAYWALL_EMAIL). | — |

### 3.3 Second run (AI path & no-fulltext path)

Request: same topic, `max_papers=3`, `include_full_text=false`, `use_ai=true`.

- HTTP 202 → final job `completed`; analysis `status=partial`; 3 papers; stage “Full-text retrieval disabled; extracting evidence from abstracts and metadata”; 0 limitations, 1 future-work excerpt, 1 gap, 1 question.
- AI object: `requested=true`, `checked=true`, `available=false`, `used=false`, `model="qwen2.5:1.5b"`, `status="unavailable"`, `details/error="Ollama is not reachable at http://localhost:11434"`, all counts 0, `rejected_claims=[]`.
- Stage `"Optional local AI synthesis status: unavailable"`; deterministic report still produced.
- Invalid topic `"ab"` → HTTP 422 with Pydantic detail (`String should have at least 3 characters`).
- Export `format=pdf` → HTTP 422 (`String should match pattern '^(markdown|json)$'`).

### 3.4 Provider status endpoint check

- `GET /api/v1/research-intelligence/providers` before analysis: HTTP 200; configured providers `state=not_checked`; CORE/Unpaywall `not_configured`; `probed=false` (code-inspected; public endpoint hardcodes probe=False). Confirms UI “Not checked yet” initial state and that “Refresh status” does not live-probe.

### 3.5 Qualitative output observations

Observed in live main run:
- Strong relevance of retrieved titles to topic.
- Very thin evidence base: excerpts from 2 of 12 papers; 8 metadata-only papers.
- Gap titles generic/duplicative (e.g., `"Author-stated limitation in \"Reimagining Mental Health with Artificial Intelligence: Early Detec...\""` and multiple near-identical `"Author-stated future-work need in ..."`).
- Excerpt artifacts: heading `"Future Research Directions"` and fragment `"tions for stakeholders, and suggests directions for future research."`.
- Multi-paper gap title `"Recurring limitation or future-work need across 2 retrieved papers: health, mental, focus"` is keyword-list-like rather than a synthesized gap statement.
- Reference/title truncation in UI/card titles is display ellipsis (`...` after ~80 chars) from generation; full titles remain in paper records/export (code-inspected; not necessarily defect).

## 4. What Was Not Tested / Blocked

| Area | Status | Reason |
|---|---|---|
| Real browser E2E of `/` → `/research` → report → export download → print | **NOT TESTED / BLOCKED** | No Playwright/Cypress/browser automation in repo/environment; only jsdom/RTL tests and API live calls. |
| Responsive/mobile visual layout & print CSS output | **NOT TESTED** | No browser rendering available in audit; CSS/code inspected. |
| Accessibility audit with axe/screen reader | **NOT TESTED** | Semantic markup code-inspected; no automated or manual a11y run. |
| Live AI-generated suggestions/interpretations quality | **BLOCKED** | Ollama unreachable; only mocked unit tests cover validation/rejection. |
| Live CORE / Unpaywall enrichment | **NOT TESTED / BLOCKED** | Optional credentials unset in environment. |
| Other topics beyond the audit topic | **NOT TESTED live** | Only `"Artificial Intelligence in Early Mental Health Detection"` run live (12-paper and 3-paper runs); unit tests cover mocked diversity. |
| Uvicorn server + Vite dev server through real network/CORS | **NOT TESTED** | API verified via TestClient; CORS preflight covered by backend test; no browser. |
| Load/concurrency/rate-limit stress | **NOT TESTED** | Rate limit unit tests pass; no stress test in audit. |
| Dependency vulnerability scan | **NOT TESTED this audit** | Prior `TEST_REPORT.md` notes 5 npm audit vulnerabilities in remaining deps; not re-run. |
| Exact TTL expiry after 30 min | **NOT TESTED live** | Expiry purge exercised by unit test with time manipulation; live run lasted ~35 s. |
| Legacy authenticated API full regression beyond automated suite | **NOT TESTED live** | Covered by mocked/isolated pytest; not part of public UI. |

## 5. Test Suite Quality Assessment

Strengths:
- Good breadth for a small MVP: public endpoint security/session/rate limits/validation/partial/failure/export; provider resilience/retry/caching; SSRF/full-text bounds; mining/gap classification/contradictions; AI validation rejection of overclaims; frontend full-flow mocked tests including export/reload/error states.
- Tests are fast (~15 s backend, ~26 s frontend) and deterministic; frontend async timeout stabilized.

Weaknesses / gaps:
- All frontend tests use mocked API; no integration between real frontend code and live backend.
- Live provider tests skipped by default; no scheduled smoke test results in repo.
- No real PDF/JATS fixture corpus regression for extraction artifacts observed live; tests verify mechanics but not real-world output cleanliness.
- No browser/responsive/a11y tests; no visual regression.
- Rate limiter tests don't cover proxy header/client-key scenario.
- No test for real-world gap quality/deduplication or theme label content beyond shapes.
- AI tests rely on mocked provider; no live model evaluation.
- Some environment warnings (pytest-asyncio config, Swig deprecations) remain.

## 6. Final Verification Summary

- Required backend/frontend test, lint, and build commands all passed with exit code 0 in this audit.
- Real public API journey completed with **PARTIAL** provider results and **verified** evidence/export outputs; core journey functional.
- No source code modifications, commits, or pushes. Git status final expected: untracked `favicon.png`, `logo.png` (pre-existing) and 8 new audit markdown files under `docs/`.
