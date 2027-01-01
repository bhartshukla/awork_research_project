# Research intelligence architecture audit

## Stage 0 baseline

The audit started from a clean `main` at `8b12856`. The React and TypeScript frontend stores research sessions, evidence and comparison state in IndexedDB. The FastAPI backend uses HTTPX and Pydantic for provider requests and validation. The application requires no shared database for research sessions.

Replaying the original 100 captured regression topics through the current scorer reproduced the checked-in report byte for byte. This isolates the scoring and evidence-transformation baseline from changing live provider responses. Historical and held-out evaluation reports remain intact. [Original regression report](GENERAL_PURPOSE_REGRESSION_100.md) · [Previous upgrade](RESEARCH_QUALITY_UPGRADE.md) · [General-purpose audit](GENERAL_PURPOSE_RESEARCH.md)

| Measure | Reproduced score or count |
|---|---:|
| Paper discovery | 3.7/10 |
| Gap discovery | 0.3/10 |
| Paper comparison | 1.8/10 |
| Dataset discovery | 0.9/10 |
| Overall | 2.0/10 |
| Topics with a close paper | 46/100 |
| Topics with an abstract-linked gap or question | 10/100 |
| Topics with a pair of papers carrying comparison evidence | 25/100 |
| Topics with a close dataset | 16/100 |
| Topics without a complete or partial literature response | 37/100 |
| Topics without a complete or partial dataset response | 53/100 |
| Sampled gaps with more than one supporting record | 0/13 |
| Sampled close datasets with a supplied file link | 0/29 |

The prior unseen and confirmation cohorts each scored 0.6/10. The programme brief gives 37 close-paper topics in one paragraph. That number describes literature-provider nonresponse in the reproduced report. The close-paper count is 46. [Unseen sample](GENERAL_PURPOSE_UNSEEN_20.md) · [Confirmation sample](GENERAL_PURPOSE_CONFIRMATION_12.md)

## Current data flow

| Boundary | Verified implementation |
|---|---|
| Topic intake | `ResearchNewPage.tsx` submits a topic to `SessionProvider.tsx`. The session API requests a literature search and applies the response through `corpusSession.ts`. |
| Intent and queries | `research_intent.py` extracts rule-based facets with an origin, and `query_expansion.py` preserves the original topic and creates reasoned variants. |
| Provider retrieval | `orchestrator.py` schedules bounded adapter calls and composes the outcome. `providers/base.py` handles HTTP transport, retry, cooldown and short-lived GET caching. |
| Corpus and ranking | `dedup.py` clusters identifiers and conservatively groups titles and authors, retaining provider records. `relevance.py` ranks concept coverage and scope cues. |
| Evidence | `evidence.ts` extracts attributable excerpts. `open_text.py` verifies article identity and permits bounded excerpts from eligible openly licensed content. |
| Gaps | `sourceReview.ts` retrieves supplementary sources. `evidenceRelationships.ts` groups recurring language and excludes some duplicate signals. `CoreAnalysis.tsx` presents the candidates with excerpts. |
| Comparison | `selectComparisonPapers` uses relevance, linked evidence availability and shared terms in comparable fields. The comparison presents those fields and their original sources. |
| Datasets | `datasets.py` normalizes six catalogs, assesses term coverage and keeps access assertions separate from licenses. The frontend can pass terms from a selected gap. |
| Shared state and Ollama | IndexedDB retains the corpus, evidence, related catalog searches and drafts. `assistant.py` optionally ranks supplied citations or proposes a study question. Provider retrieval runs independently of the model. |
| Evaluation | `quality_audit.py` captures provider results. `rate_quality_audit.mjs` samples those records and applies the locked facet rubric. |

## Root causes and stage ownership

| Stage | Finding | Evidence or risk |
|---|---|---|
| 1 Provider reliability | External failures collide with a fixed shared request deadline. Diagnosis varies across scholarly and dataset provider status models. The transport lacks a transient-failure breaker and retries use deterministic backoff. | The regression records 37 literature and 53 catalog nonresponse cases. Separate live observations are needed to attribute failures to credentials, throttling, network transport or parsing. |
| 2 Intent | Facets depend on a small set of cues and do not represent complete variable relationships or resolve ambiguity. | A short query gets a warning, and inferred objective text can be a trigger phrase rather than a research objective. |
| 3 Literature | Lexical coverage drives ranking and can favor incidental mentions. Retrieval depth is fixed across most adapters. | The ranker requires a high topic-term ratio. OpenAlex and Crossref can request a bounded second page, but the same behavior is unavailable on most other adapters. |
| 4 Evidence | Verified full text is limited by identity, reuse license and availability. Evidence extraction is section- and pattern-based. | Accessible abstracts omit many methods and limitations. Available evidence cannot stand in for a full review. |
| 5 Gaps | Shared words in author excerpts are a candidate signal and cannot establish entailment or study independence. | The audited regression had zero sampled candidates with multiple supporting records. |
| 6 Comparison | Pair selection uses lexical overlap and available fields, which cannot verify that outcomes or measurement protocols are compatible. | Only 25 regression topics provided two sampled papers with linked comparison fields. |
| 7 Datasets | Ranking can credit description terms without verifying that required variables exist in the files. | The regression found 16 close-result topics and 0 supplied file links among 29 sampled close records. |
| 8 Integration | Shared local state works, but supplementary retrieval and derived analyses require explicit corpus lineage and invalidation review. | `corpusSession.ts` rebuilds derived state after primary retrieval. Supplementary source review has a separate merge path. |
| 9 Evaluation | Facet vocabulary is a diagnostic, and source-link format is a proxy. | Graded relevance, per-claim verification, and blinded review are needed to assess the 9+/10 gate. |
| 10 Release | Controlled tests, local live responses, independent judgments and GitHub checks need separate reporting. | A working build and smoke tests do not establish generalisation or the gap-discovery USP. |
