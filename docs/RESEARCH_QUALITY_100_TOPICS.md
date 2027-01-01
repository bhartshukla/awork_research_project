# Awork.Re senior QA audit — 100 live topics

## Results at a glance

- Overall research output: **1.7/10** across 100 topics.
- Papers: **2.9/10**. 34/100 topics had an app-screened close paper. 83/91 sampled titles and abstracts covered every predeclared facet.
- Gap discovery: **0.5/10**. 10/100 topics surfaced an excerpt-linked candidate or study question from the deterministic abstract pipeline.
- Comparison: **1.7/10**. 23/100 topics had two selected papers with at least one linked comparison field each.
- Dataset discovery: **0.7/10**. 10/100 topics had an app-screened close dataset. 17/22 sampled dataset records covered every predeclared facet.
- No provider completed successfully in 60 literature cases and 72 dataset cases.
- 6 cases exceeded 60s by audit wall clock. They remain in the ratings. Across the 94 cases lasting at most 60s, average overall score was 1.8/10 and median elapsed time was 34.0s. The capture contained large host timing interruptions, so a product tail-latency figure is not reported.

## Evidence and metadata checks

| Check | Count |
|---|---:|
| Sampled papers with an abstract | 90/91 |
| Sampled papers with author, year, venue and DOI | 78/91 |
| Sampled papers with a well-formed source URL | 91/91 |
| Repeated normalized titles among close papers | 2/446 |
| Sampled gaps or questions with more than one supporting record | 0/21 |
| Sampled gap citations with an excerpt and well-formed source URL | 21/21 |
| Sampled datasets with description, year and license metadata | 15/22 |
| Sampled dataset records with a well-formed source URL | 22/22 |
| Sampled dataset records with explicit open-access metadata | 16/22 |
| Sampled dataset records with a file link | 0/22 |

## Method and limitations

One live run of 100 predeclared topic strings. These span agriculture, climate, engineering, learning, public services, computing, health services, and humanities. The run called the application’s retrieval services, with four topics in flight, no retries, six-second provider timeouts, a 16-second literature deadline, up to ten records per provider, and up to two gap-search variants. Datasets use the first catalog page. The 100 cases ran through service code rather than 100 individual browser interactions.

All scores are out of 10. A missing result occupies an empty sample slot and earns zero for that slot. Results are scored by an independent, predeclared vocabulary checklist, not by the app’s relevance score. Prefix matching and known synonyms reduce exact-word bias but can miss paraphrases, translations and contextual drift. A source URL gets credit for valid format. The scan does not verify every linked page, study quality, statistical conclusion, or whether a gap is novel.

- Papers use the first three distinct close results. Each record gets up to 7 points for facet coverage and up to 1.5 each for a source URL and an abstract, with credit scaled by facet coverage.
- Datasets use the first three distinct close results. Each record gets up to 7 points for facet coverage, 2 for a URL, and 1 for declared license metadata, with credit scaled by facet coverage.
- Gaps use the first three candidates or questions that have a linked excerpt in the app’s abstract analysis. Each gets up to 4 points for topic coverage in the title and supporting excerpt, 2 for links, 2 for multiple sources, and 2 for explicit author support, a linked conflict, or a clearly labelled study question. Licensed full text and live Ollama synthesis are sampled separately in the browser and do not count toward these 100 scores.
- Comparison inspects two distinct close papers, using the app’s evidence-based selection. Each gets up to 8 points for linked Methodology, Findings and Limitations fields and 2 for a paper URL, with credit scaled by facet coverage.
- Overall result weights are 40% papers, 25% gaps, 15% comparison and 20% datasets. Scores are useful as coverage indicators for this case set. They do not establish unbiased retrieval or market readiness.

## Topic-by-topic ratings

| # | Topic | Papers | Gaps | Compare | Datasets | Overall | Leading paper / dataset |
|---:|---|---:|---:|---:|---:|---:|---|
| 1 | Small Language Models (SLMs): Evaluating the performance and efficiency of lightweight AI models on resource-constrained devices. | 10.0 | 0.0 | 4.7 | 0.0 | **4.7** | [A Comparative Study of Inference Frameworks for Node.js Microservices on Edge Devices](<https://doi.org/10.23939/acps2025.02.233>) |
| 2 | Crop yield prediction | 10.0 | 4.9 | 7.3 | 6.7 | **7.7** | [An interaction regression model for crop yield prediction](<https://doi.org/10.1038/s41598-021-97221-7>) / [0x365/crop-yield-eu](<https://huggingface.co/datasets/0x365/crop-yield-eu>) |
| 3 | Urban trees and heat exposure | 10.0 | 8.0 | 6.0 | 3.3 | **7.6** | [Street trees provide an opportunity to mitigate urban heat and reduce risk of high heat exposure](<https://doi.org/10.1038/s41598-024-51921-y>) / [Towards climate-responsible tree positioning: detailed effects of trees on heat exposure in complex urban environments](<https://zenodo.org/records/10797800>) |
| 4 | School start times and student sleep | 10.0 | 7.3 | 7.3 | 0.0 | **6.9** | [Delayed school start-times and adolescent sleep duration: A systematic umbrella review](<https://doi.org/10.1016/j.smrv.2026.102379>) |
| 5 | Solar panel recycling methods | 10.0 | 5.3 | 8.7 | 3.0 | **7.2** | [Life cycle assessment of different pre-treatment methods for silicon solar panel recycling](<https://doi.org/10.1016/j.wasman.2026.115611>) / [PRISMA Final Articles ( Recycling solar photovoltaic panels as an EOL scenario: Review considering environmental, economic, social, political, and educational dimensions )](<https://figshare.com/articles/dataset/PRISMA_Final_Articles_i_Recycling_solar_photovoltaic_panels_as_an_EOL_scenario_Review_considering_environmental_economic_social_political_and_educational_dimensions_i_/30193903>) |
| 6 | Electric vehicle charging station placement | 10.0 | 0.0 | 6.0 | 0.0 | **4.9** | [A Data-Driven Approach for Optimizing Early-Stage Electric Vehicle Charging Station Placement](<https://doi.org/10.1109/tii.2023.3245633>) |
| 7 | Building energy demand forecasting | 10.0 | 4.9 | 7.3 | 8.6 | **8.0** | [Evaluating Forecasting Accuracy of Artificial Intelligence Models for Smart Grid and Building Energy Demand](<https://doi.org/10.1109/icisessc68634.2026.11542761>) / [An Explainable Machine Learning Framework for Healthcare Building Energy Demand Forecasting](<https://zenodo.org/records/21313884>) |
| 8 | Bike sharing demand prediction | 10.0 | 0.0 | 7.3 | 8.9 | **6.9** | [Bike-Sharing Demand Prediction at Community Level under COVID-19 Using Deep Learning](<https://doi.org/10.3390/s22031060>) / [Dataset of bike-sharing Demand Prediction model based on Spatio-Temporal Graph Convolutional Networks](<https://zenodo.org/records/12719791>) |
| 9 | Urban flood mapping with satellite imagery | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 10 | Mangrove restoration and carbon storage | 10.0 | 0.0 | 3.3 | 0.0 | **4.5** | [Microbial Influence on Carbon Storage and Trace Element Speciation in Restored and Natural Mangrove Sediments: A Synthesis of the Current Understanding.](<https://europepmc.org/articles/PMC13515850>) |
| 11 | Soil organic carbon mapping | 10.0 | 2.2 | 7.3 | 0.0 | **5.7** | [Enhancing soil organic carbon mapping in Northeast China by incorporating laboratory-based soil hyperspectral measurements into spatial covariates and machine learning.](<https://doi.org/10.1007/s10661-026-16089-0>) |
| 12 | Rainfall variability and maize yield | 10.0 | 0.0 | 7.3 | 0.0 | **5.1** | [Modeling impacts of climate-induced yield variability and adaptations on wheat and maize in a sub-tropical monsoon climate - using fuzzy logic.](<https://pubmed.ncbi.nlm.nih.gov/40670520/>) |
| 13 | Remote sensing of lake surface temperature | 10.0 | 0.0 | 7.3 | 10.0 | **7.1** | [Progress of remote sensing inversion research on surface temperature of lakes and reservoirs](<http://dx.doi.org/10.61935/acetr.2.1.2024.p600>) / [An integrated dataset of daily lake surface water temperature over Tibetan Plateau](<https://zenodo.org/records/6637526>) |
| 14 | Public transit accessibility for wheelchair users | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 15 | Open educational resources and textbook costs | 10.0 | 0.0 | 7.3 | 0.0 | **5.1** | [Implementing open educational resources: Lessons learned.](<https://pubmed.ncbi.nlm.nih.gov/39667891/>) |
| 16 | Formative feedback in undergraduate mathematics | 3.3 | 2.2 | 1.0 | 0.0 | **2.0** | [Calcyon: An AI-Based Chatbot Framework for Calculus Learning to Support Computational Thinking Skill and Self-Regulated Learning](<https://doi.org/10.12688/f1000research.180626.1>) |
| 17 | Second language vocabulary through spaced repetition | 10.0 | 0.0 | 4.7 | 9.3 | **6.6** | [Enhancing Vocabulary Acquisition in Second Language Learners through Self-Regulation, Spaced Repetition, and Cognitive Load Management Strategies](<https://doi.org/10.9734/bpi/lleru/v9/6355>) / [EFFECTIVE STRATEGIES FOR MEMORIZING NEW VOCABULARY IN ENGLISH LANGUAGE LEARNING](<https://zenodo.org/records/15717358>) |
| 18 | Household food waste measurement | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 19 | Microplastics in freshwater sediment | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 20 | Seasonal electricity consumption in households | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 21 | Sentiment analysis of film reviews | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 22 | Optical character recognition for historical newspapers | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 23 | Air quality near schools and road traffic | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 24 | Open access publishing in humanities | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 25 | Income inequality and public library access | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 26 | Endangered language documentation and speech recognition | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 27 | Municipal composting and methane emissions | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 28 | Green roofs and stormwater runoff | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 29 | Accessibility of online exams for blind students | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 30 | Battery degradation in electric buses | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 31 | Urban heat islands and cool pavements | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 32 | Rain gardens for removing nutrients from stormwater | 6.7 | 0.0 | 2.0 | 0.0 | **3.0** | [Nutrient Removal by Halloysite-Amended Mineral Matrices and Heavy Metal Retention in Rain Gardens Under Dynamic Hydraulic Flow Conditions.](<https://europepmc.org/articles/PMC13514831>) |
| 33 | Climate change and alpine snowpack | 10.0 | 0.0 | 6.0 | 0.0 | **4.9** | [Fire and Snow: Effects of Snowpack Variation and Wildfire on Small Mammal Dynamics in Sub-Alpine Habitats.](<https://europepmc.org/articles/PMC13095868>) |
| 34 | Seagrass restoration and carbon sequestration | 10.0 | 2.2 | 4.7 | 3.3 | **5.9** | [Assessing the Importance of Seagrass Habitat Restoration to "Blue Carbon" Sequestration in Shallow Coastal Waters](<https://doi.org/10.18130/v3f672>) / [Data from: Recovering wetland biogeomorphic feedbacks to restore the world's biotic carbon hotspots](<https://zenodo.org/records/6411400>) |
| 35 | Measuring drought stress in grapes with remote sensing | 2.2 | 0.0 | 1.6 | 0.0 | **1.1** | [A Crop Water Stress Index for Hazelnuts Using Low-Cost Infrared Thermometers.](<https://europepmc.org/articles/PMC11644836>) |
| 36 | Pollinator habitat in field margins | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 37 | Flood forecasting in ungauged basins | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 38 | Sea level rise and coastal wetland migration | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 39 | Mapping wildfire recovery using satellite imagery | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 40 | Agricultural irrigation efficiency with soil moisture sensors | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 41 | Second-life electric vehicle batteries for grid storage | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 42 | Heat pumps in cold climates | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 43 | Offshore wind turbine maintenance scheduling | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 44 | Thermal comfort in naturally ventilated classrooms | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 45 | Embodied carbon in mass timber construction | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 46 | Structural health monitoring using vibration sensors | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 47 | Recycled aggregate concrete strength prediction | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 48 | Hydrogen storage in salt caverns | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 49 | Residential rooftop solar adoption and electricity tariffs | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 50 | Peak electricity demand and household air conditioning | 8.9 | 0.0 | 3.9 | 0.0 | **4.1** | [Load and Household Profiles Analysis for Air-Conditioning and Total Electricity in Malaysia](<https://doi.org/10.18502/kss.v3i21.5010>) |
| 51 | Reading fluency and text-to-speech support for dyslexic students | 6.7 | 0.0 | 2.0 | 0.0 | **3.0** | [Digital Tools for Dyslexic Learners in Online Classrooms](<https://doi.org/10.5281/zenodo.25071305>) |
| 52 | Retrieval practice in introductory psychology courses | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 53 | Peer instruction in introductory physics | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 54 | Coding workshops for older adult learners | 7.8 | 0.0 | 4.8 | 0.0 | **3.8** | [Computer Anxiety and Computer Self-Efficacy of Older Adults](<https://scholarworks.waldenu.edu/dissertations/349>) |
| 55 | Bilingual education and math achievement | 10.0 | 0.0 | 6.0 | 0.0 | **4.9** | [Effects Of Self Contained, Independent Learning Plan And Integrated Education Programs On Achievement In Reading And Math For Punjabi-English K-3 Bilingual Students](<https://scholarlycommons.pacific.edu/cgi/viewcontent.cgi?article=4346&context=uop_etds>) |
| 56 | Rubric-based grading in university writing courses | 10.0 | 0.0 | 5.1 | 0.0 | **4.8** | [Tracking progress to foster motivation: implementing a rubric-based P-score model in Japanese university EFL courses](<https://doi.org/10.1186/s40468-025-00387-4>) |
| 57 | Adaptive reading exercises for primary school students | 10.0 | 0.0 | 3.1 | 3.3 | **5.1** | [METHODOLOGY FOR DEVELOPING AN AI-BASED ADAPTIVE EXERCISE SYSTEM FOR MOTHER TONGUE INSTRUCTION IN PRIMARY EDUCATION](<https://doi.org/10.5281/zenodo.21289070>) / [METHODOLOGY FOR DEVELOPING AN AI-BASED ADAPTIVE EXERCISE SYSTEM FOR MOTHER TONGUE INSTRUCTION IN PRIMARY EDUCATION](<https://zenodo.org/records/21289071>) |
| 58 | Feedback timing in online courses | 10.0 | 0.0 | 6.0 | 0.0 | **4.9** | [Fighting for the Users: Using Action Research to Examine the Impact of Sustained Dialogue Through Effective Instructor Feedback on Student Satisfaction in an Online Undergraduate Course: A Dissertation in Practice](<https://scholarcommons.sc.edu/etd/5609>) |
| 59 | Multilingual subtitle use in second language listening | 8.6 | 0.0 | 2.0 | 0.0 | **3.7** | [Subtitling New Media: Audiovisual Translation and Second Language Vocabulary Acquisition](<http://hdl.handle.net/10379/3979>) |
| 60 | Library makerspaces and undergraduate learning | 10.0 | 0.0 | 3.3 | 0.0 | **4.5** | [Cultivating Inclusive Learning: Assessing Self-Guided Resources in Library Makerspaces For Diverse Student Populations](<https://doi.org/10.17615/psdv-rv28>) |
| 61 | Public transit fare abolition and ridership | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 62 | Food accessibility in rural communities | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 63 | Digital public services and older adults | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 64 | Housing affordability and commuting distance | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 65 | Public parks and neighborhood income inequality | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 66 | Rural broadband and small business formation | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 67 | Remote work and downtown retail foot traffic | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 68 | Public bike lanes and commuter cycling | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 69 | Community-led participatory budgeting outcomes | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 70 | Digital accessibility of municipal websites | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 71 | Retrieval augmented generation citation accuracy | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 72 | Low-resource speech recognition for accented English | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 73 | Comparing BM25 and dense retrieval for scientific search | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 74 | Question answering over scientific tables | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 75 | Document layout analysis for digitized manuscripts | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 76 | Image captioning for museum collections | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 77 | Multilingual entity linking for historical archives | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 78 | Interactive visualizations for exploring biodiversity data | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 79 | Recommender systems for academic papers | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 80 | Version identification in scholarly metadata | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 81 | Telehealth access for rural older adults | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 82 | Patient portal use and health literacy | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 83 | Wearable sensors for measuring walking speed in older adults | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 84 | Noise exposure and sleep in urban apartment buildings | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 85 | Emergency department crowding and waiting times | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 86 | Outdoor green space and physical activity among adolescents | 2.2 | 0.0 | 1.6 | 0.0 | **1.1** | [Physical Activity and Local Blue/Green Space Access During the COVID-19 Pandemic.](<https://pubmed.ncbi.nlm.nih.gov/38580226/>) |
| 87 | Dietary survey nonresponse and measurement bias | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 88 | Accessibility of vaccination clinics by public transit | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 89 | Primary care appointment reminders and attendance | 10.0 | 6.7 | 6.1 | 0.0 | **6.6** | [Can Text Messages Improve Attendance to Primary Care Appointments in Underserved Populations?](<https://doi.org/10.1353/hpu.2016.0157>) |
| 90 | Open datasets for rehabilitation exercise assessment | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 91 | Spanish-language migration narratives in digital archives | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 92 | Women authors in eighteenth-century printed catalogs | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 93 | Digitizing oral histories in community archives | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 94 | Museum visitor wayfinding and multilingual signage | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 95 | Digital restitution of cultural heritage collections | 5.6 | 0.0 | 1.7 | 0.0 | **2.5** | [Graphic Restitution and Recovery of the Chronos Pavement of the Marquis of Benicarlo’s House](<https://doi.org/10.20944/preprints202406.1944.v1>) |
| 96 | Accent variation in spontaneous spoken French | 8.9 | 0.0 | 2.6 | 0.0 | **3.9** | [Regional variation in articulation rate in French spoken in Canada](<http://dx.doi.org/10.1017/s0025100323000154>) |
| 97 | Comment les arbres urbains réduisent-ils la chaleur ? | 3.3 | 0.0 | 3.7 | 0.0 | **1.9** | [Changes in morphological and physiological traits of urban trees in response to elevated temperatures within an Urban Heat Island](<https://doi.org/10.1093/treephys/tpae145>) |
| 98 | Efectos de la sequía sobre el rendimiento del maíz | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 99 | Self-supervised learning | 10.0 | 8.0 | 8.7 | 9.7 | **9.2** | [A Survey on Contrastive Self-Supervised Learning](<https://doi.org/10.3390/technologies9010002>) / [introvoyz041/Additive-Manufacturing-Self-Supervised-Learning-Coaxial-DED-Process-Zone-Imaging](<https://huggingface.co/datasets/introvoyz041/Additive-Manufacturing-Self-Supervised-Learning-Coaxial-DED-Process-Zone-Imaging>) |
| 100 | What can studies tell us about nighttime bus accessibility for wheelchair users? | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |

## Provider response counts

| Provider or catalog | Status counts |
|---|---|
| arxiv | rate_limited: 13, timeout: 87 |
| crossref | ok: 19, rate_limited: 7, timeout: 74 |
| DataCite | timeout: 100 |
| europe_pmc | ok: 33, partial: 2, timeout: 65 |
| Figshare | ok: 24, timeout: 76 |
| Harvard Dataverse | rate_limited: 24, timeout: 76 |
| Hugging Face | ok: 28, timeout: 72 |
| Kaggle | not_configured: 100 |
| openalex | ok: 28, timeout: 72 |
| pubmed | ok: 15, partial: 5, rate_limited: 14, timeout: 66 |
| semantic_scholar | ok: 1, partial: 5, rate_limited: 20, timeout: 74 |
| unpaywall | not_configured: 100 |
| Zenodo | error: 2, ok: 20, timeout: 78 |

## Ranked result samples

### 1. Small Language Models (SLMs): Evaluating the performance and efficiency of lightweight AI models on resource-constrained devices.

- Facets: small language model / slm / lightweight language model / compact language model, edge / on-device / resource-constrained / mobile / embedded
- 22 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 31.22s.
- Paper: [A Comparative Study of Inference Frameworks for Node.js Microservices on Edge Devices](<https://doi.org/10.23939/acps2025.02.233>)
- Paper: [Collision Prediction Using Small Language Models on Edge Devices for Autonomous Vehicles](<https://doi.org/10.1109/ic-aida68291.2026.11564418>)
- Paper: [DVFS for Small Language Model Inference on Mobile Edge Devices](<https://doi.org/10.1109/tmc.2026.3738470>)

### 2. Crop yield prediction

- Facets: crop / maize / wheat / rice, yield, predict / forecast / estimat
- 46 close papers, 2 abstract-linked gaps or questions and 16 close datasets. Service run took 24.78s.
- Paper: [An interaction regression model for crop yield prediction](<https://doi.org/10.1038/s41598-021-97221-7>)
- Paper: [Crop Yield Prediction Using Deep Neural Networks](<https://doi.org/10.3389/fpls.2019.00621>)
- Paper: [A CNN-RNN Framework for Crop Yield Prediction](<https://doi.org/10.3389/fpls.2019.01750>)
- Gap candidate: [Author-reported future direction in UAV remote sensing for yield prediction in staple crops: a review.](<https://pubmed.ncbi.nlm.nih.gov/42523927/>)
- Gap candidate: [Author-reported future direction in Application of crop growth models in crop yield assessment.](<https://pubmed.ncbi.nlm.nih.gov/42199228/>)
- Dataset: [0x365/crop-yield-eu](<https://huggingface.co/datasets/0x365/crop-yield-eu>) · cc-by-4.0
- Dataset: [Contrasting effects of landscape composition on crop yield mediated by specialist herbivores](<https://zenodo.org/records/4995454>) · cc-zero
- Dataset: [Crop yield - Togo](<https://zenodo.org/records/14635988>) · cc-by-4.0

### 3. Urban trees and heat exposure

- Facets: tree / canopy / forest / greening, heat / thermal / temperature
- 8 close papers, 4 abstract-linked gaps or questions and 1 close datasets. Service run took 18.31s.
- Paper: [Street trees provide an opportunity to mitigate urban heat and reduce risk of high heat exposure](<https://doi.org/10.1038/s41598-024-51921-y>)
- Paper: [Role of urban trees in mitigating pedestrian heat exposure across diverse climates](<https://hdl.handle.net/11143/24105>)
- Paper: [Urban Trees and Human Health: A Scoping Review](<http://dx.doi.org/10.3390/ijerph17124371>)
- Gap candidate: [Author-reported future direction in Street trees provide an opportunity to mitigate urban heat and reduce risk of high heat exposure](<https://www.nature.com/articles/s41598-024-51921-y>)
- Gap candidate: [Author-reported future direction in Role of urban trees in mitigating pedestrian heat exposure across diverse climates](<https://hdl.handle.net/11143/24105>)
- Gap candidate: [Potential gap in geographic transferability](<https://hdl.handle.net/11143/24105>)
- Dataset: [Towards climate-responsible tree positioning: detailed effects of trees on heat exposure in complex urban environments](<https://zenodo.org/records/10797800>) · cc-by-4.0

### 4. School start times and student sleep

- Facets: school / adolescent / student, start / timing / schedule, sleep
- 21 close papers, 6 abstract-linked gaps or questions and 0 close datasets. Service run took 12.41s.
- Paper: [Delayed school start-times and adolescent sleep duration: A systematic umbrella review](<https://doi.org/10.1016/j.smrv.2026.102379>)
- Paper: [Adolescent sleep health and school start times: Setting the research agenda for California and beyond. A research summit summary.](<https://pubmed.ncbi.nlm.nih.gov/34991996/>)
- Paper: [Middle school start times and young adolescent sleep, behavioral health, and academic performance outcomes: a narrative review](<https://doi.org/10.5664/jcsm.10224>)
- Gap candidate: [Author-reported future direction in Start Later, Sleep Later: School Start Times and Adolescent Sleep in Homeschool Versus Public/Private School Students](<https://doi.org/10.1080/15402002.2014.963584>)
- Gap candidate: [Author-reported uncertainty in The Power of Flexible School Start Times:: Longitudinal Associations with Sleep, Health, and Academic Performance.](<https://pubmed.ncbi.nlm.nih.gov/41701119/>)
- Gap candidate: [Limited extracted coverage of randomized controlled trial designs](<https://pubmed.ncbi.nlm.nih.gov/26545246/>)

### 5. Solar panel recycling methods

- Facets: solar / photovoltaic, recycl / recover / end-of-life
- 17 close papers, 2 abstract-linked gaps or questions and 1 close datasets. Service run took 49.44s.
- Paper: [Life cycle assessment of different pre-treatment methods for silicon solar panel recycling](<https://doi.org/10.1016/j.wasman.2026.115611>)
- Paper: [Methods and Improvement Measures Based on Solar Panel Recycling](<https://doi.org/10.54254/2755-2721/2025.gl24086>)
- Paper: [Recycling Methods for Crystalline Silicon Solar Panels](<http://dx.doi.org/10.1109/icaccs57279.2023.10112744>)
- Gap candidate: [Potential gap in performance beyond laboratory conditions](<https://pubmed.ncbi.nlm.nih.gov/42176357/>)
- Gap candidate: [Author-reported future direction in Strategic overview of management of future solar photovoltaic panel waste generation in the Indian context.](<https://pubmed.ncbi.nlm.nih.gov/33885343/>)
- Dataset: [PRISMA Final Articles ( Recycling solar photovoltaic panels as an EOL scenario: Review considering environmental, economic, social, political, and educational dimensions )](<https://figshare.com/articles/dataset/PRISMA_Final_Articles_i_Recycling_solar_photovoltaic_panels_as_an_EOL_scenario_Review_considering_environmental_economic_social_political_and_educational_dimensions_i_/30193903>) · license unreported

### 6. Electric vehicle charging station placement

- Facets: electric vehicle / charging, station / charger, placement / location / siting / allocation
- 30 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 33.45s.
- Paper: [A Data-Driven Approach for Optimizing Early-Stage Electric Vehicle Charging Station Placement](<https://doi.org/10.1109/tii.2023.3245633>)
- Paper: [Combining the optimization of electric vehicle charging station placement and charge scheduling](<https://doi.org/10.1016/j.apenergy.2026.128638>)
- Paper: [Electric Vehicle Charging Station Placement for Urban Public Bus Systems](<https://doi.org/10.1109/tits.2016.2563166>)

### 7. Building energy demand forecasting

- Facets: building, energy / load / power, forecast / predict / estimat
- 29 close papers, 2 abstract-linked gaps or questions and 12 close datasets. Service run took 34.69s.
- Paper: [Evaluating Forecasting Accuracy of Artificial Intelligence Models for Smart Grid and Building Energy Demand](<https://doi.org/10.1109/icisessc68634.2026.11542761>)
- Paper: [A novel methodology for day-ahead buildings energy demand forecasting to provide flexibility services in energy markets](<https://doi.org/10.1016/j.ijepes.2024.110207>)
- Paper: [An Explainable Machine Learning Framework for Healthcare Building Energy Demand Forecasting](<https://doi.org/10.52589/bjcnit-uxutld>)
- Gap candidate: [Author-reported future direction in An Integrated Artificial Intelligence Approach for Building Energy Demand Forecasting](<https://doi.org/10.3390/en17194920>)
- Gap candidate: [Author-reported future direction in A systematic review of explainable artificial intelligence in urban building energy modeling: methods, applications, and future directions](<https://doi.org/10.1016/j.scs.2025.106492>)
- Dataset: [An Explainable Machine Learning Framework for Healthcare Building Energy Demand Forecasting](<https://zenodo.org/records/21313884>) · cc-by-4.0
- Dataset: [Data supporting "Predicting the energy demand of buildings during triad peaks in GB"](<https://research-data.cardiff.ac.uk/articles/dataset/Data_supporting_Predicting_the_energy_demand_of_buildings_during_triad_peaks_in_GB_/27052042>) · license unreported
- Dataset: [Dataset for: Multivariate analysis of building envelope and morphological parameters influencing simulated energy demand in residential buildings](<https://zenodo.org/records/18944307>) · cc-by-4.0

### 8. Bike sharing demand prediction

- Facets: bike / bicycle / bikeshar, demand / usage / ridership, predict / forecast / estimat
- 28 close papers, 0 abstract-linked gaps or questions and 5 close datasets. Service run took 25.73s.
- Paper: [Bike-Sharing Demand Prediction at Community Level under COVID-19 Using Deep Learning](<https://doi.org/10.3390/s22031060>)
- Paper: [A bike-sharing demand prediction model based on Spatio-Temporal Graph Convolutional Networks](<https://doi.org/10.7717/peerj-cs.2391>)
- Paper: [Bike Sharing Demand Prediction based on Knowledge Sharing across Modes: A Graph-based Deep Learning Approach](<https://doi.org/10.1109/itsc55140.2022.9922276>)
- Dataset: [Dataset of bike-sharing Demand Prediction model based on Spatio-Temporal Graph Convolutional Networks](<https://zenodo.org/records/12719791>) · cc-by-4.0
- Dataset: [Replication Data: Measuring the Resilience of Bike-Sharing Systems Under Three Disruption Types](<https://zenodo.org/records/22045659>) · cc-by-4.0
- Dataset: [Shenzhen dockless bike-sharing trips](<https://zenodo.org/records/24440955>) · cc-by-nc-4.0

### 9. Urban flood mapping with satellite imagery

- Facets: flood, urban / city, satellite / remote sensing / sentinel
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 28.8s.

### 10. Mangrove restoration and carbon storage

- Facets: mangrove, restor / rehabilit, carbon
- 6 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 34.39s.
- Paper: [Microbial Influence on Carbon Storage and Trace Element Speciation in Restored and Natural Mangrove Sediments: A Synthesis of the Current Understanding.](<https://europepmc.org/articles/PMC13515850>)
- Paper: [Decadal Blue Carbon Losses and Gains from Tidal Wetland Reclamation and Restoration in China.](<https://doi.org/10.1021/acs.est.6c05138>)
- Paper: [An Adaptive Mangrove Governance Model Integrating Sasi, Carbon Economic Valuation, and Ecological Fiscal Transfer for Mangrove Management in Maluku, Indonesia: Evidence from East Seram Regency.](<https://doi.org/10.1007/s00267-026-02630-x>)

### 11. Soil organic carbon mapping

- Facets: soil, organic carbon / carbon stock, map / spatial / estimat
- 14 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 26.45s.
- Paper: [Enhancing soil organic carbon mapping in Northeast China by incorporating laboratory-based soil hyperspectral measurements into spatial covariates and machine learning.](<https://doi.org/10.1007/s10661-026-16089-0>)
- Paper: [Integrating transformer-based learning and Sentinel-2 bare soil composites for soil organic carbon mapping in the black soil region of Northeast China.](<https://europepmc.org/articles/PMC12852939>)
- Paper: [Application of a combinatorial approach for soil organic carbon mapping in hills.](<https://doi.org/10.1016/j.jenvman.2021.113718>)
- Gap candidate: [Author-reported limitation in Integrating transformer-based learning and Sentinel-2 bare soil composites for soil organic carbon mapping in the black soil region of Northeast China.](<https://europepmc.org/articles/PMC12852939>)

### 12. Rainfall variability and maize yield

- Facets: rain / precipitation / drought, maize / corn, yield
- 12 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 19.53s.
- Paper: [Modeling impacts of climate-induced yield variability and adaptations on wheat and maize in a sub-tropical monsoon climate - using fuzzy logic.](<https://pubmed.ncbi.nlm.nih.gov/40670520/>)
- Paper: [Vulnerability assessment of aerosol and climate variability for rice and maize yield using EO datasets for sustainable agriculture over India.](<https://pubmed.ncbi.nlm.nih.gov/38976077/>)
- Paper: [Dataset on varietal preferences, gender roles, and rainfall variability in wheat seed systems in Ethiopia.](<https://pubmed.ncbi.nlm.nih.gov/41210359/>)

### 13. Remote sensing of lake surface temperature

- Facets: lake, temperature / thermal, remote sensing / satellite / landsat
- 22 close papers, 0 abstract-linked gaps or questions and 3 close datasets. Service run took 39.94s.
- Paper: [Progress of remote sensing inversion research on surface temperature of lakes and reservoirs](<http://dx.doi.org/10.61935/acetr.2.1.2024.p600>)
- Paper: [Spatio-temporal Modelling of Remote-sensing Lake Surface Water Temperature Data](<http://eprints.gla.ac.uk/169858/1/169858.pdf>)
- Paper: [Remote Sensing of the Surface Temperature of the Great Salt Lake](<https://digitalcommons.usu.edu/runoff/2006/AllAbstracts/16>)
- Dataset: [An integrated dataset of daily lake surface water temperature over Tibetan Plateau](<https://zenodo.org/records/6637526>) · cc-by-4.0
- Dataset: [Satellite-ground synchronous in-situ dataset of water optical parameters and surface temperature for typical lakes in China](<https://zenodo.org/records/13777017>) · cc-by-4.0
- Dataset: [Data for: A persistent submesoscale frontal slick: A novel marker of the mesoscale flow field in a large lake (Lake Geneva)](<https://zenodo.org/records/7199358>) · cc-by-4.0

### 14. Public transit accessibility for wheelchair users

- Facets: transit / bus / transport / rail, wheelchair / disab / mobility, access
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 40.42s.

### 15. Open educational resources and textbook costs

- Facets: open educational / open textbook / oer, cost / afford / save / price
- 7 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 32.23s.
- Paper: [Implementing open educational resources: Lessons learned.](<https://pubmed.ncbi.nlm.nih.gov/39667891/>)
- Paper: [Open Educational Resources for Neuroscience.](<https://pubmed.ncbi.nlm.nih.gov/38323041/>)
- Paper: [Advancing Equity Through Open Educational Resources in a Public Health Nursing Course: Academic Outcomes and Student Perceptions.](<https://pubmed.ncbi.nlm.nih.gov/42027156/>)

### 16. Formative feedback in undergraduate mathematics

- Facets: feedback / formative / assessment, math / calculus, undergraduate / university / college
- 1 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 40.42s.
- Paper: [Calcyon: An AI-Based Chatbot Framework for Calculus Learning to Support Computational Thinking Skill and Self-Regulated Learning](<https://doi.org/10.12688/f1000research.180626.1>)
- Gap candidate: [Author-reported uncertainty in Calcyon: An AI-Based Chatbot Framework for Calculus Learning to Support Computational Thinking Skill and Self-Regulated Learning](<https://doi.org/10.12688/f1000research.180626.1>)

### 17. Second language vocabulary through spaced repetition

- Facets: vocabulary / word / lexical, spaced / spacing / spaced-repetition
- 22 close papers, 0 abstract-linked gaps or questions and 3 close datasets. Service run took 38.86s.
- Paper: [Enhancing Vocabulary Acquisition in Second Language Learners through Self-Regulation, Spaced Repetition, and Cognitive Load Management Strategies](<https://doi.org/10.9734/bpi/lleru/v9/6355>)
- Paper: [Effectiveness of Spaced Repetition Techniques for Vocabulary Acquisition for English Language Learners in Maritime Industry](<https://doi.org/10.54389/goja3394>)
- Paper: [Enhancing Second Language Vocabulary Acquisition through Self-Regulation, Spaced Repetition, and Cognitive Load Management Strategies](<https://doi.org/10.9734/ajess/2025/v51i21762>)
- Dataset: [EFFECTIVE STRATEGIES FOR MEMORIZING NEW VOCABULARY IN ENGLISH LANGUAGE LEARNING](<https://zenodo.org/records/15717358>) · license unreported
- Dataset: [EFFECTIVE STRATEGIES FOR MEMORIZING NEW VOCABULARY IN ENGLISH LANGUAGE LEARNING](<https://zenodo.org/records/15738747>) · license unreported
- Dataset: [The Role of Mobile-Assisted Language Learning in Enhancing EFL Learners' Vocabulary Development: A Critical Review of Opportunities, Challenges, and Pedagogical Implications](<https://zenodo.org/records/25015474>) · cc-by-4.0

### 18. Household food waste measurement

- Facets: household / domestic / consumer, food waste, measur / estimat / quantif / composition
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 31.86s.

### 19. Microplastics in freshwater sediment

- Facets: microplastic, freshwater / river / lake / stream, sediment
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.7s.

### 20. Seasonal electricity consumption in households

- Facets: season / winter / summer / temperature, electricity / energy / power, household / residential / domestic
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 41.77s.

### 21. Sentiment analysis of film reviews

- Facets: sentiment / opinion, film / movie / imdb / cinema, review
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 25.25s.

### 22. Optical character recognition for historical newspapers

- Facets: ocr / character recognition / text recognition, newspaper / press / gazette, historic / archive / heritage
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 35.8s.

### 23. Air quality near schools and road traffic

- Facets: air quality / pollut / particulate / no2, school, traffic / road / vehicle
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 28.31s.

### 24. Open access publishing in humanities

- Facets: open access / oa publishing, humanities / arts / history / literature
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 44.66s.

### 25. Income inequality and public library access

- Facets: income / poverty / socioeconomic / inequal, librar, access / use / distribution
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 35.23s.

### 26. Endangered language documentation and speech recognition

- Facets: endangered / low resource, language, speech / audio
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 52.42s.

### 27. Municipal composting and methane emissions

- Facets: compost / organic waste, methane / greenhouse gas
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 39.41s.

### 28. Green roofs and stormwater runoff

- Facets: green roof / vegetated roof, stormwater / runoff
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 46.22s.

### 29. Accessibility of online exams for blind students

- Facets: exam / assessment, blind / visual impair / screen reader, online / digital
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 33.2s.

### 30. Battery degradation in electric buses

- Facets: batter, degrad / aging / ageing / health, bus / transit
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 36.78s.

### 31. Urban heat islands and cool pavements

- Facets: urban heat / heat island, pavement / asphalt / albedo, cool / temperatur
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27.01s.

### 32. Rain gardens for removing nutrients from stormwater

- Facets: rain garden / bioretention / biofiltration, stormwater / runoff, nutrient / nitrogen / phosphor
- 2 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 33.58s.
- Paper: [Nutrient Removal by Halloysite-Amended Mineral Matrices and Heavy Metal Retention in Rain Gardens Under Dynamic Hydraulic Flow Conditions.](<https://europepmc.org/articles/PMC13514831>)
- Paper: [Activated Carbon and Diatomite as Filtration Materials for Nutrient Removal from Stormwater.](<https://europepmc.org/articles/PMC12566027>)

### 33. Climate change and alpine snowpack

- Facets: climate / warming, alpine / mountain, snowpack / snow cover / snow water
- 7 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 30.28s.
- Paper: [Fire and Snow: Effects of Snowpack Variation and Wildfire on Small Mammal Dynamics in Sub-Alpine Habitats.](<https://europepmc.org/articles/PMC13095868>)
- Paper: [Resource waves across snowpacks and alpine vegetation extend seasonal resource availability in alpine ecosystems.](<https://doi.org/10.1111/1365-2656.70371>)
- Paper: [Heterogeneous Warming, Snowmelt Timing, and Topography Shape Alpine Plant Phenology in Northeastern North America.](<https://europepmc.org/articles/PMC13817527>)

### 34. Seagrass restoration and carbon sequestration

- Facets: seagrass, restor / rehabilit, carbon / sequestrat
- 13 close papers, 1 abstract-linked gaps or questions and 1 close datasets. Service run took 31.59s.
- Paper: [Assessing the Importance of Seagrass Habitat Restoration to "Blue Carbon" Sequestration in Shallow Coastal Waters](<https://doi.org/10.18130/v3f672>)
- Paper: [Consideration of the carbon sequestration potential of seagrass to inform recovery and restoration projects within the Essex Estuaries Special Area of Conservation (SAC), United Kingdom](<https://doi.org/10.1007/s11852-022-00882-3>)
- Paper: [Seagrass Restoration Enhances “Blue Carbon” Sequestration in Coastal Waters](<https://doi.org/10.1371/journal.pone.0072469>)
- Gap candidate: [Author-reported uncertainty in Effects of blue carbon restoration strategies on sediment carbon sinks and underlying mechanisms across contrasting hydrogeomorphic settings.](<https://doi.org/10.1016/j.watres.2026.126678>)
- Dataset: [Data from: Recovering wetland biogeomorphic feedbacks to restore the world's biotic carbon hotspots](<https://zenodo.org/records/6411400>) · cc-by-4.0

### 35. Measuring drought stress in grapes with remote sensing

- Facets: grape / vineyard / grapevine, drought / water stress, remote sensing / satellite / imagery
- 1 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.75s.
- Paper: [A Crop Water Stress Index for Hazelnuts Using Low-Cost Infrared Thermometers.](<https://europepmc.org/articles/PMC11644836>)

### 36. Pollinator habitat in field margins

- Facets: pollinator / bee, field margin / buffer strip / flower strip, habitat / diversity
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.69s.

### 37. Flood forecasting in ungauged basins

- Facets: flood, predict / forecast / estimat, ungauged / unmonitored
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.09s.

### 38. Sea level rise and coastal wetland migration

- Facets: sea level / sea-level / inundation, wetland / marsh, migrat / transgress / retreat
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 24.72s.

### 39. Mapping wildfire recovery using satellite imagery

- Facets: wildfire / burn, recover / regrowth / regenerat, satellite / remote sensing / landsat / sentinel
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 19.58s.

### 40. Agricultural irrigation efficiency with soil moisture sensors

- Facets: irrigat, soil moistur, sensor / monitor, efficien / schedul / water sav
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 66.91s.

### 41. Second-life electric vehicle batteries for grid storage

- Facets: second life / repurpos / reuse, electric vehicle / ev batter, grid / stationary energy stor
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 59.95s.

### 42. Heat pumps in cold climates

- Facets: heat pump, cold climat / low temperature / winter, perform / efficien / cop
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 91.95s.

### 43. Offshore wind turbine maintenance scheduling

- Facets: offshore wind, maintenan / repair, schedul / optim / plan
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 64.67s.

### 44. Thermal comfort in naturally ventilated classrooms

- Facets: thermal comfort / indoor temperature, naturally ventil / natural ventil, classroom / school
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 62.09s.

### 45. Embodied carbon in mass timber construction

- Facets: embodied carbon / life cycle / carbon footprint, mass timber / cross laminated timber / clt, construct / build
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 38.14s.

### 46. Structural health monitoring using vibration sensors

- Facets: structural health / damage detection, vibrat / dynamic / modal, sensor / monitor / acceleromet
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 45.69s.

### 47. Recycled aggregate concrete strength prediction

- Facets: recycled aggregate / recycled concrete, concrete, strength, predict / estimat / model
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 34.5s.

### 48. Hydrogen storage in salt caverns

- Facets: hydrogen, salt cavern / halite / salt dome, stor
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 38.06s.

### 49. Residential rooftop solar adoption and electricity tariffs

- Facets: rooftop solar / residential photovoltaic / residential pv, adopt / install / deploy, tariff / price / net meter
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 35.53s.

### 50. Peak electricity demand and household air conditioning

- Facets: peak demand / peak load, air condition / cooling, household / residential
- 4 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 31.58s.
- Paper: [Load and Household Profiles Analysis for Air-Conditioning and Total Electricity in Malaysia](<https://doi.org/10.18502/kss.v3i21.5010>)
- Paper: [Daily operating states of residential electricity demand: within-household variation, thermal conditions and peak demand](<https://doi.org/10.1038/s41598-026-83521-3>)
- Paper: [The impact of air conditioning on residential electricity consumption across world countries](<https://doi.org/10.1016/j.jeem.2025.103122>)

### 51. Reading fluency and text-to-speech support for dyslexic students

- Facets: dyslex, text to speech / read aloud / speech synthes, read / fluency
- 2 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.8s.
- Paper: [Digital Tools for Dyslexic Learners in Online Classrooms](<https://doi.org/10.5281/zenodo.25071305>)
- Paper: [Dyslexi-flex:enhancing Dyslexic Learning using HCI and AI](<https://doi.org/10.36948/ijfmr.2025.v07i06.62431>)

### 52. Retrieval practice in introductory psychology courses

- Facets: retrieval practice / testing effect / practice test, psycholog, course / student / class
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 28.27s.

### 53. Peer instruction in introductory physics

- Facets: peer instruction / peer discussion, physics, introduct / student / course
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 24.73s.

### 54. Coding workshops for older adult learners

- Facets: coding / programming / computational thinking, older adult / senior / elder, workshop / teach / learn
- 4 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 28.55s.
- Paper: [Computer Anxiety and Computer Self-Efficacy of Older Adults](<https://scholarworks.waldenu.edu/dissertations/349>)
- Paper: [JuniorWISER Pilot Workshop: Anonymised Pre- and Post-Workshop Survey Data from Older Adult Participants in an Intergenerational Smartphone-Learning Programme](<https://doi.org/10.5281/zenodo.22918721>)
- Paper: [An Interactive Workshop on Managing Dysphagia in Older Adults With Dementia](<https://doi.org/10.15766/mep_2374-8265.11223>)

### 55. Bilingual education and math achievement

- Facets: bilingual / dual language / dual immersion, math / numeracy, achieve / perform / outcome
- 9 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.38s.
- Paper: [Effects Of Self Contained, Independent Learning Plan And Integrated Education Programs On Achievement In Reading And Math For Punjabi-English K-3 Bilingual Students](<https://scholarlycommons.pacific.edu/cgi/viewcontent.cgi?article=4346&context=uop_etds>)
- Paper: [A Longitudinal Study of Language Minority Students' Academic Achievement and Transitional Bilingual Education Program Effectiveness on Mainstream Education](<http://hdl.handle.net/2142/80310>)
- Paper: [Transitional Bilingual Education and Latino Student Achievement](<https://via.library.depaul.edu/soe_etd/103>)

### 56. Rubric-based grading in university writing courses

- Facets: rubric / criteria based, writ, university / college / undergraduate, grad / assess
- 11 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 26.69s.
- Paper: [Tracking progress to foster motivation: implementing a rubric-based P-score model in Japanese university EFL courses](<https://doi.org/10.1186/s40468-025-00387-4>)
- Paper: [Using Large Language Models for Automated Grading of Student Writing about Science](<https://doi.org/10.1007/s40593-024-00453-7>)
- Paper: [Automated Grading of Student Writing About Astronomy](<https://doi.org/10.32374/aej.aecon.2025.173aertm>)

### 57. Adaptive reading exercises for primary school students

- Facets: adaptive / personalized / differentiated, read / literacy, primary school / elementary / child
- 6 close papers, 0 abstract-linked gaps or questions and 1 close datasets. Service run took 21.59s.
- Paper: [METHODOLOGY FOR DEVELOPING AN AI-BASED ADAPTIVE EXERCISE SYSTEM FOR MOTHER TONGUE INSTRUCTION IN PRIMARY EDUCATION](<https://doi.org/10.5281/zenodo.21289070>)
- Paper: [Formation of orthography competences of primary school students through programming pedagogical tools](<https://doi.org/10.5958/2249-7137.2021.01715.8>)
- Paper: [THE ROLE OF VARIATIVE PROGRAMS IN DEVELOPING STUDENTS' DIALOGIC SPEECH IN READING AND MOTHER TONGUE LESSONS](<https://doi.org/10.5281/zenodo.17606419>)
- Dataset: [METHODOLOGY FOR DEVELOPING AN AI-BASED ADAPTIVE EXERCISE SYSTEM FOR MOTHER TONGUE INSTRUCTION IN PRIMARY EDUCATION](<https://zenodo.org/records/21289071>) · cc-by-4.0

### 58. Feedback timing in online courses

- Facets: feedback, timing / delay / immediate, online / digital / e learning, cours / learn
- 4 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 26.97s.
- Paper: [Fighting for the Users: Using Action Research to Examine the Impact of Sustained Dialogue Through Effective Instructor Feedback on Student Satisfaction in an Online Undergraduate Course: A Dissertation in Practice](<https://scholarcommons.sc.edu/etd/5609>)
- Paper: [Does the Type of Assessment Feedback I Give Make a Difference?: The Impact of Qualitative and Quantitative Assessment Feedback](<https://library.iated.org/view/NORTHCOTE2014DOE>)
- Paper: [Unveiling the role of learning design on feedback in MOOCs](<https://doi.org/10.22318/icls2024.740299>)

### 59. Multilingual subtitle use in second language listening

- Facets: subtitle / caption, second language / foreign language / l2, listen / comprehension
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 31.75s.
- Paper: [Subtitling New Media: Audiovisual Translation and Second Language Vocabulary Acquisition](<http://hdl.handle.net/10379/3979>)
- Paper: [Systematic literature review on audio-visual multimodal input in listening comprehension](<https://doi.org/10.3389/fpsyg.2022.980133>)
- Paper: [Listening in a Multilingual World: The Challenges of Second Language (L2) Listening](<https://www.tandfonline.com/doi/full/10.1080/10904018.2014.937895>)

### 60. Library makerspaces and undergraduate learning

- Facets: makerspace / maker space / fabrication lab, librar, undergraduate / universit / college, learn / skill
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 36.95s.
- Paper: [Cultivating Inclusive Learning: Assessing Self-Guided Resources in Library Makerspaces For Diverse Student Populations](<https://doi.org/10.17615/psdv-rv28>)
- Paper: [Making Spaces to Supporting Formal, Informal, and Nonformal Learning Spanning a University’s Design and Makerspace Learning Ecology](<https://doi.org/10.18260/1-2--43525>)
- Paper: [EXAMINING STUDENT INNOVATIVE BEHAVIOR IN UNDERGRADUATE MAKERSPACE-BASED COURSES VIA INDUSTRY-BASED ENTREPRENEURIAL FRAMEWORK](<https://doi.org/10.21125/iceri.2022.0504>)

### 61. Public transit fare abolition and ridership

- Facets: transit / bus / transport, fare free / free fare / zero fare / fare abolition, ridership / passenger / travel
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 31.3s.

### 62. Food accessibility in rural communities

- Facets: food access / food desert / food environment, rural, communit / household / resident
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 40.81s.

### 63. Digital public services and older adults

- Facets: digital / online / e government, public servic / government servic, older adult / senior / elder
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 30.94s.

### 64. Housing affordability and commuting distance

- Facets: housing / rent, afford / price / cost, commut / travel distance
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 70.5s.

### 65. Public parks and neighborhood income inequality

- Facets: park / green spac, income / socioeconom / depriv, neighborhood / urban / city, inequal / dispar / access
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 58.22s.

### 66. Rural broadband and small business formation

- Facets: broadband / internet access, rural, small business / entrepreneur / firm / startup / start up
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 82.39s.

### 67. Remote work and downtown retail foot traffic

- Facets: remote work / telework / work from home, downtown / city center / central business, retail / foot traffic / pedestrian
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 53.89s.

### 68. Public bike lanes and commuter cycling

- Facets: bike lane / cycling infrastructure / cycle lane, commut / journey to work, bicycl / bike / cycling
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 51.06s.

### 69. Community-led participatory budgeting outcomes

- Facets: participatory budget, communit / citizen, outcome / impact / spend / allocat
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 45.31s.

### 70. Digital accessibility of municipal websites

- Facets: accessib / wcag, municipal / local government / city government, website / web portal
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 42.67s.

### 71. Retrieval augmented generation citation accuracy

- Facets: retrieval augmented / rag, citation / source attribution, accuracy / correctness / faithful / ground
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 34.67s.

### 72. Low-resource speech recognition for accented English

- Facets: speech recognition / asr, accent, english, low resource / limited data / few shot
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 51.55s.

### 73. Comparing BM25 and dense retrieval for scientific search

- Facets: bm25 / sparse retriev, dense retriev / embedding, scientific / scholarly / academic, retriev / search
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 38.72s.

### 74. Question answering over scientific tables

- Facets: question answer / qa, table / tabular, scientific / scholarly / research paper
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 52.62s.

### 75. Document layout analysis for digitized manuscripts

- Facets: layout analy / document segmentation / page segmentation, manuscript / historical document, digitiz / scan / imag
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 43.31s.

### 76. Image captioning for museum collections

- Facets: image caption / image description, museum / heritage / art collection
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 46.55s.

### 77. Multilingual entity linking for historical archives

- Facets: entity link / entity disambiguation, multilingual / cross lingual, historical / archive / heritage
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 31.69s.

### 78. Interactive visualizations for exploring biodiversity data

- Facets: visualization / visualisation / dashboard, biodiversity / species occurrence, interact / explor
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 58.98s.

### 79. Recommender systems for academic papers

- Facets: recommend / suggestion, academic paper / scholarly / scientific paper / publication
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 48.67s.

### 80. Version identification in scholarly metadata

- Facets: version / preprint, scholarly / bibliographic / publication, metadata / identif / dedup / link
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 58.41s.

### 81. Telehealth access for rural older adults

- Facets: telehealth / telemedicine / virtual care, rural, older adult / elder / senior, access / use / utiliz
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 43.86s.

### 82. Patient portal use and health literacy

- Facets: patient portal / electronic patient record, health literacy / digital literacy, use / engag / adopt / access
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 46.69s.

### 83. Wearable sensors for measuring walking speed in older adults

- Facets: wearable / accelerometer / inertial sensor, walk / gait, speed / velocity, older adult / elder
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 36.91s.

### 84. Noise exposure and sleep in urban apartment buildings

- Facets: noise / sound, sleep, urban / apartment / residential
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 58.7s.

### 85. Emergency department crowding and waiting times

- Facets: emergency department / emergency room, crowd / overcrowd, wait / delay / length of stay
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 47.25s.

### 86. Outdoor green space and physical activity among adolescents

- Facets: green space / park / greenspace, physical activity / exercise, adolescen / teen / youth
- 1 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 49.22s.
- Paper: [Physical Activity and Local Blue/Green Space Access During the COVID-19 Pandemic.](<https://pubmed.ncbi.nlm.nih.gov/38580226/>)

### 87. Dietary survey nonresponse and measurement bias

- Facets: dietary / food intake / nutrition, survey / questionnaire, nonresponse / non response / bias
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 40.55s.

### 88. Accessibility of vaccination clinics by public transit

- Facets: vaccin / immuniz, clinic / site / cent, access / travel, transit / public transport
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 32.45s.

### 89. Primary care appointment reminders and attendance

- Facets: primary care / general practice, remind / sms / text messag, attend / no show / missed appoint
- 27 close papers, 5 abstract-linked gaps or questions and 0 close datasets. Service run took 35.72s.
- Paper: [Can Text Messages Improve Attendance to Primary Care Appointments in Underserved Populations?](<https://doi.org/10.1353/hpu.2016.0157>)
- Paper: [Improving Attendance at Post–Emergency Department Follow‐up Via Automated Text Message Appointment Reminders: A Randomized Controlled Trial](<https://doi.org/10.1111/acem.12503>)
- Paper: [The Effect of Automated Telephone Appointment Reminders on HIV Primary Care No-Shows by Veterans](<https://doi.org/10.1016/j.jana.2011.11.001>)
- Gap candidate: [Author-reported future direction in A systematic review and meta-analysis of appointment reminders for enhancing hospital attendance](<https://doi.org/10.21037/jhmhp-25-51>)
- Gap candidate: [Author-reported limitation in Role of reminder by text message in enhancing postnatal clinic attendance](<https://doi.org/10.1016/j.ijgo.2014.02.009>)
- Gap candidate: [Author-reported future direction in Effect of Text Messaging on Bowel Preparation and Appointment Attendance for Outpatient Colonoscopy: A Randomized Clinical Trial](<https://doi.org/10.1001/jamanetworkopen.2020.34553>)

### 90. Open datasets for rehabilitation exercise assessment

- Facets: rehabilitat / physiotherap / physical ther, exercise / movem, assess / evaluat / dataset / benchmark
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 34.31s.

### 91. Spanish-language migration narratives in digital archives

- Facets: spanish / hispan / español, migrat / immigr / migración, narrat / story / oral histor, digital / archiv
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 37.34s.

### 92. Women authors in eighteenth-century printed catalogs

- Facets: women / female, author / writer, eighteenth / 18th, catalog / bibliograph / print
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 33.97s.

### 93. Digitizing oral histories in community archives

- Facets: oral histor / oral tradition, communit, archiv / digitiz / digitis
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 31.52s.

### 94. Museum visitor wayfinding and multilingual signage

- Facets: museum, wayfind / navigation / signag, multilingual / translation / bilingual
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 32.08s.

### 95. Digital restitution of cultural heritage collections

- Facets: digital / virtual, restitution / repatriation, cultural heritage / museum / collection
- 2 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 28.64s.
- Paper: [Graphic Restitution and Recovery of the Chronos Pavement of the Marquis of Benicarlo’s House](<https://doi.org/10.20944/preprints202406.1944.v1>)
- Paper: [Online cultural heritage as a social machine: a socio-technical approach to digital infrastructure and ecosystems.](<https://europepmc.org/articles/PMC12202677>)

### 96. Accent variation in spontaneous spoken French

- Facets: accent / pronunciat / phonetic, spontaneous / conversation / spoken, french / français
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27.78s.
- Paper: [Regional variation in articulation rate in French spoken in Canada](<http://dx.doi.org/10.1017/s0025100323000154>)
- Paper: [Accent Levelling in the Regional French of Alsace](<http://hdl.handle.net/10871/15556>)
- Paper: [Syntactic Parsing of Spontaneous Spoken French from Sound](<https://theses.fr/2025GRALM031>)

### 97. Comment les arbres urbains réduisent-ils la chaleur ?

- Facets: arbre / urban tree / canop / street tree / urban forest, chaleur / heat / temperatur / températur, urbain / urban / cit / ville
- 1 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.45s.
- Paper: [Changes in morphological and physiological traits of urban trees in response to elevated temperatures within an Urban Heat Island](<https://doi.org/10.1093/treephys/tpae145>)

### 98. Efectos de la sequía sobre el rendimiento del maíz

- Facets: sequía / sequia / drought / water stress, rendimiento / yield, maíz / maiz / maize / corn
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.28s.

### 99. Self-supervised learning

- Facets: self supervised / self-supervised, learn / representation / pretrain
- 58 close papers, 7 abstract-linked gaps or questions and 3 close datasets. Service run took 18.58s.
- Paper: [A Survey on Contrastive Self-Supervised Learning](<https://doi.org/10.3390/technologies9010002>)
- Paper: [Adaptive self-supervised learning for sequential recommendation.](<https://pubmed.ncbi.nlm.nih.gov/39089151/>)
- Paper: [Graph Self-Supervised Learning: A Survey](<https://doi.org/10.1109/tkde.2022.3172903>)
- Gap candidate: [Author-reported limitation in Adaptive self-supervised learning for sequential recommendation.](<https://pubmed.ncbi.nlm.nih.gov/39089151/>)
- Gap candidate: [Author-reported limitation in Adaptive self-supervised learning for sequential recommendation.](<https://pubmed.ncbi.nlm.nih.gov/39089151/>)
- Gap candidate: [Author-reported uncertainty in To Compress or Not to Compress-Self-Supervised Learning and Information Theory: A Review.](<https://pubmed.ncbi.nlm.nih.gov/38539763/>)
- Dataset: [introvoyz041/Additive-Manufacturing-Self-Supervised-Learning-Coaxial-DED-Process-Zone-Imaging](<https://huggingface.co/datasets/introvoyz041/Additive-Manufacturing-Self-Supervised-Learning-Coaxial-DED-Process-Zone-Imaging>) · mit
- Dataset: [Supplementary file 1_Deep learning framework for leaf disease detection in precision agriculture utilizing self supervised deep learning approach.zip](<https://frontiersin.figshare.com/articles/dataset/Supplementary_file_1_Deep_learning_framework_for_leaf_disease_detection_in_precision_agriculture_utilizing_self_supervised_deep_learning_approach_zip/35312251>) · license unreported
- Dataset: [dd12345789/Self-Supervised_RL](<https://huggingface.co/datasets/dd12345789/Self-Supervised_RL>) · cc-by-nc-4.0

### 100. What can studies tell us about nighttime bus accessibility for wheelchair users?

- Facets: night / evening / overnight, bus / public transit, wheelchair / mobility / disab, access
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 12.33s.

## Comparison on topics with provider responses in both captures

The same scoring rules and current evidence analysis were applied to both captures. This subset excludes topics without a response in either run. The provider mix may still differ.

| Feature | Paired topics | Earlier capture | Current capture |
|---|---:|---:|---:|
| Papers | 31 | 8.7 | 7.2 |
| Research gaps | 31 | 1.6 | 1.5 |
| Comparison | 31 | 5.1 | 4.3 |
| Datasets | 18 | 2.1 | 2.6 |
