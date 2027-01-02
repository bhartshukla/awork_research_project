# Cross-Paper Comparison

Cross-Paper Comparison uses the current topic's shared corpus and the existing browser session. It works with locally retained data and has no model, account, or backend research database requirement.

## Selection and evidence

Select up to six canonical paper records. Search by title, author, year, DOI or provider, and filter to current selections or topic matches. A paper can be retained for comparison even when it is outside the topic filter. The overview distinguishes metadata-only records, abstracts and validated licensed sections. It shows missing methods or evidence coverage without treating the abstract as a full article.

The typed schema defines 48 fields in seven groups, from research objectives and design through sampling, measurement, evaluation, findings and limitations. The deterministic extractor recognizes explicit source labels and a limited set of attributed narrative forms. It reads bounded abstracts and licensed sections already retained on each selected paper. A reported cell contains the original value or excerpt, a stable evidence reference, paper and publication-family identity, provider and available record ID, URL, section, locator, retrieval timestamp and license. Source links and excerpts use the same trace validator as the Gap Explorer. Short explicitly labelled values can use that validator's short-excerpt mode. Stored assistant summaries and detached profile text are excluded.

A field is **Reported** when traced to a recognized source statement, **Not reported** when the retained text contains no verified statement, and **Unclear** when it contains multiple competing values. A missing field describes the app's evidence coverage and does not establish that the full article omitted it. Expanding a cell opens exact evidence. Opening a paper title uses the existing source dialog. The grouping and display controls do not change the evidence.

## Comparability and insights

Numerical comparisons require one literal value per paper, the same stated units, outcome and metric definition, the same reported design, baseline, protocol and measurement conditions, and an aligned population or dataset. Additional known fields such as exposure, comparator, dataset source, sample characteristics, validation and follow-up can stop the comparison when they differ or are missing on one side. Generic metric definitions and protocols are insufficient. Confirmed version links and unresolved possible study or version relationships also prevent direct interpretation of the pair.

A comparable result is an eligibility decision based on the retained fields. Point estimates are neither pooled nor ranked. The engine does not convert percentages, percentage points, currencies, units, or relative effects. An equal point value is not an equivalence test, and a difference is not statistical significance. Findings stay visible when comparison fails. Opposite association wording is only paired when specific reported context matches, and opposing excerpts are shown separately. Matching methodology or dataset labels surface recurring wording alongside linked citations. A shared dataset or DOI cannot prove independent confirmation, and differences in methods do not establish what caused a difference in outcomes.

## Session persistence and APIs

A report keeps stable paper IDs, view preferences, source signature and a provenance-bearing CSV snapshot in the existing IndexedDB session. Open it to re-evaluate those IDs against the retained corpus. A changed selection or source signature is flagged before updating the saved snapshot. Removing a report leaves the paper selection and research corpus intact. Legacy reports keep their paper IDs and offer the original export as plain text. New CSV exports quote cells and guard formula-like values.

Compare makes no network request on load, filter, save, export, or reopen. **Check licensed text** invokes the existing PubMed Central/Europe PMC bounded endpoint only when a selected record has a PMCID and no retained licensed sections. Requests are serialized and cancelled on navigation. Validated sections enter the shared session and feed the existing evidence review workflow. Upstream failures preserve the previous evidence and leave the source request retryable. The backend prioritizes relevant methods and results within the same excerpt budget, while retaining priority for research-gap sections. The existing IndexedDB compare-and-write guard prevents competing session edits from overwriting each other.

## Controlled verification

```sh
cd frontend
npm test -- --disableConsoleIntercept src/test/comparisonEngine.test.ts src/test/App.test.tsx
```

The synthetic controls check source tracing, missing values, overlapping and different populations, metric definitions, measurement units and decimal conditions, evaluation protocol, dataset overlap, duplicate/version identity, counter-evidence, licensed text validation, safe exports, and legacy session migration. The six-paper workload runs against a 32-paper fixture and measures local build time without a pass/fail latency threshold. Interactive tests cover selection and report editing. Part 0 and Part 1 regression tests run in the same frontend and backend suites.

| Controlled check | Observed result |
| --- | --- |
| Source audit | 37 of 37 displayed reported fields in the two-paper positive control had a verified exact citation, including short labelled values. |
| Comparability controls | The aligned control was accepted. The seven changed or missing measurement dimensions blocked direct numerical interpretation. Duplicate, version and possible shared-study cases also abstained, including a candidate link attached to another known publication version. |
| Six-paper workload | Six of 32 synthetic papers produced 288 cells and 15 pair assessments in 8.9 ms on one local run. This measures deterministic processing in the test environment and does not establish device or rendering performance. |
| Browser workflow | The production build in Chrome handled partial providers, keyboard evidence disclosure, separate counter-evidence, CSV download, save and reload, one explicit licensed-text request, changed-evidence notification, editing and removal. The main document did not overflow at 360, 390, 768, 1024, 1280, or 1440 CSS pixels. |

TypeScript checks, the production build, 122 backend tests and 137 frontend tests passed. Chrome used controlled provider responses and did not contact live scholarly services.

## Limits

Comparison is bounded by retained source coverage and structured wording. Findings reported only in tables, figures or inaccessible articles remain unavailable. Unreported outcome definitions, protocols, uncertainty and study relationships can prevent fair comparison. This release does not establish real-world extraction accuracy, provider availability, statistical significance, or study independence.
