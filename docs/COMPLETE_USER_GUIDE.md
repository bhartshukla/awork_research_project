# Complete User Guide — AWORK.RE

AWORK.RE helps you go from a research topic to an evidence-linked Research Intelligence Report — without creating an account. Its core question is: **“Don't just find research. Discover what research is missing.”**

Every finding is grounded in real retrieved literature and every potential gap is labelled **“Potential gap in the retrieved literature.”** Results describe only the papers retrieved for your analysis, not the entire global literature.

## 1. Before You Start

- No login, registration, profile, dashboard or saved workspace is needed. Open the site and begin.
- Use a clear, specific topic (3–300 characters), e.g. “Use of Artificial Intelligence in Early Mental Health Detection”.
- Do **not** enter confidential, personal or sensitive information. Analyses are temporary and rate-limited, but sessions are not a promise of anonymity.
- Keep the browser tab open while an analysis runs; your session is tied to that tab and expires automatically (typically within 30 minutes).

## 2. Run an Analysis

### From the homepage
1. Type your research topic in the hero input.
2. Click **Discover Research Gaps**. You are taken to the research page and the analysis starts automatically.

### From the research page (`/research`)
1. Enter your **Research topic** (required).
2. Optionally open **Optional refinements** to add:
   - a focused **research question**,
   - **academic discipline**,
   - **keywords** (comma-separated),
   - **year from / year to** (1800–2100),
   - **maximum unique papers** (1–25, default 12),
   - whether to **retrieve open-access full text** when legally available (paywalls are never bypassed; otherwise papers are analysed at abstract/metadata level).
3. Click **Analyze Research Gaps**. If the topic is too short or inputs are invalid, an inline message explains what to fix.

### While it runs
- The page shows **real analysis stages** reported by the service (e.g., searching academic sources, reviewing retrieved studies, examining full text/abstracts, examining limitations/future directions, organizing themes, identifying gaps/questions, validating, finalizing).
- There are **no estimated percentages or simulated progress bars**.
- If you refresh the tab, the page reattaches to the same temporary session instead of starting a duplicate analysis.

## 3. Read Your Research Intelligence Report

The report contains exactly 10 sections:

1. **Research Overview** — your topic/question/discipline/keywords/year range, analysis status, plain-language overview, corpus coverage and provenance notes, and coverage facets (topics, methods, datasets, populations, publication-year distribution, under-represented facets within the retrieved corpus).
2. **Literature Landscape** — how many unique records were retrieved and how many were analysed at full-text, abstract or metadata level; open-access count; source statuses and any partial failures; paper details (title, authors, year, venue, DOI/link, citation count if provided, topics, access level, providers, full-text status).
3. **Research Themes** — recurring themes observed in the retrieved records with paper counts out of the retrieved corpus, explanation of the basis, and terms. A theme seen in only one record is explicitly marked “Observed in one retrieved record”.
4. **Author-Reported Limitations** — verbatim limitation excerpts written by the authors of retrieved papers, with provenance. If none were extracted, the section says so.
5. **Future Research Directions** — verbatim author-stated future-work excerpts, kept separate from system-observed patterns and potential gaps. If none were extracted, the section says so.
6. **Potential Research Gaps** — evidence-backed candidate gaps in the retrieved literature:
   - Every candidate carries the label **“Potential gap in the retrieved literature”**.
   - You see a specific title and description, gap class (explicit/inferred), gap type, evidence strength/confidence explanation (never proof), supporting paper/excerpt counts, coverage of the retrieved corpus, and mapped contradictory/complicating evidence if any.
   - Click **Inspect evidence and details** to expand supporting excerpts with full provenance. Click again to collapse.
   - Missing contradictory evidence is **not** evidence of consensus.
7. **Evidence-Backed Research Questions** — suggested research questions linked to a potential gap, with rationale, possible research direction, supporting excerpts and a disclaimer that suggestions are not established findings.
8. **Supporting Evidence** — the evidence trail: verbatim excerpts from the retrieved corpus with paper title/ID, DOI/canonical link, source, year, section, access level, extraction method, timestamp, truncation/original-excerpt info and page number only when an exact PDF page match exists.
9. **References** — references generated only from retrieved metadata, with DOI/canonical links, providers, access level and linked evidence IDs. If no papers were retrieved, no references are shown.
10. **Export** — download Markdown or JSON, or print/save as PDF.

### Using report navigation
The report navigation lists the same 10 section names; click any to jump to that section.

## 4. Inspect Evidence and Understand Limitations

- Every excerpt is verbatim from the retrieved source (whitespace collapsed), with provenance.
- **Metadata-only** papers count toward the corpus but never produce excerpt-based findings.
- **Partial results** occur when some scholarly sources fail or are rate-limited; the report shows source statuses and errors rather than pretending coverage was complete.
- **No results / insufficient evidence**: the report explicitly says no evidence-backed gaps/questions were generated. That is not proof that no research gaps exist; it means the retrieved corpus did not provide enough explicit evidence.
- **Confidence labels are not proof:** they describe the strength/coverage of evidence within the retrieved corpus only.
- Potential gaps and questions must be validated against the cited papers and a wider literature search before being treated as research gaps.

## 5. Export Your Report

- **Download Markdown** — a readable 10-section `.md` file.
- **Download JSON** — a machine-readable export including the 10 section names, references, evidence and gaps.
- **Print / Save as PDF** — opens your browser print dialog; choose “Save as PDF”. Interactive controls are hidden in print view while report content and evidence remain visible.

Exports contain only retrieved metadata, verbatim excerpts and derived findings from your analysis. They do not include internal model/configuration details, and they contain no fabricated content. Exports use the temporary session token and expire with the session.

## 6. Sessions, Expiry & Privacy

- Public analyses are temporary and account-free; nothing is saved to an account, profile or workspace.
- The analysis reference (ID, temporary token, topic, start time) is kept only in the current tab’s `sessionStorage` so refresh can reattach. Results are not stored in browser storage.
- If the session expires or is no longer available (typically ~30 minutes, or server restart in single-instance mode), the page clears the session and shows:
  “Your temporary research session has expired or is no longer available. Start a new analysis to continue.”
- Start a new analysis by entering a topic and submitting again.
- Requests are rate-limited and bounded to protect the shared service. If you see “Too many requests”, wait briefly and retry.
- Do not submit confidential or personal information; public sessions are not anonymous.

## 7. Troubleshooting

| Symptom | Meaning / Action |
| --- | --- |
| “Enter a research topic of at least 3 characters.” | Topic too short; enter a fuller topic |
| “Too many requests right now...” | Rate limit; wait briefly and retry |
| “Too many analyses are running right now...” | Service active job cap reached; retry shortly |
| “The research service is temporarily unavailable...” | Shared state/service outage; retry shortly |
| Start error message | Check connection/inputs and click Analyze Research Gaps again |
| Analysis failed with Retry button | Review steps reported before failure; retry starts a new analysis |
| Session expired notice | Session TTL elapsed or server restarted; start a new analysis |
| Empty limitations/future directions/gaps | Retrieved corpus lacked explicit evidence; try broader/adjusted topic, year range or full-text toggle |
| Partial results warning | Some sources failed/were rate-limited; findings reflect retrieved subset only |
| Export error | Retry; if session expired, start a new analysis |

## 8. FAQ

**Is AWORK.RE free and account-free?** Yes. The public flow requires no account, login, payment or workspace.

**Does it use AI?** The core analysis is evidence-first and deterministic; every finding links to supporting excerpts. Any optional internal assistance is off by default for public analyses, strictly validated against cited excerpts, never treated as proof, and never adds claims beyond the retrieved evidence. The product works without it.

**Are gaps guaranteed to be real research gaps?** No. They are **potential gaps in the retrieved literature**, derived from explicit author-reported limitations/future work and corpus evidence. Always verify against the cited papers and search the wider literature.

**Why does the report say some sources failed?** Scholarly sources can be rate-limited or unavailable. The report shows source statuses and error messages and labels partial coverage honestly; it never presents partial results as complete.

**How do I get a PDF?** Use **Print / Save as PDF** in the Export section.

**Where is my report stored?** Only temporarily in the service for the session lifetime, protected by your tab’s session token; it is not saved to any account/workspace. Export before the session expires if you want to keep it.
