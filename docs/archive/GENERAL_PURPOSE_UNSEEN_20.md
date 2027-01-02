# Awork.Re research quality — 20 unseen topics

## Results at a glance

- Overall research output: **0.6/10** across 20 topics.
- Papers: **1.3/10**. 4/20 topics had an app-screened close paper. 6/8 sampled titles and abstracts covered every predeclared facet.
- Gap discovery: **0.1/10**. 1/20 topics surfaced an excerpt-linked candidate or study question from the deterministic abstract pipeline.
- Comparison: **0.6/10**. 2/20 topics had two selected papers with at least one linked comparison field each.
- Dataset discovery: **0.0/10**. 0/20 topics had an app-screened close dataset. 0/0 sampled dataset records covered every predeclared facet.
- No provider returned a completed or partial response in 2 literature cases and 4 dataset cases.
- 0 cases exceeded 60s by audit wall clock. They remain in the ratings. Across the 20 cases lasting at most 60s, average overall score was 0.6/10 and median elapsed time was 21.8s. These are audit timings. They do not establish production tail latency.

## Evidence and metadata checks

| Check | Count |
|---|---:|
| Sampled papers with an abstract | 8/8 |
| Sampled papers with author, year, venue and DOI | 8/8 |
| Sampled papers with a well-formed source URL | 8/8 |
| Repeated normalized titles among close papers | 1/21 |
| Sampled gaps or questions with more than one supporting record | 0/1 |
| Sampled gap citations with an excerpt and well-formed source URL | 1/1 |
| Sampled datasets with description, year and license metadata | 0/0 |
| Sampled dataset records with a well-formed source URL | 0/0 |
| Sampled dataset records with explicit open-access metadata | 0/0 |
| Sampled dataset records with a file link | 0/0 |

## Method and limitations

One live run of 20 predeclared topic strings through the application’s retrieval services. Four topics were in flight, with retries disabled, six-second provider timeouts, a 16-second literature deadline, and up to ten records per primary provider call. Dataset scoring uses the first catalog page. Browser observations are reported separately.

All scores are out of 10. A missing result occupies an empty sample slot and earns zero for that slot. Results are scored by an independent, predeclared vocabulary checklist, not by the app’s relevance score. Prefix matching and known synonyms reduce exact-word bias but can miss paraphrases, translations and contextual drift. A source URL gets credit for valid format. The scan does not verify every linked page, study quality, statistical conclusion, or whether a gap is novel.

- Papers use the first three distinct close results. Each record gets up to 7 points for facet coverage and up to 1.5 each for a source URL and an abstract, with credit scaled by facet coverage.
- Datasets use the first three distinct close results. Each record gets up to 7 points for facet coverage, 2 for a URL, and 1 for declared license metadata, with credit scaled by facet coverage.
- Gaps use the first three candidates or questions that have a linked excerpt in the app’s abstract analysis. Each gets up to 4 points for topic coverage in the title and supporting excerpt, 2 for links, 2 for multiple sources, and 2 for explicit author support, a linked conflict, or a clearly labelled study question. Licensed full text and live Ollama synthesis are sampled separately in the browser.
- Comparison inspects two distinct close papers, using the app’s evidence-based selection. Each gets up to 8 points for linked Methodology, Findings and Limitations fields and 2 for a paper URL, with credit scaled by facet coverage.
- Overall result weights are 40% papers, 25% gaps, 15% comparison and 20% datasets. Scores are useful as coverage indicators for this case set. They do not establish unbiased retrieval or market readiness.

## Topic-by-topic ratings

| # | Topic | Papers | Gaps | Compare | Datasets | Overall | Leading paper / dataset |
|---:|---|---:|---:|---:|---:|---:|---|
| 1 | Which acoustic indicators identify cavitation in centrifugal pumps? | 10.0 | 0.0 | 3.9 | 0.0 | **4.6** | [Numerical and acoustic investigation of cavitation phenomena in centrifugal hydraulic pumps](<https://doi.org/10.17515/resm2025-1249ic1012rs>) |
| 2 | Volunteer turnover in community food cooperatives | 2.5 | 2.0 | 0.8 | 0.0 | **1.6** | [Food cooperatives as a moderating force on food inflation and food insecurity in Western Canada](<https://www.foodsystemsjournal.org/index.php/fsj/article/view/1621>) |
| 3 | How does classroom reverberation affect speech recognition among children with cochlear implants? | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 4 | Does coastal fog affect lichen community composition in Mediterranean forests? | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 5 | Seasonal demand forecasting for wheelchair repair services | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 6 | Phosphorescence lifetimes of europium complexes in polymer films | 2.5 | 0.0 | 0.8 | 0.0 | **1.1** | [Luminescent Polymer Films from Simple Processing of Coronene and Europium Precursors in Water](<https://doi.org/10.1002/ejic.201402228>) |
| 7 | Trade credit and payment delays among family-owned manufacturers in Portugal | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 8 | Does calendar-based ultraviolet exposure forecasting predict fading in museum textiles? | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 9 | Beginner misconceptions about phase portraits in differential equations | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 10 | How does microtopography influence snow accumulation on solar farms? | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 11 | Access to interpretation services in outpatient audiology in rural Canada | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 12 | Analyse de la dispersion des pollens urbains dans les zones périurbaines | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 13 | ¿Cómo influye la poda en la floración del olivo en secano? | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 14 | Mercury | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 15 | What dataset links playground surface temperatures to shade and surface material? | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 16 | Visual search strategies in X-ray baggage screening training | 10.0 | 0.0 | 6.0 | 0.0 | **4.9** | [Relevance of visual inspection strategy and knowledge about everyday objects for X-ray baggage screening](<https://doi.org/10.1109/ccst.2017.8167812>) |
| 17 | Wind-driven noise in naturally ventilated music practice rooms | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 18 | Menstrual health survey response bias among university athletes | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 19 | Comparing uncertainty calibration for cropped and full-page historical document transcription | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 20 | How do different grazing schedules affect wildflower recovery in urban cemeteries? | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |

## Provider response counts

| Provider or catalog | Status counts |
|---|---|
| arxiv | ok: 16, timeout: 4 |
| crossref | ok: 6, partial: 2, rate_limited: 5, timeout: 7 |
| DataCite | timeout: 20 |
| europe_pmc | ok: 16, partial: 2, timeout: 2 |
| Figshare | ok: 16, timeout: 4 |
| Harvard Dataverse | rate_limited: 13, timeout: 7 |
| Hugging Face | ok: 16, timeout: 4 |
| Kaggle | not_configured: 20 |
| openalex | ok: 16, timeout: 4 |
| pubmed | ok: 10, partial: 4, rate_limited: 4, timeout: 2 |
| semantic_scholar | rate_limited: 16, timeout: 4 |
| unpaywall | not_configured: 20 |
| Zenodo | error: 3, ok: 13, timeout: 4 |

## Ranked result samples

### 1. Which acoustic indicators identify cavitation in centrifugal pumps?

- Facets: acoustic / vibration, cavitation, centrifugal pump
- 13 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 48.72s.
- Paper: [Numerical and acoustic investigation of cavitation phenomena in centrifugal hydraulic pumps](<https://doi.org/10.17515/resm2025-1249ic1012rs>)
- Paper: [Experimental Comparative Investigations to Evaluate Cavitation Conditions within a Centrifugal Pump Based on Vibration and Acoustic Analyses Techniques](<https://doi.org/10.24425/aoa.2020.134070>)
- Paper: [Experimental Diagnostic of Cavitation Flow in the Centrifugal Pump Under Various Impeller Speeds Based on Acoustic Analysis Method](<https://doi.org/10.24425/aoa.2023.145234>)

### 2. Volunteer turnover in community food cooperatives

- Facets: volunteer, turnover / retention, food, cooperativ / co-op
- 1 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 25.28s.
- Paper: [Food cooperatives as a moderating force on food inflation and food insecurity in Western Canada](<https://www.foodsystemsjournal.org/index.php/fsj/article/view/1621>)
- Gap candidate: [Author-reported uncertainty in Food cooperatives as a moderating force on food inflation and food insecurity in Western Canada](<https://www.foodsystemsjournal.org/index.php/fsj/article/view/1621>)

### 3. How does classroom reverberation affect speech recognition among children with cochlear implants?

- Facets: reverberation / classroom acoustics, speech recognition / speech perception, cochlear implant, child / children
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 19.94s.

### 4. Does coastal fog affect lichen community composition in Mediterranean forests?

- Facets: coastal fog / fog, lichen, mediterranean, forest
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 13.97s.

### 5. Seasonal demand forecasting for wheelchair repair services

- Facets: demand / forecast, wheelchair, repair / maintenance, season
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 30.03s.

### 6. Phosphorescence lifetimes of europium complexes in polymer films

- Facets: phosphorescence / luminescence, lifetime, europium, polymer film
- 1 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 35.2s.
- Paper: [Luminescent Polymer Films from Simple Processing of Coronene and Europium Precursors in Water](<https://doi.org/10.1002/ejic.201402228>)

### 7. Trade credit and payment delays among family-owned manufacturers in Portugal

- Facets: trade credit, payment delay / late payment, family, portugal / portuguese
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 17.75s.

### 8. Does calendar-based ultraviolet exposure forecasting predict fading in museum textiles?

- Facets: ultraviolet / uv, museum, textile, fad / discolor
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 28.92s.

### 9. Beginner misconceptions about phase portraits in differential equations

- Facets: phase portrait / phase plane, differential equation, misconception / learning / student
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27.06s.

### 10. How does microtopography influence snow accumulation on solar farms?

- Facets: microtopography / terrain, snow, solar farm / photovoltaic
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 26.84s.

### 11. Access to interpretation services in outpatient audiology in rural Canada

- Facets: audiology / hearing clinic, interpreter / interpretation, rural, canada / canadian
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 26.8s.

### 12. Analyse de la dispersion des pollens urbains dans les zones périurbaines

- Facets: pollen, dispers, urban / urbain, periurban / periurbain / suburban
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.64s.

### 13. ¿Cómo influye la poda en la floración del olivo en secano?

- Facets: poda / pruning, floracion / flowering, olivo / olive, secano / rainfed / dryland
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.44s.

### 14. Mercury

- Facets: mercury
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.39s.

### 15. What dataset links playground surface temperatures to shade and surface material?

- Facets: playground, temperature / thermal, shade, material / surface
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 26.59s.

### 16. Visual search strategies in X-ray baggage screening training

- Facets: visual search / eye tracking, x-ray / radiograph, baggage / luggage, train / novice
- 6 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.23s.
- Paper: [Relevance of visual inspection strategy and knowledge about everyday objects for X-ray baggage screening](<https://doi.org/10.1109/ccst.2017.8167812>)
- Paper: [Effects of speed–accuracy instructions on oculomotor scanning and target recognition in a simulated baggage X-ray screening task](<https://doi.org/10.1080/00140130802376059>)
- Paper: [Improved X-ray baggage screening sensitivity with ‘targetless’ search training](<https://doi.org/10.1186/s41235-021-00295-0>)

### 17. Wind-driven noise in naturally ventilated music practice rooms

- Facets: wind, noise / acoustic, ventilat, music / practice room
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27.19s.

### 18. Menstrual health survey response bias among university athletes

- Facets: menstrual, survey / questionnaire, bias / nonresponse, athlet
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.8s.

### 19. Comparing uncertainty calibration for cropped and full-page historical document transcription

- Facets: uncertainty / calibration / confidence, historical document / handwriting, transcription / recognition, crop / layout / page
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 18.34s.

### 20. How do different grazing schedules affect wildflower recovery in urban cemeteries?

- Facets: grazing, wildflower / forb, cemetery / cemeteries / burial, urban
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 12.88s.
