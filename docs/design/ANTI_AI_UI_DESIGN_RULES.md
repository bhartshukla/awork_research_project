# AWORK.RE Anti-AI UI Design Rules

**Version:** 1.0
**Date:** 2026-12-19
**Scope:** Public and authenticated AWORK.RE interfaces, with specific application to the public landing page (`/`).

These rules define how AWORK.RE should look, read, and behave so it is perceived as a credible academic research workspace rather than a generic AI-generated SaaS template. They are constraints, not decoration suggestions. A change that violates a rule needs an explicit, documented product reason.

---

## 1. Core principles

1. **Evidence before decoration.** Show what the product does and how it works. Do not add visual flourish to make a simple utility feel more important.
2. **Truth before persuasion.** Every capability, source, limitation, and data behaviour stated in the UI must be verified against the implementation and `docs/`. When something is optional, partial, local, or unverified, say so plainly.
3. **The work is the hero.** Typography, hierarchy, and whitespace carry the page. The research content and the researcher's tasks are the subject, not the interface chrome.
4. **Academic calm.** Interfaces should feel quiet, precise, and dependable. Avoid hype, urgency, noise, and "magic" metaphors.
5. **Plain language.** Write direct sentences a researcher can scan once and understand. Prefer concrete product terms over marketing abstractions.
6. **Honest defaults.** Empty states, illustrative previews, unverified AI labels, and metadata-derived citations must never look like real results.

---

## 2. Visual system constraints

### 2.1 Colour palette

Use the existing AWORK.RE navy/blue/white/neutral system. Do not introduce a competing accent palette.

| Token | Hex | Use |
|---|---|---|
| Navy | `#101B35` | Strong headings, dark CTA bands, focus on brand identity |
| Primary blue | `#3867F5` | Primary actions, active states, brand accent |
| Strong blue | `#2F5AD9` | Hover states and small emphasis text |
| Bright blue | `#5C83FF` | Focus outlines on dark surfaces |
| Soft surface | `#F6F8FC` | Alternating section backgrounds, inset panels |
| Border | `#E5EAF2` / `#DCE4F0` | Dividers, panel borders, input outlines |
| Body text | `#566277` / `#475467` | Secondary and body copy |
| Headline text | `#172033` | Headings and primary labels |

- Maintain WCAG AA contrast (4.5:1 for normal text, 3:1 for large text) on every surface.
- Do not use gradient text, glassmorphism, neon glows, coloured drop shadows, or translucent "aurora" backgrounds.
- Do not use gradient orbs, blobs, floating spheres, mesh gradients, animated stars, or circuit-board illustrations.

### 2.2 Typography

- **Arimo is the only typeface** across the landing page and internal application. Do not add a second display, serif, mono, or "AI" font.
- Use size, weight, spacing, and case for hierarchy rather than novelty effects.
- Keep headlines under control: sentence case, tight tracking, balanced line length (roughly 16-22 words maximum for a hero H1).
- Do not set paragraphs in uppercase, heavily letter-spaced display type, or italic marketing serif.
- Monospace is reserved for genuinely code-like content only when needed; do not use it decoratively.

### 2.3 Icons and imagery

- **Lucide icons only.** No emoji, no mixed icon packs, no hand-drawn SVG illustration used as iconography.
- Prohibited iconography includes `Sparkles`, stars, wands, robots, brains, magic lamps, and any symbol implying autonomous intelligence or magic.
- Decorative icons must be `aria-hidden="true"`; icon-only buttons must have an accessible name (`aria-label` or visible text).
- No stock photography of robots, glowing brains, students pointing at laptops, or abstract "innovation" imagery.
- Avoid icon-tile clutter: do not wrap every small icon in a rounded gradient square.

### 2.4 Shape, depth, and layout

- Use `rounded-lg` and `rounded-xl` sparingly; repeated identical rounded cards on every section read as template output.
- Prefer divisions, rules, borders, alignment, and spacing over cards nested inside cards.
- Avoid `backdrop-blur`, translucent sticky headers, floating pill clusters, and decorative browser-window frames around everything.
- Use at most one subtle shared surface shift per section (white to `#F6F8FC`), not alternating gradients.
- No carousels, marquee text, unlabelled fake dashboards in heroes, floating notification chips, or "scroll to explore" mouse animations.

### 2.5 Motion

- Motion must clarify state or orientation; it must never be ambient decoration.
- No scroll-triggered reveal animations that hide content until JavaScript runs. Content must render immediately.
- Respect `prefers-reduced-motion: reduce`: disable smooth scrolling, transitions, and transforms.
- No parallax, auto-playing video, looping background animation, confetti, or pulsing glows.
- Hover and focus transitions should be short colour/border changes (about 150-200 ms).

---

## 3. Anti-slop content rules

### 3.1 Never fabricate

Do not invent, stage, or imply:

- academic papers, authors, abstracts, DOIs, journal names, citation counts, or publication years;
- citations, quotes, reference lists, or "evidence" excerpts;
- testimonials, user counts, university logos, partner badges, awards, press mentions, or ratings;
- performance metrics, accuracy claims, time-saved claims, or adoption statistics;
- pricing, plans, or enterprise features that do not exist;
- fake browser previews that show results as if they came from live data.

Illustrative UI previews must be labelled as illustrative/static — with a visible caption or badge, and either `role="img"` with a descriptive `aria-label` or a semantic figure with a visible caption — and show honest empty, placeholder, or instructional states. They must not contain invented sample papers, citations, counts, findings, or metrics.

### 3.2 No fake trust signals

- No "Trusted by 10,000+ researchers", logo walls, star ratings, "SOC2", "peer-reviewed", or shield/checkmark badge rows unless there is a real, verified basis.
- No "100% accurate", "hallucination-free", "autonomous researcher", or "replaces your literature review" claims.
- Trust comes from accurate, specific, candid product copy: what the workspace does, which sources it queries, how citations are derived, when AI is unavailable, and where guest data lives.

### 3.3 Say what is true, in proportion

- Name only features that exist and are reachable from the current application.
- Keep public limitations concise and contextual. Do not dump technical internals, developer configuration, QA history, ticket-style notes, or exhaustive limitation lists onto the landing page.
- Planned or future modules must not appear as product features and should not be advertised on the public landing page. Remove "not available" lists of unbuilt modules from marketing sections.
- Distinguish retrieval from verification:
  - Retrieved metadata does not prove a paper supports a claim.
  - Citations are metadata-derived unless verified.
  - AI output is optional and requires local Ollama; do not present generated text as verified evidence.
- Use exact product terms consistently: `Open Workspace`, `Evidence Mode`, `General Mode`, `Paper Library`, `Research Reports`, `Unpaywall` as optional enrichment, and so on.

### 3.4 Banned language patterns

Avoid generic AI/SaaS phrasing:

- "Revolutionary", "supercharge", "unleash", "seamlessly", "effortlessly", "game-changing", "next-generation", "cutting-edge", "all-in-one powerhouse".
- "Harness the power of AI", "your AI research copilot", "let AI do the heavy lifting", "research at the speed of thought".
- "Built for the modern researcher" without saying what it actually does.
- "Problem / Solution" blocks that invent a villain before explaining the product.
- Long FAQs that exist only for keyword coverage.

Prefer specific verbs and nouns: find, read, compare, organize, cite, draft, export.

### 3.5 Landing page information architecture

The public landing page positions AWORK.RE as an **Academic Research Intelligence Platform**, with **Research Gap Explorer** as the flagship capability and all other workspace tools as supporting capabilities. It keeps this order and scope:

1. Navigation
2. Hero with illustrative research-intelligence preview
3. The Problem
4. Flagship Research Gap Explorer
5. How AWORK.RE Works
6. Supporting Workspace
7. Academic Sources and Evidence
8. AI Assistance
9. Who It Is For
10. Guest Access and Privacy
11. FAQ (ten concise questions)
12. Final CTA
13. Footer

Section rules:

- **Navigation:** sticky, minimal; original logo + `AWORK.RE`; links `Platform` (`#platform`), `Research Intelligence` (`#research-intelligence`), `How It Works` (`#how-it-works`), `Academic Sources` (`#sources`), `FAQ` (`#faq`); right-side `Open Workspace` → `/dashboard`; `Sign In` only when the application actually supports a routed sign-in flow (currently it does not, so it is omitted); accessible mobile dialog.
- **Hero:** eyebrow `ACADEMIC RESEARCH INTELLIGENCE PLATFORM`; headline `Don't just find research. Discover what research is missing.`; supporting copy `AWORK.RE helps you explore academic literature, understand existing studies, identify potential research gaps and develop evidence-backed research questions.`; primary CTA `Explore Research Intelligence` → `#research-intelligence`; secondary CTA `Open Workspace` → `/dashboard`; illustrative preview containing `Research topic` with placeholder `Enter a research topic, e.g. AI in early mental health detection...`, CTA `Explore Research Gaps` → `/gap-explorer`, and labelled panels `Literature overview`, `Research themes`, `Reported limitations`, `Potential research gaps`, `Evidence references`. The preview must be visibly labelled illustrative and contain no fabricated papers, counts, citations, or findings. The topic input is read-only because no workspace route consumes a prefilled topic.
- **The Problem:** headline `Finding papers is easy. Knowing what to research is harder.`; three numbered challenges (Too much literature; Scattered research evidence; Unclear research direction); conclusion `AWORK.RE connects literature discovery with evidence-based research direction.`
- **Flagship Research Gap Explorer:** strongest visual emphasis after the hero (navy band). Headline `Discover the opportunities hidden in existing research.`; description; five connected stages (01 Literature Landscape, 02 Research Limitations, 03 Potential Research Gaps, 04 Research Questions, 05 Evidence Trail); CTA `Explore Research Gap Intelligence` → `/gap-explorer`; integrity copy using `Potential gap in the retrieved literature`, never claiming global unexplored status, separating author-reported limitations from system-generated observations, never fabricating references, and never treating AI confidence as proof.
- **How AWORK.RE Works:** headline `From a research topic to a research direction.`; four stages Discover, Understand, Analyze (visually highlighted as the core intelligence stage), Create.
- **Supporting Workspace:** headline `Everything you need to continue your research.`; eight tools (Academic Paper Discovery, Paper Library, PDF Reader and Analysis, AI Research Assistant, Research Projects, Notes and Knowledge Organization, Citation Management, Structured Research Reports) linked to real routes; framed as supporting the research intelligence workflow and visually quieter than the flagship section.
- **Academic Sources and Evidence:** headline `Research intelligence built on academic sources.`; actual providers OpenAlex, Semantic Scholar, Crossref, arXiv, and Unpaywall marked optional open-access enrichment, not a primary Discovery provider; principle `NO SOURCE. NO UNSUPPORTED FACTUAL CLAIM.`; supporting copy distinguishing retrieved metadata, accessible content and generated suggestions, with coverage/availability limits.
- **AI Assistance:** headline `AI assistance, grounded in research context.`; Evidence Mode, General Mode, and optional local Ollama runtime; clearly not the product identity; suggestions are not automatically verified academic evidence.
- **Who It Is For:** four groups: Undergraduate and postgraduate students, Research scholars, PhD researchers, Academic and independent researchers; no promises of grades, publication or guaranteed outcomes.
- **Guest Access and Privacy:** guest-first access, browser storage (localStorage identity, IndexedDB workspace), backend development-store mirroring where reachable, JSON export, accurate reset behaviour (confirmation required; backend reset for the active identity when reachable, local clear and guest UID rotation; warns when backend records could not be cleared), and no guaranteed cross-device synchronization.
- **FAQ:** exactly ten questions listed in `frontend/src/features/landing/content.ts`; accessible single-open accordion.
- **Final CTA:** headline `Your next research idea starts with better understanding.`; supporting copy; primary `Open AWORK.RE` → `/dashboard`; secondary `Explore the Platform` → `#platform`.
- **Footer:** brand `AWORK.RE`, description, links Platform, Research Intelligence, Academic Sources, FAQ, Open Workspace, principle `No source. No unsupported factual claim.`; no dead links, no login/signup CTAs.

Do not add extra landing sections, technical appendices, QA notes, or repeated feature directories without an explicit request.

---

## 4. Interaction and accessibility rules

- One `h1` per page; never skip heading levels. Sections use `aria-labelledby`.
- Every page starts with a skip link that is visually hidden until focused and moves focus to `main`.
- Focus states must be visible (`:focus-visible`) with sufficient contrast; never remove outlines without a replacement.
- Navigation must work by keyboard. Mobile menus are modal dialogs with focus trap, `Escape` dismissal, focus restoration, and inline anchor links.
- Accordions: button in a heading, `aria-expanded`, `aria-controls`, answer region labelled by the question, keyboard operable, only one open at a time.
- Touch targets at least 44 x 44 px for primary controls on touch viewports.
- Icon-only buttons require accessible names. Preview visuals require descriptive `aria-label` text and must not be the only source of information.
- Do not use colour alone to communicate state; pair it with text or an icon.
- No horizontal overflow at any required viewport. Preview frames must stay inside their containers.
- Required responsive checks: 375x812, 390x844, 768x1024, 1366x768, 1440x900.

---

## 5. Engineering and scope guardrails

- Use existing routes, components, tokens, and dependencies. Do not add a UI library, icon pack, font, or animation dependency for a redesign.
- Do not change backend APIs, authentication, guest mode, IndexedDB/Firebase behaviour, or internal module logic as part of a landing page change.
- Do not add routes or modules; do not present planned modules as features.
- Do not start the next project phase as part of a landing page task. Do not commit or push unless explicitly asked.
- Dead code from removed sections must be deleted only after checking it has no remaining imports.
- Tests must assert the exact public copy and behaviour that the product promises; update tests alongside intentional copy changes.

---

## 6. Review checklist (definition of done)

Before calling a UI change complete, verify:

- [ ] No emoji, `Sparkles`, wand/robot/brain icons, or non-Lucide SVGs.
- [ ] Arimo is computed for all visible text; no competing font links or imports.
- [ ] No gradient text, gradient orbs/blobs, glow shadows, glassmorphism, or decorative animation.
- [ ] No fabricated papers, DOIs, citations, testimonials, logos, metrics, or fake trust rows.
- [ ] Every feature claim maps to an implemented capability in `docs/FEATURE_IMPLEMENTATION_STATUS.md` or code.
- [ ] Limitations are concise and accurate; no planned-module lists or QA internals on the landing page.
- [ ] Illustrative previews are labelled, accessible, and contained at every viewport.
- [ ] Hero/section requirements and exact copy strings match the specification.
- [ ] Keyboard-only navigation works: skip link, mobile menu, Escape/focus return, FAQ accordion.
- [ ] Heading hierarchy has one `h1` and zero skipped levels.
- [ ] Reduced-motion mode disables smooth scrolling and transitions.
- [ ] Zero horizontal overflow, zero console errors, zero page errors, and zero failed requests at all five viewports.
- [ ] Unit tests, TypeScript, ESLint, production build, and browser QA have actually been run and the results recorded truthfully.
- [ ] Documentation (design report, feature status) reflects what was changed and what remains unverified.
