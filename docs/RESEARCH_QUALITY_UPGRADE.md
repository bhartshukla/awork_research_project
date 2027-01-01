# Research quality upgrade

## Scope

This release improves how Awork.Re finds relevant papers, extracts and links evidence, compares reported study details, and identifies datasets whose documentation fits the question. The public-provider search and local Ollama workflow use the same saved research corpus. Browser storage, application routes and the existing design system remain in use.

## Results and release decision

| Measure | Original baseline | First rerun | Final rerun |
|---|---:|---:|---:|
| Paper discovery score | 6.1 | 2.9 | 3.6 |
| Topics with a close paper | 66 | 34 | 48 |
| Research gap score | 1.1 | 0.5 | 0.7 |
| Topics with an abstract-linked gap or study question | 27 | 10 | 16 |
| Comparison score | 2.9 | 1.7 | 1.8 |
| Topics with two papers with linked comparison evidence | 38 | 23 | 25 |
| Dataset discovery score | 1.4 | 0.7 | 1.4 |
| Topics with a close dataset | 20 | 10 | 23 |
| Overall quality score | 3.4 | 1.7 | 2.2 |
| Topics without a completed literature-provider response | 28 | 60 | 38 |
| Topics without a completed dataset-provider response | 36 | 72 | 38 |

Scores are out of 10 and coverage counts are out of 100. The final rerun improved on the first rerun and scored below the original baseline overall. When both the original and final run received a provider response, datasets rose from 1.4 to 2.0 across the same 40 topics. On the 40 topics with a literature response in both runs, papers, gaps and comparison still scored lower. Differences among responding providers affect that comparison. The controlled replay below keeps the source records fixed.

**Market readiness remains unverified.** The final rerun had no successful OpenAlex, DataCite or Harvard Dataverse requests. Of 28 sampled abstract-linked gap candidates and questions, none had more than one supporting record. The final catalog samples had 32 explicit open-access labels and zero provider-supplied file links. Missing file links and documented data suitability still require a visit to the source. The nighttime bus accessibility and wheelchair-accessibility cases remained empty.

All topic ratings, ranked samples, provider outcomes and diagnostic counts are in the [original audit](SENIOR_QA_100_TOPICS.md), [first rerun](RESEARCH_QUALITY_100_TOPICS.md) and [final rerun](RESEARCH_QUALITY_FINAL_100_TOPICS.md).

## Findings and changes

| Area | Root cause observed | Change |
|---|---|---|
| Paper discovery | A review-only query could replace the base topic on single-query providers. A failed variant could prevent a healthy follow-up. Multilingual query terms and mixed research settings sometimes drifted. | Keep the base query available, retain successful variant results, and require specific population and setting terms where they define the question. Add French and Spanish research aliases. Rank on-device efficiency measurements ahead of incidental mentions. |
| Research gaps | Abstract-only reviews missed many limitations. Repeated excerpts and related but differently scoped findings could look more convincing than the underlying evidence. | Preserve supplying records across reviews, extract original-language excerpts from supported section headings, and suppress duplicated gap excerpts. Label author reports, inferred questions, abstract-level evidence and licensed excerpts. Explain why a candidate matters, the follow-up effort, and the evidence behind it. The assistant uses reviewed evidence for gap answers. |
| Comparison | The highest-ranked papers could have little in common or no comparable evidence. Missing cells implied that authors had omitted a field even when the source text was unavailable. | Prefer papers with shared, source-linked evidence fields. Show the reported methods and findings first, preserve citations and distinguish missing metadata from unavailable source text. Make the detailed table scroll within its container on narrow screens. |
| Datasets | Literal topic words missed close matches whose catalog descriptions used different terms. License and actual access were easy to conflate. | Expand dataset queries around the research objective, rank on documented topic coverage, and carry broader responses separately. Show explicit access status, source URLs and provider-supplied file links independently of license. Gap results can preselect the relevant context for a dataset search. |

## Test coverage

- The production frontend build passed, along with 75 frontend tests and 87 backend tests.
- Backend regression tests exercise French and Spanish query concepts, small-model versus incidental ranking, documented open and restricted access, unsafe file URL rejection, and lightweight benchmark classification.
- Frontend tests exercise Spanish evidence extraction, abstract-only confidence, comparison selection by evidence, and moving from a cited question to its dataset search. Existing suites cover saved-session restoration, duplicate records, unavailable text, API errors, interrupted retrieval, and keyboard interaction.
- Browser QA covered desktop, 820 px tablet, and 390 px phone layouts. At 390 px, the comparison table scrolled within its own region while the page stayed within the viewport. The browser also verified restored search state, comparison field links, source-review status, dataset filtering and assistant citations.

| Edge case | Verification |
|---|---|
| No close matches, very few papers, or no abstract-linked gap | The live grades retain empty and sparse cases. Workspace copy distinguishes broader hits, unavailable text and study questions. |
| Missing DOI or conflicting DOI | Backend integration and deduplication tests verify a safe missing-record response and preserve distinct authoritative IDs. |
| Duplicate papers and dataset versions | Deduplication and session tests preserve provenance and prevent duplicate catalog versions from occupying multiple result slots. Repeated normalized paper titles are counted in the live reports. |
| Invalid source links or unavailable full text | Evidence tests exclude unsafe links. The full-text API tests require the correct source identity and supported license. Source availability on every provider URL was outside the automated check. |
| Network failure, provider downtime, rate limiting, timeouts and cancellation | Tests cover failed and partial adapters, HTTP client retry and timeout handling, and preserving completed work. Live reports count no-response cases. |
| Large, broad, narrow, multilingual or ambiguous searches | The live case list includes open-ended, domain-specific and compound topics. Existing virtual lists and pagination limit rendering. No sustained browser load test was performed. |
| Conflicting findings and insufficient comparable excerpts | Evidence tests keep a conflicting candidate separate from stronger support. The comparison picker prefers papers with linkable fields and falls back to metadata for sparse results. |
| No datasets, restricted datasets and missing catalog metadata | Live runs and mocked catalogs test empty results, unknown access, explicit restrictions and intact results after a broken repository response. |
| Browser refresh during analysis | A restore test verifies recovery from an interrupted request without silently rerunning it. Browser QA confirmed completed work and the evidence conversation survive refresh. |

## Source checks

- For the reported **small language models on resource-constrained devices** case, a normal browser run returned 40 close matches among 107 retrieved records. The linked comparison showed actually reported hardware and energy evaluation methods. A cited arXiv record confirmed that the study compared CPU, GPU and NPU backends and measured inference performance and energy efficiency. [arXiv record](https://arxiv.org/abs/2511.22334)
- A fresh browser search after the ranking fix retrieved 16 close matches from 73 scanned records. The leading results included direct small-model energy efficiency research and an on-device efficiency survey. The final comparison picked two papers with linked findings, including measured throughput and RAM use.
- Expanded review located a study question about the reproducibility of on-device energy measurements. Four providers responded and the application checked three new licensed full-text records. An early assistant run also surfaced a narrower clinical study question. The device-efficiency workflow now requires model-suggested questions to name the small-model family and an actual device metric.
- The same topic initially filed a suitable catalog record among the broader results. After the ranking fix, the app returned it as a close match. The repository confirms that it contains per-query telemetry for Raspberry Pi and laptop hardware, benchmark scores and associated materials. The official file listing was verified in the browser. [Zenodo record](https://zenodo.org/records/19643021)
- **Urban trees and heat exposure** returned a direct field study. The original article measures street-level summer air temperature on Tacoma sidewalks and proposes further work on uneven heat exposure. It provides local evidence, so conclusions about other climates require separate data. [Open article](https://pmc.ncbi.nlm.nih.gov/articles/PMC10864265/)
- **Crop yield prediction** returned a systematic review that explains how mismatched ground-truth labels and spatial scales undermine comparison across UAV studies. The author-reported follow-up matches the original paper's discussion of reporting and validation. [Publisher article](https://www.frontiersin.org/journals/plant-science/articles/10.3389/fpls.2026.1840669/full)
- **Remote sensing of lake surface temperature** returned a dataset whose accompanying paper verifies DOI, geography, observation and reconstruction periods, and use of satellite plus model-derived measurements. [Data description paper](https://essd.copernicus.org/articles/14/3411/2022/essd-14-3411-2022.html)

## Evaluation boundaries

- Scholarly searches used OpenAlex, Crossref, PubMed, Europe PMC, arXiv and Semantic Scholar. Unpaywall was unconfigured. Dataset searches used Zenodo, Figshare, Harvard Dataverse, Hugging Face and DataCite. Kaggle was unconfigured. Provider response tables distinguish rate limits, timeouts and completed queries. No new provider credentials were installed.
- The 100-topic scoring runs exercised the retrieval services. The deterministic scoring pass uses available abstracts and links. Licensed full-text review and Ollama were tested separately in the browser. The reports retain provider failures and empty results in the headline scores.
- The topic checklist measures terminology coverage. It can give credit for incidental mentions and miss valid paraphrases. Source URL checks in the automated report check format. The spot checks above inspect the sources themselves. The benchmark does not measure all-link availability, global novelty, factual accuracy of every comparison, or broader statistical study quality.
- Two papers can make different claims for valid reasons. A disagreement labels a potential conflict for review. It does not establish that the findings are methodologically contradictory or that either is wrong.

## Controlled replay of the baseline

Applying the upgraded analysis to the same 100 saved baseline responses yielded **3.5/10 overall**, compared with **3.4/10** in the original audit. Comparison rose from **2.9/10 to 3.2/10**, with two linked-evidence papers for 49 topics instead of 38. Other rounded scores stayed the same. Reranking the saved paper records changed the leading small-model paper to an explicit on-device inference study while leaving rounded aggregate scores unchanged. This replay isolates changes in the app's analysis and ranking from changes in the sources that responded.

## Reproduction

Run capture commands from the backend directory and scoring commands from the project root. The scripts use local capture files and refuse to replace an existing raw capture.

```powershell
# From backend
.\.venv\Scripts\python.exe -m scripts.quality_audit --output .local-data/next-live-100.jsonl
.\.venv\Scripts\python.exe -m scripts.quality_audit --rerank .local-data/senior-qa-100.jsonl --output .local-data/next-controlled-100.jsonl

# From the project root
node backend/scripts/rate_quality_audit.mjs backend/.local-data/next-live-100.jsonl backend/.local-data/next-live-report.md backend/.local-data/senior-qa-100.jsonl
```
