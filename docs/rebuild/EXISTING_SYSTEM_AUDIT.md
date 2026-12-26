# Existing System Audit (`AWORK.RE`)

## Classification of Existing Capabilities

| Component / Feature | Classification | Notes |
| --- | --- | --- |
| Public Research Intelligence API (`/api/v1/research-intelligence/*`) | **Working and reusable** | Ephemeral session-token jobs, Memory/Redis store, rate limiting, 10-section Markdown/JSON export. |
| Academic Provider Connectors (8 providers + Unpaywall) | **Working and reusable** | OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed, CORE, DOAJ, Unpaywall DOI lookup. |
| Deterministic Evidence & Gap Engine (`gap_explorer/`) | **Working but needs improvement** | Strong provenance & anti-fabrication rules; `service.py` (1,921 LOC) and `mining.py` (2,476 LOC) are large and should stay modular. |
| Project & Workspace Persistence (`/projects`, `/projects/{id}/workspace`, `/papers`, `/notes`, `/reports`) | **Working and reusable** | Enforces `userId` ownership via `UserScopedRepository` (Firestore or `dev_store.json`). |
| Ollama Local AI Integration (`qwen2.5:1.5b`) | **Working and reusable** | Off by default for public; validated against retrieved `paper_id`s; honest unavailable states. |
| Authentication & Security (`security.py`, `firestore.rules`) | **Requires security review / Incomplete UI** | Backend supports Firebase ID tokens + strict `dev-local:` guard; frontend lacks Firebase Auth Sign-In UI. |
| CORS & Dev Port Configuration (`main.py`, `config.py`) | **Fixed during audit** | Added `"PUT"` to `allow_methods` and `5174` origins for Vite fallback port. |
| Frontend Bundle & Routing (`router.tsx`) | **Improved** | Converted to `React.lazy` + `Suspense`, reducing main bundle from 837.70 kB to ~307 kB. |
| Research Library Collections & Paper Comparison | **Incomplete -> Implementing** | Adding side-by-side paper comparison in Discover and collections in Library. |

