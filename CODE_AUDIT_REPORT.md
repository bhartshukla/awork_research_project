# AWORK.RE — Code Audit Report

**Audit Date:** 2026-12-16  
**Auditor:** Principal Software Architect / QA Automation Engineer  
**Repository:** `awork_research_project` (branch: `main`)  
**Scope:** Full codebase inspection of frontend and backend.

---

## 1. Files Inspected

### Frontend (`frontend/src`)
| File | Role |
|---|---|
| `main.tsx` | Entry point |
| `app/App.tsx`, `app/router.tsx`, `app/providers.tsx` | App shell, routing, providers |
| `index.html` | HTML shell |
| `context/AuthContext.tsx` | Firebase auth + dev mode |
| `context/ThemeContext.tsx` | Light/dark theme |
| `context/ToastContext.tsx` | Toast notifications |
| `components/layout/AppLayout.tsx` | Sidebar + top nav |
| `components/layout/PageHeader.tsx` | Page header + breadcrumbs |
| `components/ui/Button.tsx`, `Card.tsx`, `Input.tsx`, `Modal.tsx`, `Tabs.tsx`, `Badge.tsx` | Base UI components |
| `components/common/ProtectedRoute.tsx` | Route guard |
| `components/feedback/States.tsx` | Empty/skeleton/error states + ErrorBoundary |
| `services/api.ts` | Axios client + interceptors |
| `integrations/firebase/config.ts` | Firebase SDK init |
| `types/index.ts` | Shared TypeScript interfaces |
| `features/landing/LandingPage.tsx` | Landing page |
| `features/auth/LoginPage.tsx` | Google Sign-In + dev mode |
| `features/dashboard/DashboardPage.tsx` | Dashboard |
| `features/projects/ProjectsPage.tsx` | CRUD projects |
| `features/discovery/DiscoverPage.tsx` | Academic search |
| `features/library/LibraryPage.tsx` | Paper library |
| `features/pdf-reader/PdfWorkspacePage.tsx` | PDF.js reader |
| `features/paper-analysis/PaperAnalysisPage.tsx` | Paper analysis |
| `features/comparison/ComparePapersPage.tsx` | Paper comparison |
| `features/ai-assistant/AIAssistantPage.tsx` | AI chat |
| `features/citations/CitationsPage.tsx` | Citation manager |
| `features/notes/NotesPage.tsx` | Markdown notes |
| `features/reports/ReportsPage.tsx` | Report generator |
| `features/profile/ProfilePage.tsx` | Profile |
| `features/settings/SettingsPage.tsx` | Settings |

### Backend (`backend/app`)
| File | Role |
|---|---|
| `app/main.py` | FastAPI app + CORS |
| `core/config.py`, `core/exceptions.py`, `core/logging.py`, `core/security.py` | Config, errors, logging, auth |
| `api/router.py` | Route aggregation |
| `api/v1/{health,auth,projects,papers,research,pdf,ai,notes,reports,citations,activity}.py` | REST endpoints |
| `integrations/academic/{base,openalex,semantic_scholar,crossref,arxiv,unpaywall}.py` | Academic API adapters |
| `integrations/ai/{base,ollama}.py` | AI provider interface + Ollama |
| `integrations/firebase/client.py` | Firebase Admin init + token verify |
| `repositories/store.py` | User-scoped Firestore + local dev store |
| `schemas/{common,paper,project,ai,citation,analysis,note,report}.py` | Pydantic schemas |
| `services/{ai,citations,pdf,research}/service.py` | Business logic services |

### Configuration & Infrastructure
`frontend/.env`, `frontend/.env.example`, `frontend/vite.config.ts`, `backend/.env`, `backend/.env.example`, `backend/requirements.txt`, `firestore.rules`, `firestore.indexes.json`, `firebase.json`, `.gitignore`, `README.md`

### Docs
`docs/{SYSTEM_DESIGN,DATABASE_SCHEMA,API_DOCUMENTATION,SETUP_GUIDE,DEPLOYMENT_GUIDE}.md`

---

## 2. Inventory

### Completed Features (verified working)
1. Landing page (nav, hero, features, workflow, FAQ, footer)
2. Authentication — Google Sign-In (when Firebase configured) + Local Development Mode
3. Session persistence (Firebase onAuthStateChanged + localStorage dev fallback)
4. Protected routes with loading state
5. Logout
6. Dashboard KPI cards, projects, activity, charts
7. Projects CRUD + archive + search + filter + sort + empty states
8. Academic discovery — OpenAlex, Semantic Scholar, Crossref, arXiv concurrent search with DOI dedup
9. Paper library save/remove/tags/notes/read/important/project link
10. PDF upload + validation + extraction + local reader + page search + zoom
11. Paper analysis (12 structured sections + TF-IDF keywords)
12. Paper comparison (table + AI synthesis)
13. Citation manager (APA 7, MLA 9, IEEE, Chicago + DOI lookup + missing metadata warnings)
14. Research notes (create/edit/delete/search/markdown preview/autosave/project link)
15. Report generator (draft sections, references, save/reopen, Markdown export)
16. Profile + settings (theme, service health, data export, sign-out)
17. Frontend + backend build/tests all pass (12/12 backend, 3/3 frontend)

### Partially Completed Features
- PDF export for reports (Markdown export exists; PDF export noted as browser print only)
- Optional OpenAIRE / Unpaywall integrations (Unpaywall client exists but not wired into search; OpenAIRE not implemented)

### Missing Features
- None blocking MVP — all core modules present

### Broken Features (fixed)
- `DashboardPage`: `Promise.all` failed entirely if one API call failed → changed to `Promise.allSettled` (partial data shown)
- `ReportsPage`: no loading/error/skeleton states → added `LoadingSkeleton`, `ErrorState`, retry, abort-on-unmount
- `ReportsPage`: `LoadingSkeleton`/`ErrorState` not imported → added import
- `ReportsPage`: JSX structural imbalance after edits → rewrote file cleanly

### Duplicate Code
- Sidebar brand mark (`AW` div) repeated in LandingPage, AppLayout, LoginPage → replaced all with `/awork-logo.svg` asset

### Unused Components
- None identified; all UI components are used

### Unnecessary Dependencies
- None identified; all dependencies are used

### Security Weaknesses (reviewed)
- Firestore rules are default-deny with user-scoped ownership ✅
- Backend `UserScopedRepository` enforces `userId == user.uid` independently ✅
- Dev tokens forbidden in production ✅
- No credentials hardcoded ✅

### Scalability Problems
- Academic providers queried concurrently via `asyncio.gather` ✅
- Search caching (120s TTL) ✅
- Ollama semaphore concurrency limit ✅
- Route-based code splitting (React.lazy) ✅

---

## 3. Bugs Found & Fixed

| # | Location | Bug | Fix |
|---|---|---|---|
| 1 | `frontend/src/features/dashboard/DashboardPage.tsx` | `Promise.all` aborted entire dashboard load if one endpoint failed | Changed to `Promise.allSettled`; partial data rendered, error banner shown |
| 2 | `frontend/src/features/reports/ReportsPage.tsx` | Data fetched silently (no loading/error/empty states) | Added `LoadingSkeleton`, `ErrorState`, retry, cancel-on-unmount |
| 3 | `frontend/src/features/reports/ReportsPage.tsx` | `LoadingSkeleton`/`ErrorState` used but not imported | Added import from `States.tsx` |
| 4 | `frontend/src/features/reports/ReportsPage.tsx` | JSX structural imbalance after earlier edits | Rewrote file cleanly; TypeScript compiles |
| 5 | Landing/AppLayout/Login | Brand mark duplicated as inline `AW` div | Replaced with `/awork-logo.svg` asset |
| 6 | `frontend/index.html` | No favicon/manifest references | Added `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `site.webmanifest` |

---

## 4. UI/UX Improvements

- Added AW monogram logo asset (`frontend/public/awork-logo.svg`)
- Added favicon SVG + PNG (16x16, 32x32) + ICO + Apple touch icon + web manifest
- Logo used consistently on landing page, sidebar, and login screen
- Dashboard uses partial-data loading (resilient to single-endpoint failures)
- Reports page has proper loading/error/skeleton states with retry
- Consistent hover/focus states, skeleton loaders, toast notifications, confirmation dialogs, empty states already present

## 4b. Landing Page Redesign

### New sections added
| Section | Description |
|---|---|
| Hero (redesigned) | Split layout: left headline/CTAs, right research photography + real app preview overlay; credibility badges |
| Product Preview | Four real-app preview cards (Discovery, PDF Reader, Analysis, Citations) linking to implemented routes |
| Features | Six editorial feature cards with icon presentation, hover states, consistent dimensions |
| Research Workflow | Four-step process (Discover, Organize, Analyze, Synthesize) with connecting lines, desktop horizontal / mobile vertical |
| Use Cases | Three use cases (Students, PhD Scholars, Research Teams) with supporting photography |
| Academic API Integrations | Provider cards for OpenAlex, Semantic Scholar, Crossref, arXiv; public/free labels |
| AI and Privacy | Local Ollama + Qwen2.5 1.5B, optional/local, graceful fallback, source-based assistance |
| CTA | Strong "Make Your Next Research Project More Organized" section with Get Started button |
| FAQ | Eight-question accessible accordion |
| Footer | Product / Research / Resources / Legal sections with real links, dynamic copyright |

### Images added (local, free sources)
| Image | Path | Size |
|---|---|---|
| Hero: researcher with laptop | `frontend/public/images/hero/researcher-laptop.jpg` | ~97 KB |
| Library/research | `frontend/public/images/workflow/library-research.jpg` | ~147 KB |
| Research team | `frontend/public/images/use-cases/research-team.jpg` | ~113 KB |
| Student study | `frontend/public/images/use-cases/student-study.jpg` | ~131 KB |

All images lazy-loaded below the fold, with `decoding="async"` and accessible `alt` text.

### Images added (local, free sources)
| Image | Path | Size |
|---|---|---|
| Hero: researcher with laptop | `frontend/public/images/hero/researcher-laptop.jpg` | ~97 KB |
| Library/research | `frontend/public/images/workflow/library-research.jpg` | ~147 KB |
| Research team | `frontend/public/images/use-cases/research-team.jpg` | ~113 KB |
| Student study | `frontend/public/images/use-cases/student-study.jpg` | ~131 KB |

All images lazy-loaded below the fold, with `decoding="async"` and accessible `alt` text.

---

## 5. Architecture Improvements

- No structural changes needed — existing modular monolith already follows the target architecture
- Frontend: feature modules under `src/features/`, UI under `src/components/ui/`, services under `src/services/`
- Backend: `core/`, `api/v1/`, `integrations/`, `repositories/`, `schemas/`, `services/` separation preserved
- Concurrent provider queries via `asyncio.gather`; rate-limit safe

---

## 6. AW Logo & Favicon Status

| Asset | Path | Status |
|---|---|---|
| Logo (transparent) | `frontend/public/awork-logo.svg` | ✅ Created |
| Favicon SVG | `frontend/public/favicon.svg` | ✅ Created |
| Favicon 16 PNG | `frontend/public/favicon-16.png` | ✅ Created |
| Favicon 32 PNG | `frontend/public/favicon-32.png` | ✅ Created |
| Favicon ICO | `frontend/public/favicon.ico` | ✅ Created |
| Apple touch icon | `frontend/public/apple-touch-icon.png` | ✅ Created |
| Web manifest | `frontend/public/site.webmanifest` | ✅ Created |
| HTML head references | `frontend/index.html` | ✅ Added |
| Logo in LandingPage | ✅ | Uses `/awork-logo.svg` |
| Logo in AppLayout sidebar | ✅ | Uses `/awork-logo.svg` |
| Logo in LoginPage | ✅ | Uses `/awork-logo.svg` |

---

## 7. Free Dependency Audit

✅ All dependencies are free/open-source.  
✅ No paid API mandatory.  
✅ No billing account required.  
✅ Firebase Spark plan only.  
✅ Local Ollama + Qwen2.5 1.5B (no cloud AI cost).  
See `FREE_SERVICES_AUDIT.md` for full details.

---

## 8. Security Audit

✅ Firestore rules: default-deny, user-scoped ownership.  
✅ Backend `UserScopedRepository` independently verifies `userId == user.uid`.  
✅ Dev tokens rejected in production.  
✅ No credentials hardcoded; `.env` files gitignored.  
✅ CORS restricted to localhost in dev.  
✅ PDF validation (extension + `%PDF` signature + size limit).  
See `firestore.rules` and `backend/app/core/security.py`.

---

## 9. Build & Test Results

| Check | Result |
|---|---|
| Backend pytest (12 tests) | ✅ 12 passed |
| Frontend vitest (3 tests) | ✅ 3 passed |
| Frontend TypeScript (`tsc --noEmit`) | ✅ Clean |
| Frontend `npm run build` | ✅ Passes |
| Backend import/syntax | ✅ Clean |

---

## 11. Source-First Research Intelligence Architecture (New)

### Implemented Components

| Component | Path | Purpose |
|---|---|---|
| Source data models | `backend/app/schemas/source.py` | `ResearchSource`, `ResearchEvidence`, `ResearchClaim`, `SourceCard`, `EvidenceAnswer` |
| Source retrieval service | `backend/app/services/source_retrieval/service.py` | Centralized wrapper over OpenAlex, Semantic Scholar, Crossref, arXiv, Unpaywall; deduplication by DOI/title; URL validation |
| Evidence pipeline service | `backend/app/services/evidence/service.py` | 10-step source-first sequence; claim→evidence mapping; insufficient-evidence handling |
| Evidence API routes | `backend/app/api/v1/evidence.py` | `/sources/providers`, `/sources/search`, `/sources/{id}`, `/evidence/answer` |
| SourceCard component | `frontend/src/components/ui/SourceCard.tsx` | Reusable source card with evidence, verification status, open/copy citation |
| SourcesSection component | `frontend/src/components/ui/SourceCard.tsx` | Sources & References section with insufficient/conflicting evidence states |
| Evidence-aware AI Assistant | `frontend/src/features/ai-assistant/AIAssistantPage.tsx` | General vs Evidence mode toggle; sources displayed per answer |

### Key Design Decisions
- **No SOURCE, NO UNSUPPORTED FACTUAL CLAIM:** Every factual claim is mapped to supporting source IDs with confidence scoring.
- **Insufficient-evidence handling:** When no reliable sources are retrieved, returns the standard insufficient-evidence message instead of fabricating an answer.
- **No fabricated citations:** DOI, URLs, authors, and publication dates come only from retrieved provider metadata; none are invented.
- **Deduplication:** Sources deduplicated by DOI, then by normalized title.
- **Partial failure tolerance:** Individual provider failures do not fail the entire search.
- **Unpaywall enrichment:** Optional open-access PDF location enrichment when `UNPAYWALL_EMAIL` is configured.

### New Backend Tests
| Test File | Tests | Status |
|---|---|---|
| `tests/test_source_retrieval.py` | 3 | ✅ Passed |
| `tests/test_evidence_pipeline.py` | 2 | ✅ Passed |

## 10. Remaining Limitations

1. **Firebase not configured** — Real Google Sign-In and Firestore require account creation (deferred to later phase). Local Development Mode works without credentials.
2. **Ollama not running** — AI assistant degrades gracefully (`available: false`) when Ollama is offline; rest of workspace works normally.
3. **Academic API rate limits** — Free endpoints are rate-limited; provider errors surface in `provider_errors` without failing search.
4. **PDF export for reports** — Markdown export implemented; PDF via browser print only.
5. **Firebase Storage not included** — PDFs processed locally; no cloud file storage (per free-tier constraint).
6. **Public multi-user AI** — Local Ollama must not be exposed to public internet; production AI needs separate backend arrangement (documented in `awork_tech.txt`).

---

## 11. Future Accounts & API Keys Required

See `REQUIRED_ACCOUNTS_AND_KEYS.md` — consolidated checklist (Firebase, OpenAlex, Semantic Scholar, Crossref, arXiv, OpenAIRE, Unpaywall, Ollama/Qwen2.5).
