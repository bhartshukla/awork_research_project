# Feature Implementation Status (AWORK.RE)

**Updated:** 2026-12-21 (Phase 6A Research Gap Explorer incremental work; earlier Phase 3/landing sections remain historical)

Implementation legend: **Implemented**, **Partially implemented**, **Demo-only**, **Requires live provider/config**, **Planned/Future**.
QA status legend: **PASS** = tested and working, **PARTIAL** = some workflows work/others remain unverified, **FAIL** = tested and broken, **NOT TESTED** = not actually tested.

- Phase 6A final report (sections A-N): `docs/PHASE_6A_FINAL_REPORT.md`
Full evidence:
- Landing page content & UX redesign (current) and 69-check browser QA: `docs/LANDING_PAGE_CONTENT_AND_UX_REDESIGN_REPORT.md`
- Anti-AI UI design rules: `docs/design/ANTI_AI_UI_DESIGN_RULES.md`
- Global design refinement, Arimo typography, icon audit, and refinement QA (historical): `docs/GLOBAL_DESIGN_REFINEMENT_REPORT.md`
- Phase 4 landing page redesign and browser QA (historical): `docs/PHASE_4_LANDING_PAGE_REPORT.md`
- Existing feature modules, guest mode, and source-first QA: `docs/PHASE_3_BROWSER_QA_REPORT.md`

## Core platform
| Area | Implementation status | Phase 3 QA | Notes |
|------|-----------------------|------------|-------|
| Public landing page | Implemented | **PASS** (landing redesign: 69/69) | Simplified public page rebuilt 2026-12-19 (see current landing section below and `docs/LANDING_PAGE_CONTENT_AND_UX_REDESIGN_REPORT.md`): centered typography-led hero with exact new copy, four capabilities, three labelled illustrative previews, four-stage workflow, concise sources/AI/audiences/guest-privacy content, eight-question FAQ, exact final CTA, compact footer; `Open Workspace` enters `/dashboard`; no login/signup CTA; zero overflow, console, page, or request errors at five required viewports; earlier Phase 4 47/47 and refinement 87/87 results are historical |
| App shell (sidebar/header) | Partially implemented | **PASS** (existing shell) | Existing routes available on desktop and mobile nav; many prompt-specified future modules are still absent (see Planned/Future rows) |
| Theme (light/dark) | Implemented | **PASS** | Settings and header toggle verified dark/light |
| Toasts/errors | Implemented | **PASS** | Toast cap/mobile positioning improved; error boundaries present; success/error feedback verified in tested flows |

## Public landing page (current — content & UX redesign, 2026-12-19)
| Area | Implementation status | QA | Notes |
|------|-----------------------|----|-------|
| Landing page (`/`) | Implemented | **PASS** | Simplified public architecture (navigation + 10 main sections + footer): sticky navigation, centered typography-led hero (no preview), what you can do (4 capabilities), product experience (3 previews), 4-stage research workflow, academic sources & evidence, concise AI section, 4 audience groups, guest access & privacy summary, 8-question FAQ, final CTA, compact footer |
| Landing navigation & mobile menu | Implemented | **PASS** | Labels Platform, Product, Workflow, Sources, FAQ; header `Open Workspace` → `/dashboard`; mobile dialog with focus trap, Escape dismissal, focus restoration, and anchor navigation verified at 375, 390, 768, 1366, 1440 widths; no login/signup links |
| Landing content claims | Implemented | **PASS** (truthfulness); live AI **NOT TESTED** | Hero eyebrow/headline/supporting text/CTAs/note, final CTA headline/note, providers (OpenAlex, Semantic Scholar, Crossref, arXiv, optional Unpaywall), AI boundaries (Evidence Mode, General Mode, Ollama availability), audiences, guest storage/reset summary, and FAQ all verified against `docs/` and existing implementation; planned modules removed from public copy; live AI output remains **NOT TESTED** (Ollama offline) |
| Illustrative UI previews | Implemented | **PASS** | Exactly 3 static DOM/CSS previews (Academic Paper Discovery, Paper Library, Research Reports), all labelled “Illustrative UI preview” / “Static representation”, exposed as `role="img"` with unique descriptive labels, showing only empty or instructional states; no fabricated papers/citations/results; linked to real routes; contained at all five viewports |
| FAQ accordion | Implemented | **PASS** | Exactly 8 questions; single-open accessible accordion with `aria-expanded`/`aria-controls`, answer regions, mouse and Enter/Space keyboard operation verified |
| SEO / social metadata | Implemented | **PASS** | Title `AWORK.RE — Academic Research Workspace`; matching meta/Open Graph/Twitter description using the new positioning; `theme-color`; Arimo font link preserved; no canonical, `og:url`, `og:image`, or unsupported structured data added because no production domain/social asset is confirmed |
| Landing accessibility & reduced motion | Implemented | **PASS** (scoped checks) | One `h1`, 0 skipped heading levels, labelled sections/navigation, skip link (hidden until focused; moves focus to `main#main-content`), focus-visible outlines, accessible preview labels, 44px mobile menu target; static content with no reveal animations; reduced-motion CSS verified; 0 contrast-heuristic failures; no axe-core, screen-reader, or physical-device audit performed |
| Landing browser QA & tests | Implemented | **PASS** | Landing redesign browser QA: **69/69** headless Chromium checks at 375×812, 390×844, 768×1024, 1366×768, 1440×900; 0 overflow, 0 console errors, 0 page errors, 0 failed requests; hero centered with 0 px deltas and 0 hero visuals; Arimo/Lucide hygiene; hero CTA enters guest `/dashboard`; skip link and reduced motion verified; all 13 internal routes loaded at 1440 and 375 (26/26). Frontend Vitest: **14 passed** across 3 files (LandingPage 8, App 2, guestWorkspace 4) |

## Global design refinement (post-Phase 4, historical)

> Landing-specific copy, preview counts, hero labels, and QA numbers in this section describe the 2026-12-17 refinement pass and are superseded by the 2026-12-19 landing content & UX redesign above. Typography, icon hygiene, and internal consistency work remains in the working tree.

| Area | Implementation status | Refinement QA | Notes |
|------|-----------------------|---------------|-------|
| Centered hero (no preview) | Implemented | **PASS** | Single centered column with exact eyebrow, two-line desktop H1, supporting text, `Open Workspace` / `Explore Features` CTAs, guest note, and plain-text trust items; `HeroWorkspacePreview` removed; hero has 0 previews/images/SVGs; center deltas 0 px at all five viewports |
| Global typography (Arimo) | Implemented | **PASS** | Exact Arimo Google Fonts link in `frontend/index.html`; global `html`/landing font `'Arimo', sans-serif`; form controls inherit font; no Inter/Manrope or competing font remains; monospace removed from DOI display, notes editor, and landing previews; Arimo computed on landing and all 13 internal routes at desktop and mobile |
| Icons & generic-pattern cleanup | Implemented | **PASS** (static + browser checks) | Lucide only; landing renders 141 Lucide icons, 0 non-Lucide, 0 Sparkles, 0 emoji, 0 unnamed icon-only buttons; `Terminal`→`Wrench` (Login), `LogOut`→`RotateCcw` (guest reset); collapsed sidebar controls named; landing gradient/rounded-2xl/backdrop-blur/Sparkles/font-mono occurrences 0; reveal animations removed; icon-tile/card-nesting reductions across sections. No axe-core or manual a11y audit |
| Internal app consistency | Implemented | **PASS** | Header/modal blur removed; collapsed sidebar accessible labels/titles added; mobile overflow fixed in `AITransparency` and `AIAssistantPage`; no redesign of internal pages, routes, auth/guest, persistence, APIs, or backend |
| Refinement browser QA & tests | Implemented | **PASS** | Browser QA **87/87** (0 console/page/request errors); includes skip-link focus test, reduced-motion pass, 26 internal-route loads, 4 guest workflow checks. Live AI remains unverified (Ollama offline) |

## Authentication / guest mode
| Area | Implementation status | Phase 3 QA | Notes |
|------|-----------------------|------------|-------|
| Firebase Google Sign-In | Implemented (optional) | **NOT TESTED** | Used only when `VITE_FIREBASE_*` is configured; not exercised in guest QA |
| Local dev sign-in | Implemented | **PASS** (via guest flow) | Dev-local token flow used when Firebase is unconfigured and not production |
| Mandatory auth removal (guest access) | Implemented | **PASS** | No `ProtectedRoute` wrapper and no `/login` redirect; all 13 existing routes load directly as guest |
| Guest local workspace | Implemented (core data) | **PASS** | Guest identity + dev-local token; API-first with IndexedDB fallback verified with API aborted; structured data persists after refresh |
| Guest Workspace reset | Implemented | **PASS** | Confirmation required; cancel safe; confirm calls backend reset for active identity when reachable, clears workspace IndexedDB/local keys (theme preserved) and rotates guest UID; backend records for current identity deleted when reachable; frozen landing copy still states older behavior |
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
| Research Gap Explorer | Implemented (Phase 6A) — **see Phase 6A section below** | No browser E2E run; Vitest + opt-in live pytest | Implemented as `/gap-explorer` with `backend/app/services/gap_explorer/*`, `/api/v1/gap-explorer/*`; mocked tests, opt-in live provider/full-text harness, and Ollama-unavailable handling verified (live AI output unavailable) |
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
- Backend pytest: **20 passed, 7 warnings** (Phase 3; backend files unchanged in Phase 4, the refinement pass, and the landing redesign; pytest was not re-run; `/api/v1/health` returned 200 during browser QA).
- Frontend Vitest (final, 2026-12-19): **14 passed, 0 failed** across 3 files (`LandingPage.test.tsx` 8, `App.test.tsx` 2, `guestWorkspace.test.ts` 4).
- TypeScript: passed (`npx tsc --noEmit -p tsconfig.app.json`, exit 0). ESLint: 0 errors, 3 pre-existing warnings (`AuthContext.tsx`, `ThemeContext.tsx`, `ToastContext.tsx`). Production build: passed (Vite 6.4.6, 2385 modules, built in 11.71 s, exit 0) with pre-existing chunk-size warnings (`index` 713.43 kB / gzip 188.04 kB, `DashboardPage` 396.94 kB, `PdfWorkspacePage` 371.58 kB).
- Browser QA, landing page content & UX redesign (final code, 2026-12-19): **69/69 passed** (headless Chromium; 5 required viewports; exact hero/section/FAQ copy and counts, centered hero with 0 hero visuals, Arimo/Lucide hygiene, 3 previews contained, 0 overflow, contrast heuristic, navigation/focus trap/Escape/anchor, FAQ mouse/keyboard, skip link, reduced motion, hero CTA to guest `/dashboard`, 13 internal routes at 1440 and 375; 0 console errors, 0 page errors, 0 failed requests).
- Browser QA, Phase 3 existing modules: **46/46 passed** (historical; headless Chromium; 5 required viewports; accessibility, offline fallback, source-first and guest reset checks).
- Browser QA, Phase 4 landing page: **47/47 passed** (historical; see `docs/PHASE_4_LANDING_PAGE_REPORT.md`).
- Browser QA, global design refinement: **87/87 passed** (historical; see `docs/GLOBAL_DESIGN_REFINEMENT_REPORT.md`; landing-specific counts superseded by the 2026-12-19 redesign).
- Live AI output (Evidence Mode synthesis, General Mode replies, AI-assisted comparison) remains **NOT TESTED** because Ollama was offline; unavailable/insufficient-evidence states are verified.
- Not verified in the landing redesign pass: axe-core, screen-reader, physical-device, Firefox/Safari browser checks.
- See `TEST_REPORT.md`, `CODE_AUDIT_REPORT.md`, `docs/PHASE_3_BROWSER_QA_REPORT.md`, `docs/PHASE_4_LANDING_PAGE_REPORT.md`, `docs/GLOBAL_DESIGN_REFINEMENT_REPORT.md`, `docs/LANDING_PAGE_CONTENT_AND_UX_REDESIGN_REPORT.md`, and `docs/design/ANTI_AI_UI_DESIGN_RULES.md`.

## Phase 6A — Research Gap Explorer (updated 2026-12-21)

| Area | Status | Verification | Notes |
|------|--------|--------------|-------|
| Provider resilience layer | Implemented | Mocked pytest + opt-in live pytest | Timeout, bounded exponential-backoff retry, Retry-After/429, GET cache, cache-bypass refresh, status states, dedupe by DOI/title aliases; Europe PMC, PubMed, CORE, and public DOAJ API v4 adapters added (DOAJ normalizes metadata/abstract/keywords/subjects and explicit PDF links, respects 2 req/s rate limit); Unpaywall OA lookup enrichment optional; OpenAlex collects all reported OA location PDF URLs; Unpaywall lookup returns all OA locations and FullTextService tries each PDF candidate; Shodhganga evaluated and deferred because OAI paths returned HTTP 404 and the site serves an Anubis bot challenge (documented in `docs/API_PROVIDER_STATUS.md`); live 2026-12-21 health probe: 6 public providers available, Semantic Scholar rate_limited (429), CORE/Unpaywall not_configured |
| Gap Explorer backend | Implemented | Mocked pytest + opt-in live pytest | Deterministic evidence mining, themes, corpus-scoped `coverage_analysis` (topics, method cues, named datasets, population cues, publication-year distribution, under-represented/undetected facets with disclaimers), limitations, future work, gaps with type/class/evidence-coverage/confidence fields and cross-paper contradictory-evidence mappings, suggested questions; optional validated AI theme/future-work interpretations alongside validated AI gap/question suggestions (`ai_theme_interpretations`, `ai_future_work_interpretations`, status counts and rejected claims); scoped persistence in `gap_analyses`; refresh; save to Notes; create Report; provider health; workspace export/reset includes analyses |
| Evidence integrity | Implemented | Unit + mocked API + opt-in live pytest | Every excerpt carries paper ID, DOI if available, provider(s), canonical URL, year, section, verbatim excerpt, access level, retrieval/extraction timestamp, extraction method; optional `page_number` is set only from an exact match on exactly one page of a retrieved PDF's extracted page text and is never inferred; metadata-only papers produce no excerpts. Each finding carries gap type taxonomy, Explicit/Inferred/Unverified class, supporting papers/excerpts, corpus-scoped evidence coverage, contradiction links, and a confidence explanation stating confidence is not proof |
| Optional local AI | Implemented (optional) | Mocked AI tests + live unavailable check | Availability/model inspected first; JSON parsed/validated against cited excerpts; unsupported/unknown claims rejected; AI gap/question claims of global absence, "no prior research", first/only study, confirmed gaps, or guaranteed novelty rejected as `global_absence_or_novelty_overclaim`; optional AI theme interpretations must reference an existing deterministic theme and only paper IDs in that theme, and AI future-work interpretations must cite papers with actual author-stated future-work excerpts and are returned with that excerpt provenance; deterministic themes/excerpts/gaps/questions are never overwritten and are retained on unavailable/invalid/failed responses. AI interpretations are labeled optional AI-assisted interpretations (not findings or proof) in the UI, Notes and Reports. Live Ollama was unreachable, so live model-generated synthesis was **NOT TESTED** |
| Gap Explorer frontend | Implemented | Vitest (mocked) + build + lint | New `/gap-explorer` page and nav entry: full form, loading/progress, provider health, overview, themes, optional validated AI theme interpretations with cited paper IDs/matched terms/disclaimer, coverage, corpus-scoped coverage analysis (methods/datasets/populations/trends/under-represented facets), gap class/type/coverage/confidence/contradictory-evidence displays, questions, author limitations, future work with optional validated AI future-work interpretations citing verbatim excerpts, evidence inspector, papers, refresh, save Notes, create Report, verified states |
| Live provider/full-text validation | Implemented | Opt-in pytest harness; live runs 2026-12-21 passed (final regression: `completed`, 7 public providers incl. Semantic Scholar available in analysis; earlier run `partial` on 429; also historical live probe 2026-12-19) | `backend/tests/test_live_providers_opt_in.py` (skipped by default) runs real health probe + Gap Explorer analysis; final 2026-12-21 run: 6 papers (4 OA PDFs retrieved, 2 abstract-only), 18 excerpts with complete provenance and exact-match page numbers, 12 deterministic potential-gap findings, 6 questions, coverage 7 topics/6 methods/10 datasets/4 populations/3 trend buckets/10 underrepresented areas; health probe still recorded Semantic Scholar 429; DOAJ available; CORE/Unpaywall not configured (optional); Ollama unavailable. See `docs/API_PROVIDER_STATUS.md` |
| Final Phase 6A regression (Task 9) | Implemented | Backend 80 passed / 2 skipped; live opt-in 2 passed; frontend 38 passed; tsc/lint/build clean | Full validation on 2026-12-21: `npx tsc --noEmit -p tsconfig.app.json` exit 0; `npm run lint` 0 errors (3 pre-existing warnings); `npm run build` passed (Vite 6.4.6, pre-existing chunk warnings). Browser/responsive E2E and live model-generated AI output remain **NOT TESTED**. Full A-N report: `docs/PHASE_6A_FINAL_REPORT.md` |
| Browser/responsive E2E | **NOT TESTED** | - | Repository has no Playwright/Cypress suite; responsive classes implemented with Tailwind breakpoints, but no headless-browser run was executed for this page in Phase 6A |
