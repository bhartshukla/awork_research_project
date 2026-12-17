# Feature Implementation Status (AWORK.RE)

Legend: **Implemented** (working in codebase), **Partially implemented**, **Demo-only**, **Requires live provider/config**, **Planned/Future**.

## Core platform
| Area | Status | Notes |
|------|--------|------|
| Public landing page | Implemented (existing) | Current landing exists; may need refinement to match full spec wording/sections. |
| App shell (sidebar/header) | Partially implemented | Current sidebar has core routes (Dashboard, Projects, Discover, Library, PDF Reader, Analysis, Compare, AI Assistant, Citations, Notes, Reports). Missing many requested modules (e.g., Trending Topics, Dataset Discovery, Methodology/Pipeline pages, Research Tools Directory, India Ethics Guide, Paper Library naming alignment). |
| Theme (light/dark) | Implemented | `ThemeContext` + toggle in header. |
| Toasts/errors | Implemented | Toast + error boundaries in use. |

## Authentication / guest mode
| Area | Status | Notes |
|------|--------|------|
| Firebase Google Sign-In | Implemented (optional) | Used when `VITE_FIREBASE_*` configured. |
| Local dev sign-in | Implemented | Dev token flow in frontend/backend when allowed. |
| Mandatory auth removal (guest access) | **Implemented (frontend routing)** | App routes no longer wrapped by `ProtectedRoute`; unauthenticated visitors get a guest profile in `AuthContext`. Landing CTAs route to `/dashboard`. |
| Guest local workspace | Implemented (core data) | Guest identity + dev-local token in `localStorage`; structured projects/papers/notes/reports are mirrored to IndexedDB with API-first fallback. Backend dev JSON store remains available when backend runs. |
| “Reset guest workspace” | Implemented | Confirmation dialog explains deletion; resets IndexedDB stores + auth/session keys and rotates guest identity. Does **not** automatically purge backend dev-store files. |

## Research modules (from prompt)
| Module | Status | Notes |
|--------|--------|------|
| Dashboard | Implemented | KPIs, quick links, charts; resilient loading with `allSettled`. |
| Research Topic Finder | Planned/Future | Not a dedicated route/page found. |
| Trending Research Topics | Planned/Future | No dedicated implementation. |
| Highly Rated Research Topics | Planned/Future | No dedicated implementation. |
| Academic Paper Discovery | Implemented | `DiscoverPage` + backend academic search providers. |
| Research Gap Explorer | Planned/Future | Not implemented as described. |
| Literature Review Assistant | Planned/Future | Partially related to AI/notes/reports, not a dedicated module. |
| Dataset Discovery & Matching | Planned/Future | No dedicated module. |
| Research Methodology Assistant | Planned/Future | No dedicated module. |
| Research Pipeline Explainer | Planned/Future | No dedicated module. |
| PDF Reader & Intelligence | Partially implemented | PDF workspace/analysis exist; needs verification against full prompt capabilities (highlights, Q&A tied to pages, etc.). |
| AI Research Assistant | Implemented (optional) | `AIAssistantPage`; uses Ollama if available; evidence-aware paths may exist via `/evidence/*`. |
| Research Project Workspace | Implemented | Projects CRUD + related features. |
| Research Tools Directory | Planned/Future | Not implemented. |
| India Research Ethics & Legal Guide | Planned/Future | Not implemented. |
| Citation Manager | Implemented | Styles + DOI lookup flows present. |
| Research Notes | Implemented | Notes page exists. |
| Research Report Generator | Implemented | Reports page exists (export flows as in code). |

## Source-first / evidence
| Area | Status | Notes |
|------|--------|------|
| Centralized source retrieval + evidence pipeline (backend) | Implemented (per tests/docs) | Evidence endpoints/services exist (`/evidence/*`, source retrieval). |
| SourceCard UI components | Implemented | Used in AI assistant flows where integrated. |

## Backend providers
| Provider | Status | Notes |
|----------|--------|------|
| OpenAlex | Implemented | Live adapter. |
| Semantic Scholar | Implemented | Live adapter (may be rate limited). |
| Crossref | Implemented | Live adapter. |
| arXiv | Implemented | Live adapter. |
| Unpaywall | Partially implemented | Client/integration present in parts; wiring depends on config. |

## Testing
- Backend pytest: see `TEST_REPORT.md` (historical snapshot) — re-run recommended after changes.
- Frontend Vitest/typecheck/build/lint: see `TEST_REPORT.md` — re-run recommended after changes.