# Guest Mode Guide (Current Phase)

AWORK.RE is designed to be usable **without mandatory Firebase Authentication** for the core guest/local workflow.

## What guest users can do
- Browse the public landing page and open the workspace (`/dashboard`) directly.
- Use the application UI without a required login screen in guest mode.
- Work with research features that call the backend using a **local guest token** (`dev-local:*`) when Firebase is not configured.
- Search academic papers using configured live providers (OpenAlex, Semantic Scholar, Crossref, arXiv) when the backend is available.

## Authentication behavior (guest)
- On first load without a Firebase session, the frontend creates/stores a guest profile in `localStorage` (key: `awork_guest_user`) with a generated guest `uid`.
- API requests attach a guest `dev-local` token so the backend can authenticate in non-production/local mode without Firebase Admin.
- **Reset guest workspace** (header/sidebar action) clears guest/dev local auth keys and creates a new guest identity; **backend local dev store data remains on disk** unless cleared separately (see repository/dev store files under `backend` temp/dev storage as implemented).

## What guest mode does **not** do
- Does **not** guarantee cross-device sync.
- Does **not** replace future authenticated mode (Firebase adapters remain in code for future activation).

## Persistence notes
- Lightweight preferences, guest/dev identity, and search history use `localStorage`.
- Structured guest research records are mirrored to **IndexedDB** (`awork_re_guest_workspace`) for: projects, papers, notes, reports, preferences, activity, datasets (store reserved for future dataset features). See `frontend/src/services/guestDb.ts` and `guestWorkspace.ts`.
- The backend remains the preferred source of truth while running; when the API is unavailable, the guest repository falls back to the IndexedDB copy so work is not silently lost on refresh.
- Backend development data may also be stored in a local JSON/dev store (see `backend/app/repositories/store.py`). Treat this as a development convenience, not production storage.

## Reset behavior
- **Reset Guest Workspace** (Settings page, or sidebar shortcut → Settings) requires confirmation and explains that it permanently deletes locally saved browser workspace data.
- Reset clears the IndexedDB stores and guest auth/session keys, then rotates the guest identity.
- Backend dev-store records under the old guest UID are **not** deleted automatically (they are scoped by UID and remain isolated).

## Privacy expectations (current)
- No collection of contacts, browser history, or unrelated personal data as part of guest workspace features.
- Users control exported/local content they create.

## Known constraints
- If backend APIs are unavailable, features show errors/empty states.
- AI (Ollama) is optional and local; if not running, AI features are unavailable.