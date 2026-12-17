# AWORK.RE — Code Audit Report (Phase 2)

**Updated:** 2026-12-17  
**Scope:** Guest-mode stabilization pass: auth flow, routing, persistence behavior, source-first services, tests, and documentation.

## 1. Authentication & guest-handling audit

### Guest token flow (verified in code)
- Frontend guest identity: `frontend/src/context/AuthContext.tsx` creates `awork_guest_user` in `localStorage` when Firebase is not configured.
- API header: `frontend/src/services/api.ts` builds `dev-local:<uid>:<email>:<displayName>` from stored guest or dev profile when Firebase is not configured.
- Backend validation: `backend/app/core/security.py` accepts `dev-local:*` only when not production and Firebase Admin is not configured; otherwise requires Firebase ID token.
- Guest UID: generated with `crypto.randomUUID()` fallback; used consistently as `userId` field in backend `UserScopedRepository`.

### Ownership enforcement (verified in code + live HTTP)
- `backend/app/repositories/store.py` enforces `userId == user.uid` for projects, papers, notes, reports via `UserScopedRepository`.
- Live HTTP checks (2026-12-17, backend running) confirmed: guest project/paper/report created with guest owner and cross-user GET returned 403; notes create/edit succeeded and cross-user access rejected by scoped repository.
- Firestore rules were not loosened; no open production rules introduced.

### Guest-mode risks / notes
- Dev-local auth is intentionally local/non-production. Production still forbids dev tokens.
- “Reset guest workspace” rotates the guest identity; old backend dev-store records remain on disk under that UID (expected for local dev, but should be documented — see docs/GUEST_MODE_GUIDE.md).
- Firebase adapters kept modular.

## 2. Routing & navigation audit
- `frontend/src/app/router.tsx`: app routes no longer wrapped in `ProtectedRoute`; `/login` route no longer used for entry.
- Landing CTAs/links updated to `/dashboard` (`frontend/src/features/landing/LandingPage.tsx`).
- AppLayout: shows “Guest workspace” badge and “Reset guest workspace” action.

## 3. Persistence audit
- Current: guest identity/preferences/search history (`localStorage`), backend dev JSON store (projects/papers/notes/reports/etc. when Firebase unconfigured), some AI sessions (`localStorage`).
- Added: IndexedDB guest workspace stores (`frontend/src/services/guestDb.ts`) for projects/papers/notes/reports/preferences/activity/datasets; API-first read/write with local fallback (`guestWorkspace.ts`). Dashboard, Projects, Library, Notes, Reports, and Discover (save paper) now use this repository.
- Settings page now offers export (backend + browser-local JSON) and a confirmed **Reset Guest Workspace** action that clears IndexedDB stores and rotates guest identity.
- Remaining: PDF analyses and AI chat sessions are still handled by their prior paths (not migrated into the shared IndexedDB repository in this pass).

## 4. Source-first architecture audit
- Backend evidence/source retrieval services and endpoints remain present (`api/v1/evidence.py`, `services/source_retrieval`, `services/evidence`).
- Backend tests cover DOI dedup, URL validation, provider listing, insufficient evidence, and claim→evidence mapping.
- UI SourceCard exists and is used in AI evidence mode; manual spot-check recommended.
- No fabricated results introduced.

## 5. Test status
- Frontend tests updated for guest mode and now pass (2/2).
- TypeScript passes; ESLint 0 errors/3 warnings; build passes.
- Backend pytest passes (17 tests).
- Browser E2E checklist documented but not all manually executed in this pass.

## 6. Module functionality (existing modules)
Fully/partially functional status tracked in `docs/FEATURE_IMPLEMENTATION_STATUS.md`. This audit pass focused on guest auth stabilization rather than new feature development.

## 7. Files changed in this pass
- `frontend/src/app/router.tsx`
- `frontend/src/context/AuthContext.tsx`
- `frontend/src/services/api.ts`
- `frontend/src/components/layout/AppLayout.tsx`
- `frontend/src/features/landing/LandingPage.tsx`
- `frontend/src/test/App.test.tsx`
- `frontend/src/services/guestDb.ts` (new), `frontend/src/services/guestWorkspace.ts` (new)
- `frontend/src/features/dashboard/DashboardPage.tsx`, `features/projects/ProjectsPage.tsx`, `features/library/LibraryPage.tsx`, `features/notes/NotesPage.tsx`, `features/reports/ReportsPage.tsx`, `features/discovery/DiscoverPage.tsx` (IndexedDB mirror/fallback)
- `frontend/src/features/settings/SettingsPage.tsx` (export + confirmed reset)
- `backend/tests/test_guest_mode.py` (new)
- Docs: `docs/GUEST_MODE_GUIDE.md`, `docs/FEATURE_IMPLEMENTATION_STATUS.md`, `TEST_REPORT.md`, this file.
