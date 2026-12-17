# Feature Implementation Status (AWORK.RE)

**Updated:** 2026-12-17 (Phase 4 public landing page; functional module status below remains from Phase 3 QA)

Implementation legend: **Implemented**, **Partially implemented**, **Demo-only**, **Requires live provider/config**, **Planned/Future**.
QA status legend: **PASS** = tested and working, **PARTIAL** = some workflows work/others remain unverified, **FAIL** = tested and broken, **NOT TESTED** = not actually tested.

Full evidence:
- Landing page redesign and Phase 4 browser QA: `docs/PHASE_4_LANDING_PAGE_REPORT.md`
- Existing feature modules, guest mode, and source-first QA: `docs/PHASE_3_BROWSER_QA_REPORT.md`

## Core platform
| Area | Implementation status | Phase 3 QA | Notes |
|------|-----------------------|------------|-------|
| Public landing page | Implemented | **PASS** (Phase 4: 47/47) | Redesigned Phase 4 (see dedicated section below): full product-led landing page, 11 verified features with plain status labels, 5 workflow stages, source/AI/guest-data transparency, limitations, 13-item FAQ, 21 labelled illustrative previews; CTAs enter `/dashboard` for guests/signed-in users; no login/signup CTA; heading levels and anchor navigation verified |
| App shell (sidebar/header) | Partially implemented | **PASS** (existing shell) | Existing routes available on desktop and mobile nav; many prompt-specified future modules are still absent (see Planned/Future rows) |
| Theme (light/dark) | Implemented | **PASS** | Settings and header toggle verified dark/light |
| Toasts/errors | Implemented | **PASS** | Toast cap/mobile positioning improved; error boundaries present; success/error feedback verified in tested flows |

## Public landing page (Phase 4)
| Area | Implementation status | Phase 4 QA | Notes |
|------|-----------------------|------------|-------|
| Landing page (`/`) | Implemented | **PASS** | Replaced with complete public landing page: sticky navigation, hero, platform overview, problem/solution, product previews, complete feature directory, connected workflows, 5-stage research workflow, academic source ecosystem, source-first/AI/guest-data transparency, audience, limitations, FAQ, final CTA, footer |
| Landing navigation & mobile menu | Implemented | **PASS** | Exact labels Platform, Features, Workflow, For Researchers, FAQ; sticky header; mobile dialog with focus trap, Escape dismissal, scroll lock, and focus restoration verified at 375, 390, and 768 widths; no login/signup links |
| Landing feature claims | Implemented | **PASS** (truthfulness); live AI **NOT TESTED** | 11 existing features across DISCOVER, ANALYZE, ORGANIZE, CREATE, RESEARCH INTELLIGENCE with honest labels (Available; Available with limits; Available · metadata-based; Optional local AI). Planned/unimplemented modules excluded from the directory and named only as unavailable. Live AI output status remains **NOT TESTED** (Ollama offline) |
| Illustrative UI previews | Implemented | **PASS** | 21 static DOM/CSS previews (20 unique labels): hero, 4 product previews, 11 feature mini previews, 3 showcases, 2 AI-mode previews; all labelled “Illustrative UI preview” and exposed as `role="img"`; no sample papers, citations, or search results; contained at all five viewports |
| FAQ accordion | Implemented | **PASS** | 13 required topics; single-open accessible accordion with `aria-expanded`/`aria-controls`, answer regions, mouse and Enter/Space keyboard operation verified |
| SEO / social metadata | Implemented | **PASS** | Exact title and meta description; Open Graph/Twitter tags; `theme-color`; no canonical, `og:url`, `og:image`, or unsupported structured data added because no production domain/social asset is confirmed |
| Landing accessibility & reduced motion | Implemented | **PASS** (scoped checks) | One `h1`, semantic section headings, labelled sections/navigation, skip link, focus-visible outline, accessible preview labels, reduced-motion CSS verified (76/76 reveals visible with no transforms/transitions); no axe-core, screen-reader, or physical-device audit performed |
| Landing browser QA | Implemented | **PASS** | **47/47** headless Chromium checks passed at 375×812, 390×844, 768×1024, 1366×768, 1440×900; 0 overflow, 0 console errors, 0 page errors, 0 failed requests; hero CTA enters guest `/dashboard`; `/projects`, `/discover`, `/library`, `/reports`, `/settings` regression loaded |

## Authentication / guest mode
| Area | Implementation status | Phase 3 QA | Notes |
|------|-----------------------|------------|-------|
| Firebase Google Sign-In | Implemented (optional) | **NOT TESTED** | Used only when `VITE_FIREBASE_*` is configured; not exercised in guest QA |
| Local dev sign-in | Implemented | **PASS** (via guest flow) | Dev-local token flow used when Firebase is unconfigured and not production |
| Mandatory auth removal (guest access) | Implemented | **PASS** | No `ProtectedRoute` wrapper and no `/login` redirect; all 13 existing routes load directly as guest |
| Guest local workspace | Implemented (core data) | **PASS** | Guest identity + dev-local token; API-first with IndexedDB fallback verified with API aborted; structured data persists after refresh |
| Guest Workspace reset | Implemented | **PASS** | Confirmation required; cancel safe; confirm clears IndexedDB/local session keys and rotates guest UID; cleared data does not reappear; backend dev-store records under old UID are not purged by design |
| Guest profile/preferences | Implemented | **PASS** | Save + refresh persistence verified |

## Existing research modules
| Module | Implementation status | Phase 3 QA | Notes |
|--------|-----------------------|------------|-------|
| Dashboard | Implemented | **PASS** | Existing KPI cards, charts, recent activity/empty zero state, navigation and responsive layouts verified |
| Research Project Workspace | Implemented | **PASS** | Create, edit, archive/filter, delete, refresh persistence verified |
| Academic Paper Discovery | Implemented | **PASS** | Live OpenAlex search (8 results), details modal, save paper, short-query validation, recoverable 429 state/retry, no-results state, partial-provider banner verified |
| Paper Library | Implemented | **PASS** | Listing, search/filter no-match state, refresh persistence, mark read/unread, tags/metadata update verified |
| PDF Reader & Extraction | Partially implemented | **PARTIAL** | Valid PDF render/page nav/zoom/search and invalid inputs verified; fullscreen button not independently browser-verified; text selection/highlighting not implemented; PDF state not persisted across refresh |
| Paper Analysis | Implemented | **PARTIAL** | Pasted-text structured analysis, Markdown export and refresh persistence verified; uploaded-PDF analysis path not browser-tested |
| Paper Comparison | Implemented | **PARTIAL** | Two saved-paper selection + structured comparison table verified; AI comparison shows unavailable state gracefully; live AI comparison output **NOT TESTED** (Ollama offline) |
| AI Research Assistant | Implemented (optional AI) | **PARTIAL** | General Mode unavailable state; Evidence Mode source cards with working Open Source/Copy Citation actions (UI fixture); live evidence endpoint insufficient-evidence AI-unavailable state; partial-provider banner verified. Live Ollama answers/synthesis **NOT TESTED** |
| Citation Manager | Implemented | **PASS** | Load saved metadata; generate APA7/MLA9/IEEE/Chicago; copy; export `.txt`; live Crossref DOI lookup; incomplete metadata warning without fabricated fields |
| Research Notes | Implemented | **PASS** | Create, edit, manual save toast, Markdown preview, refresh persistence, delete verified |
| Research Report Generator | Implemented | **PASS** | Generate from project + selected saved-paper metadata, save, Markdown export, refresh persistence; references labelled metadata-derived |
| Profile & Settings | Implemented | **PASS** | Profile save/refresh, JSON export, theme toggle, reset confirmation/cancel/confirm verified |

## Planned/Future modules (not in existing UI; not added in Phase 3)
| Module | Status | Notes |
|--------|--------|-------|
| Research Topic Finder | Planned/Future — **NOT TESTED** | No dedicated route/page in existing UI |
| Trending Research Topics | Planned/Future — **NOT TESTED** | No dedicated implementation |
| Highly Rated Research Topics | Planned/Future — **NOT TESTED** | No dedicated implementation |
| Research Gap Explorer | Planned/Future — **NOT TESTED** | Not implemented as described |
| Literature Review Assistant | Planned/Future — **NOT TESTED** | Only related capability exists via notes/reports/AI, not a dedicated module |
| Dataset Discovery & Matching | Planned/Future — **NOT TESTED** | No dedicated module (`datasets` IndexedDB store is reserved only) |
| Research Methodology Assistant | Planned/Future — **NOT TESTED** | No dedicated module |
| Research Pipeline Explainer | Planned/Future — **NOT TESTED** | No dedicated module |
| Research Tools Directory | Planned/Future — **NOT TESTED** | Not implemented |
| India Research Ethics & Legal Guide | Planned/Future — **NOT TESTED** | Not implemented |

## Source-first / evidence
| Area | Status | Notes |
|------|--------|-------|
| Centralized source retrieval + evidence pipeline (backend) | Implemented | Backend pytest passes; live `/evidence/answer` with Ollama offline returns retrieved sources + `insufficient_evidence: true`, 0 claims, and an AI-unavailable message (not a source-retrieval failure) |
| SourceCard UI components | Implemented | **PASS** for rendered fixture: verification badge, evidence excerpt, Open Source and Copy Citation actions verified |
| Evidence Mode live answer generation | Requires Ollama/config | **PARTIAL / NOT TESTED** — unavailable/insufficient UI verified; live AI-generated evidence-backed answer unverified |
| General Mode AI output | Requires Ollama/config | **PARTIAL / NOT TESTED** — unavailable state verified; available reply code labels output as AI suggestion, not verified evidence, but available branch not runtime-tested |
| Reports/Citations integrity | Implemented | **PASS** — metadata-derived references labelled accordingly; incomplete fields warned; live DOI lookup uses Crossref metadata |

## Backend providers
| Provider | Implementation status | Phase 3 QA | Notes |
|----------|-----------------------|------------|-------|
| OpenAlex | Implemented | **PASS** (live) | Live browser discovery returned 8 deduplicated results; live evidence probe retrieved 3 sources; transient upstream timeouts/rate limits still possible |
| Semantic Scholar | Implemented | **NOT TESTED** (final browser run) | Enabled in app; known to rate-limit (historical probe observed 429) |
| Crossref | Implemented | **PASS** (live DOI lookup) | Live `/citations/lookup` populated traceable metadata for a real DOI |
| arXiv | Implemented | **NOT TESTED** (live in final browser run) | Adapter present; not exercised live in final QA |
| Unpaywall | Partially implemented | **NOT TESTED** | Enrichment wiring depends on config/network; not isolated in browser QA |
| Ollama (local AI) | Optional, requires local runtime | **NOT TESTED** (available state) | Not running during Phase 3; unavailable handling verified |

## Testing
- Backend pytest: **20 passed, 7 warnings** (Phase 3; backend unchanged and pytest not re-run in Phase 4; `/api/v1/health` returned 200 during Phase 4 browser QA).
- Frontend Vitest: **13 passed, 0 failed** across 3 files (Phase 4: `guestWorkspace.test.ts` 4, `App.test.tsx` 2, `LandingPage.test.tsx` 7).
- TypeScript: passed (`tsc --noEmit -p tsconfig.app.json`). ESLint: 0 errors, 3 pre-existing warnings. Production build: passed with pre-existing chunk-size warnings (main `index` 812.39 kB gzip 209.15 kB, `DashboardPage` 396.94 kB, `PdfWorkspacePage` 371.54 kB).
- Browser QA, Phase 3 existing modules: **46/46 passed** (headless Chromium; 5 required viewports; accessibility, offline fallback, source-first and guest reset checks).
- Browser QA, Phase 4 landing page: **47/47 passed** (headless Chromium; 5 required viewports; anchor/CTA verification, mobile menu focus trap/Escape/scroll lock, FAQ keyboard/mouse, contrast heuristic, preview containment/labels, skip link, guest dashboard entry, internal-route regression, reduced motion, zero console/page/request errors).
- See `TEST_REPORT.md`, `CODE_AUDIT_REPORT.md`, `docs/PHASE_3_BROWSER_QA_REPORT.md`, and `docs/PHASE_4_LANDING_PAGE_REPORT.md`.
