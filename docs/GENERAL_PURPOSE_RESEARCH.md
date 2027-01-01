# General-purpose research search

## Architecture

One user topic feeds the query planner, the shared browser corpus, and all four research modules. Benchmark topics live under the evaluation scripts. Production code receives the topic and optional user context through the existing API.

The planner preserves the exact topic. It extracts explicit cues such as population, geography or setting, method, data and time period. It distinguishes user-supplied context from inferred cues. Search details show why each variant exists. Short or alternative-bearing topics get a scope warning. The planner does not assign a discipline to an ambiguous word without user context.

Search combines original queries, compact concept queries, academic aliases and review-oriented variants. For a natural-language question, the compact query may take priority over the review variant when the provider budget permits only two calls. An explicit request to check an existing gap searches the original wording and a variant with the selected evidence terms. Optional research context and controlled aliases remain visible. The planner uses rules and vocabulary and has no trained intent model.

## Retrieval and provider audit

Scholarly adapters keep validated results when another source fails. OpenAlex and Crossref can request a bounded second page when a full first response yields too little distinct abstract-supported evidence. Request counters are isolated per asynchronous search. Per-provider limits, short-lived coalescing of identical GET requests, response cache controls and bounded cooldowns reduce repeat traffic. Semantic Scholar stops on an explicit rate limit and can try its exact-title endpoint on an upstream server error. Payload-shape checks distinguish malformed responses from legitimate empty results.

One live diagnostic used *Trace metal sorption by freshwater sediments* for literature and *Freshwater sediment trace metals* for datasets. It used normal app settings. These are individual probes, so the outcomes do not establish uptime.

| Provider or catalog | Diagnostic outcome |
|---|---|
| OpenAlex | Completed with 4 records |
| Crossref | Completed with 4 records |
| Semantic Scholar | Rate limited |
| arXiv | Completed with zero records |
| PubMed | Backend network failure |
| Europe PMC | Completed with 4 records |
| Unpaywall | Email configuration absent |
| Zenodo | Completed with 10 records |
| Figshare | Completed with 8 records |
| Harvard Dataverse | Rate limited |
| Hugging Face | Completed with zero records |
| DataCite | Search timed out |
| Kaggle | API token absent |

The reports include per-provider outcomes across the larger runs. Sources consulted for paging, querying and provider limits include [OpenAlex pagination](https://help.openalex.org/api/paging/), [OpenAlex authentication](https://help.openalex.org/api/authentication/), [Crossref REST API guidance](https://www.crossref.org/documentation/retrieve-metadata/rest-api/tips-for-using-the-crossref-rest-api/) and [DataCite REST API documentation](https://support.datacite.org/docs/rest-api). No provider or paid infrastructure was added.

## Evidence and dataset handling

- **Papers** use named concepts and their proximity in the title or available text, explicit context when present, and provenance. The interface distinguishes direct, closely related, supporting background and potential results. Missing context is visible. Lexical and phrase evidence cannot reliably resolve all paraphrases or topic interpretations.
- **Gaps** retain original author excerpts and supplying records. A recurring limitation can link distinct papers through shared substantive terminology. The app excludes duplicate DOI, repeated titles and identical excerpts from this new grouping check. The grouping proposes a related concern for review. It does not establish independent replication or global novelty. Single-source and conflicting observations remain distinguishable.
- **Comparison** prefers source-linked excerpts and shared terms within the same fields, including objectives, methods, study design, datasets and populations. It preserves original text and citations. Sparse cases may only have enough information for a metadata comparison.
- **Datasets** show where relevant terms appear in repository descriptions or documented fields, apart from title and tag matches. Official access or licensing assertions are separate. The application removed its static benchmark-dataset suggestions. A catalog match still needs inspection for actual variables, population and access.

The integrated Ollama workflow can propose a study question with linked source excerpts. No model was trained or fine-tuned for this release. Provider success and reliable evidence are prerequisites for evaluating a separate reranker on a fixed corpus.

## Evaluation separation

The original 100-topic set and historical reports are preserved. A separate six-topic development set supports diagnostics. The first 20 unseen topics were scored before their outputs were inspected. After reviewing misses, general changes addressed query framing and overbroad aliases. The later 12-topic confirmation set uses different prompts. No case was removed because of its result.

The scorer uses the same weights as the prior audit. It checks facet coverage, linked excerpts, abstract presence and declared dataset metadata. It does not validate every DOI, determine novelty, or establish that a broad term has been disambiguated. For example, the confirmation score for **Quartz** recognizes the term across multiple results. This does not show that the app understood which aspect of quartz the user meant.

## Results and release decision

| Feature | Previous 100-topic baseline | Final 100-topic regression | First 20 unseen | Fresh 12 confirmation |
|---|---:|---:|---:|---:|
| Papers | 3.6 | 3.7 | 1.3 | 0.8 |
| Research gaps | 0.7 | 0.3 | 0.1 | 0.0 |
| Comparison | 1.8 | 1.8 | 0.6 | 0.6 |
| Datasets | 1.4 | 0.9 | 0.0 | 0.8 |
| **Overall** | **2.2** | **2.0** | **0.6** | **0.6** |

The final 100-topic run found close papers for 46 topics, abstract-linked gaps for 10, two comparable papers with linked evidence for 25, and close datasets for 16. There was no usable literature provider response in 37 cases and no usable dataset provider response in 53. The first regression attempt scored 1.5 overall and had no usable literature or dataset response on 68 and 77 cases respectively. Dataset access and retrieval changed between runs, so these figures are not a controlled estimate of the effect of the code.

In a fixed-source replay of the baseline, the rounded overall score stayed at 2.2. The final live abstract sample contained 13 potentially useful gaps or questions, all supported by one record each. The audit initially identified two apparently corroborated gaps based on generic wording and the name of the topic. Both failed review. A regression test now checks that these matches do not become a cross-study claim. The production UI can still verify corroboration against distinct author excerpts when they are available.

The two held-out runs received some literature provider response for 18 of 20 and 12 of 12 topics. Close papers appeared for four and one respectively. This exposes a relevance and coverage problem even when providers respond. The final catalog audit still provided no verified file link among 29 sampled close records. The application needs substantially stronger specialist recall, dataset documentation and cross-study evidence before launch can be justified.

The final report scores the captured retrieval with the final evidence rules. The last broader-dataset display filter was verified separately against the live browser case and a catalog regression test.

Full reports are available for the [original baseline](RESEARCH_QUALITY_FINAL_100_TOPICS.md), [final 100-topic regression](GENERAL_PURPOSE_REGRESSION_100.md), [20 unseen topics](GENERAL_PURPOSE_UNSEEN_20.md) and [12 confirmation topics](GENERAL_PURPOSE_CONFIRMATION_12.md).

## Source and browser spot checks

- **Centrifugal pump cavitation** returned directly relevant papers. The publisher confirms that one leading result used microphone recordings and multiple amplitude indicators under reported pump conditions. The browser identified close papers and displayed planned queries, while the targeted live gap review surfaced no defensible gap from four responding providers. [Publisher record](https://jresm.org/article/resm2025-1249ic1012rs/)
- **Europium complexes in polymer films** returned a plausible but incomplete candidate. The abstract reports persistent phosphorescence for the neat coronene-polymer film and discusses energy transfer in europium blends. A direct answer about lifetime in the europium material requires the full measurement details. [Publisher abstract](https://chemistry-europe.onlinelibrary.wiley.com/doi/abs/10.1002/ejic.201402228)
- **Volunteer turnover in food cooperatives** surfaced a food-cooperative paper primarily about prices and food insecurity. Its topical overlap does not support a conclusion about volunteer turnover. This was a ranking weakness in the first unseen run. [Journal record](https://www.foodsystemsjournal.org/index.php/fsj/article/view/1621)
- **Quartz** surfaced a real ceramics dataset. The repository documents thermal diffusivity, diffraction, fluorescence and particle size data. This is suitable for a materials-science interpretation of the topic and illustrates why a broad one-word match cannot stand in for user intent. [Official dataset](https://zenodo.org/records/18244921)
- All four pump workspace views were checked on desktop, tablet at 820 pixels and phone at 390 pixels. Its comparison table remained inside its scrollable region at the phone width. The dataset search found no close match. The browser retained the catalog outcome after refresh. A follow-up search on the narrower filter found nine broader records. Some still matched only peripheral terms, so the results remain outside the close list.

These are source spot checks by the implementation reviewer. An independent human review panel was outside this run.

## Verification

The production build passed, along with 90 backend tests and 76 frontend tests. Tests cover an unfamiliar compound topic, short-topic ambiguity, rate-limit cooldown, duplicate GET coalescing, scoped catalog results and recurring source limitations. Existing tests cover saved-session restore, source provenance, cancellation, HTTP failures and evidence comparisons.

To reproduce an evaluation, run the capture from the backend directory, then run the scorer from the repository root with that capture and an explicit report path. Use the regression, development, unseen or confirmation cohort. The following example uses a fresh confirmation output path.

```powershell
# From backend
.\.venv\Scripts\python.exe -m scripts.quality_audit --cohort confirmation --output .local-data/confirmation-next.jsonl

# From the repository root
node backend/scripts/rate_quality_audit.mjs backend/.local-data/confirmation-next.jsonl backend/.local-data/confirmation-next.md
```
