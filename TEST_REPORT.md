# AWORK.RE — Test Report

**Last updated:** 2026-12-23 (Public Research Intelligence transformation)

**Scope of latest run:** account-free public research platform — frontend cleanup/rebuild and backend public `/api/v1/research-intelligence/*` API. All runs below are automated mocked/isolated tests; no live external provider validation was performed in this run.

## Public Research Intelligence transformation run (2026-12-23)

### Automated tests
- **Backend pytest:** `backend\.venv\Scripts\python.exe -m pytest backend\tests -q` → **92 passed, 2 skipped** (opt-in live provider tests skipped; pre-existing pytest-asyncio/Swig deprecation warnings; PowerShell may show exit code 1 because of stderr warnings while the summary shows 0 failures).
  - `tests/test_public_research.py`: unauthenticated access, public job queue/poll lifecycle, session-token isolation (wrong/missing token → 404), expiry purge, active-job and retention limits, per-client rate limiting with `Retry-After`, `PUBLIC_RESEARCH_ENABLED=false` → 503, `PUBLIC_RESEARCH_ALLOW_AI=false` → 400, input validation (extra account/project fields rejected, topic/years/provider checks), partial provider failure reporting, export Markdown/JSON contents and non-ready export 400, safe generic 500 without stack traces, CORS preflight allowing `X-Research-Session`.
- **Frontend Vitest:** `npm test` → **22 passed** across 5 files:
  - `LandingPage.test.tsx` (3): public nav with no login/account/dashboard destinations, hero topic validation and navigation to `/research?topic=...&autostart=1`, FAQ expansion/evidence scope copy.
  - `ResearchPage.test.tsx` (11): auto-start from homepage topic and full 10-section report, partial provider failure status, gap label + expandable evidence, references from retrieved metadata, real backend stage polling without fake percentages, reload reattach to sessionStorage job without restarting, 404 expiry notice/session clear, manual validation/submit, start error + retry, failed job stages + retry, Markdown/JSON export with `X-Research-Session` and print PDF, export error alert, insufficient-evidence empty states, provider status load failure tolerated.
  - `researchForm.test.ts` (3): form validation and request building without account/workspace fields.
  - `apiErrors.test.ts` (3): safe API error extraction, network/rate-limit messages, 404 session detection.
  - `ProgressStages.test.tsx` (2): real stage labels, no fabricated progress bar/percentages, starting state.
- **ESLint:** `npm run lint` → 0 errors, 0 warnings.
- **TypeScript/build:** `npm run build` (`tsc -b && vite build`) → passed (1681 modules, `dist/assets/index-*.js` 353.26 kB / gzip 110.32 kB). `frontend/package.json` / `package-lock.json` removed unused `firebase`, `recharts`, `react-markdown`, `remark-gfm`, `pdfjs-dist` and `date-fns`; `npm audit` still reports 5 vulnerabilities in remaining dev/build dependencies (not addressed in this change).

### Deliberately removed
- Frontend: auth/login/profile/account menu, guest identity/workspace/Firestore mirror, dashboard/sidebar, old pages (Projects, Discover, Library, PDF Reader, Paper Analysis, Compare, AI Assistant, Citations, Notes, Reports, Settings), old landing demo images, and old tests for those features.
- Backend old authenticated endpoints were kept intact (not exercised by the public UI); public jobs never write to Firestore or the JSON store.

### Not executed in this run
- No Playwright/Cypress/browser E2E or real-device responsive check; UI behavior is verified in jsdom/RTL plus build/lint only.
- No live provider or Ollama validation for the public API in this run (opt-in live harness remains skipped by default).

---

## Historical Phase 6A Research Gap Explorer run (2026-12-19, superseded)

**Scope:** Frontend (Vitest + TypeScript + Vite build + ESLint), Backend (pytest), controlled live provider/full-text probe, and Ollama-availability check. Earlier browser QA and hardening passes are kept below as historical snapshots.

## Phase 6A Research Gap Explorer run (2026-12-19)

### Automated tests (mocked/isolated — not live validation)
- **Backend pytest:** `backend\.venv\Scripts\python.exe -m pytest backend\tests -q` → **53 passed, 6 warnings** (6.71 s). Warnings are existing pytest-asyncio/Swig deprecation warnings; PowerShell may report exit code 1 due to stderr warnings while pytest summary shows 0 failures.
  - New `tests/test_gap_explorer.py` (14 tests): JATS XML parsing, section splitting, bounded PDF/HTML/full-text states, verbatim excerpt provenance/no page numbers, deterministic themes/coverage/gaps/questions, dedupe by DOI, insufficient-evidence behavior, partial/no-results/failed provider states, AI unavailable/invalid JSON/request failed/unsupported claim rejection/validated AI suggestions, API lifecycle/auth/ownership/validation, save-to-notes, create-report, refresh, provider health (mock `probe=true`), and workspace export/reset scoping.
  - New `tests/test_academic_resilience.py` (11 tests): timeout, bounded exponential-backoff retry, Retry-After/429 state, cache hit/state, cache bypass, provider status normalization, dedupe alias handling, registry/provider doubles.
  - Existing suites: 28 tests, including updated `test_evidence_pipeline.py` (async invocation) and compatibility fixes.
- **Frontend Vitest:** `npm test -- --run` → **34 passed, 0 failed** across 6 files. New `src/test/GapExplorerPage.test.tsx` adds 12 mocked tests: initial form/provider health/empty state, submit + full result rendering (overview, coverage, themes, gaps label, questions, tabs), loading progress, evidence inspector provenance/no page numbers, save Notes + create Report, refresh/version, AI unavailable state, validated AI suggestions + rejected claims, insufficient-evidence disabled actions, partial/no-results/failed states, request error + retry, saved-analysis load + live provider probe. Existing tests: `LandingPage.test.tsx` 8, `App.test.tsx` 2, `guestWorkspace.test.ts` 7, `guestIdentity.test.ts` 3, `notesAutosave.test.tsx` 2. `LandingPage.test.tsx` and landing feature files were not modified.
- **TypeScript/build:** `npm run build` → passed (tsc -b + Vite build, 18.58 s). New lazy chunk `GapExplorerPage-*.js` ~39.90 kB (gzip ~10.28 kB); main `index-*.js` 717.28 kB (gzip 189.07 kB); pre-existing chunk-size warning remains.
- **ESLint:** `npm run lint` → **0 errors, 3 pre-existing warnings** (`AuthContext.tsx`, `ThemeContext.tsx`, `ToastContext.tsx`); no new warnings from Gap Explorer files.

### Controlled live provider/full-text probe (real network, 2026-12-19)
Executed from `backend` with the project venv using a temporary in-memory repository (no workspace/dev-store data modified). Script was a temporary file outside the repository.
- **Provider health probe (`probe=true`, 11.53 s):** OpenAlex available, Semantic Scholar available, Crossref available, arXiv available, Europe PMC available, PubMed available; CORE `not_configured` (optional key unset); Unpaywall `not_configured` (optional email unset); local AI available=`false` (`qwen2.5:1.5b`, `Ollama is not reachable at http://localhost:11434`). `ollama` CLI not installed; no Ollama process; direct HTTP check timed out.
- **Real Gap Explorer analysis** (`topic="retrieval augmented generation evaluation"`, `max_papers=6`, `include_full_text=true`, `use_ai=true`, 25.66 s):
  - Status `partial`, `gap_status=supported`, 6 papers (2024–2026) retrieved, 5 contributed evidence.
  - Provider statuses: openalex available (papers), semantic_scholar `rate_limited` (HTTP 429), crossref available, arxiv available, europe_pmc available, pubmed `no_results`, core `not_configured`, unpaywall `not_configured`.
  - Full text: 6/6 papers had open-access PDF full text retrieved and parsed (50,702–160,000 chars; one hit the 160,000-char cap); 0 full-text failures.
  - Evidence: 44 verbatim excerpts (43 full-text, 1 abstract; 41 limitation statements, 3 future-work statements); 44/44 had complete provenance fields and no `page` field.
  - Output: 12 deterministic potential-gap findings labeled **“Potential gap in the retrieved literature”**, 6 suggested research questions; themes derived from retrieved metadata.
  - AI: status `unavailable`; deterministic analysis retained; 0 AI-assisted findings/questions.
  - Services against in-memory repos: save-to-notes saved 12 findings + 6 questions into a note; create-report produced 5 cited papers, 5 references, and 6 sections.
- **Observations/limitations:** PDF extraction produced some short/fragmentary excerpts and replacement characters (verbatim artifacts preserved, not corrected); Semantic Scholar 429 caused partial status by design; CORE and Unpaywall OA lookup were not live-validated because optional credentials are unset; no live Ollama model output was generated.

### Not executed in Phase 6A
- No Playwright/Cypress/browser E2E or real-device/responsive screenshot run exists in the repository; Gap Explorer UI verification is jsdom/RTL + build + lint only. Responsive Tailwind layouts were implemented but not browser-tested.
- No paid API, external LLM API, or new dependency was added.

---

## Earlier hardening run (2026-12-19)

- Frontend Vitest: **22 passed, 0 failed** (5 files):
  - `src/test/guestWorkspace.test.ts` — 7 tests (transport vs 4xx errors, IndexedDB mirror/prune, pending offline records, delete safety)
  - `src/test/guestIdentity.test.ts` — 3 tests (guest/dev scope isolation, preference storage, dev-token scope resolution)
  - `src/test/notesAutosave.test.tsx` — 2 tests (flush-before-switch, recoverable load error)
  - `src/test/LandingPage.test.tsx` — 8 tests (unchanged landing page copy/accessibility)
  - `src/test/App.test.tsx` — 2 tests (landing render, guest dashboard without login redirect)
- Backend pytest: **28 passed, 7 warnings** (deprecation/config warnings only). Added `tests/test_hardening.py` covering global research pagination/dedup, workspace export/reset ownership isolation, metadata verification status, claim-to-evidence mapping, conflict cues, and provider-error state.
- TypeScript (`tsc -b`): **passed**.
- ESLint (`npm run lint`): **0 errors, 3 warnings** (pre-existing React Refresh warnings in `AuthContext`, `ThemeContext`, `ToastContext`).
- Frontend production build (`npm run build`): **passed**. Chunk sizes: main `index-*.js` 716.52 kB (gzip 188.85 kB), Dashboard 397.44 kB (gzip 109.60 kB), PDF workspace 371.78 kB (gzip 110.10 kB), PDF worker 1,375.84 kB; pre-existing Vite chunk-size warnings only. Compared with baseline before this pass: main 713.43 kB (gzip 188.04 kB), Dashboard 396.94 kB, PDF workspace 371.58 kB (+3.09 kB main, +0.81 kB gzip).
- Backend load smoke (2026-12-19): local uvicorn `127.0.0.1:8123` + httpx, 300 read-only requests across `/api/v1/health`, `/api/v1/workspace/export`, and `/api/v1/research/providers`, concurrency 20 — **300/300 HTTP 200**, 1.37 s wall, ~219.6 req/s, p50 87.84 ms, p95 120.43 ms, max 206.66 ms. Includes warm-up and local dev-store only; not a production or external-provider benchmark.
- Browser/E2E, responsive, screen-reader and real external-provider runs were **not** repeated in this pass: the repository has no Playwright/Cypress dependency or E2E script, and Ollama was not available. Phase 3 browser results below remain historical evidence only.

## Historical Phase 3 snapshot (2026-12-17)
## Summary (Phase 3 historical runs)
- Browser QA: **46 passed, 0 failed** (headless Chromium at `http://127.0.0.1:5173` against backend at `http://127.0.0.1:8000`; 237 observed API requests, 0 unexpected 401s, 0 5xx, 0 uncaught page errors)
- Frontend Vitest: **6 passed, 0 failed** (2 files: app routing + guest persistence repository)
- TypeScript (`npx tsc --noEmit -p tsconfig.app.json`): **passed**
- ESLint (`npm run lint`): **0 errors, 3 warnings** (pre-existing React refresh warnings in context files; no new warnings)
- Frontend production build (`npm run build`): **passed** (pre-existing chunk-size warnings only)
- Backend pytest: **20 passed, 7 warnings** (deprecation/config warnings only)

See `docs/PHASE_3_BROWSER_QA_REPORT.md` for the complete 14-section browser QA, responsive, accessibility, source-first, limitation and next-step report.

## 1. Frontend Tests (Vitest)

Command: `cd frontend && npm test`

| Test File | Tests | Status |
|---|---|---|
| `src/test/App.test.tsx` | 2 | Passed |
| `src/test/guestWorkspace.test.ts` | 4 | Passed |

Coverage (current):
- Landing page renders hero headline and primary workspace CTA(s).
- `/dashboard` loads in guest mode without redirecting to `/login` (API calls mocked).

History note: tests were updated from the old “redirect to login / local dev mode sign-in” expectations to guest-mode expectations.

## 2. TypeScript

Command: `cd frontend && npx tsc --noEmit -p tsconfig.app.json`  
Result: clean (no errors).

## 3. ESLint

Command: `cd frontend && npm run lint`  
Result: 0 errors, 3 warnings. Warnings are about files exporting both components and hooks/constants in `AuthContext`, `ThemeContext`, `ToastContext`.

## 4. Production Build

Command: `cd frontend && npm run build`  
Result: build succeeded. Vite reports pre-existing chunk-size warnings for bundles larger than 500 kB (main `index-*.js` ≈708.74 kB, Dashboard ≈396.94 kB, PDF workspace ≈371.61 kB, PDF worker ≈1,375.84 kB). No paid optimization service was added.

## 5. Backend Tests (pytest)

Example Windows command: `cd backend; .\.venv\Scripts\python -m pytest tests -v`

Result: **20 passed, 7 warnings**.

Covered suites (from repository tests):
- Health/auth
- Guest mode (new: guest token identity, invalid/missing token rejection, ownership across projects/notes/papers/reports)
- Projects and user isolation
- Academic and citations
- PDF and AI
- Source retrieval
- Evidence pipeline

## 6. Guest-mode verification

### Phase 3 automated browser verification (2026-12-17, headless Chromium)
- Opened the landing page without logging in; CTA entered `/dashboard` as guest.
- Guest UID persisted across refresh; direct `/dashboard` navigation did not redirect to `/login`.
- All 13 existing app routes loaded with no infinite loading.
- Projects: create, edit, archive, archived filter, refresh persistence, delete, and retained project creation passed.
- Discovery: short-query validation, injected 429 failed-search state, “Try Again” recovery, real no-results state, live OpenAlex search (8 results), details modal/Escape, and saving two papers passed.
- Library: saved-paper listing, no-match filter state, refresh persistence (`IndexedDB papers=2`), mark-read toggle and tag update passed.
- Notes: create, edit, manual save toast, Markdown preview, refresh persistence, delete passed.
- Reports: generate, metadata-only reference label, save, Markdown export, refresh persistence passed.
- Citations: four-style generation, copy, `.txt` export, live Crossref DOI lookup and incomplete-metadata warning passed.
- Compare: structured comparison table for two saved papers and graceful AI-unavailable state passed.
- PDF Reader: invalid type, oversized file, corrupt signature, no-text file rejection, and valid 2-page render/navigation/zoom/text-search passed.
- Paper Analysis: pasted-text structured analysis, Markdown export and refresh persistence passed (PDF-file analysis path not browser-tested).
- AI Assistant: General Mode unavailable state, Evidence Mode source-card Open Source/Copy Citation actions (UI fixture), live evidence endpoint insufficient-evidence AI-unavailable message, and partial-provider 429 banner passed. Live Ollama output was not tested.
- Profile/Settings: profile save/refresh, JSON export, theme toggle, reset cancel, confirmed reset identity rotation and store clearing, and no reappearance of deleted data passed.
- IndexedDB fallback with API aborted rendered local records with no 401 loop.
- Responsive 375×812, 390×844, 768×1024, 1366×768 and 1440×900 checks (dashboard, projects, project modal, PDF workspace, mobile nav) showed no clipped content after fixing a hidden Recharts tooltip overflow.
- Accessibility: all controls named and one `h1` on 13 routes, reduced-motion CSS effective, modal Tab trap/Escape/focus restoration/focus indication verified.

**Limitation:** This was automated headless browser verification plus screenshot review, not human manual browser testing. See `docs/PHASE_3_BROWSER_QA_REPORT.md`.

### Earlier Phase 2 structural/HTTP verification
Automated/structural verification done:
- Router no longer wraps app in `ProtectedRoute`; no `/login` route used for app entry.
- `AuthContext` creates/stores guest profile in `localStorage` when Firebase is not configured.
- API interceptor attaches `dev-local` auth header from guest or dev profile.
- Frontend unit tests confirm dashboard renders in guest mode.

Manual E2E against running backend (PowerShell/HTTP, 2026-12-17):
- Health: `GET /health` → `ok`.
- Guest auth: `GET /auth/me` with `Bearer dev-local:guest-e2e-check:...` → correct guest UID, `is_dev_user=True`.
- Projects: create → returned owner UID matches guest; list returned the project; cross-user GET returned 403; delete succeeded.
- Notes: create/edit succeeded with guest owner; cross-user access rejected (405 because notes has no GET-by-id; PATCH/DELETE are user-scoped in `UserScopedRepository`).
- Saved papers: create succeeded with guest owner; cross-user GET returned 403; delete succeeded.
- Reports: create succeeded with guest owner; cross-user GET returned 403; delete succeeded.
- Academic discovery: `/research/providers` returned 4 providers; live `/research/search?q=machine%20learning&providers=openalex&page_size=3` returned 2 results, 0 provider errors.
- Evidence: `/evidence/answer` returned source cards/insufficient-evidence flag as designed when AI output is unavailable (Ollama not running). OpenAlex and Semantic Scholar returned HTTP 429 during this probe (rate limits); provider failure did not break the endpoint response.

## 7. Source-first verification

Phase 3 browser checks completed the previously recommended UI verification: source cards, evidence/insufficient-evidence UI, evidence source link and citation copy, PDF upload/extract/render/search/zoom, error/empty states, and refresh persistence. Backend tests and live evidence probe confirm unavailable AI is reported as AI unavailability, not source-retrieval failure. Live Ollama-generated answers remain unverified because Ollama was not running.

### Phase 3 verified source-first UI outcomes
- Report references now labelled “References (From Selected Paper Metadata)”.
- Incomplete citation metadata warns instead of inventing missing authors.
- Live DOI lookup populated real Crossref metadata (title, DOI).
- Live `/evidence/answer` with Ollama offline returned `insufficient_evidence: true` and “Local AI is not configured or unavailable…”, with retrieved sources shown separately.
- General Mode output (available branch) is code-labelled as an AI-generated suggestion, not verified evidence; that branch was not runtime-tested without Ollama.

## 8. Production security note

Guest mode uses `dev-local:*` tokens and must not be enabled in production. Backend security still forbids dev tokens when `APP_ENV=production` or Firebase is configured; Firestore rules remain scoped/default-deny as in repository.

## 9. Reset semantics (current implementation, 2026-12-19)

- Settings now calls `DELETE /api/v1/workspace/reset` for the active identity before clearing browser data. The backend deletes only records where `userId == user.uid` across projects, papers, notes, reports, analyses, and activity.
- The browser reset then clears IndexedDB workspace stores and all `awork_*` local keys except `awork_theme`, and rotates the guest identity.
- `GET /api/v1/workspace/export` returns the active identity's backend records for the Settings export, merged with browser-local data (including preferences, AI sessions and search history) and labelled by source.
- **Known copy discrepancy:** the landing page privacy copy (frozen by `LandingPage.test.tsx`) still states that reset "does not purge backend development-store records". That statement predates this hardening pass; the backend now deletes records for the current identity when reachable. Landing files/tests were intentionally not changed, so this documentation/copy mismatch remains documented here.
