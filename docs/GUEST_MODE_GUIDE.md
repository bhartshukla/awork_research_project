# Guest Mode Guide (Current Phase)

AWORK.RE is designed to be usable **without mandatory Firebase Authentication** for the core guest/local workflow.

> **Phase 3 verification (2026-12-17):** Guest flow was exercised end-to-end in automated headless Chromium against the running frontend and backend (46/46 checks passed). This was automated browser verification, not human manual testing. Full evidence and limitations are in `docs/PHASE_3_BROWSER_QA_REPORT.md`.

## What guest users can do
- Browse the public landing page and open the workspace (`/dashboard`) directly.
- Use the application UI without a required login screen in guest mode.
- Work with research features that call the backend using a **local guest token** (`dev-local:*`) when Firebase is not configured.
- Search academic papers using configured live providers (OpenAlex, Semantic Scholar, Crossref, arXiv) when the backend is available.
- Keep working with locally mirrored records (projects, saved papers, notes, reports, etc.) from IndexedDB when the backend is temporarily unavailable.

## Authentication behavior (guest)
- On first load without a Firebase session, the frontend creates/stores a guest profile in `localStorage` (key: `awork_guest_user`) with a generated guest `uid`.
- The guest UID persists across browser refreshes, and direct navigation to app routes does not redirect to `/login`.
- API requests attach a guest `dev-local` token so the backend can authenticate in non-production/local mode without Firebase.
- **Reset guest workspace** (Settings page) calls backend `DELETE /api/v1/workspace/reset` for the active identity, then clears workspace `awork_*` local keys (except theme), IndexedDB data and rotates the guest identity. Backend records owned by the current UID are purged when the backend is reachable; if the backend is unreachable, the UI reports that backend records could not be cleared. The landing page privacy copy still contains its older “does not purge backend development-store records” wording because it is frozen by `LandingPage.test.tsx` and intentionally unchanged.

## What guest mode does **not** do
- Does **not** guarantee cross-device sync.
- Does **not** replace future authenticated mode (Firebase adapters remain in code for future activation).

## Persistence notes
- Lightweight preferences, guest/dev identity, and search history use `localStorage`.
- Structured data is scoped per workspace identity in **IndexedDB** (`awork_re_guest_workspace`) for: projects, papers, notes, reports, preferences, activity, datasets (store reserved for future dataset features). Guest/dev preferences are stored under per-UID `awork_profile_prefs_<uid>` keys. See `frontend/src/services/guestIdentity.ts`, `guestDb.ts` and `guestWorkspace.ts`.
- The backend remains the preferred source of truth while running; when the API is unavailable, the guest repository falls back to the IndexedDB copy so work is not silently lost on refresh.
- Saved-paper lookups in Compare, Citations, and AI Assistant also use the guest repository so they work with the local mirror when the API is unavailable.
- Backend development data may also be stored in a local JSON/dev store (see `backend/app/repositories/store.py`). Treat this as a development convenience, not production storage.

## Reset behavior
- **Reset Guest Workspace** (Settings page, or header shortcut → Settings) requires explicit confirmation and explains that it permanently deletes locally saved browser workspace data.
- Canceling the confirmation preserves the current guest identity and workspace.
- Confirming calls backend reset for the current identity (when reachable), clears the IndexedDB stores (projects, papers, notes, reports, activity, preferences, datasets), workspace `localStorage` keys (pending sync, search history, AI sessions, profile preferences and identity keys; theme preserved), and rotates the guest UID.
- Backend records owned by the current UID are deleted via `DELETE /api/v1/workspace/reset` when the backend is reachable; other identities' records are untouched. When the backend is unreachable, local reset still completes and the toast states that backend records could not be cleared. The landing page's older purge statement remains due the frozen-copy landing test.

## Offline / provider failure behavior verified in Phase 3
- With API requests aborted in the browser, the Projects page rendered locally mirrored records from IndexedDB with no repeated 401 loop.
- With backend running, a short search query showed validation, an injected rate-limit failure showed a recoverable error with “Try Again”, and retry reached the real no-results state. A live OpenAlex search returned 8 results.
- A partial-provider error response displayed “Some providers returned partial errors” without hiding returned results.
- Unavailable AI is reported as local AI unavailable rather than as an evidence-retrieval failure.

## Privacy expectations (current)
- No collection of contacts, browser history, or unrelated personal data as part of guest workspace features.
- Users control exported/local content they create.

## Known constraints
- If both backend APIs and local IndexedDB reads fail, some saved-paper selectors may show an empty state rather than a detailed load error.
- AI (Ollama) is optional and local; if not running, AI features show an unavailable state. Live AI output was not testable in Phase 3 because Ollama was not running.
- Guest mode does not provide cross-device sync, and dev-local tokens must not be enabled in production. Reset purges backend records for the active identity when reachable (see Reset behavior above); the frozen landing-page copy predates this change.
- External academic providers can rate-limit or time out; search requires the backend and network access to providers.