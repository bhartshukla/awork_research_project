# AWORK.RE — API Documentation

Base URL: `/api/v1`

All endpoints except `/health` and `/health/services` require `Authorization: Bearer <Firebase_ID_Token>` (or `dev-local:<uid>:<email>:<name>` in local development mode).

## Endpoints

### Health & Auth
- `GET /health` — Application health check.
- `GET /health/services` — Status of Firebase Admin, Ollama AI, OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed, CORE (optional), DOAJ (public), and Unpaywall (optional).
- `GET /auth/me` — Returns authenticated user identity.

### Projects
- `GET /projects` — List user's research projects.
- `POST /projects` — Create a research project.
- `GET /projects/{id}` — Get a single project (403 if owned by another user).
- `PATCH /projects/{id}` — Update project fields/status/progress.
- `DELETE /projects/{id}` — Delete a project.

### Academic Discovery
- `GET /research/providers` — List supported academic APIs.
- `GET /research/search?q=...&providers=...&year_from=...&year_to=...&author=...&open_access=...&sort=...&page=...` — Unified search with deduplication.
- `GET /research/papers/{paper_id}` — Fetch single paper details by provider ID or DOI.

### Paper Library
- `GET /papers` — List saved papers.
- `POST /papers` — Save a paper.
- `GET /papers/{id}` — Get saved paper.
- `PATCH /papers/{id}` — Update tags, notes, project links, read/important flags.
- `DELETE /papers/{id}` — Remove saved paper.

### PDF & Analysis
- `POST /pdf/extract` — Multipart PDF upload; validates `.pdf` + `%PDF` signature + size <= 20 MB; returns metadata, full text, and per-page text.
- `POST /pdf/analyze` — Extract and analyze PDF or pasted text into 12 structured sections + TF-IDF keywords.
- `GET /pdf/analyses` — List saved analyses.
- `DELETE /pdf/analyses/{id}` — Delete a saved analysis.

### AI Assistant (Ollama)
- `GET /ai/status` — Check Ollama availability and configured model.
- `POST /ai/chat` — Multi-turn research chat with optional paper/PDF context.
- `POST /ai/summarize` — Structured summary.
- `POST /ai/analyze-paper` — AI-assisted section extraction.
- `POST /ai/compare-papers` — Compare 2–5 papers.
- `POST /ai/generate-research-questions` — Generate research questions.
- `POST /ai/literature-review` — Literature review outline from provided papers.

### Citations, Notes, Reports & Activity
- `POST /citations/generate` — Format APA 7, MLA 9, IEEE, Chicago citations + missing metadata warnings.
- `POST /citations/lookup` — Lookup DOI metadata via Crossref.
- `GET /notes`, `POST /notes`, `PATCH /notes/{id}`, `DELETE /notes/{id}`
- `GET /reports`, `POST /reports`, `POST /reports/draft`, `GET /reports/{id}`, `PATCH /reports/{id}`, `DELETE /reports/{id}`
- `GET /activity` — Recent user activity feed.
- `GET /workspace/export` — Export all records owned by the active identity, including `gap_analyses`.
- `DELETE /workspace/reset` — Delete all records owned by the active identity, including `gap_analyses`.

### Research Gap Explorer (Phase 6A)
All endpoints require authentication (guest dev token in local development) and enforce per-user ownership. Analysis IDs owned by another user return 403.

- `POST /gap-explorer/analyses` — Run a research gap analysis. Body fields: `topic` (required, 3–300 chars), `research_question`, `keywords` (max 20), `domain`, `year_from`, `year_to`, `max_papers` (1–25, default 12), `providers` (subset of `openalex`, `semantic_scholar`, `crossref`, `arxiv`, `europe_pmc`, `pubmed`, `core`, `doaj`; default all), `include_full_text` (default true), `use_ai` (default true; optional local Ollama only), `project_id` (must be owned). Returns the persisted analysis with status `completed | partial | no_results | failed`, progress/timeline, provider statuses/errors, deduplicated papers, observed themes, corpus coverage, `coverage_analysis` (corpus-scoped topics, deterministic method cues, explicitly named datasets, population cues, publication-year distribution, and under-represented/undetected facets with paper IDs and disclaimers), verbatim evidence excerpts with provenance, deterministic gap findings, suggested research questions, and AI status. `coverage_analysis` is also included in saved-note markdown and generated report sections. Synchronous completion response; progress/timeline are persisted for status polling/UI display.
- `GET /gap-explorer/analyses` — List the active user's saved analyses (summaries).
- `GET /gap-explorer/analyses/{analysis_id}` — Full persisted analysis.
- `GET /gap-explorer/analyses/{analysis_id}/status` — Analysis status/progress snapshot.
- `GET /gap-explorer/analyses/{analysis_id}/evidence` — Supporting evidence: coverage, all excerpts, limitations, future work, and paper records with provenance.
- `POST /gap-explorer/analyses/{analysis_id}/refresh` — Re-run retrieval and analysis for the saved request; increments `analysis_version` and preserves saved note/report IDs and ownership.
- `POST /gap-explorer/analyses/{analysis_id}/save-notes` — Save supported findings (and optionally suggested questions) to Research Notes. Optional body: `finding_ids`, `include_questions` (default true), `title`, `project_id`. Returns 400 when no evidence-backed findings exist or selected IDs are invalid.
- `POST /gap-explorer/analyses/{analysis_id}/create-report` — Create a Research Report from supported findings with real references generated from retrieved paper metadata. Optional body: `finding_ids`, `include_questions`, `title`, `project_id`. Returns 400 when no supported findings exist.
- `GET /gap-explorer/providers/health?probe=true|false` — Provider health/status states for OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed, CORE, DOAJ, and Unpaywall, plus local Ollama availability. `probe=true` sends a lightweight live request to each configured provider.

Every excerpt carries `paper_id`, DOI (if available), provider(s), canonical URL, year, section, verbatim excerpt, access level (`full_text | abstract | metadata`), extraction timestamp, extraction method, and optional `page_number`. `page_number` is populated only when the excerpt sentence is an exact whitespace-normalized case-insensitive substring match on exactly one page of a retrieved PDF's extracted per-page text; it is `null` for XML/abstract evidence, absent matches, or ambiguous multi-page matches, and is never inferred or estimated. OpenAlex normalization collects PDF URLs from all reported OA `locations` in addition to primary/best locations, and the optional Unpaywall lookup returns all reported OA locations and PDF URLs; full-text retrieval tries those candidate locations sequentially until one succeeds. Gap findings are labeled **“Potential gap in the retrieved literature”** and evidence excerpts retain `paper_id`, DOI (if available), provider(s), canonical URL, year, section, verbatim excerpt, access level, extraction timestamp, and extraction method; page numbers are never inferred. Each finding includes `gap_type` (`theoretical | methodological | empirical | contextual | technological`) with a label, `gap_class` (`explicit | inferred | unverified_candidate`) with the labels `Explicit Gap`, `Inferred Gap`, `Unverified Candidate` and a basis note, `supporting_papers`, `contradictory_evidence` (lexically detected contrasts with provenance; empty when none mapped), `evidence_coverage` (corpus size, supporting papers/excerpts, access-level breakdown, ratio, coverage label, contradictory count), `confidence_level`, `confidence_explanation`, and `confidence_is_proof: false`. `contradictory_evidence` is populated by a conservative cross-paper lexical scan of retrieved abstracts and accessible full text for contrast/null-result/resolution cues sharing salient terms with a finding; each mapped item keeps full provenance and a note that it is a lexical contrast candidate, not proof of disconfirmation, and never overwrites supporting evidence or removes a finding. Contradictory mappings are included in saved-note markdown and report sections. AI gap suggestions and research questions that assert global absence, that no prior research exists, first/only-study claims, confirmed gaps, or guaranteed novelty are rejected with reason `global_absence_or_novelty_overclaim` and deterministic results are preserved. Optional validated AI theme/future-work interpretations are returned additively as `ai_theme_interpretations` and `ai_future_work_interpretations`: theme interpretations must cite an existing deterministic theme and only paper IDs in that theme; future-work interpretations must cite papers with actual author-stated future-work excerpts and are returned with those verbatim excerpts and provenance; both require lexical grounding in cited evidence, reject overclaims with the same reasons, cap at 5 items, never overwrite deterministic themes/excerpts, and are labeled AI-assisted interpretations with disclaimers (not findings/author claims/proof). `ai` reports `theme_interpretation_count` and `future_work_interpretation_count` alongside gap/question counts and rejected claims; saved Notes and created Reports include validated interpretations with explicit verification disclaimers. Confidence reflects support only within the retrieved corpus and is not proof of a research gap or global absence; AI/model confidence is not proof. AI-assisted items are labeled as suggestions or AI-assisted interpretations and are only retained after validation against cited evidence. Coverage reflects only the observed retrieved corpus, not global literature coverage. `coverage_analysis` under-represented/undetected facets are explicitly corpus-scoped and are not evidence of absence in the wider literature.

