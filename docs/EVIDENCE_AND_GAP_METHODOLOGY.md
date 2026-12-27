# Evidence and Gap Methodology — AWORK.RE

## 1. Epistemic Contract

AWORK.RE reports **what the retrieved corpus says and what it does not appear to cover**, not what the global literature contains. Every finding is scoped to the papers actually retrieved for that analysis.

Non-negotiable statements used throughout the product and exports:

- **Potential gap label:** “Potential gap in the retrieved literature”
- **Evidence disclaimer:** “Coverage, themes and gaps reflect only the retrieved corpus for this analysis, not the global literature. A potential gap is not proof that research is absent.”
- **Generated note:** “Generated from the retrieved corpus for this analysis only. Potential gaps are not proof that research is absent from the wider literature.”
- **Question disclaimer:** “Suggestions for further investigation, not findings. Verify against the cited excerpts.”

The system never asserts that a topic, method, population or gap is globally novel or globally absent.

## 2. Corpus Construction

1. **Query:** topic plus optional research question, discipline, keywords, year range, provider subset and `max_papers` (1–25).
2. **Retrieval:** independent academic sources queried; provider statuses/errors recorded.
3. **Deduplication:** records merged by normalized DOI and/or normalized title; provider lists and identifiers combined; best metadata fields retained.
4. **Ranking & cap:** relevance/recency/citation signals (deterministic; no hidden personalization) cap unique papers at `max_papers`.
5. **Coverage classification:**
   - `full_text` — legally accessible open-access full text retrieved and parsed.
   - `abstract` — abstract available, full text not retrieved (or disabled).
   - `metadata` — title/venue/identifiers only.
6. **No bypass:** paywalls are never bypassed; full-text downloads enforce HTTPS/public host checks, SSRF/metadata protections, redirect validation, type/size limits and timeouts.

## 3. Evidence Excerpts

### 3.1 What qualifies

Only author-written statements explicitly describing limitations, caveats, future work or further research needs. Excerpts are extracted from candidate sections/paragraphs via deterministic phrase/cue detection and sentence segmentation.

### 3.2 Noise filtering

Rejects:
- Reference-list/bibliography lines and citation-only fragments.
- Headings/labels without sentence content.
- Figure/table captions.
- Very short fragments, abbreviations, or non-sentence artifacts.
- Non-informative cue boilerplate lacking substantive content.

### 3.3 Verbatim & provenance fields

Each `GapEvidenceExcerpt` includes:
- `id`, `paper_id`, `paper_title`, `doi`, `provider`, `providers`, `canonical_url`, `year`
- `section` (e.g., limitations, future_work, abstract, full_text)
- `excerpt` — verbatim text, whitespace collapsed (`normalization: "whitespace_collapsed"`), `verbatim: true`
- `original_excerpt` — full source sentence when display truncation occurs; `truncated`
- `access_level` (`full_text` | `abstract` | `metadata`)
- `extraction_method` (e.g., `section_phrase_match`, `abstract_cue_match`, `pdf_page_phrase_match`)
- `extracted_at` (UTC ISO timestamp)
- `page_number` — populated **only** when an exact PDF page text match uniquely identifies the page; never inferred from guesses.

### 3.4 Provenance rules

- Excerpt text must come from retrieved source content; no paraphrasing inside excerpt fields.
- Metadata-only papers never produce excerpt-based findings.
- Page numbers are omitted when uncertain.
- Truncation is explicit and original sentence preserved where captured.

## 4. Themes and Coverage

- **Themes** are deterministic clusters of recurring vocabulary/topic metadata across retrieved records. Each carries:
  - `label`, `paper_count`, `paper_ids`, `terms`, `basis`
  - `share` (paper_count / corpus_size), `recurring` (observed in more than one retrieved record)
  - `explanation` stating the observed count/scope and that it is not a claim about the wider literature.
- A theme observed in one record is explicitly marked non-recurring (“Observed in one retrieved record”).
- **Coverage facets** (topics, methods, datasets, populations, publication years) are detected with deterministic term/cue rules over titles, abstracts, topics and accessible text. Under-represented facets are differences within the retrieved corpus only and are not treated as evidence of absence.

## 5. Gap Discovery

### 5.1 Candidate generation

Candidates are derived from:
- Author-reported limitation excerpts.
- Author-reported future-work excerpts.
- Combined limitation/future-work evidence clusters.
- Corpus coverage patterns where directly supported by explicit evidence (never absence alone).

Evidence is clustered without chaining unrelated excerpts (an excerpt joins a cluster only when it directly shares meaningful contextual terms with the cluster evidence). Each candidate has a specific title and description generated from the supporting evidence rather than a generic category label.

### 5.2 Gap attributes

- `label`: always `Potential gap in the retrieved literature`.
- `kind`: `limitation`, `future_work`, or `mixed`.
- `gap_type`: empirical, methodological, theoretical, contextual/other classification from deterministic cues; `gap_type_label` is human-readable.
- `gap_class`: `explicit` when the authors explicitly report the concern; `inferred` when derived by linking explicit evidence (never from absence alone); `gap_class_note` explains the basis.
- `support_count` / `supporting_papers` / `evidence`: linked papers and excerpts.
- `evidence_strength` and `confidence_level`: `limited` or `moderate` based on evidence breadth/depth; `confidence_explanation` states the basis and that confidence is **not proof**; `confidence_is_proof` is always false.
- `evidence_coverage`: corpus size, supporting papers/excerpts counts, full-text/abstract/metadata excerpt counts, supporting paper ratio, optional contradictory evidence count, coverage label, and note scoping to retrieved corpus.
- `contradictory_evidence`: mapped excerpt(s) with reason/matched terms/note when a retrieved record complicates or contradicts the gap; absence of mapped contradictions is explicitly **not** evidence of consensus.
- `disclaimer`: evidence disclaimer.

### 5.3 What the engine must not do

- Must not generate gaps from zero supporting excerpts; unsupported candidates are dropped or shown as unsupported (never treated as findings).
- Must not claim “no research exists”, “first study”, “unexplored globally”, “novel contribution” or similar global absence claims.
- Must not inflate confidence or convert corpus coverage counts into field-wide statistics.
- Must not fabricate citations, DOIs, URLs, page numbers, years, metrics or excerpts.

## 6. Research Questions

Questions are generated deterministically for top gaps (up to 6) only when supporting evidence exists:
- Linked to `gap_id` and `gap_title`.
- Specific phrasing grounded in gap evidence terms/focus.
- Includes `rationale`, `research_direction`, supporting paper IDs/excerpts and disclaimer.
- Labelled as suggested research questions, not established findings.
- No question is generated for unsupported gaps or when no evidence-backed gaps exist.

## 7. Optional Internal AI Validation (Disabled by Default)

When an operator enables internal AI (not exposed in the public product):
- AI may only suggest gaps, questions, theme interpretations or future-work interpretations grounded in cited excerpts.
- Every suggestion is parsed and validated against:
  - existing paper IDs and excerpt IDs/citations
  - explicit evidence presence and overlap
  - schema/length/count bounds
  - rejection of global absence/novelty claims
  - deduplication and caps
- Rejected claims are recorded internally with reasons; they never appear in public output.
- AI failure/unavailability/invalid JSON yields deterministic results unchanged (fail-open).
- Public results normalize AI status and strip AI interpretations and origin/internal diagnostics.

## 8. Limitations of the Methodology

- Retrieval depends on source coverage, query wording, year filters, API availability/rate limits and open-access availability.
- Metadata quality varies by source (abstracts/keywords may be missing or noisy).
- Full-text extraction is bounded to legal open-access sources; PDF parsing can miss non-standard layouts.
- Deterministic cue detection has recall/precision limits and is not a systematic review or meta-analysis.
- Themes/coverage use term rules, not manual domain coding.
- Every conclusion requires human validation against the cited papers and a broader literature search.

## 9. Cross-Paper Comparison and Contradiction Detection

The cross-paper intelligence engine (`backend/app/services/gap_explorer/cross_paper.py`) adds deterministic cross-corpus analysis:

- **Paper comparison** — each retrieved paper is structured across objectives, research questions, methodology, datasets/samples, context/geography, findings/conclusions, author-reported limitations and author-reported future directions. Every field carries `status` (`reported` | `unknown`), value, basis and verbatim evidence excerpts with full provenance. Unreported facets remain `Unknown` and are never inferred.

- **Contradiction detection** — stance-bearing claim sentences are extracted with resolved direction (supportive/positive vs opposing/null). A contradiction is flagged only when two independent papers report opposing stance cues on a shared research focus (gated on shared non-stance focus terms and Jaccard similarity). Wording-only differences with the same stance are rejected as `wording_only_same_stance`; pairs with opposing cues but insufficient shared focus are rejected as `insufficient_shared_focus`. Rejected candidates are recorded separately and never surfaced as contradictions. Each accepted finding lists involved papers, respective findings, exact verbatim excerpts, methodological/contextual differences, confidence (`moderate`/`limited`) and evidence coverage, with a disclaimer that it is a potential corpus-scoped contradiction, not proof of global disagreement.

- **Gap validation** — each potential gap is validated against corpus-scoped criteria (independent supporting papers ≥2, strong evidence traceability, repeated signal, no mapped contradictory evidence, publication-year coverage, methodological/contextual diversity, corpus support ratio). Validation statuses: `validated_in_corpus`, `contested`, `insufficient`, `weak_evidence`. Validated gaps keep the `Potential gap in the retrieved literature` label and are never claimed as globally established. Kinds distinguish author-reported limitations, author-reported future directions, mixed concerns and AI-assisted synthesised concerns.

- **AI interpretation validation** — optional AI may only interpret deterministic contradictions or validated gaps. Claims citing papers outside the target, unsupported by cited evidence, or making global absence/novelty claims are rejected. Accepted interpretations are labelled `ai_assisted_interpretation` with the `AI suggestion - not evidence` disclaimer.
