# Security Review & API Integration Status

## Security & Ownership Controls
- **Backend CORS:** Allows `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS` across configured origins (`5173`/`5174` in local dev).
- **Public Research API:** Ephemeral jobs with SHA-256 hashed session tokens compared in constant time (`secrets.compare_digest`), 404 on unknown/invalid tokens, 413 body size limit, sliding-window rate limiting, and `Cache-Control: no-store`.
- **Workspace Persistence:** `UserScopedRepository` enforces `userId` isolation across Firestore and `dev_store.json`; `firestore.rules` includes `project_workspaces` ownership rules.
- **Remaining Production Blocker:** Wire Firebase JS SDK (`firebase/auth`) Google Sign-In UI in `workspaceIdentity.ts` before public multi-user workspace deployment (`dev-local:` tokens are blocked in `APP_ENV=production`).

