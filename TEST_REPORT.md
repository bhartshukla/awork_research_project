# AWORK.RE — Test Report

**Last updated:** 2026-12-17 (Phase 3 browser QA, functional testing and UI audit)
**Scope:** Frontend (Vitest + TypeScript + Vite build + ESLint), Backend (pytest), and automated browser QA (Playwright headless Chromium).

## Summary (latest Phase 3 runs)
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
