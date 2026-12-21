# AWORK.RE Homepage Strategic Redesign Plan

**Date:** 2026-12-21
**Scope:** Public homepage (`/`) only — positioning, information architecture, visual design, copy, and homepage tests.
**Unchanged:** Backend APIs, database schemas, authentication/guest logic, IndexedDB/Firebase behavior, workspace modules, routes, and dependencies.

## 1. Repository audit summary

| Area | Finding |
|------|---------|
| Current route | `/` renders `frontend/src/features/landing/LandingPage.tsx`; 13 workspace modules remain routed under `AppLayout`. |
| Current landing structure | Centered typography hero (no preview), 4 capabilities, 3 illustrative previews, 4-stage workflow, sources, AI, audiences, guest privacy, 8-question FAQ, final CTA, footer. |
| Existing positioning | "Academic Research Workspace" and "Research, from discovery to a structured draft." Research Gap Explorer existed only as a generic workspace route, not the public identity. |
| Implemented flagship | `/gap-explorer` (`GapExplorerPage`) with real provider retrieval, corpus-scoped coverage, deterministic limitation/future-work mining, potential gap classification, contradictory-evidence candidates, evidence provenance and optional validated local Ollama assistance. Live opt-in tests passed on 2026-12-21 (Ollama unavailable). |
| Real academic sources | Discovery queries OpenAlex, Semantic Scholar, Crossref, arXiv. Gap Explorer also queries Europe PMC, PubMed and DOAJ, and CORE when optional `CORE_API_KEY` is set. Unpaywall is optional open-access enrichment, not a primary Discovery provider. |
| Sign In support | No `/login` route is registered and no sign-in screen is reachable from the router; the prior landing test explicitly forbids login/signup links. **Decision: omit Sign In from the new navbar** (allowed by spec: "only if supported by current application"). |
| Hero topic input | No existing route reads a prefilled topic from query/state, and workspace modules are out of scope. **Decision: make the input a clearly labelled read-only illustrative preview; its "Explore Research Gaps" CTA opens the live `/gap-explorer` module**, where the visitor enters their own topic. No fake analysis results are shown. |
| Design system | Arimo only; navy `#101B35`, primary blue `#3867F5`, soft surface `#F6F8FC`, borders `#E5EAF2`/`#DCE4F0`, body `#566277`, heading `#172033`; Lucide icons only; Tailwind breakpoints; existing logo at `/awork-logo.svg`. |
| Existing tests | `LandingPage.test.tsx` (copy, nav, anchors, FAQ accordion, mobile dialog) and `App.test.tsx` (hero + guest `/dashboard`) assert old copy and must be updated intentionally with this redesign. |
| Fake-data risk | Illustrative hero preview must contain no invented papers, counts, DOIs, citations, findings, or testimonials. Use only labels, placeholders, descriptive copy and `—` placeholders, with a visible "Illustrative preview" caption. |

## 2. New positioning and information architecture

**Identity:** Academic Research Intelligence Platform.
**Tagline:** "Don't just find research. Discover what research is missing."
**Flagship:** Research Gap Explorer (strongest visual emphasis after the hero).
**Supporting:** Discovery, library, PDF reader/analysis, AI assistant, projects, notes, citations and reports.

Homepage section order:

1. Navigation (`#top`) — Platform, Research Intelligence, How It Works, Academic Sources, FAQ; `Open Workspace` → `/dashboard`.
2. Hero — new eyebrow/headline/copy, primary CTA → `#research-intelligence`, secondary `Open Workspace` → `/dashboard`, labelled illustrative research-intelligence preview containing the topic input and `Explore Research Gaps` → `/gap-explorer`.
3. The Problem (`#platform`) — "Finding papers is easy. Knowing what to research is harder." + 3 challenges + conclusion.
4. Flagship Research Gap Explorer (`#research-intelligence`) — navy panel, 5 connected stages, scientific-integrity statement, live CTA → `/gap-explorer`.
5. How AWORK.RE Works (`#how-it-works`) — Discover → Understand → Analyze (highlighted) → Create.
6. Supporting Workspace — 8 supporting tools as a quiet directory linked to real routes.
7. Academic Sources & Evidence (`#sources`) — OpenAlex, Semantic Scholar, Crossref, arXiv, optional Unpaywall; truthful note on additional Gap Explorer providers; `NO SOURCE. NO UNSUPPORTED FACTUAL CLAIM.`
8. AI Assistance (`#ai`) — Evidence Mode, General Mode, optional local Ollama runtime.
9. Who It Is For (`#researchers`) — 4 audience cards; student research projects, literature reviews, research question development; no outcome promises.
10. Guest Access & Privacy (`#privacy`) — guest-first, IndexedDB/localStorage, backend dev-store mirroring, JSON export, accurate reset behavior (purges active identity's backend records when reachable; reports when unreachable), no cross-device sync guarantee.
11. FAQ (`#faq`) — 10 concise questions, single-open accessible accordion.
12. Final CTA — "Your next research idea starts with better understanding." with `Open AWORK.RE` → `/dashboard` and `Explore the Platform` → `#platform`.
13. Footer — brand description, required links, source-first principle, Back to top.

## 3. Visual direction

- Calm, premium academic-software presentation: editorial typography, strong hierarchy, generous white space, restrained blue accent, light rules instead of stacked cards.
- Alternating white / `#F6F8FC` surfaces; navy `#101B35` reserved for the flagship Research Gap Explorer and final CTA bands.
- Custom inline research-intelligence preview using DOM/CSS only (no fabricated content, no images), with a subtle scoped entrance animation disabled under `prefers-reduced-motion`.
- No glassmorphism, gradient text, gradient orbs, emoji, robot/wand/sparkle imagery, fake trust rows, carousels, or scroll-hidden reveals.
- Preserve original `/awork-logo.svg`, Arimo font link, and Lucide icon set. No new dependencies.

## 4. Honest-copy decisions

- Findings are always described as "Potential gap in the retrieved literature", never confirmed global gaps.
- Retrieval is explicitly distinguished from verification; Unpaywall is explicitly optional enrichment; AI is optional and not the product identity.
- Reset copy matches current Settings implementation rather than the older frozen landing wording.
- No claims of publication, grades, guaranteed outcomes, cross-device sync, or complete verification.
- `index.html` SEO/OG/Twitter title and description updated to the new positioning; no canonical/og:url/og:image added without a confirmed production domain.

## 5. Incremental checkpoints

1. Docs plan commit.
2. Navigation, hero, problem, flagship and how-it-works narrative + updated tests; Vitest/TypeScript/ESLint; visual inspection.
3. Remaining supporting sections, FAQ, final CTA, footer, SEO metadata, obsolete-component cleanup + full tests/typecheck/lint/build + responsive browser checks at 375, 390, 768, 1366, 1440 widths.
4. Verification report and status documentation update.

## 6. Verification plan

- Vitest copy/hierarchy/link/anchor/FAQ/mobile-menu/a11y-relevant assertions; `tsc --noEmit`; ESLint; production build.
- Headless Chromium checks at 375x812, 390x844, 768x1024, 1366x768, 1440x900: no horizontal overflow, single `h1`, no skipped heading levels, anchor targets exist, CTAs navigate, mobile dialog opens/Escape/focus returns, FAQ accordion works, reduced-motion honored, zero console/page errors on `/`.
- Report honestly if any browser/runtime limitation remains (e.g., live Ollama output).
