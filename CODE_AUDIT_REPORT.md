# AWORK.RE — Code Audit Report (Phase 2 + Phase 3 + Hardening Pass)

**Updated:** 2026-12-19  
**Scope:** Guest-mode stabilization (Phase 2), Phase 3 browser QA, and a 2026-12-19 production-hardening pass fixing confirmed P1/P2 issues in guest isolation, reset/export, note autosave, discovery pagination, evidence/verification accuracy, reports, PDF wording, layout accessibility and error handling. No new research modules or paid services were added; the landing page was intentionally left unchanged.

## 0. Hardening pass (2026-12-19, current)

- **Guest identity & data isolation:** Added `frontend/src/services/guestIdentity.ts` and scoped IndexedDB keys/records (`guestDb.ts` v2 migration) by active identity; dev/guest profile preferences are stored under per-UID keys and never mixed; `api.ts` resolves the active scope token.
- **Repository error semantics:** `guestWorkspace.ts` now falls back to IndexedDB only for transport failures (network/timeout/5xx), surfaces 4xx errors, mirrors/prunes server records, tracks pending offline creates/updates, and only removes local copies after backend delete success/404.
- **Reset/export completeness:** Backend `GET /api/v1/workspace/export` and `DELETE /api/v1/workspace/reset` (`backend/app/api/v1/workspace.py`) are user-scoped via `delete_all_for_user`/`list_for_user`. Settings exports backend + browser-local data (preferences, AI sessions, search history, activity) with source labelling and calls backend reset before clearing IndexedDB/local keys (preserving theme).
- **Notes autosave:** `NotesPage.tsx` now flushes unsaved edits before switching notes, serializes saves, ignores stale save responses, best-effort flushes on unmount, and shows retryable load errors.
- **Discovery pagination:** `ResearchSearchService` gathers provider pages across the requested page window, globally deduplicates (including newly merged title/DOI aliases), post-filters, sorts, slices the requested page and returns `has_more`. `DiscoverPage.tsx` uses `has_more` for Next, validates search history, guards clipboard copy, and displays provider warnings even with partial/no results.
- **PDF wording:** PDF Reader and Dashboard now accurately describe in-browser rendering with text extraction on the local AWORK.RE backend, temporary processing and no third-party upload/retention.
- **Evidence & verification accuracy:** Source retrieval validates DOI/URL syntax and reports `verified` (both), `partial` (one), `unverified` (none) as metadata validation only. Evidence claim mapping requires meaningful overlap, tracks `supported_claim_ids`, populates source-card claims, uses regex conflict cues rather than substring matching, uses dedicated provider-error messages, and preserves AI-unavailable distinction. `SourceCard` labels and mapped-claims rendering updated; assistant wires `conflictingSourceIds`.
- **UI/error hardening:** Dashboard shows a partial-failure banner with retry instead of replacing available data; Reports has guarded delete/save, retains the active report on draft regeneration, clears editor state on active delete, revokes blob URLs and has print CSS; Profile shows accurate guest/local/Google role badge with error toast; AppLayout is role-aware and the mobile drawer has dialog semantics, Escape, focus trap and scroll lock.
- **Verification:** Backend pytest 28 passed; frontend Vitest 22 passed across 5 files; TypeScript/build pass; ESLint 0 errors/3 pre-existing warnings; local load smoke 300/300 HTTP 200. See `TEST_REPORT.md` for details and limitations.

## 1. Authentication & guest-handling audit (Phase 2/3 historical; see §0 for current changes)

### Guest token flow (verified in code + browser)
- Frontend guest identity: `frontend/src/context/AuthContext.tsx` creates `awork_guest_user` in `localStorage` when Firebase is not configured.
- API header: `frontend/src/services/api.ts` builds `dev-local:<uid>:<email>:<displayName>` from stored guest or dev profile when Firebase is not configured.
- Backend validation: `backend/app/core/security.py` accepts `dev-local:*` only when not production and Firebase Admin is not configured; otherwise requires Firebase ID token.
- Guest UID: generated with `crypto.randomUUID()` fallback; used consistently as `userId` field in backend `UserScopedRepository`.
- Phase 3 browser run: fresh guest entry, refresh persistence, direct route access, confirmed reset UID rotation and empty local stores all passed.

### Ownership enforcement (verified in code + live HTTP)
- `backend/app/repositories/store.py` enforces `userId == user.uid` for projects, papers, notes, reports via `UserScopedRepository`.
- Live HTTP checks (Phase 2, backend running) confirmed guest project/paper/report created with guest owner and cross-user GET returned 403; notes create/edit succeeded and cross-user access rejected by scoped repository.
- Firestore rules were not loosened; no open production rules introduced.

### Guest-mode risks / notes
- Dev-local auth is intentionally local/non-production. Production still forbids dev tokens.
- “Reset guest workspace” rotates the guest identity. Since the 2026-12-19 hardening pass it also calls `DELETE /api/v1/workspace/reset` to delete backend dev-store records owned by the current UID when reachable; the landing page copy (frozen by `LandingPage.test.tsx`) still reflects the older behavior and was not changed.
- Firebase adapters kept modular.

## 2. Routing & navigation audit
- `frontend/src/app/router.tsx`: app routes are not wrapped in `ProtectedRoute`; `/login` is not used for app entry.
- Landing CTAs/links route to `/dashboard` for both guest and signed-in states (`frontend/src/features/landing/LandingPage.tsx`).
- AppLayout shows the guest workspace badge and reset action; mobile navigation exposes a named dialog/navigation experience with open/close controls.
- Phase 3 verified all 13 existing routes with no login redirect and no infinite loader.

## 3. Persistence & error-handling audit
- Current storage: guest identity/preferences/search history (`localStorage`), backend dev JSON store (projects/papers/notes/reports/etc. when Firebase unconfigured), AI sessions (`localStorage`).
- IndexedDB guest workspace stores (`frontend/src/services/guestDb.ts`) cover projects/papers/notes/reports/preferences/activity/datasets; API-first read/write with local fallback (`guestWorkspace.ts`).
- Dashboard, Projects, Library, Notes, Reports, and Discover (save paper) use this repository; Phase 3 also migrated saved-paper loading in Compare, Citations, and AI Assistant to the guest repository so offline/IndexedDB fallback stays consistent.
- Settings offers export (backend via `GET /workspace/export` + browser-local JSON) and a confirmed **Reset Workspace** action that calls backend reset for the current identity, clears IndexedDB stores and workspace local keys, and rotates the guest identity (theme preserved).
- Phase 3 added explicit load-error/retry states for Paper Analysis and Compare, fixed Reports retry to avoid full-page reload, and kept the Reports header visible during loading/error states.
- Remaining: PDF analyses and AI chat sessions are still outside the shared IndexedDB repository. Saved-paper selectors in Citations/AI Assistant fall back silently to empty if both API and IndexedDB fail.

## 4. Source-first architecture audit
- Backend evidence/source retrieval services and endpoints remain present (`api/v1/evidence.py`, `services/source_retrieval`, `services/evidence`).
- Backend tests cover DOI dedup, URL validation, provider listing, insufficient evidence, and claim→evidence mapping (20 pytest tests pass).
- SourceCard UI is used in AI evidence mode. Phase 3 fixed missing `onOpenSource` / `onCopyCitation` handlers so both actions work, and passed API `insufficient_message` through instead of a hard-coded retrieval-failure string.
- Reports no longer call metadata-derived paper references “Verified Sources”; they are labelled “References (From Selected Paper Metadata)”.
- General Mode available replies are labelled as AI-generated suggestions, not verified evidence (available branch not runtime-tested because Ollama was offline).
- No fabricated results or metadata were introduced. Missing citation authors produce a warning rather than fabricating fields; live DOI lookup uses Crossref metadata.

## 5. UI, responsive & accessibility audit
- Fixed misleading Library filtered-empty copy (“No saved papers match your filters”).
- Added manual-save confirmation toast in Notes.
- Fixed semantic heading hierarchy (`Cards`, `EmptyState`, `SourceCard`, Landing, Projects, Library, Discover, Analysis, Reports) and verified one `h1` per route.
- Added accessible names to unlabeled search/filter/DOI/note/PDF/AI inputs, Projects selects, and hidden file inputs.
- Updated shared `Tabs` primitive with `tablist`/`tab` roles, `aria-selected`, roving tabindex and ArrowLeft/ArrowRight support (not currently mounted by an existing route).
- Added modal focus trap, initial focus, focus restoration, `type="button"` close control, and outline handling; verified by keyboard browser test.
- Added global `prefers-reduced-motion: reduce` CSS; verified animation duration collapses.
- Fixed Recharts hidden tooltip expanding document to 392px at 375px; measured scrollWidth now equals viewport.
- Capped toast stack at three and added mobile-safe left/right positioning; dismiss button is explicitly `type="button"`.
- Responsive checks passed at 375×812, 390×844, 768×1024, 1366×768, 1440×900 for dashboard, projects, project modal, PDF workspace and mobile navigation.
- Remaining accessibility gaps: no axe-core/contrast/screen-reader pass; unused Tabs `aria-controls` targets depend on future consumer panel IDs.

## 6. Test status (Phase 3 historical)
- Backend pytest: **20 passed, 7 warnings** (deprecation/config warnings only); current count is 28 passed after the hardening pass.
- Frontend Vitest: **6 passed, 0 failed** in 2 files.
- TypeScript: **passed**.
- ESLint: **0 errors, 3 warnings** (same pre-existing React-refresh warnings in `AuthContext`, `ThemeContext`, `ToastContext`; no new warnings).
- Production build: **passed**; pre-existing >500 kB chunk warnings remain (main ≈708.74 kB, PDF worker ≈1,375.84 kB, Dashboard ≈396.94 kB, PDF page ≈371.61 kB).
- Browser QA: **46/46 passed** in headless Chromium; 237 API requests observed; 0 unexpected 401s, 0 5xx, 0 uncaught page errors. Expected console entries were the mocked 429, expected invalid-PDF 400, and two aborted offline-fallback requests.
- Full report: `docs/PHASE_3_BROWSER_QA_REPORT.md`.

## 7. Module functionality (existing modules)
Status is tracked in `docs/FEATURE_IMPLEMENTATION_STATUS.md` and `docs/PHASE_3_BROWSER_QA_REPORT.md`. Phase 3 verified existing modules only; planned modules explicitly listed as not implemented were not added.

## 8. Phase 2 files changed (historical)
- `frontend/src/app/router.tsx`
- `frontend/src/context/AuthContext.tsx`
- `frontend/src/services/api.ts`
- `frontend/src/components/layout/AppLayout.tsx`
- `frontend/src/features/landing/LandingPage.tsx`
- `frontend/src/test/App.test.tsx`
- `frontend/src/services/guestDb.ts` (new), `frontend/src/services/guestWorkspace.ts` (new)
- `frontend/src/features/dashboard/DashboardPage.tsx`, `features/projects/ProjectsPage.tsx`, `features/library/LibraryPage.tsx`, `features/notes/NotesPage.tsx`, `features/reports/ReportsPage.tsx`, `features/discovery/DiscoverPage.tsx`
- `frontend/src/features/settings/SettingsPage.tsx`
- `backend/tests/test_guest_mode.py` (new)
- Docs: `docs/GUEST_MODE_GUIDE.md`, `docs/FEATURE_IMPLEMENTATION_STATUS.md`, `TEST_REPORT.md`, this file.

## 9. Phase 3 files changed
Frontend source:
- `frontend/src/components/feedback/States.tsx`
- `frontend/src/components/ui/Card.tsx`
- `frontend/src/components/ui/Modal.tsx`
- `frontend/src/components/ui/SourceCard.tsx`
- `frontend/src/components/ui/Tabs.tsx`
- `frontend/src/context/ToastContext.tsx`
- `frontend/src/features/ai-assistant/AIAssistantPage.tsx`
- `frontend/src/features/citations/CitationsPage.tsx`
- `frontend/src/features/comparison/ComparePapersPage.tsx`
- `frontend/src/features/dashboard/DashboardPage.tsx`
- `frontend/src/features/discovery/DiscoverPage.tsx`
- `frontend/src/features/landing/LandingPage.tsx`
- `frontend/src/features/library/LibraryPage.tsx`
- `frontend/src/features/notes/NotesPage.tsx`
- `frontend/src/features/paper-analysis/PaperAnalysisPage.tsx`
- `frontend/src/features/pdf-reader/PdfWorkspacePage.tsx`
- `frontend/src/features/projects/ProjectsPage.tsx`
- `frontend/src/features/reports/ReportsPage.tsx`
- `frontend/src/styles/index.css`

Documentation:
- `docs/PHASE_3_BROWSER_QA_REPORT.md` (new)
- `TEST_REPORT.md`
- `CODE_AUDIT_REPORT.md`
- `docs/FEATURE_IMPLEMENTATION_STATUS.md`
- `docs/GUEST_MODE_GUIDE.md`
- `docs/SYSTEM_ARCHITECTURE.md`

No backend source changes were made in Phase 3. Browser QA script/fixtures were kept in temporary tooling outside the repository.

## 10. Hardening pass files changed (2026-12-19, uncommitted)

- Frontend: `src/services/guestIdentity.ts` (new), `guestDb.ts`, `guestWorkspace.ts`, `api.ts`; `src/context/AuthContext.tsx`; `src/features/settings/SettingsPage.tsx`, `notes/NotesPage.tsx`, `discovery/DiscoverPage.tsx`, `pdf-reader/PdfWorkspacePage.tsx`, `dashboard/DashboardPage.tsx`, `reports/ReportsPage.tsx`, `profile/ProfilePage.tsx`, `ai-assistant/AIAssistantPage.tsx`; `src/components/layout/AppLayout.tsx`, `src/components/ui/SourceCard.tsx`, `Badge.tsx`; `src/types/index.ts`; `src/styles/index.css`; tests `guestWorkspace.test.ts`, `guestIdentity.test.ts` (new), `notesAutosave.test.tsx` (new).
- Backend: `app/api/v1/workspace.py` (new), `app/api/router.py`, `app/repositories/store.py`, `app/schemas/paper.py`, `app/services/research/service.py`, `app/services/source_retrieval/service.py`, `app/services/evidence/service.py`; `tests/test_hardening.py` (new).
- Docs: `TEST_REPORT.md`, `CODE_AUDIT_REPORT.md`, `docs/GUEST_MODE_GUIDE.md`, `docs/SYSTEM_ARCHITECTURE.md`, `docs/FEATURE_IMPLEMENTATION_STATUS.md`.
- Landing page files and `LandingPage.test.tsx` were not modified.
