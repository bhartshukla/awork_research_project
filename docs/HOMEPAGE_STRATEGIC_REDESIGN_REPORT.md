# AWORK.RE Homepage Strategic Redesign Report

**Date:** 2026-12-21
**Scope:** Public homepage (`/`) — positioning, information architecture, visual design, copy, SEO metadata, and homepage tests.
**Unchanged:** Backend APIs, database schemas, authentication/guest logic, IndexedDB behaviour, workspace modules, routes, dependencies, Arimo font, and the original AWORK.RE logo.

## 1. Positioning implemented

AWORK.RE is presented as an **Academic Research Intelligence Platform**:

- **Tagline:** "Don't just find research. Discover what research is missing."
- **Differentiator:** Evidence-backed research gap discovery.
- **Flagship experience:** Research Gap Explorer (`/gap-explorer`), the most visually emphasised section after the hero (navy band, five connected stages, integrity panel).
- **Supporting capabilities:** discovery, library, PDF reader/analysis, optional AI assistant, projects, notes, citations, and structured reports — presented as a quieter connected directory.

## 2. Repository audit summary

| Area | Finding |
|------|---------|
| Landing route | `/` renders `frontend/src/features/landing/LandingPage.tsx`. |
| Previous landing | Centered hero (no preview), 4 capabilities, 3 illustrative previews, 4-stage workflow, sources, AI, audiences, guest privacy, 8-question FAQ, final CTA, footer. |
| Flagship status | `/gap-explorer` is implemented and routed: real provider retrieval, corpus-scoped coverage, deterministic limitation/future-work mining, gap classification, contradictory-evidence candidates, provenance, and optional validated local Ollama assistance. |
| Academic sources | Discovery queries OpenAlex, Semantic Scholar, Crossref and arXiv. Gap Explorer also supports Europe PMC, PubMed, DOAJ and optional CORE; Unpaywall is optional open-access enrichment. |
| Sign In support | No `/login` route is registered and no sign-in screen is reachable from the router. **Sign In was omitted** (the specification allows this only when supported by the current application). |
| Hero topic input | No existing route consumes a prefilled topic, and workspace modules were out of scope. The input is therefore a **read-only illustrative input**; `Explore Research Gaps` opens the live `/gap-explorer` route where visitors enter their own topic. No analysis is faked. |
| Guest reset behaviour | Settings reset requires confirmation, calls backend reset for the active identity when reachable, clears IndexedDB/local workspace keys (theme preserved), rotates the guest UID, and warns when backend records could not be cleared. The old landing copy stating reset "does not purge backend" was outdated and was replaced. |
| Design system | Arimo only; navy `#101B35`, primary blue `#3867F5`, soft surface `#F6F8FC`, borders `#E5EAF2`/`#DCE4F0`; Lucide icons only; existing `/awork-logo.svg`. |

## 3. Homepage structure as built

1. **Navigation** (`LandingNavbar`) — sticky, white, subtle border; original logo + `AWORK.RE`; centre links `Platform`, `Research Intelligence`, `How It Works`, `Academic Sources`, `FAQ`; `Open Workspace` → `/dashboard`; no Sign In; accessible mobile dialog (focus trap, Escape, focus restoration, scroll lock).
2. **Hero** (`HeroSection`, `HeroIntelligencePreview`) — exact eyebrow, two-sentence H1, supporting copy, `Explore Research Intelligence` → `#research-intelligence`, `Open Workspace` → `/dashboard`, guest-first note, and an editorial two-column layout with a labelled illustrative research-intelligence preview. The preview contains `Research topic` (read-only input with the required placeholder), `Explore Research Gaps` → `/gap-explorer`, `Literature overview` (em-dash placeholders, "Populated after retrieval"), `Research themes`, `Reported limitations`, `Potential research gaps` (with the label "Potential gap in the retrieved literature"), and `Evidence references` (field names only). Visible badge "Illustrative preview" and caption state that no real papers, counts, findings, or citations are shown.
3. **The Problem** (`ResearchProblemSection`, `#platform`) — required headline, three numbered challenges, and the required conclusion.
4. **Flagship Research Gap Explorer** (`GapExplorerShowcase`, `#research-intelligence`) — navy section; required headline and description; five connected stages with all required points; `Explore Research Gap Intelligence` → `/gap-explorer`; integrity panel covering corpus-scoped gap wording, no global-unexplored claims, separation of author-reported limitations and system-generated observations, evidence provenance, and AI confidence not being proof.
5. **How AWORK.RE Works** (`HowItWorksSection`, `#how-it-works`) — required headline; Discover → Understand → Analyze (dark highlighted "Core intelligence stage") → Create.
6. **Supporting Workspace** (`SupportingWorkspaceSection`, `#workspace`) — required headline; eight tools linked to real routes (`/discover`, `/library`, `/pdf-workspace`, `/analysis`, `/ai-assistant`, `/projects`, `/notes`, `/citations`, `/reports`), framed as supporting the research intelligence workflow.
7. **Academic Sources & Evidence** (`AcademicSourcesSection`, `#sources`) — required headline; provider rows for OpenAlex, Semantic Scholar, Crossref, arXiv and Unpaywall (marked "Optional enrichment" and described as not a primary Discovery provider); `NO SOURCE. NO UNSUPPORTED FACTUAL CLAIM.`; required supporting copy; retrieval-is-not-verification note; note on additional Gap Explorer providers (Europe PMC, PubMed, DOAJ, optional CORE).
8. **AI Assistance** (`AIAssistanceSection`, `#ai`) — required headline; Evidence Mode and General Mode cards with the required descriptions; optional local Ollama runtime strip; AI is explicitly not the product identity and model confidence is not proof.
9. **Who It Is For** (`AudienceSection`, `#researchers`) — four required audience groups; student research projects, literature reviews and research question development; explicit no-promise statement for grades, publication or outcomes.
10. **Guest Access & Privacy** (`GuestPrivacySection`, `#privacy`) — required headline; guest-first access, browser storage, backend development-store mirror, JSON/Markdown/text export, accurate reset behaviour and limitation, and no guaranteed cross-device sync.
11. **FAQ** (`FAQSection`, `#faq`) — exactly the 10 required questions in order; accessible single-open accordion (first open by default).
12. **Final CTA** (`FinalCTA`) — required headline and supporting copy; `Open AWORK.RE` → `/dashboard`; `Explore the Platform` → `#platform`.
13. **Footer** (`LandingFooter`) — brand, required description, links Platform, Research Intelligence, How It Works, Academic Sources, FAQ, Open Workspace, Research Gap Explorer, Back to top; principle `No source. No unsupported factual claim.`

Obsolete landing components were removed after confirming no remaining imports: `PlatformOverview`, `ProductPreview`, `WorkspacePreviews`, `ResearchWorkflow`, `SourceTransparency`, `AITransparency`, `PrivacySection`, `SectionHeading`.

## 4. Visual direction

- Calm academic-software layout: editorial two-column hero, alternating white / `#F6F8FC` surfaces, restrained blue accent, light borders, consistent radii and spacing.
- Navy `#101B35` is reserved for the flagship Research Gap Explorer and final CTA bands.
- Custom DOM/CSS preview only — no fabricated data, no images, no new dependencies.
- One subtle scoped entrance animation on the hero preview, disabled under `prefers-reduced-motion`; no scroll-triggered hiding, no glassmorphism, gradient text, orbs, emoji, or AI-style icons.
- `frontend/index.html` title/description/OG/Twitter metadata updated to the new positioning; Arimo font link, favicon, and manifest preserved; no unconfirmed canonical/`og:url`/`og:image`/structured data added.

## 5. Files changed

- `frontend/src/features/landing/LandingPage.tsx`
- `frontend/src/features/landing/content.ts`
- `frontend/src/features/landing/landing.css`
- `frontend/src/features/landing/components/LandingNavbar.tsx`
- `frontend/src/features/landing/components/HeroSection.tsx`
- `frontend/src/features/landing/components/HeroIntelligencePreview.tsx` (new)
- `frontend/src/features/landing/components/ResearchProblemSection.tsx` (new)
- `frontend/src/features/landing/components/GapExplorerShowcase.tsx` (new)
- `frontend/src/features/landing/components/HowItWorksSection.tsx` (new)
- `frontend/src/features/landing/components/SupportingWorkspaceSection.tsx` (new)
- `frontend/src/features/landing/components/AcademicSourcesSection.tsx` (new)
- `frontend/src/features/landing/components/AIAssistanceSection.tsx` (new)
- `frontend/src/features/landing/components/AudienceSection.tsx`
- `frontend/src/features/landing/components/GuestPrivacySection.tsx` (new)
- `frontend/src/features/landing/components/FAQSection.tsx`
- `frontend/src/features/landing/components/FinalCTA.tsx`
- `frontend/src/features/landing/components/LandingFooter.tsx`
- Removed: `AITransparency.tsx`, `PlatformOverview.tsx`, `PrivacySection.tsx`, `ProductPreview.tsx`, `ResearchWorkflow.tsx`, `SectionHeading.tsx`, `SourceTransparency.tsx`, `WorkspacePreviews.tsx`
- `frontend/index.html`
- `frontend/src/test/LandingPage.test.tsx`
- `frontend/src/test/App.test.tsx`
- Docs: `docs/HOMEPAGE_STRATEGIC_REDESIGN_PLAN.md`, this report, `docs/design/ANTI_AI_UI_DESIGN_RULES.md`, `docs/FEATURE_IMPLEMENTATION_STATUS.md`

## 6. Verification

### Automated checks (frontend)

- **Vitest:** 44 passed, 0 failed across 6 files — `LandingPage.test.tsx` 14, `App.test.tsx` 2, `GapExplorerPage.test.tsx` 16, `guestWorkspace.test.ts` 7, `guestIdentity.test.ts` 3, `notesAutosave.test.tsx` 2.
- **TypeScript:** `npx tsc --noEmit -p tsconfig.app.json` — exit 0.
- **ESLint:** 0 errors; 3 pre-existing `react-refresh/only-export-components` warnings in `AuthContext.tsx`, `ThemeContext.tsx`, `ToastContext.tsx`.
- **Production build:** passed (Vite 6.4.6, 2390 modules, 13.58 s) with the pre-existing chunk-size advisory.

### Browser QA (headless Chromium 159, Vite dev server)

Viewports: 375×812, 390×844, 768×1024, 1366×768, 1440×900.

| Check | Result |
|-------|--------|
| Horizontal overflow | 0 at all five viewports |
| `h1` count / heading levels | 1 `h1`; 0 skipped levels (60 headings) |
| In-page anchors | 0 missing targets; all 5 nav anchors, hero primary CTA and final CTA land the section at 96 px below the sticky header |
| Login/signup/register links | 0 |
| Internal links | 32 anchors, 0 empty accessible names, 0 external links; workspace routes used: `/dashboard`, `/gap-explorer`, `/discover`, `/library`, `/pdf-workspace`, `/analysis`, `/ai-assistant`, `/projects`, `/notes`, `/citations`, `/reports` |
| Hero preview | Read-only topic input, required placeholder, `Explore Research Gaps` → `/gap-explorer`; visible illustrative badge and caption |
| CTA navigation | `Explore Research Gaps` opens `/gap-explorer`; `Open Workspace` opens `/dashboard`; routes render without console/page errors |
| Mobile navigation (≤768 px) | Dialog opens, close button focused, focus trap wraps both directions, Escape closes and restores focus to trigger, anchor link closes dialog |
| FAQ accordion | 10 questions; opening another closes the first; second click closes the open item; answer region visibility matches `aria-expanded` |
| Reduced motion | Hero preview `animation-name: none`, `opacity: 1`, `transform: none` |
| Landing console / page / failed requests | 0 / 0 / 0 |
| Typography | Arimo computed on the landing page |

Full-page screenshots were captured at all five viewports for visual inspection; the mobile menu, hero, flagship section, and live `/gap-explorer` route were inspected visually.

## 7. Limitations and notes

- No axe-core, screen-reader, physical-device, Firefox or Safari checks were run.
- The hero topic input is intentionally read-only because no workspace route accepts a prefilled topic and workspace modules were out of scope; `Explore Research Gaps` opens the live Gap Explorer for real input.
- Sign In is omitted because no routed sign-in flow exists.
- The backend was not running during browser QA: `/gap-explorer` and `/dashboard` issued requests to `http://localhost:8000/api/...` that failed at the network layer while the routes still rendered with no console or page errors. Live provider retrieval and live Ollama output were not exercised in this pass (covered by the Phase 6A report).
- A QA probe programmatically clicked the hidden mobile-menu trigger at 1366/1440 px (it is `lg:hidden`); this is not reachable by users and is not a UI defect.
- The 2026-12-19 landing report (`docs/LANDING_PAGE_CONTENT_AND_UX_REDESIGN_REPORT.md`) is retained as historical documentation of the superseded homepage.

## 8. Git milestones

- `6e86ab7` — `docs(landing): add homepage research intelligence redesign plan`
- `c1422a4` — `feat(landing): rebuild navigation hero and research intelligence narrative`
- Final milestone commit (remaining sections, tests, metadata, docs) — recorded in `git log`; pushed to `origin/main`.
