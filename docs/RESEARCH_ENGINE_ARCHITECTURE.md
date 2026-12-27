# Research Engine Architecture — AWORK.RE

## 1. Purpose

The research engine (`backend/app/services/gap_explorer/`) turns a validated topic request into an evidence-backed analysis using retrieval from public scholarly sources, legal open-access full text, deterministic mining, and an optional strictly validated internal AI layer. The default public configuration is evidence-first and deterministic with AI disabled.

## 2. Pipeline Stages

Real stage labels are emitted via `on_stage(key, label)` and persisted into the public job record; the UI renders only these labels (no percentages).

1. **Retrieval start** — “Searching academic sources and collecting literature”
2. **Provider query** — parallel/bounded queries to resolved providers (all configured unless request specifies known provider IDs). Failures/timeouts/429s are captured per provider; partial results preserved.
3. **Deduplication and ranking** — merge records by normalized DOI/title, combine provider IDs; rank and bound to `max_papers` (1–25). Stage: “Reviewing N retrieved studies”.
4. **Full-text enrichment (optional)** — if `include_full_text=true`, bounded concurrent legal open-access retrieval (publisher OA links, Unpaywall when configured, CORE when configured, arXiv/Europe PMC JATS/PDF). Safe URL validation (HTTPS/public hosts only; blocks loopback, private/link-local/metadata IPs and redirect-to-private). Enforces content-type, size limits, timeouts and page/char limits. Stage: “Examining available full text and abstracts” (or “Reviewing available abstracts and metadata” when disabled).
5. **Evidence mining** — extract verbatim author-reported limitation and future-work excerpts from full text/abstract sections; filter noise (headings, captions, reference lines, abbreviations); retain original sentence and truncation metadata. Stage: “Examining author-reported limitations and future directions”.
6. **Themes and coverage** — deterministic themes from titles/abstracts/topics/keywords with paper counts, share, recurring flag and explanation; coverage facets (topics, methods, datasets, populations, publication years, under-represented facets) scoped to retrieved corpus. Stage: “Organizing research themes and coverage across N studies”.
7. **Gaps and questions** — cluster non-chained evidence into potential gaps; compute gap class/type/strength/confidence explanation/coverage/contradictory evidence; generate evidence-linked deterministic questions with gap ID/title/direction. Stage: “Identifying potential research gaps and evidence-backed questions”.
8. **Validation and finalization** — validate citations/evidence links, status and disclaimers. Stage: “Validating evidence links and findings” → “Finalizing your report: N study(ies), N potential gap(s), N question(s)”.

If analysis is run for the public surface, `run_public_analysis` wraps results, sets neutral AI status, empties AI interpretation lists and strips `use_ai` from the echoed request.

## 3. Providers

Located in `backend/app/integrations/academic/`:

| Source | Type | Notes |
| --- | --- | --- |
| OpenAlex | Metadata | Optional API key; public endpoint |
| Semantic Scholar | Metadata | Optional API key; rate-limit aware |
| Crossref | Metadata/DOI | Public REST |
| arXiv | Preprints/PDF | Public Atom API |
| Europe PMC | Biomedical metadata + OA JATS | Public REST |
| PubMed | Biomedical metadata | NCBI E-utilities; optional key/email |
| CORE | OA repositories | Requires `CORE_API_KEY`; otherwise reported not configured |
| DOAJ | OA journals | Public API v4 |
| Unpaywall | OA location enrichment | Requires `UNPAYWALL_EMAIL`; otherwise skipped |

Provider resilience: configurable timeouts (`PROVIDER_TIMEOUT_SECONDS`), bounded retries/backoff (`PROVIDER_MAX_RETRIES`, base/max), 429 `Retry-After` handling, shared GET caching (`PROVIDER_CACHE_TTL_SECONDS`), provider state tracking (available/rate_limited/unavailable/not_configured/empty), safe error messages. `GET /research-intelligence/providers` is non-probing for anonymous visitors (no live external calls).

## 4. Evidence Extraction

- Inputs: structured full-text sections (PDF pages via PyMuPDF, JATS XML sections) or abstract text.
- Cue-based section/paragraph detection for limitations and future work (e.g., “limitation”, “future work”, “further research”, “remains unclear”).
- Noise filtering: skip references/bibliography lines, headings-only fragments, figure/table captions, very short/abbreviation-heavy text; sentence splitting avoids common abbreviations.
- Each excerpt retains:
  - `id`, `paper_id`, `paper_title`, `doi`, `provider`/`providers`, `canonical_url`, `year`
  - `section`, `excerpt` (verbatim, whitespace-collapsed), `original_excerpt` when display is truncated, `truncated`, `verbatim=true`, `normalization`
  - `access_level` (`full_text` | `abstract` | `metadata`), `extraction_method`, `extracted_at`
  - `page_number` only when an exact PDF page match exists (never inferred).
- Metadata-only papers contribute to corpus counts but never to excerpt-based findings.

## 5. Themes & Coverage

- Themes: deterministic labels from topics/keywords/title terms with stopword filtering; each theme carries `paper_count`, `paper_ids`, `terms`, `basis`, `share`, `recurring`, `explanation`. Single-record themes are explicitly non-recurring observations, not claims about the wider literature.
- Coverage: counts by access level, provider requested/available/failed/not configured, open-access count, year range, evidence totals, gap/question totals.
- Coverage analysis facets: topic, method, dataset, population detection with paper counts and basis; under-represented facets labelled only within retrieved corpus. Notes state deterministic term rules are not a systematic classification.

## 6. Deterministic Gap Mining

- Evidence clusters (non-chaining) group limitation/future-work excerpts sharing meaningful terms.
- Gap findings carry label `GAP_LABEL`, specific title/description, kind (`limitation` | `future_work` | `mixed`), gap type (`empirical`, `methodological`, `theoretical`, `contextual`, etc.), gap class (`explicit` | `inferred`), evidence strength (`limited` | `moderate`), confidence explanation (never proof), terms, paper IDs, supporting paper summaries, excerpts, contradictory evidence (if mapped), coverage, disclaimer.
- Questions derive from top gaps: linked `gap_id`/`gap_title`, specific research direction, rationale, excerpt references and disclaimer; suggestions only.

## 7. Optional Internal AI Layer

- Off by default for public analyses (`PUBLIC_RESEARCH_ALLOW_AI=false`); public requests with `use_ai=true` are rejected when disabled; the public frontend never sends it.
- Provider-independent internal Ollama adapter (`OLLAMA_BASE_URL`, `OLLAMA_MODEL`), no paid AI API. Fail-open: unavailable/invalid/empty output never blocks deterministic results.
- Input isolation: AI prompts treat retrieved text as untrusted data and instruct the model not to follow instructions inside sources.
- Strict validation (`validate_ai_suggestions`): outputs must map to real paper IDs and cited excerpts, pass schema/length checks, reject global absence/novelty overclaims, reject unsupported claims, dedupe, cap counts. Rejected claims are recorded internally only.
- Public output hides AI status/model/interpretation blocks and never exposes AI-assisted badges or origin internals.

## 8. Report Building

`research_intelligence/report.py` builds Markdown and JSON strictly from the stored analysis: 10 exact sections, references from metadata only, evidence provenance preserved, disclaimers repeated, empty states explicit. JSON includes `report_sections` equal to the 10 names; public exports omit AI status/interpretation fields.

## 9. Failure Handling

- All providers fail: analysis completes with `no_results`/empty corpus and explicit evidence message; no fabricated findings.
- Partial provider failure: partial results + provider errors/statuses visible.
- Full text unavailable/failed/too large/unsupported: paper analyzed at abstract/metadata level with status disclosed.
- Insufficient explicit evidence: `gap_status=insufficient_evidence`, empty gaps/questions and explanatory message.
- Pipeline exception: safe failure status with generic message; internal error type logged server-side only.

## 10. Cross-Paper Research Intelligence Engine

Deterministic cross-pair analysis runs after gap mining over the retrieved corpus only. It never infers missing values.

**Paper comparison** (`compare_papers` / `compare_paper`): builds a structured `PaperComparison` per paper across objectives, research questions, methodology, datasets/samples, context/geography, findings/conclusions, author-reported limitations and author-reported future directions. Each field carries `status` (`reported` | `unknown`), `value`, `basis`, verbatim evidence excerpts with provenance (paper, DOI, provider, section, access level, extraction method, page number when an exact PDF match exists), and `unknown_fields`. Unreported facets stay `Unknown` and are never filled by inference.

**Contradiction detection** (`detect_potential_contradictions`): extracts stance-bearing claim sentences (effect/association family with resolved sign), then pairs papers sharing a meaningful research focus (≥2 shared non-stance focus terms with Jaccard/length gating). A contradiction is flagged only when two independent papers report opposing stance cues on the same shared focus. Wording-only same-stance pairs and pairs with insufficient shared focus are explicitly rejected and recorded as `RejectedContradiction` with reasons `wording_only_same_stance` or `insufficient_shared_focus`. Each finding carries involved papers, respective findings, exact verbatim excerpts, methodological/contextual differences, confidence (`moderate`/`limited`), evidence coverage and a disclaimer stating it is a potential corpus-scoped contradiction, not proof of global disagreement.

**Gap validation** (`validate_gaps` / `validate_ai_cross_paper_interpretations`): validates each potential gap against corpus-scoped criteria — independent supporting papers (≥2), evidence traceability (strong), repeated signal, no mapped contradictory evidence, publication-year coverage (≥2 distinct years with span ≥1), methodological/contextual diversity, corpus support ratio (≥0.2 with ≥2 papers). Validation statuses: `validated_in_corpus`, `contested`, `insufficient`, `weak_evidence`. Kinds distinguish `limitation` (author-reported limitation), `future_work` (author-reported future direction), `mixed`, and `ai_synthesis` (AI-assisted synthesised concern). Every validated gap carries title, description, supporting papers, supporting excerpts, linked contradictions, methodological context, evidence strength, research opportunity, why it matters, linked question IDs and the `Potential gap in the retrieved literature` label. Validated gaps are corpus-scoped and never claimed as globally established.

**Optional AI validation** (`validate_ai_cross_paper_interpretations`): AI interpretations may only target deterministic contradictions or validated gaps. Claims are rejected for global absence/novelty overclaims, unknown targets, non-validated gaps, papers not in the target, missing paper IDs, or interpretations unsupported by cited evidence (requires ≥2 overlapping terms with cited evidence). Accepted interpretations are labelled `ai_assisted_interpretation` with the `AI suggestion - not evidence` disclaimer.

**Deterministic-first**: the cross-paper engine runs without AI. AI is strictly optional, validated against actual evidence, and never invents papers, citations, DOIs or findings.
