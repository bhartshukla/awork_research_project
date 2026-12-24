# Data Model — AWORK.RE

## 1. Persistence Philosophy

- **Public product:** no account, no user profile, no workspace, no persistent user data. Public analyses live temporarily in a shared `JobStore` (memory or Redis) with expiry and capacity bounds.
- **Legacy authenticated API:** retained for compatibility with Firebase or local JSON fallback repository; not part of the public data model.

## 2. Public Job Record (`ResearchJobRecord`)

Stored as JSON in memory or Redis:

| Field | Type | Notes |
| --- | --- | --- |
| `analysis_id` | string (UUID) | Public identifier in URLs |
| `session_token_hash` | string | `SHA-256` hex of one-time session token; raw token never stored |
| `request` | object | Validated `PublicResearchRequest` dump (topic, optional fields, max_papers, providers, include_full_text, use_ai flag) |
| `expires_at` | float epoch seconds | TTL boundary; expired jobs purged/non-retrievable |
| `status` | `queued` \| `running` \| `completed` \| `failed` | Job lifecycle |
| `stages` | array `{key,label}` | Real pipeline stages appended in order without duplicates |
| `result` | object \| null | Completed sanitized `PublicResearchAnalysis` |
| `error` | string \| null | Safe failure message (no internals) |
| `created_at`, `updated_at` | float epoch seconds | Timestamps |
| `attempts` | int | Worker/execution attempts (incremented on claim) |

## 3. Redis Key Layout (prefix default `awork:public`)

| Key | Type | Purpose |
| --- | --- | --- |
| `{prefix}:job:{id}` | string JSON with PX TTL `(expires_at - now + 60s)` | Job record payload |
| `{prefix}:jobs` | sorted set (score = expires_at, member = id) | Retained index; expired members purged atomically |
| `{prefix}:active` | sorted set (score = expires_at, member = id) | Active (queued/running) capacity index; removed on terminal |
| `{prefix}:queue` | list | FIFO work queue (LPUSH/RPOP) |
| `{prefix}:leases` | sorted set (score = lease expiry, member = id) | Worker lease index; expired leases requeued |
| `{prefix}:lease:{id}` | string worker id, EX lease seconds, NX | Per-job exclusive worker lease |
| `{prefix}:ratelimit:{bucket}:{client}` | sorted set | Sliding-window hits scored by timestamp |
| `{prefix}:ratelimit:{bucket}:{client}:seq` | string counter | Unique member sequence for same-timestamp hits |

Redis scripts:
- **Create:** removes expired job payloads/zset members, checks active/retained caps, writes payload with TTL, adds expiry to `jobs`, adds to `active` if queued/running. Returns 1 ok, 0 active limit, -1 retained limit.
- **Save:** only updates existing payload (never resurrects expired/deleted), refreshes TTL, updates zsets, removes from active/leases on terminal.
- **Rate-limit check:** trims window, checks count vs limit, returns `{allowed, retry_after}` or records hit with expiry.

## 4. Analysis Result (`PublicResearchAnalysis`)

```text
PublicResearchAnalysis
├── id, createdAt, updatedAt
├── request (sanitized summary; no use_ai)
├── status: completed | partial | no_results | failed
├── gap_status: supported | insufficient_evidence
├── evidence_status_message, overview, corpus_note
├── retrieved_at, completed_at
├── providers_requested[]
├── provider_statuses[]  {id,name,description,configured,state,state_label,message}
├── provider_errors[]    {provider,message}
├── papers[]             GapPaperRecord
├── themes[]             GapTheme
├── coverage             GapCoverage
├── coverage_analysis    GapCoverageAnalysis
├── evidence[]           GapEvidenceExcerpt (all excerpts)
├── limitations[]        GapEvidenceExcerpt
├── future_work[]        GapEvidenceExcerpt
├── gaps[]               GapFinding
├── questions[]          GapQuestion
├── ai_theme_interpretations[]           (empty for public)
├── ai_future_work_interpretations[]     (empty for public)
└── ai                   GapAIStatus neutral defaults for public
```

### 4.1 `GapPaperRecord`

`id`, `title`, `abstract`, `authors[]`, `publication_year`, `doi`, `source`, `journal`, `citation_count`, `url`, `pdf_url`, `is_open_access`, `topics[]`, `providers[]`, `external_ids{}`, `first_provider`, `retrieved_at`, `abstract_available`, `full_text_attempted`, `full_text_status`, `full_text_source`, `full_text_format`, `full_text_chars`, `full_text_error`, `analysis_level` (`full_text|abstract|metadata`), `evidence_count`, `limitation_count`, `future_work_count`, `reference_count`.

### 4.2 `GapEvidenceExcerpt`

`id`, `paper_id`, `paper_title`, `doi`, `provider`, `providers[]`, `canonical_url`, `year`, `section`, `excerpt`, `access_level` (`full_text|abstract|metadata`), `extracted_at`, `extraction_method`, `page_number` (nullable; exact-match only), `truncated`, `original_excerpt` (nullable), `verbatim` (true), `normalization` (`whitespace_collapsed`).

### 4.3 `GapTheme`

`id`, `label`, `paper_count`, `paper_ids[]`, `terms[]`, `basis`, `explanation`, `share`, `recurring`.

### 4.4 `GapCoverage`

Corpus/access counts: `scope`, `note`, `corpus_size`, `papers_with_abstract`, `papers_full_text_retrieved`, `papers_abstract_only`, `papers_metadata_only`, `full_text_requested`, `full_text_attempted`, `full_text_failed`, `full_text_not_available`, `full_text_too_large`, `full_text_unsupported`, `open_access_papers`, `providers_requested[]`, `providers_available`, `providers_failed`, `providers_not_configured`, `years_min`, `years_max`, `evidence_total`, `evidence_full_text`, `evidence_abstract`, `evidence_metadata`, `limitation_excerpts`, `future_work_excerpts`, `papers_with_limitations_or_future_work`, `gaps_supported`, `ai_assisted_gaps`, `questions_total`, `ai_assisted_questions`.

### 4.5 `GapCoverageAnalysis`

`scope`, `note`, `method_note`, `corpus_size`, `topics[]`, `methods[]`, `datasets[]`, `populations[]`, `publication_trends[]{year,paper_count}`, `publication_trend_note`, `underrepresented_areas[]`. Each facet: `id`, `label`, `facet_type`, `paper_count`, `paper_ids[]`, `basis`, `explanation`.

### 4.6 `GapFinding`

`id`, `title`, `description`, `label` (“Potential gap in the retrieved literature”), `kind` (`limitation|future_work|mixed`), `gap_type`, `gap_type_label`, `gap_class` (`explicit|inferred`), `gap_class_label`, `gap_class_note`, `origin`, `ai_assisted`, `support_count`, `evidence_strength`, `confidence_level`, `confidence_explanation`, `confidence_is_proof` (false), `terms[]`, `paper_ids[]`, `supporting_papers[]`, `evidence[]` (`GapEvidenceExcerpt`), `contradictory_evidence[]`, `evidence_coverage` (scope, corpus_size, supporting counts, access-level excerpt counts, contradictory count, ratio, coverage_label, note), `disclaimer`.

### 4.7 `GapQuestion`

`id`, `question`, `label`, `rationale`, `origin`, `ai_assisted`, `gap_id`, `gap_title`, `research_direction`, `paper_ids[]`, `evidence[]`, `disclaimer`.

## 5. Export Data Model

### 5.1 Markdown

`# Research Intelligence Report: <topic>` followed by generated note and disclaimers; then `## 1.` … `## 10.` sections with exact names. Evidence blocks include provenance lines; references include `[key]` citation, paper ID, DOI, providers, source URL, access level and evidence IDs.

### 5.2 JSON Report (`build_json_report`)

Generated from stored analysis: topic/request metadata, `coverage`, `coverage_analysis`, `literature_landscape` (providers/status/papers), `research_themes`/`themes`, `author_reported_limitations`, `author_reported_future_directions`, `potential_research_gaps`, `evidence_backed_research_questions`, `supporting_evidence`, `references`, `analysis_limitations`, and `report_sections` equal to:

```json
[
  "Research Overview",
  "Literature Landscape",
  "Research Themes",
  "Author-Reported Limitations",
  "Future Research Directions",
  "Potential Research Gaps",
  "Evidence-Backed Research Questions",
  "Supporting Evidence",
  "References",
  "Export"
]
```

Public JSON excludes `ai_status`, `ai_theme_interpretations` and `ai_future_work_interpretations`.

## 6. Frontend Storage

`sessionStorage` only, under the research session key: `{ analysisId, sessionToken, topic, startedAt }`. No report data, no identity, no tokens in `localStorage`. Cleared on expiry/404 or new topic start.

## 7. Retention & Deletion

- Records are purged on TTL (`expires_at <= now`) during create/get/save/counts/purge calls and Redis expiry.
- Deleted/expired jobs cannot be resurrected by late saves.
- `POST /analyses` purges expired jobs before capacity checks.
- Public analyses are not written to Firestore or any workspace store.
