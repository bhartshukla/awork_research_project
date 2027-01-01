# Awork.Re research quality — 12 confirmation topics

## Results at a glance

- Overall research output: **0.6/10** across 12 topics.
- Papers: **0.8/10**. 1/12 topics had an app-screened close paper. 3/3 sampled titles and abstracts covered every predeclared facet.
- Gap discovery: **0.0/10**. 0/12 topics surfaced an excerpt-linked candidate or study question from the deterministic abstract pipeline.
- Comparison: **0.6/10**. 1/12 topics had two selected papers with at least one linked comparison field each.
- Dataset discovery: **0.8/10**. 1/12 topics had an app-screened close dataset. 3/3 sampled dataset records covered every predeclared facet.
- No provider returned a completed or partial response in 0 literature cases and 3 dataset cases.
- 0 cases exceeded 60s by audit wall clock. They remain in the ratings. Across the 12 cases lasting at most 60s, average overall score was 0.6/10 and median elapsed time was 20.9s. These are audit timings. They do not establish production tail latency.

## Evidence and metadata checks

| Check | Count |
|---|---:|
| Sampled papers with an abstract | 3/3 |
| Sampled papers with author, year, venue and DOI | 3/3 |
| Sampled papers with a well-formed source URL | 3/3 |
| Repeated normalized titles among close papers | 0/23 |
| Sampled gaps or questions with more than one supporting record | 0/0 |
| Sampled gap citations with an excerpt and well-formed source URL | 0/0 |
| Sampled datasets with description, year and license metadata | 3/3 |
| Sampled dataset records with a well-formed source URL | 3/3 |
| Sampled dataset records with explicit open-access metadata | 3/3 |
| Sampled dataset records with a file link | 0/3 |

## Method and limitations

One live run of 12 predeclared topic strings through the application’s retrieval services. Four topics were in flight, with retries disabled, six-second provider timeouts, a 16-second literature deadline, and up to ten records per primary provider call. Dataset scoring uses the first catalog page. Browser observations are reported separately.

All scores are out of 10. A missing result occupies an empty sample slot and earns zero for that slot. Results are scored by an independent, predeclared vocabulary checklist, not by the app’s relevance score. Prefix matching and known synonyms reduce exact-word bias but can miss paraphrases, translations and contextual drift. A source URL gets credit for valid format. The scan does not verify every linked page, study quality, statistical conclusion, or whether a gap is novel.

- Papers use the first three distinct close results. Each record gets up to 7 points for facet coverage and up to 1.5 each for a source URL and an abstract, with credit scaled by facet coverage.
- Datasets use the first three distinct close results. Each record gets up to 7 points for facet coverage, 2 for a URL, and 1 for declared license metadata, with credit scaled by facet coverage.
- Gaps use the first three candidates or questions that have a linked excerpt in the app’s abstract analysis. Each gets up to 4 points for topic coverage in the title and supporting excerpt, 2 for links, 2 for multiple sources, and 2 for explicit author support, a linked conflict, or a clearly labelled study question. Licensed full text and live Ollama synthesis are sampled separately in the browser.
- Comparison inspects two distinct close papers, using the app’s evidence-based selection. Each gets up to 8 points for linked Methodology, Findings and Limitations fields and 2 for a paper URL, with credit scaled by facet coverage.
- Overall result weights are 40% papers, 25% gaps, 15% comparison and 20% datasets. Scores are useful as coverage indicators for this case set. They do not establish unbiased retrieval or market readiness.

## Topic-by-topic ratings

| # | Topic | Papers | Gaps | Compare | Datasets | Overall | Leading paper / dataset |
|---:|---|---:|---:|---:|---:|---:|---|
| 1 | Spectral emissivity of compostable mulching films during soil weathering | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 2 | After-school chess clubs and school belonging among recently arrived adolescents | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 3 | Turnaround time for handwritten specimen label transcription in regional herbaria | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 4 | Comparative studies of pea protein foaming in carbonated beverages | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 5 | Financing apartment heat pump retrofits through housing cooperatives in Denmark | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 6 | Différences de confort acoustique dans les salles de lecture universitaires | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 7 | What public data describe variance in wind speed above tree-lined streets? | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 8 | Quartz | 10.0 | 0.0 | 7.3 | 10.0 | **7.1** | [Thermally Assisted OSL in Sedimentary Quartz: Two-Stage Kinetics, Extended Dose Response and a Modified SAR Baseline.](<https://doi.org/10.1002/bio.70687>) / [Cold sintering of quartz ceramics and their peculiar effective properties](<https://zenodo.org/records/18244921>) |
| 9 | Coupling of vibrational modes in perforated piezoelectric plates | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 10 | Nighttime noise exposure from glass recycling bins in compact residential districts | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 11 | Motor learning feedback for adult beginners in wheelchair tennis | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 12 | Reliability of microfilm readers for digitizing damaged municipal records | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |

## Provider response counts

| Provider or catalog | Status counts |
|---|---|
| arxiv | ok: 9, timeout: 3 |
| crossref | ok: 5, partial: 1, rate_limited: 3, timeout: 3 |
| DataCite | timeout: 12 |
| europe_pmc | ok: 12 |
| Figshare | ok: 9, timeout: 3 |
| Harvard Dataverse | rate_limited: 9, timeout: 3 |
| Hugging Face | ok: 9, timeout: 3 |
| Kaggle | not_configured: 12 |
| openalex | partial: 1, rate_limited: 8, timeout: 3 |
| pubmed | ok: 1, partial: 8, rate_limited: 3 |
| semantic_scholar | ok: 1, rate_limited: 8, timeout: 3 |
| unpaywall | not_configured: 12 |
| Zenodo | ok: 9, timeout: 3 |

## Ranked result samples

### 1. Spectral emissivity of compostable mulching films during soil weathering

- Facets: emissivity, mulch, film, weather / degrad
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 31.73s.

### 2. After-school chess clubs and school belonging among recently arrived adolescents

- Facets: chess, school belonging, adolescen, migrant / newcomer / arrived
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 26.41s.

### 3. Turnaround time for handwritten specimen label transcription in regional herbaria

- Facets: specimen label, transcript / digitiz, herbari, time / turnaround
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.88s.

### 4. Comparative studies of pea protein foaming in carbonated beverages

- Facets: pea protein, foam / foaming, carbonated / carbonation, beverage / drink
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 14.02s.

### 5. Financing apartment heat pump retrofits through housing cooperatives in Denmark

- Facets: heat pump, retrofit, cooperative, denmark / danish
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 52.31s.

### 6. Différences de confort acoustique dans les salles de lecture universitaires

- Facets: confort / comfort, acoustique / acoustic, lecture / reading, universit
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 26.38s.

### 7. What public data describe variance in wind speed above tree-lined streets?

- Facets: wind speed, variance / variation, tree, street
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 19.7s.

### 8. Quartz

- Facets: quartz
- 23 close papers, 0 abstract-linked gaps or questions and 19 close datasets. Service run took 13.61s.
- Paper: [Thermally Assisted OSL in Sedimentary Quartz: Two-Stage Kinetics, Extended Dose Response and a Modified SAR Baseline.](<https://doi.org/10.1002/bio.70687>)
- Paper: [Thermoluminescence Properties of Natural Smoky Quartz From Glomel, France.](<https://doi.org/10.1002/bio.70700>)
- Paper: [Comparative Performance of Electrode Models for Thickness-Shear AT-Cut Quartz Resonators.](<https://europepmc.org/articles/PMC13609347>)
- Dataset: [Cold sintering of quartz ceramics and their peculiar effective properties](<https://zenodo.org/records/18244921>) · cc-by-4.0
- Dataset: [Investigations on single and multi-grain optically stimulated luminescence (OSL) sensitivity and electron spin resonance (ESR) signals in quartz derived from sandstones: Insights on provenance of quartz in ancient depositional systems](<https://zenodo.org/records/10931014>) · cc-by-4.0
- Dataset: [Quartz solubility profiles](<https://zenodo.org/records/5952138>) · cc-by-4.0

### 9. Coupling of vibrational modes in perforated piezoelectric plates

- Facets: vibration / vibrational, mode / coupl, piezoelectric, plate / perforat
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 32.69s.

### 10. Nighttime noise exposure from glass recycling bins in compact residential districts

- Facets: noise / sound, glass, recycl, night / resident
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 25.8s.

### 11. Motor learning feedback for adult beginners in wheelchair tennis

- Facets: motor learn / skill, feedback, wheelchair tennis, adult / beginner
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 19.28s.

### 12. Reliability of microfilm readers for digitizing damaged municipal records

- Facets: microfilm, digitiz / scan, damage / degrad, municipal / archive
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 13.72s.
