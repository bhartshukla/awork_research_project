# Academic Research Intelligence & Decision Support Platform — Implementation Record

Date: 2026-12-26
Scope: editorial landing/public redesign, 5 + 3 workspace navigation, connected workspace frontend, per-project workspace persistence, verification and known gaps.
Status: implemented and verified with mocked/unit/integration tests and a production build; no commits or pushes were made.

## 1. What changed

AWORK.RE keeps its existing account-free public research workflow (`/`, `/research`, `/research-intelligence/*` and policy pages) restyled around an editorial academic design system, and connects it to a research workspace around the authenticated API:

**Discover → Understand → Evaluate → Identify gaps → Form questions → Design methodology → Find data → Plan research → Make decisions**

The public landing page was rebuilt as an editorial academic SaaS surface (warm ivory, deep forest pine, muted brass, Newsreader/Arimo, research-interface previews). All previews are explicitly labelled illustrative/interface previews and use real product labels and placeholders only — no invented papers, counts, findings or metrics. Supported sources shown are OpenAlex, Semantic Scholar, Crossref, PubMed, Europe PMC, arXiv and DOAJ. The research form, progress/report/evidence/export components, policy pages and shared buttons/badges/inputs were restyled with the same tokens while preserving every label, state and scientific-integrity statement. Brass and muted text tokens were darkened where needed so labels meet WCAG AA contrast on parchment and paper surfaces; automated axe checks cover the landing, report and policy pages.

The workspace has an expanded/collapsible sidebar, top bar with breadcrumbs/actions, an optional contextual right panel, mobile navigation and a **5 + 3** navigation model: primary destinations **Home**, **Discover Research**, **My Projects**, **Research Library** and **Research Planning**; secondary utilities **Saved Items**, **Recent Activity** and **Settings**. AI is secondary/contextual through `/assistant` and the project AI Assistant toggle. Pages use real workspace state and existing backend endpoints; no placeholder screens or hardcoded insights were added.

**Visual system — “Research Folio”:** `frontend/src/features/workspace/workspace.css` defines an editorial research-desk identity using warm parchment surfaces, deep pine masthead/sidebar, brass rules, serif display typography (Newsreader via `index.html`, with system serif fallbacks) and numbered navigation/index motifs. `frontend/src/features/landing/landing.css` and `frontend/src/styles/index.css` carry the same ivory/forest/brass tokens and type scale into the landing, research and policy surfaces. The redesign is presentation-layer only: every route, workspace state flow, API contract, label and scientific-integrity statement is unchanged. Key structural surfaces are the full-width masthead (`ws-masthead`), numbered sidebar (`ws-sidebar`, `ws-nav-index`), contextual “folio” right panel (`ws-folio-head`, `ws-folio-records`, `ws-folio-activity`), dashboard command/brief band and folio lists, project-workspace title cover with wrapping tab index (`ws-project-cover`, `ws-tablist`), project portfolio cards/toolbar, scope band shared by project-scoped pages (`ws-scope-band`), and restyled shared primitives in `WorkspaceUi.tsx` and `frontend/src/components/ui`.

### Routes

| Route | Screen |
| --- | --- |
| `/` | Editorial landing page (hero, workflow, capabilities, evidence, workspace preview, AI positioning, supported sources, FAQ, final CTA, footer) |
| `/research` | Account-free public research workflow and 10-section report |
| `/research-limitations`, `/privacy`, `/terms` | Editorial policy pages |
| `/dashboard` | Home dashboard |
| `/discover` | Discover Research (Literature Search / Gap & Intelligence Analysis tabs, `?tab=literature\|gaps`) |
| `/projects` | My Projects (grid/list, search, filter, sort, create/edit/archive/delete) |
| `/projects/:projectId?tab=...` | Project workspace with 8 numbered tabs plus contextual AI Copilot (`?tab=copilot`) |
| `/library` | Research Library |
| `/planning` | Research Planning |
| `/saved` | Saved Items |
| `/activity` | Recent Activity |
| `/settings` | Settings (identity, export, AI recheck, reset workspace) |
| `/assistant` | AI Research Assistant (secondary/contextual) |

Legacy route aliases redirect: `/literature` → `/discover?tab=literature`; `/gap-explorer` and `/landscape` → `/discover?tab=gaps`; `/questions`, `/methodology`, `/datasets` → `/projects`; `/copilot` → `/assistant`. The catch-all redirects to `/`.

### Project workspace tabs

`overview | literature | evidence | gaps | questions | methodology | datasets | plan` (numbered `01`–`08`), plus contextual `copilot` via `?tab=copilot` or the AI Assistant toggle.

- Tabs are synced with `?tab=`; unknown values fall back to Overview; arrow/Home/End keyboard navigation is supported.
- Literature tab embeds the real Literature Discovery search locked to the current project.
- Project selection on cross-project pages uses `?project=` and defaults to the most recently updated non-archived project.

## 2. Capabilities by stage

### Shell, identity and shared state
- `ApplicationShell` renders the masthead (breadcrumbs, AI status pill, quick-create, context-panel toggle, notifications, settings/avatar), collapsible numbered desktop sidebar, mobile drawer and optional contextual right “folio” panel; all are wired to the workspace provider. `DashboardPage`, `ProjectWorkspacePage`, `ProjectsPage`/`ProjectCard`, `ProjectScopePage` and the shared `WorkspaceUi` primitives follow the “Research Folio” visual system.
- Sidebar collapse and right-panel visibility persist in `localStorage` (`awork.workspace.sidebar.collapsed.v1`, `awork.workspace.rightpanel.open.v1`).
- The workspace provider loads projects, papers, notes, reports, gap summaries/details, activity, AI status and project workspaces with partial-failure handling: fatal error + Retry when projects fail; non-blocking warning when a secondary source fails.
- Guest identity is stored in `localStorage` (`awork.workspace.identity.v1`) and sent as a local-development `dev-local:` bearer token. Backend rules: accepted only when `APP_ENV != production` and Firebase is unconfigured. Settings reset rotates the identity and clears its records.

### Dashboard and projects
- Dashboard counts are derived from loaded records: active/archived projects, saved papers, evidence excerpts, gap candidates, selected questions and tasks.
- “Continue your research journey” validates the topic locally before routing to gap analysis.
- Recent projects, stage progress, evidence-linked insights, recent activity and next-action recommendations are derived from real records; honest empty states are shown with no data.
- Project create/edit uses validation, archive/unarchive, delete with confirmation, search, status filter, sort and grid/list views; all changes persist through `/projects`.
- Project schema additions (additive): `research_objective`, `academic_discipline`, `year_from`, `year_to`, `research_stage`.

### Literature Discovery
- Uses `GET /research/search` and `GET /research/providers` with provider, year range, author (where supported by the provider), open-access filter, sort (`relevance`, `year_desc`, `citations_desc`) and pagination.
- Results show provider errors/partial warnings, provenance labels and save-to-library actions with duplicate handling.
- In the project tab, the target project is locked and results are linked to that project.

### Gap Explorer and Evidence
- Runs real persistent analyses through `POST /gap-explorer/analyses` (project-scoped or global) with validation and a locked project target in project context.
- Refresh calls `POST /gap-explorer/analyses/{id}/refresh`; provider health uses `GET /gap-explorer/providers/health`.
- Save findings creates a research note (`save-notes`), create report uses `create-report`, and suggested questions are saved only on explicit click.
- Evidence tab and drawer show verbatim excerpts with provenance. Abstract-only/truncated excerpts are marked **Needs verification**; contrary evidence is labelled; insufficient-evidence analyses render an explanation and no invented excerpts/gaps/questions.
- AI checkbox is only usable when AI status is available; requests force `use_ai: false` otherwise.

### Questions and Methodology
- Manual and analysis-suggested questions are validated (minimum 20 characters, generic patterns rejected). Suggestions are never auto-saved.
- Selecting a question requires an explicit review modal with a selection reason (at least 5 characters).
- Methodology has structured fields with dirty-state tracking, discard and explicit **Save methodology**. Optional AI advice (`/ai/chat`, `task_type: "methodology_advice"`) is labelled as an AI suggestion and is never applied automatically.

### Datasets
- Dataset candidates are stored in the project workspace with title, source, URL, description, population, variables, license, access requirements, suitability, notes and status (`candidate`, `verified`, `rejected`).
- URL validation accepts blank or `http(s)://...`; manual candidates default to `origin: "manual"`, analysis-derived rows use `origin: "analysis_facet"`.
- “Observed mentions” come from `coverage_analysis.datasets` in linked analyses, are labelled corpus-observed, and require review to become candidates. Availability is never inferred.

### Research Planning
- Milestones and tasks (priority, status, due date, notes, prerequisites, milestone link) persist in the project workspace.
- Prerequisite editing prevents self-dependencies and dependency cycles; status cycling and timeline views are derived from saved records.
- Decision log supports manual entries plus accept/reject/reset-to-saved/delete with confirmation. Workspace tasks add optional `depends_on` and `milestone_id`; legacy tasks default to `[]` and `null`.
- Optional AI plan suggestions (`/ai/chat`, `task_type: "research_plan"`) are parsed and shown as unchecked choices; they are added only after clicking **Approve and add N selected tasks** and carry AI-origin notes.

### AI Research Copilot
- Seven modes: topic evaluation, literature intelligence, gap evaluation, question critique, methodology advice, critical review and recommendations.
- Context is built only from the current project's linked papers (≤12), linked analyses (≤4), selected questions, methodology, datasets, plan/decisions summary and notes/reports counts.
- Sending is blocked when AI is unavailable; literature intelligence additionally requires at least one linked paper.
- Conversations stay local until explicitly saved into `copilot_threads`; delete requires confirmation.
- A recommendation can be saved as a pending decision (`status: "suggested"`, `source: "ai_copilot"`); it does not modify any other project data.

### Research Landscape
- Charts are computed only from retrieved gap-analysis records: publication-year trends, themes, method cues, population cues, evidence coverage and research directions, with counts, labels, tooltips and empty states.
- No semantic inference or relationships are fabricated; when no analysis exists, an empty state links to Gap Explorer.

### Library, Activity and Settings
- Reference Library: search, reading/importance filters, project filter, sort, mark read/important, notes/tags/project links, formatted citations from stored metadata, and confirmed removal.
- Activity History: action-type, entity-type, search and date filters; links to related records; backend refresh; honest empty state.
- Settings: identity/AI/provider state, JSON export (`/workspace/export`) including project workspaces, AI recheck, and confirmed full reset (`/workspace/reset`) with guest-identity rotation.

### Provenance and scientific integrity
- Shared labels follow the existing report rules: potential gap candidates scoped to the retrieved corpus, “not proof of absence”, “Verified by me” for researcher assertions, and “AI suggestion · not evidence” / “Rule-based suggestion · verify before use”.
- `AIInsightCard` distinguishes `ai`, `rule` and `system` origins and renders an unavailable notice when AI is required but offline.
- No generated record is treated as verified evidence merely because AI or a rule produced it.

## 3. Backend changes

- `backend/app/schemas/project.py`: additive project fields listed above.
- `backend/app/schemas/project_workspace.py`: new workspace document schema (`methodology`, `datasets`, `tasks`, `milestones`, `decisions`, `selected_questions`, `copilot_threads`) with validation constraints (for example task/milestone title lengths, decision recommendation length).
- `backend/app/api/v1/project_workspace.py`:
  - `GET /projects/{project_id}/workspace` — requires an owned project; returns a safe empty workspace when none is stored.
  - `PUT /projects/{project_id}/workspace` — validates payload, persists with ownership isolation, records a `workspace_updated` activity event.
- `backend/app/api/v1/projects.py`: project updates are activity-logged; deleting a project removes its workspace document.
- `backend/app/api/v1/workspace.py`: export includes `project_workspaces`; reset clears `project_workspaces` and `research_projects`.
- `backend/app/api/router.py`: registers the workspace router.
- Existing public research endpoints and existing authenticated endpoints are unchanged; workspace JSON endpoints extend the existing user-scoped repository layer.

## 4. Dependencies and environment

No new runtime or test dependencies were added for this phase.

### Frontend
- Existing: React 18, React Router 7, Axios, Lucide icons, Tailwind CSS 4, Vite 6, TypeScript 5.7.
- Existing test/tooling: Vitest 3 + jsdom + Testing Library, ESLint 9, Playwright.
- Relevant environment variables (`frontend/.env.example`):
  - `VITE_API_BASE_URL` — API origin, default `http://localhost:8000/api/v1`.
  - `VITE_APP_ENV` — app environment label.
  - `VITE_SITE_URL` — public origin for canonical/social metadata and sitemap generation (sitemap skipped when unset).
- Browser storage keys: `awork.workspace.identity.v1`, `awork.workspace.sidebar.collapsed.v1`, `awork.workspace.rightpanel.open.v1`.

### Backend
- Existing: Python/FastAPI/Pydantic; tests use pytest; optional Redis and Firebase packages follow the existing requirements files.
- Workspace-relevant variables (`backend/.env.example`):
  - `APP_ENV` — must not be `production` for local `dev-local:` guest tokens.
  - `CORS_ORIGINS` — allowed frontend origins.
  - `FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT_PATH` — when configured, real Firebase tokens are required instead of dev tokens.
  - `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `AI_MAX_CONCURRENT_REQUESTS`, `AI_TIMEOUT_SECONDS` — optional local AI for copilot/methodology/plan suggestions; off by default and never required.
  - Provider and retrieval tuning (`OPENALEX_API_KEY`, `SEMANTIC_SCHOLAR_API_KEY`, `UNPAYWALL_EMAIL`, `CORE_API_KEY`, `NCBI_API_KEY`, `NCBI_EMAIL`, `PROVIDER_*`, `FULLTEXT_*`, `GAP_MAX_PAPERS`) and public research settings (`PUBLIC_RESEARCH_*`, `RATE_LIMIT_*`, `REDIS_URL`) remain as documented in `backend/.env.example` and `docs/ENVIRONMENT_CONFIGURATION.md`.
- `docs/API_DOCUMENTATION.md` documents the new workspace endpoints and now notes that the workspace UI consumes the authenticated API.

## 5. Verification

All commands were run from `frontend/` or `backend/` as indicated.

| Check | Command | Result |
| --- | --- | --- |
| Frontend TypeScript | `npx tsc -b --pretty false` | Passed |
| ESLint | `npm run lint` | Passed (0 errors, 0 warnings) |
| Vitest (all) | `npx vitest run` | 8 files, 67 tests passed (33 in `workspacePlatform.test.tsx`, including library, activity, settings and gap-explorer run flows; 8 landing, 11 research page, 4 report, 3 policy) |
| Production build | `npm run build` | Passed; 1,742 modules; route-level code splitting; main shared JS chunk 307.67 kB (gzip 100.61 kB), index CSS 101.63 kB (gzip 19.83 kB) |
| Backend pytest | `.\.venv\Scripts\python.exe -m pytest -q` | 111 passed, 2 skipped (including `test_project_workspace.py` ownership/isolation/additive-field/export/reset coverage) |
| Playwright E2E | `npm run test:e2e` | 9 passed, 1 skipped (live public research spec is opt-in/live-only); includes axe accessibility checks on landing, report and policy pages plus desktop/mobile/tablet overflow checks |
| Visual review | Playwright screenshot QA at desktop 1440 px, tablet 820 px and mobile 390 px | Reviewed landing (desktop/mobile/tablet), public report (desktop/mobile), and populated workspace surfaces including dashboard, Discover (Literature and Gap views), projects, project workspace tabs, library, planning, saved items, activity, settings, assistant and policy pages; no console errors and no horizontal overflow. QA scripts/artifacts were not kept in the repo. |

Build note: `node scripts/generate-sitemap.mjs` skipped sitemap generation because `VITE_SITE_URL` is unset in this workspace.

## 6. Known gaps and limitations

1. **Not verified against live external services.** Firebase, local Ollama, Redis/Docker, live academic providers and production deployment were not configured here. The workspace, copilot and planning AI flows are verified with mocked workspace APIs and unit/integration fixtures; backend tests cover the real server-side endpoints separately.
2. **Workspace browser E2E is a shell/navigation smoke suite.** Playwright covers the mocked empty-state workspace shell, 5+3 navigation, Discover/Saved navigation and mobile/tablet overflow. Populated project/tab CRUD flows (create/edit/archive/delete, evidence, planning, AI, modals and exports) are covered by Vitest/jsdom integration tests, not full browser E2E.
3. **Guest identity is a local-development mechanism.** There is no sign-in UI. `dev-local:` tokens are rejected in production, and configured production deployments must supply a real Firebase identity/token through the same client hook. The guest identity gives per-browser isolation, not secure user accounts.
4. **Persistence is a single project workspace document.** Datasets, selected questions, methodology, planning and copilot threads live in one JSON document saved with `PUT`; writes are last-write-wins and there is no cross-tab conflict resolution, history, thread search or attachment support.
5. **No dedicated backend for dataset discovery or landscape analysis.** Dataset “observed mentions” derive from `coverage_analysis.datasets` in gap analyses; Research Landscape charts derive from the latest relevant gap-analysis corpus. There is no separate semantic clustering, citation-network or external dataset-catalog integration.
6. **AI is optional and off by default.** Methodology advice, plan suggestions, question ideas and copilot answers require a configured local Ollama endpoint. Without it the UI blocks send actions and shows explicit unavailable notices; deterministic gap/evidence tools remain usable.
7. **Gap analyses run synchronously.** Client requests for run/refresh use a 150-second timeout; there is no background job UI for workspace gap analyses.
8. **Bundle size.** Route-level lazy loading is in place; the main shared JS chunk is 307.67 kB (100.61 kB gzip). Further vendor splitting remains an optional optimization.
9. **Workspace frontend and backend are tested in isolation.** Frontend tests use `workspaceApiMock`; backend tests use FastAPI test clients. A live contract smoke test against a running backend is still advisable before release.
10. **Some older docs predate the workspace.** Historical audit/report documents in `docs/` describe the earlier public-only product; this file and `README.md` describe the current implementation. `docs/API_DOCUMENTATION.md` was updated for the workspace endpoints.

## 7. Recommended next steps

- Configure a staging environment with Firebase auth, live providers, Redis and optionally Ollama, then run live contract/E2E smoke tests for workspace creation, gap analysis, planning and copilot.
- Extend Playwright E2E from the workspace shell/navigation smoke suite to populated project CRUD, project tabs, modals and export flows.
- Add real authentication UI/token refresh for production and, if multi-tab editing matters, versioned workspace updates or conflict detection.
- Consider further vendor chunk splitting and moving long gap analyses to a background job status flow.
