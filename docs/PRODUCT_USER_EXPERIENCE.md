# Product User Experience — AWORK.RE

## 1. Experience Principles

- **One clear job:** turn a research topic into an inspectable evidence-backed report, with no account friction.
- **Trust through transparency:** show what was retrieved, what was readable (full text/abstract/metadata), what failed, and which exact excerpt supports each finding.
- **No dark patterns or fake progress:** stages are real; counts are real; uncertainty is labelled.
- **Calm, academic visual language:** clear hierarchy, generous spacing, restrained blue accent, readable long-form report sections, print-friendly.
- **Hide the machine room:** visitors see scholarly sources and coverage, never model names, AI provider configuration, API keys/endpoints, backend architecture, database/queue internals or logs.

## 2. Public Routes

| Route | Purpose |
| --- | --- |
| `/` | Homepage: value proposition, topic entry, workflow, sources, evidence approach, session facts, FAQ, final CTA |
| `/research` | Research workspace: intake form, real progress, report, evidence inspection, export |
| `*` | Redirect to `/` |
| `/api/v1/health*` | Operational probes (not linked in UI) |

There are no `/login`, `/dashboard`, `/workspace`, `/projects`, `/billing` screens.

## 3. User Journey

### Step 1 — Homepage (`/`)

1. Hero headline: **“Don't just find research. Discover what research is missing.”**
2. Topic input with placeholder and helper text; inline validation for topics shorter than 3 characters (“Enter a research topic of at least 3 characters.”).
3. Primary CTA **“Discover Research Gaps”** navigates to `/research?topic=...&autostart=1`.
4. Secondary links: **Start Research** → `/research`; navigation anchors: Research Intelligence, How It Works, Academic Sources, About, FAQ.
5. Report preview card shows the exact 10 section names as an **illustrative structure** with an explicit note that no real papers/counts/findings are shown until an analysis runs.
6. FAQ answers: what AWORK.RE does, evidence-first approach, whether AI is required, session data handling, and why gaps are labelled potential (no internal component names).

### Step 2 — Research Intake (`/research`)

- Heading “Analyze a research topic”, trust markers “Public access · No account · Temporary session”.
- Main form:
  - **Research topic** (required).
  - **Research question (optional)**.
  - Collapsible **Optional refinements**: academic discipline, keywords, year from/to, maximum unique papers (1–25), “Retrieve open-access full text when legally available” toggle with explicit paywall/analysis-level explanation.
  - “Academic sources” note: sources are queried automatically; unavailable or rate-limited sources are disclosed in the report; partial results are never presented as complete.
  - Submit button **“Analyze Research Gaps”** (changes to “Analyzing literature...” while running).
- Idle state below the form sets expectations: real literature/coverage, themes/limitations/future work, potential gaps with evidence trail, questions/exports; explicitly states failures/limited corpora are shown honestly.
- Footer note: do not submit confidential or personal information; temporary, rate-limited, not written to any account/profile/workspace.

### Step 3 — Real Progress

- Progress panel titled “Research intelligence analysis in progress”.
- Shows only actual stage labels returned by the job, e.g.:
  - “Searching academic sources and collecting literature”
  - “Reviewing N retrieved studies”
  - “Examining available full text and abstracts”
  - “Examining author-reported limitations and future directions”
  - “Organizing research themes and coverage across N studies”
  - “Identifying potential research gaps and evidence-backed questions”
  - “Validating evidence links and findings”
  - “Finalizing your report: N study(ies), N potential gap(s), N question(s)”
- No progress bar, no fabricated percentage, no fake counts.
- Copy explains the temporary tab-scoped session expires automatically; keep tab open.

### Step 4 — Research Intelligence Report

Report header includes topic/status/disclaimer and section navigation with the exact 10 section names. All sections render honest empty states when evidence is absent.

1. **Research Overview** — request summary, status/gap status, plain-language overview, corpus coverage & provenance, coverage facets.
2. **Literature Landscape** — provider/source status (available/rate-limited/unavailable/not configured states, partial-result notice), paper cards with year, venue, authors, DOI/canonical link, citation count when provided, open-access/full-text status, analysis level (full text / abstract / metadata), provider list.
3. **Research Themes** — recurring themes, paper count out of retrieved corpus, explanation, terms, and “Observed in one retrieved record” badge when not recurring.
4. **Author-Reported Limitations** — verbatim excerpts with provenance; empty state explains none were extracted.
5. **Future Research Directions** — verbatim author future-work excerpts; system observations/gaps kept separate; empty state.
6. **Potential Research Gaps** — candidate count and “Derived from the retrieved corpus” badge; each card:
   - Label badge “Potential gap in the retrieved literature”.
   - Specific title, description, gap class/type/evidence strength/confidence explanation (not proof), supporting paper/excerpt counts, evidence coverage, disclaimer.
   - Expandable **“Inspect evidence and details”** control (`aria-expanded`) revealing supporting evidence excerpts, contradictory/complicating evidence if mapped, and provenance.
   - Share/provenance and “not proof” wording is explicit.
7. **Evidence-Backed Research Questions** — each question with label, suggestion-not-finding badge, rationale, related gap title/link, possible research direction, supporting excerpts and disclaimer.
8. **Supporting Evidence** — evidence trail with verbatim excerpts, provenance (paper, DOI/URL, source, year, section, access level, extraction method, timestamp, original excerpt when truncated, page only from exact match).
9. **References** — retrieved-metadata-only references with DOI/canonical links, providers, access level, evidence IDs; empty state if no papers.
10. **Export** — Download Markdown, Download JSON, Print / Save as PDF cards; export error shown safely; note that exports contain only retrieved/derived content.

### Step 5 — Export & Print

- Markdown and JSON are fetched from the backend with the session token and downloaded as files named `awork-research-report-<short-id>.md|json`.
- Print / Save as PDF opens the browser print dialog; print CSS hides interactive controls and keeps gap evidence visible.
- Export never includes internal AI/model/provider configuration.

## 4. State & Error Handling

| State | Behavior |
| --- | --- |
| Validation error | Inline alert near form; no request sent |
| Start error (4xx/5xx/network) | Safe message; form remains editable; retry possible |
| Running | Real stage list; no percentage |
| Partial results | Report renders with visible partial/coverage warnings |
| No results / insufficient evidence | Honest empty states; no fabricated gaps/papers |
| Failed job | Error state with Retry button and steps reported before failure |
| Expired/unknown session (`404` on poll) | Clears stored session, shows notice “Your temporary research session has expired or is no longer available. Start a new analysis to continue.” |
| Lost connection while polling | Retries up to 4 consecutive failures, then safe failure message |
| Refresh during run | Reattaches via tab-scoped sessionStorage without starting a duplicate analysis |
| Export error | Inline export error message; retry available |

## 5. Accessibility & Responsive Design

- Skip-to-content link on landing and research pages; `<main id="main-content" tabIndex={-1}>`.
- Semantic sections with `aria-labelledby`; single `h1` per page; ordered heading hierarchy.
- Inputs have labels, help text, `required`/`aria-invalid`/`aria-describedby` where applicable; alerts use `role="alert"`; notices use `role="status"`.
- Evidence and gap expanders are real `<button>` elements with `aria-expanded` and `aria-controls`.
- External references open safely with `rel="noopener noreferrer"`.
- Automated axe (WCAG 2 A/AA tags) passes on homepage and report in Chromium desktop E2E.
- Mobile viewport (Pixel 7 profile) verified: no horizontal overflow on homepage or report; report headings remain visible.
- Print styles: `.no-print` controls hidden, report content preserved for PDF.

## 6. Visual & Content Guidelines

- Colors: deep navy `#101B35`, primary blue `#3867F5`/`#2F5AD9`, muted body `#475467`/`#566277`, borders `#E5EAF2`, surfaces white/`#F6F8FC`. Muted label colors must meet WCAG AA on their backgrounds (hero preview numbers updated to `#566277`).
- Typography: tight tracking hero, readable 15–17px body, tabular numerals for step numbers.
- Copy rules:
  - Say “academic sources” / “scholarly sources” in public UI; never expose provider/model/endpoint/queue/store names.
  - Always say “Potential gap in the retrieved literature”; never “proven gap” or “missing research”.
  - Never promise completeness, systematic review status or anonymity.
  - Keep empty states explanatory and calm.

## 7. UX Acceptance Checks

- Homepage contains no links to login/dashboard/workspace and no internal technical terms (`Ollama`, `in-memory job`, `API key`, `model:`).
- Research form contains no provider status chips, refresh-status button or AI toggle.
- All 10 section navigation labels and H2 headings match the required names exactly.
- Report and exports contain no AI/model/status block or AI-assisted badges.
- Mocked Playwright journey, live Playwright journey, automated axe and mobile overflow checks pass.
