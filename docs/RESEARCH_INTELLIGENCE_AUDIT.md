# AWORK.RE — Research Intelligence Audit

**Audit date:** 2026-12-23  
**Question:** Does the current implementation deliver trustworthy, evidence-backed research intelligence and gap discovery from real academic literature?  
**Evidence labels:** Verified / Code-inspected only / Not tested / Blocked.

## 1. Verdict

**Partially delivered — credible deterministic MVP, not yet a strong automated gap-discovery engine.**

The engine is genuinely evidence-grounded in implementation: it retrieves real records, never fabricates papers on failure, keeps provenance on every excerpt, labels potential gaps as corpus-scoped candidates, maps coverage/contradictions, and validates optional AI output against cited evidence. Its weak points are **corpus depth**, **extraction cleanliness**, and **gap synthesis/deduplication**.

| Dimension | Score | Evidence |
|---|---|---|
| Real literature retrieval | 6/10 | Verified live: 4 of 7 non-optional providers available, 3 failed/rate-limited; optional providers unconfigured. Real papers returned. |
| Corpus depth / evidence yield | 4/10 | Verified live: 1/12 full texts, 3 abstracts, 8 metadata-only; excerpts from only 2 papers. |
| Provenance & inspectability | 8/10 | Verified live + code: paper/section/access/method/provider/URL/DOI; exact PDF page only when matched; evidence cards and references. |
| Deterministic extraction quality | 5/10 | Verified live: relevant limitation/future-work excerpts found, but heading and fragment artifacts observed. |
| Gap discovery quality | 4.5/10 | Verified live + code: classified, evidence-linked, coverage-aware candidates; but generic titles, overlapping single-paper findings, limited cross-paper synthesis. |
| Themes & landscape coverage | 5.5/10 | Verified live: 8 themes, coverage keys populated; but corpus mostly metadata-only limits insight. |
| Research questions | 7/10 | Verified live: 6 questions each linked to evidence; deterministic; labelled suggestions. |
| Optional AI synthesis | N/A live / 7 code+test | Verified live: gracefully unavailable; **Blocked** for live output. Unit tests cover validation/overclaim rejection. |
| Transparency / epistemic safety | 8.5/10 | Partial/insufficient states, disclaimers, no global-absence claims in deterministic paths, AI overclaim rejection tests. |
| Exports & provenance preservation | 8.5/10 | Verified live: Markdown 55k chars / 10 sections; JSON 18 keys / 12 references. |

## 2. Live Analysis Evidence

### 2.1 Main run (real providers)

- **Topic:** `Artificial Intelligence in Early Mental Health Detection`
- **Request:** `max_papers=12`, `include_full_text=true`, `use_ai=false`
- **Result:** job `completed`; analysis `status=partial`; `gap_status=supported`
- **Elapsed:** ~34.8 s, 12 polls (2 s script interval)
- **Corpus:** 12 unique papers, years 2016–2026; 3 papers with abstracts (3 abstract-only), 1 full-text retrieved, 8 metadata-only; 1 open-access paper detected; 12 evidence excerpts (11 full-text, 1 abstract).
- **Evidence:** 6 limitation excerpts, 6 future-work excerpts, contributed by 2 of 12 papers.
- **Findings:** 8 potential gaps, 6 questions, 8 themes, 0 AI-assisted.
- **Coverage analysis:** all sections present (`topics`, `methods`, `datasets`, `populations`, `publication_trends`, `underrepresented_areas`) with method note; actual breadth limited by corpus.
- **Exports:** Markdown HTTP 200 (10 numbered sections, 55,470 chars); JSON HTTP 200 (18 top-level keys, 12 references); both with attachment filenames; session required.

### 2.2 Provider status (live)

| Provider | Live state | Result count | Note |
|---|---|---|---|
| OpenAlex | `rate_limited` | — | HTTP 429 from upstream |
| Semantic Scholar | `rate_limited` | — | HTTP 429 from upstream |
| Crossref | `available` | 12 | supplied top-ranked sample papers |
| arXiv | `available` | 12 | — |
| Europe PMC | `available` | 12 | — |
| PubMed | `temporarily_unavailable` | — | “Provider could not be reached.” |
| CORE | `not_configured` | — | Optional `CORE_API_KEY` unset |
| DOAJ | `available` | 12 | — |
| Unpaywall | `not_configured` | — | Optional `UNPAYWALL_EMAIL` unset |

Sample retrieved papers were Crossref records with relevant titles (mental health early detection / AI). Only 1 had retrievable full text in this run (JMDH 2025 article, DOI `10.2147/jmdh.s559626`) despite 4 providers reporting 12 results each — retrieval/ranking fairness should be reviewed (though first 5 sample records alone were Crossref; full provider mix of all 12 not exhaustively checked).

### 2.3 Second run (AI path)

- `max_papers=3`, `include_full_text=false`, `use_ai=true`
- Job `completed`; analysis `partial`; 3 papers; 0 limitations; 1 future-work excerpt; 1 gap; 1 question.
- AI: `requested=true, checked=true, available=false, used=false, status=unavailable`, details/error `"Ollama is not reachable at http://localhost:11434"`. Deterministic output preserved.
- Direct check to `http://localhost:11434/api/tags` failed (connection refused/unreachable). Ollama CLI not present in environment.

## 3. Subfeature Audit

### 3.1 Literature discovery & provider layer

**Implemented (code-inspected):**
- 8 discovery adapters in `backend/app/integrations/academic/`: OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed, CORE, DOAJ; Unpaywall OA lookup.
- Shared base handles timeout, bounded retries with exponential backoff, 429 `Retry-After`, 5xx transient classification, 4xx failure states, 300 s caching, state/message tracking, no secret leakage.
- Round-robin/merged provider results, DOI/title dedupe with metadata merging, term/citation/abstract ranking, `max_papers` cap.
- Partial provider failures become `provider_errors` + `provider_statuses` and `status=partial`.

**Live limitations observed:**
- Free public APIs rate-limit unreliably (OpenAlex, Semantic Scholar).
- PubMed network reachability failed in audit.
- CORE/Unpaywall need optional configuration not present.
- No user provider selection in UI; public status endpoint does not probe.
- Full-text coverage is low; many records are metadata-only.

### 3.2 Full-text retrieval & provenance

**Implemented:**
- `FullTextService`: only metadata-exposed OA URLs or Unpaywall result; URL sanitization (public HTTP/HTTPS only, private/loopback/link-local blocked); HTML rejected; PDF parsed via PDFService, JATS XML parsed; caps: 160k chars total, 16k per section, 20 s timeout, concurrency 3; multi-location Unpaywall retry; unsupported/too-large/failed statuses.
- Evidence objects include paper id/title, DOI, provider(s), canonical URL, year, section, excerpt, access level, extraction timestamp, extraction method, truncated flag; PDF page number only from exact page text match.

**Live behavior:**
- 1/12 full text retrieved; 11 `not_available`; 0 failures/too-large/unsupported.
- Excerpt provenance fields were populated in live output (paper id, section, access level); full-text article yielded 11 excerpts.
- Quality issue: extracted future-work excerpt `"Future Research Directions"` (a heading) and `"tions for stakeholders, and suggests directions for future research."` (broken layout fragment).

### 3.3 Evidence mining quality

**Deterministic pipeline (mining.py):**
- Splits sentences; detects limitation/future-work cues in abstracts and full-text sentences/sections; cleans/truncates excerpts; scores/ranks; dedupes by evidence id; adds exact page provenance.
- Section-based extraction treats every sentence in explicit limitation/future-scope sections as author-stated; body/abstract sentences require cue detection.
- Dedup exists, but live output shows heading and broken-sentence artifacts survive.

**Live sample excerpts (verbatim from response, truncated for display here):**
- Limitation: `"Despite significant advancements, the application of AI in mental health faces several limitations."` (relevant)
- Limitation: `"This section compares AI's effectiveness with traditional methods, analyzes limitations, explores implica..."` (meta/roadmap sentence in discussion; less useful as a study limitation)
- Future work: `"Future research should focus on longitudinal outcome studies, ethical integration of the method with existing mental health services..."` (relevant, abstract)
- Future work: `"Future Research Directions"` (heading artifact — defect)
- Future work: `"tions for stakeholders, and suggests directions for future research."` (fragment artifact — defect)

### 3.4 Themes & coverage

- Deterministic themes built from observed corpus terms/paper clustering; live returned 8 themes. (My first script sampled `.title`; schema field is `label`, so labels were not captured in the saved JSON; UI/report code renders `theme.label` and tests cover it — code-inspected, labels **Not tested** live.)
- Coverage tracks corpus size, abstract/full-text/metadata counts, full-text outcomes, provider counts, year span, evidence counts, gap/question counts (live values matched 12/3/1/8/12/8/6).
- Coverage analysis extracts topics/methods/datasets/populations/trends/underrepresented areas using deterministic cues with explanatory notes; on a 12-paper corpus with 8 metadata-only papers, conclusions are necessarily thin.

### 3.5 Potential gap findings

**Implemented (code-inspected + tests):**
- Labels: `Potential gap in the retrieved literature` (`GAP_LABEL`), explicit epistemic disclaimer.
- Gap classes: `explicit`, `inferred`, `unverified_candidate`; gap types: empirical/theoretical/methodological/contextual/technological; origin deterministic vs AI-assisted; support count; evidence strength/confidence; evidence coverage (supporting paper ratio, excerpt counts by access level, contradictory count, coverage label limited/partial/broad); confidence explanation and `confidence_is_proof=false`.
- Contradictory evidence attached with reason/matched terms/excerpt/note.
- Single-paper deterministic gaps are classified explicit but coverage limited (tested).

**Live output (main run):**
- 8 gaps from 12 excerpts across 2 of 12 papers.
- Sampled titles: `"Recurring limitation or future-work need across 2 retrieved papers: health, mental, focus"` (1 multi-paper gap), then multiple single-paper gaps like `"Author-stated limitation in \"Reimagining Mental Health...\""`, `"Author-stated limitation / future-work need in ..."`, `"Author-stated future-work need in ..."`.
- Sampled gap classes: all `explicit`; evidence counts 1–3; supporting papers 1–2. 0 AI-assisted.
- **Assessment:** findings are traceable and honest, but generic, overlapping, and mostly poster-style restatements rather than synthesized research gaps. The recurring multi-paper gap has a keyword-list title (“health, mental, focus”) rather than a domain-meaningful synthesis.

### 3.6 Research questions

- Live: 6 questions, all deterministic, each with 2–3 linked evidence excerpts.
- Wording is templated but clearly linked to evidence and labelled as suggestions (e.g., `"How could the limitation described in \"...\" be addressed or tested in future research?"`; multi-paper `"What evidence could address the limitation or future-work need related to health, mental, focus reported across 2 retrieved papers?"`).
- Insufficient evidence yields no gaps/questions (tested).

### 3.7 Contradictions

- Implemented via contrast cue mapping across papers with provenance and max caps; unit tests cover false-positive avoidance and overclaim rejection.
- Live run: not captured whether any contradictions were mapped; sampled gap output showed none. Marked **Code-inspected/tested; live presence not verified**.

### 3.8 Optional AI synthesis (Ollama)

- Strict system/user prompt: use only supplied data, never invent papers/citations/DOIS/pages/stats, never claim global absence/novelty, exact JSON schema, max 5 per list, shared-term grounding.
- `validate_ai_suggestions` / `validate_ai_interpretations`: validate cited paper IDs, term overlap, question format, reject global absence/first-study/novelty overclaims, surface rejected claims, label AI-assisted, preserve deterministic output on any failure.
- Tests cover unavailable/invalid/valid suggestions, rejected overclaims, theme/future-work interpretations.
- Live: Ollama unreachable → status `unavailable`, deterministic preserved, no AI outputs. **Blocked** for live AI quality evaluation.

### 3.9 Report exports

- Markdown live output: title, request/overview, retrieved literature summary, coverage, themes, limitations, future directions, potential gaps with evidence, questions, evidence references, known limitations/unanswered areas. 55,470 chars for 12 papers with one full text.
- JSON live output: `report_type=awork_research_intelligence`, schema 1.0, `generated_at`, disclaimer notice, analysis metadata, request, overview, landscape, author-reported limitations/future directions, AI interpretations, potential gaps, suggested questions, supporting evidence, retrieved papers, references (12), AI status, analysis limitations.
- References built only from retrieved metadata via APA-style citation service; DOI/source links added; references prioritized for evidence-bearing papers (code-inspected). No fabricated references.
- PDF is browser print only; untouched server PDF export does not exist (format=pdf → 422 live).

## 4. Epistemic Safety Assessment

Strengths:
- Constant corpus-scoped disclaimer in gap labels, coverage notes, report notice, export notice and UI.
- `gap_status=insufficient_evidence` and empty gaps/questions when evidence is too limited; no fabrication on all-provider failure (tests + code; live partial verified).
- Partial provider results explicitly marked (`status=partial`), provider errors listed.
- AI output strictly separated/labelled and validated; global-absence/novelty overclaims rejected (unit-tested).
- Page number provenance only from exact page match; no invented pages.
- References generated only from retrieved metadata.

Residual risks:
- Auto-generated titles/excerpts may read as authoritative despite disclaimer; extraction noise can mislead.
- Generic/overlapping gap cards can imply more distinct gaps than truly exist.
- Keyword-only recurring gap labels may not represent a meaningful research gap.
- Live AI guard behavior only verified with mocks, not a real model.
- “Potential gap” label and disclaimers mitigate but cannot prevent over-reliance; UI should continue emphasizing verification.

## 5. Recommendations Specific to Research Intelligence

1. **Extraction cleanup:** remove headings/short boilerplate, fix PDF line-break/hyphen fragmentation, require minimum informative sentence, avoid meta-sentences (“This section analyzes limitations…”) as excerpt evidence where possible; add golden tests from actual PDFs/JATS.
2. **Gap clustering & dedupe:** merge overlapping single-paper excerpts; dedupe near-duplicate gap cards; generate meaningful titles from top content terms + gap type; require ≥2-paper support for higher-strength findings or explicitly label single-paper gaps as limited leads; prevent multiple near-identical cards per paper.
3. **Coverage depth:** enable Unpaywall/CORE or guide configuration; surface reason per paper for full-text unavailability; prioritize papers with abstracts/full text in ranking while keeping diversity.
4. **Provider resilience/fairness:** inspect why live top results were dominated by Crossref despite 4 available providers; add provider diversity in final ranked selection and cache/last-good results.
5. **Theme quality:** verify/theme labels displayed in live UI; consider explicit provenance of theme terms and minimum support.
6. **AI:** add documented setup and an opt-in live smoke test against a small local model; keep optionality.
7. **Exports:** include theme labels/evidence summaries in JSON check; consider BibTeX/RIS and server PDF later.

## 6. Verification Boundaries

- All live results above come from real external providers on 2026-12-23, but external availability varies; not a controlled benchmark.
- Only two live topics/runs performed (12-paper main, 3-paper AI-disabled-fulltext run), both same topic; other topics not tested live.
- No live Ollama output was generated.
- No browser-level visual verification of themes, gap expansion, print, or export downloading was performed; those are covered by jsdom/RTL tests and API calls.
