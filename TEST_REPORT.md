# AWORK.RE — Test Report

**Last updated:** 2026-12-17 (Phase 2 guest-mode stabilization pass)  
**Scope:** Frontend (Vitest + TypeScript + Vite build + ESLint) and Backend (pytest).

## Summary (latest automated runs)
- Frontend Vitest: **6 passed, 0 failed** (2 files: app routing + guest persistence repository)
- TypeScript (`npx tsc --noEmit -p tsconfig.app.json`): **passed**
- ESLint (`npm run lint`): **0 errors, 3 warnings** (pre-existing React refresh warnings in context files)
- Frontend production build (`npm run build`): **passed** (chunk-size warnings only)
- Backend pytest: **20 passed, 7 warnings** (deprecation warnings only; includes new guest-mode tests)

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
Result: build succeeded. Vite reports chunk-size warnings for large bundles (non-blocking).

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

Still recommended in a browser: visual confirmation of loading/empty/error states, SourceCard rendering, PDF upload/extract/analyze, and refresh persistence for saved UI state.

## 7. Source-first verification

Backend evidence/source retrieval tests pass (section 5). UI-level manual spot-check of source links/evidence excerpts is still recommended.

## 8. Production security note

Guest mode uses `dev-local:*` tokens and must not be enabled in production. Backend security still forbids dev tokens when `APP_ENV=production` or Firebase is configured; Firestore rules remain scoped/default-deny as in repository.
