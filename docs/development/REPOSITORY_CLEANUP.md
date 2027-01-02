# Repository cleanup report

## Starting point and protection

The Desktop checkout and GitHub `main` were at `f30858e`. The Desktop checkout had 19 modified tracked files and eight untracked files from Stage 3. An ignored backup was verified against all 27 working changes and 43 local validation artifacts. The cleanup runs on `chore/repository-cleanup` in an isolated checkout inside the project's local data directory. The original worktree, unpublished Stage 3 work, provider configuration, and private review materials are preserved.

## Repository inventory and decisions

| Area | What was inspected | Decision |
| --- | --- | --- |
| Backend | FastAPI router registrations, provider registry, request limits, schemas, corpus and dataset services | Retained the existing application entry point and runtime boundaries. Fixed coalescing so distinct request identities do not contend on the same cache lock. |
| Frontend | React entry point, route tree, layouts, landing and research features, session migration code, build configuration and public assets | Retained the shared research feature directory because corpus, session, evidence and comparison are coupled. The separate Research Tools implementation and navigation are already absent. |
| Persistence | IndexedDB session code, LocalStorage preferences, session imports and exports, contact storage | Retained browser-local research storage and the existing optional, private contact inbox. |
| Dependencies | Frontend imports, test and build tooling, lockfile, Python imports and runtime requirements | Removed TanStack React Query and its query-core dependency. The only reference was an unused root provider. Retained frontend CSS, build and test dependencies and backend HTTP, TLS, ASGI, validation and test requirements. |
| Tests and fixtures | Backend provider contract fixtures, API integration tests, frontend route and workflow tests | Retained all tests and fixtures. Made the circuit recovery regression cover a cache-lock collision deterministically. |
| Scripts | Benchmark capture, offline reranking, case definitions and report rendering | Retained their CLI entry points. The benchmark now defaults to ignored output and requires a fresh report path, preserving historical captures. |
| Configuration | Ignore rules, environment templates, Python metadata, frontend TypeScript/Vite/Tailwind/PostCSS files and GitHub Actions | Added EditorConfig, protected environment variants at any level and retained public examples and current build settings. CI continues to verify pull requests into main. |
| Documentation | Setup, deployment, source lists, architecture and evidence guides, product status, prior briefs and historical audits | Moved 20 documents into architecture, development, operations and archive sections. Kept the original product brief and historical reports and repaired their relative links. The product roadmap owns current product status. |
| Generated files | Python caches, virtual environments, frontend dependencies, build output, logs and local research artifacts | Kept them out of delivery commits. The base checkout contained no tracked generated output or private review archives. |

## Resulting structure

- `backend/app/` retains the API, providers, schemas and services. Tests, contract fixtures and diagnostic scripts stay under `backend/`.
- `frontend/src/` retains the public pages, shared UI, and the research workspace with its session state, evidence and provider clients.
- `docs/product/` describes the features and tracks the next development pass. `docs/architecture/`, `docs/development/` and `docs/operations/` hold the maintained guides. `docs/archive/` preserves prior reports. The existing research verification tracker remains addressable at its original path.
- `.github/workflows/verify.yml` remains the repository's automated application check.

## Local verification

The clean npm install, production build and 78 frontend tests passed. All 112 backend tests passed, including the provider recovery regression. Production serving returned the landing, topic intake and workspace routes, the logo and favicon, and API health. An undefined API route still returned HTTP 404. The benchmark rejected attempts to overwrite a saved report. The local documentation links, Git ignore rules and staged files were checked for missing destinations, private paths and credential markers.

Start with [Application Foundation](../product/ROADMAP.md) after cleanup is merged. Production verification, real provider coverage and formal research evaluation remain separate work.
