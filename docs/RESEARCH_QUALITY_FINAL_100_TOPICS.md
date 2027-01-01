# Awork.Re senior QA audit — 100 live topics

## Results at a glance

- Overall research output: **2.2/10** across 100 topics.
- Papers: **3.6/10**. 48/100 topics had an app-screened close paper. 88/122 sampled titles and abstracts covered every predeclared facet.
- Gap discovery: **0.7/10**. 16/100 topics surfaced an excerpt-linked candidate or study question from the deterministic abstract pipeline.
- Comparison: **1.8/10**. 25/100 topics had two selected papers with at least one linked comparison field each.
- Dataset discovery: **1.4/10**. 23/100 topics had an app-screened close dataset. 37/49 sampled dataset records covered every predeclared facet.
- No provider completed successfully in 38 literature cases and 38 dataset cases.
- 2 cases exceeded 60s by audit wall clock. They remain in the ratings. Across the 98 cases lasting at most 60s, average overall score was 2.2/10 and median elapsed time was 25.3s. The capture contained large host timing interruptions, so a product tail-latency figure is not reported.

## Evidence and metadata checks

| Check | Count |
|---|---:|
| Sampled papers with an abstract | 112/122 |
| Sampled papers with author, year, venue and DOI | 85/122 |
| Sampled papers with a well-formed source URL | 122/122 |
| Repeated normalized titles among close papers | 6/384 |
| Sampled gaps or questions with more than one supporting record | 0/28 |
| Sampled gap citations with an excerpt and well-formed source URL | 28/28 |
| Sampled datasets with description, year and license metadata | 31/49 |
| Sampled dataset records with a well-formed source URL | 49/49 |
| Sampled dataset records with explicit open-access metadata | 32/49 |
| Sampled dataset records with a file link | 0/49 |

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
| 1 | Small Language Models (SLMs): Evaluating the performance and efficiency of lightweight AI models on resource-constrained devices. | 10.0 | 0.0 | 3.3 | 1.7 | **4.8** | [Toward Sustainable On-Device Intelligence: A Survey on Energy-Efficient RAG Systems with Small Language Models](<https://doi.org/10.21203/rs.3.rs-10597421/v1>) / [Supplemental materials to "Benchmarking Local Language Models for Social Robots using Edge Devices"](<https://zenodo.org/records/19643021>) |
| 2 | Crop yield prediction | 10.0 | 4.9 | 7.3 | 6.7 | **7.7** | [A CNN-RNN Framework for Crop Yield Prediction.](<https://pubmed.ncbi.nlm.nih.gov/32038699/>) / [0x365/crop-yield-eu](<https://huggingface.co/datasets/0x365/crop-yield-eu>) |
| 3 | Urban trees and heat exposure | 6.7 | 5.3 | 4.7 | 3.3 | **5.4** | [Street trees provide an opportunity to mitigate urban heat and reduce risk of high heat exposure](<https://www.nature.com/articles/s41598-024-51921-y>) / [Towards climate-responsible tree positioning: detailed effects of trees on heat exposure in complex urban environments](<https://zenodo.org/records/10797800>) |
| 4 | School start times and student sleep | 10.0 | 0.0 | 2.0 | 0.0 | **4.3** | [School Start Times in Alabama.](<https://europepmc.org/articles/PMC13043803>) |
| 5 | Solar panel recycling methods | 0.0 | 0.0 | 0.0 | 3.0 | **0.6** | [PRISMA Final Articles ( Recycling solar photovoltaic panels as an EOL scenario: Review considering environmental, economic, social, political, and educational dimensions )](<https://figshare.com/articles/dataset/PRISMA_Final_Articles_i_Recycling_solar_photovoltaic_panels_as_an_EOL_scenario_Review_considering_environmental_economic_social_political_and_educational_dimensions_i_/30193903>) |
| 6 | Electric vehicle charging station placement | 10.0 | 0.0 | 4.7 | 0.0 | **4.7** | [Stochastic economic placement and sizing of electric vehicles charging station with renewable units and battery bank in smart distribution network.](<https://pubmed.ncbi.nlm.nih.gov/40624083/>) |
| 7 | Building energy demand forecasting | 10.0 | 0.0 | 4.7 | 8.6 | **6.4** | [Explainable Machine Learning and Rule-Based Decision Support for Building Energy Prediction and Renewable-Aware Grid Demand Estimation](<https://doi.org/10.22541/authorea.15009479/v1>) / [An Explainable Machine Learning Framework for Healthcare Building Energy Demand Forecasting](<https://zenodo.org/records/21313884>) |
| 8 | Bike sharing demand prediction | 10.0 | 0.0 | 7.3 | 8.9 | **6.9** | [Bike-Sharing Demand Prediction at Community Level under COVID-19 Using Deep Learning.](<https://europepmc.org/articles/PMC8838375>) / [Dataset of bike-sharing Demand Prediction model based on Spatio-Temporal Graph Convolutional Networks](<https://zenodo.org/records/12719791>) |
| 9 | Urban flood mapping with satellite imagery | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 10 | Mangrove restoration and carbon storage | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 11 | Soil organic carbon mapping | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 12 | Rainfall variability and maize yield | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 13 | Remote sensing of lake surface temperature | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 14 | Public transit accessibility for wheelchair users | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 15 | Open educational resources and textbook costs | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 16 | Formative feedback in undergraduate mathematics | 3.3 | 2.2 | 1.0 | 0.0 | **2.0** | [Calcyon: An AI-Based Chatbot Framework for Calculus Learning to Support Computational Thinking Skill and Self-Regulated Learning](<https://doi.org/10.12688/f1000research.180626.1>) |
| 17 | Second language vocabulary through spaced repetition | 5.0 | 0.0 | 4.8 | 9.3 | **4.6** | [The impact of technology use on cognitive development and lexical attrition in L1 and L2 among younger students with ADHD: Opportunities and challenges.](<https://pubmed.ncbi.nlm.nih.gov/40400573/>) / [EFFECTIVE STRATEGIES FOR MEMORIZING NEW VOCABULARY IN ENGLISH LANGUAGE LEARNING](<https://zenodo.org/records/15717358>) |
| 18 | Household food waste measurement | 10.0 | 0.0 | 7.3 | 6.7 | **6.4** | [Predicting curbside food waste generation from responses to Self-Administered Surveys: An Application of Machine learning to improve household estimates.](<https://europepmc.org/articles/PMC13397379>) / [How much measurement is behind the number? A Measurement Effort Score for household food waste studies](<https://zenodo.org/records/25193083>) |
| 19 | Microplastics in freshwater sediment | 10.0 | 2.2 | 4.7 | 6.3 | **6.5** | [Microplastics in freshwater sediment: A review on methods, occurrence, and sources.](<https://doi.org/10.1016/j.scitotenv.2020.141948>) / [Methodology for extraction of microplastics associated with sediments from freshwater environments](<https://scielo.figshare.com/articles/dataset/Methodology_for_extraction_of_microplastics_associated_with_sediments_from_freshwater_environments/19923727>) |
| 20 | Seasonal electricity consumption in households | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 21 | Sentiment analysis of film reviews | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 22 | Optical character recognition for historical newspapers | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 23 | Air quality near schools and road traffic | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 24 | Open access publishing in humanities | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 25 | Income inequality and public library access | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 26 | Endangered language documentation and speech recognition | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 27 | Municipal composting and methane emissions | 10.0 | 2.7 | 2.0 | 0.0 | **5.0** | [Sustainability in Jordan's Municipal Solid Waste Management System: Reduction of Methane Emissions and Benefits to Public Health](<https://doi.org/10.21203/rs.3.rs-9283805/v1>) |
| 28 | Green roofs and stormwater runoff | 9.0 | 0.0 | 2.0 | 0.0 | **3.9** | [Estimation of possible locations for green roofs and bioswales and analysis of the effect of their implementation on stormwater runoff control](<https://www.frontiersin.org/articles/10.3389/fclim.2024.1287386/full>) |
| 29 | Accessibility of online exams for blind students | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 30 | Battery degradation in electric buses | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 31 | Urban heat islands and cool pavements | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 32 | Rain gardens for removing nutrients from stormwater | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 33 | Climate change and alpine snowpack | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 34 | Seagrass restoration and carbon sequestration | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 35 | Measuring drought stress in grapes with remote sensing | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 36 | Pollinator habitat in field margins | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 37 | Flood forecasting in ungauged basins | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 38 | Sea level rise and coastal wetland migration | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 39 | Mapping wildfire recovery using satellite imagery | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 40 | Agricultural irrigation efficiency with soil moisture sensors | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 41 | Second-life electric vehicle batteries for grid storage | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 42 | Heat pumps in cold climates | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 43 | Offshore wind turbine maintenance scheduling | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 44 | Thermal comfort in naturally ventilated classrooms | 6.7 | 2.2 | 6.0 | 3.0 | **4.7** | [Indoor environmental quality assessment of naturally-ventilated school classrooms within a dense arid urban setting of Cairo, Egypt.](<https://europepmc.org/articles/PMC12064696>) / [Thermal comfort and IAQ conditions of naturally ventilated classrooms during the Covid-19 pandemic](<https://scielo.figshare.com/articles/dataset/Thermal_comfort_and_IAQ_conditions_of_naturally_ventilated_classrooms_during_the_Covid-19_pandemic/21076205>) |
| 45 | Embodied carbon in mass timber construction | 10.0 | 2.2 | 2.0 | 0.0 | **4.9** | [The potential use of mass timber in mid-to high-rise construction and the associated carbon benefits in the United States.](<https://pubmed.ncbi.nlm.nih.gov/38507362/>) |
| 46 | Structural health monitoring using vibration sensors | 10.0 | 0.0 | 4.7 | 8.9 | **6.5** | [Microwire vs. Micro-Ribbon Magnetoelastic Sensors for Vibration-Based Structural Health Monitoring of Rectangular Concrete Beams.](<https://pubmed.ncbi.nlm.nih.gov/40573477/>) / [Zenodo-ML/Bridge-Structural-Health-Monitoring-Train-Induced-Vibration-Multiple-Damage](<https://huggingface.co/datasets/Zenodo-ML/Bridge-Structural-Health-Monitoring-Train-Induced-Vibration-Multiple-Damage>) |
| 47 | Recycled aggregate concrete strength prediction | 9.2 | 0.0 | 4.7 | 6.5 | **5.7** | [Assessing machine learning prediction of recycled aggregate concrete strength with a tabular foundation model.](<https://europepmc.org/articles/PMC13631657>) / [Database of compressive and flexural strength of concrete containing recycled coarse aggregate at 20.6 MPa (210 kg/cm²) design strength: ten Peruvian primary studies, 203 records (179 in the principal analysis)](<https://zenodo.org/records/23724978>) |
| 48 | Hydrogen storage in salt caverns | 9.5 | 0.0 | 2.0 | 6.0 | **5.3** | [Geological and Geochemical Controls on Hydrogen Storage in Zechstein Salt Caverns](<https://meetingorganizer.copernicus.org/EGU26/EGU26-20386.html>) / [Input Geological data/models for paper 'Capturing geological uncertainty in salt cavern developments for hydrogen storage: Case study from Southern North Sea'](<https://outputs.ncl.ac.uk/articles/dataset/Input_Geological_data_models_for_paper_Capturing_geological_uncertainty_in_salt_cavern_developments_for_hydrogen_storage_Case_study_from_Southern_North_Sea_/24968754>) |
| 49 | Residential rooftop solar adoption and electricity tariffs | 8.9 | 2.2 | 3.9 | 6.7 | **6.0** | [The potential of urban distributed solar energy in transition economies: The case of Beirut city.](<https://pubmed.ncbi.nlm.nih.gov/33581459/>) / [Data download guide: Are rooftop-solar adoption elasticities portable across electricity markets?](<https://zenodo.org/records/23582063>) |
| 50 | Peak electricity demand and household air conditioning | 8.9 | 0.0 | 4.7 | 0.0 | **4.3** | [Air-conditioning as a Dominant Driver of Residential Electricity Demand: a Metered Study of Bahrain’s Domestic Sector](<https://www.ssrn.com/abstract=7314697>) |
| 51 | Reading fluency and text-to-speech support for dyslexic students | 2.2 | 0.0 | 0.7 | 0.0 | **1.0** | [Characteristics of scenario text reading fluency in middle school students with poor reading skills*](<http://www.eksss.org/archive/view_article?doi=10.13064/KSSS.2024.16.3.039>) |
| 52 | Retrieval practice in introductory psychology courses | 1.9 | 0.0 | 0.7 | 0.0 | **0.9** | [Supplemental Material for No Interleaved Advantage for Retrieval Practice in Introductory Psychology: A Translational Study](<https://supp.apa.org/psycarticles/supplemental/stl0000469/stl0000469_supp.html>) |
| 53 | Peer instruction in introductory physics | 0.0 | 0.0 | 0.0 | 3.3 | **0.7** | [TEAM-BASED LEARNING FOR DEVELOPING COMMUNICATIVE COMPETENCE IN AN UNDERGRADUATE ELECTROMAGNETISM COURSE: A METHODOLOGICAL FRAMEWORK](<https://zenodo.org/records/24051284>) |
| 54 | Coding workshops for older adult learners | 2.2 | 0.0 | 0.7 | 0.0 | **1.0** | [Reach more reluctant adult learners with low‐cost technology workshops](<https://onlinelibrary.wiley.com/doi/10.1002/nsr.30454>) |
| 55 | Bilingual education and math achievement | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 56 | Rubric-based grading in university writing courses | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 57 | Adaptive reading exercises for primary school students | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 58 | Feedback timing in online courses | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 59 | Multilingual subtitle use in second language listening | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 60 | Library makerspaces and undergraduate learning | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 61 | Public transit fare abolition and ridership | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 62 | Food accessibility in rural communities | 7.8 | 0.0 | 4.3 | 0.0 | **3.8** | [Food availability and food access in rural agricultural communities: use of mixed methods.](<https://pubmed.ncbi.nlm.nih.gov/29769045/>) |
| 63 | Digital public services and older adults | 7.8 | 6.7 | 6.1 | 2.2 | **6.1** | [Older adults’ self-perception, technology anxiety, and intention to use digital public services](<https://www.semanticscholar.org/paper/9789a2e36498d570a982e529d4d4b4d92c557d0b>) / [Digital exclusion of older adults and primary care facility density in Chilean communes: data and code](<https://zenodo.org/records/25722574>) |
| 64 | Housing affordability and commuting distance | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 65 | Public parks and neighborhood income inequality | 3.3 | 0.0 | 3.7 | 0.0 | **1.9** | [Neighborhood factors and the geography of type 2 diabetes in Malaysia: an ecological based geospatial modelling study.](<https://pubmed.ncbi.nlm.nih.gov/42351080/>) |
| 66 | Rural broadband and small business formation | 4.1 | 0.0 | 1.3 | 0.0 | **1.8** | [Federal Broadband Investment and Rural Business Formation: Evidence from Rejected Applicants](<https://www.ssrn.com/abstract=6916092>) |
| 67 | Remote work and downtown retail foot traffic | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 68 | Public bike lanes and commuter cycling | 7.8 | 0.0 | 3.1 | 0.0 | **3.6** | [Exposure to airborne particulate matter during commuting using portable sensors: Effects of transport modes in a French metropolis study case.](<https://doi.org/10.1016/j.jenvman.2024.121400>) |
| 69 | Community-led participatory budgeting outcomes | 8.9 | 0.0 | 3.3 | 0.0 | **4.1** | [Health economics and financing for health systems transformation: lessons from five African epistemological frameworks.](<https://europepmc.org/articles/PMC13477186>) |
| 70 | Digital accessibility of municipal websites | 0.0 | 0.0 | 0.0 | 6.7 | **1.3** | [Digital Waste and Communicative Noise in Age‐Friendly Municipal Communication](<https://zenodo.org/records/19467514>) |
| 71 | Retrieval augmented generation citation accuracy | 10.0 | 6.2 | 6.0 | 9.7 | **8.4** | [CiteFix: Enhancing RAG Accuracy Through Post-Processing Citation Correction](<https://arxiv.org/abs/2504.15629>) / [Retrieval-Augmented Generation and Bibliography-Guided Prompting Add Citations but Not Accuracy in Clinical Knowledge Assessment Dataset](<https://zenodo.org/records/22821346>) |
| 72 | Low-resource speech recognition for accented English | 10.0 | 3.7 | 6.0 | 0.0 | **5.8** | [Multi-pass Training and Cross-information Fusion for Low-resource End-to-end Accented Speech Recognition](<https://arxiv.org/abs/2306.11309>) |
| 73 | Comparing BM25 and dense retrieval for scientific search | 7.5 | 0.0 | 3.1 | 0.0 | **3.5** | [Novelty-Aware Agentic Retrieval: Comparing Research Contributions Through Structured Multi-Step Reasoning](<https://arxiv.org/abs/2606.22151>) |
| 74 | Question answering over scientific tables | 3.3 | 0.0 | 2.3 | 6.7 | **3.0** | [DocuStore: Domain Constrained Retrieval Augmented Generation for Drug Discovery Documents](<https://doi.org/10.21203/rs.3.rs-11294579/v1>) / [CPIQA: Climate Paper Image Question Answering Dataset for Retrieval-Augmented Generation with Context-based Query Expansion](<https://zenodo.org/records/17143939>) |
| 75 | Document layout analysis for digitized manuscripts | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 76 | Image captioning for museum collections | 5.0 | 0.0 | 2.2 | 0.0 | **2.3** | [Images, Words, and Imagination: Accessible Descriptions to Support Blind and Low Vision Art Exploration and Engagement.](<https://europepmc.org/articles/PMC10817527>) |
| 77 | Multilingual entity linking for historical archives | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 78 | Interactive visualizations for exploring biodiversity data | 6.7 | 0.0 | 3.1 | 0.0 | **3.1** | [Color Quest: An interactive tool for exploring color palettes and enhancing accessibility in data visualization.](<https://pubmed.ncbi.nlm.nih.gov/38502671/>) |
| 79 | Recommender systems for academic papers | 6.7 | 0.0 | 3.0 | 8.2 | **4.8** | [Hybrid Quality-Based Recommender Systems: A Systematic Literature Review.](<https://pubmed.ncbi.nlm.nih.gov/39852325/>) / [Multi-Stakeholder Challenges and Opportunities of News Recommender Systems in Newsrooms: A Comparative Systematic Literature Review](<https://zenodo.org/records/14720116>) |
| 80 | Version identification in scholarly metadata | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 81 | Telehealth access for rural older adults | 10.0 | 2.3 | 4.7 | 0.0 | **5.3** | [Effectiveness of Ambulatory Telemedicine Care in Older Adults: A Systematic Review.](<https://pubmed.ncbi.nlm.nih.gov/31066916/>) |
| 82 | Patient portal use and health literacy | 10.0 | 8.0 | 6.0 | 9.0 | **8.7** | [Measuring Health Literacy Levels of a Patient Portal Using the CDC’s Clear Communication Index](<https://journals.sagepub.com/doi/10.1177/1524839916643703>) / [Data Sheet 1_Digital health literacy and use of patient portals among Spanish-preferred patients in the United States: a cross-sectional assessment.pdf](<https://frontiersin.figshare.com/articles/dataset/Data_Sheet_1_Digital_health_literacy_and_use_of_patient_portals_among_Spanish-preferred_patients_in_the_United_States_a_cross-sectional_assessment_pdf/27998864>) |
| 83 | Wearable sensors for measuring walking speed in older adults | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 84 | Noise exposure and sleep in urban apartment buildings | 4.4 | 0.0 | 3.1 | 0.0 | **2.2** | [Urban environment, health, and equity: A population-based study of symptoms and annoyances related to air pollution, traffic noise, and greenness.](<https://europepmc.org/articles/PMC13521496>) |
| 85 | Emergency department crowding and waiting times | 9.5 | 2.7 | 6.1 | 0.0 | **5.4** | [Wearable Biosensors Increase Vital Sign Acquisition in Emergency Department Waiting Room Patients During Crowding](<https://escholarship.org/uc/item/5dd3h606>) |
| 86 | Outdoor green space and physical activity among adolescents | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 87 | Dietary survey nonresponse and measurement bias | 6.3 | 0.0 | 2.2 | 0.0 | **2.9** | [Do Sequential Mixed-Mode Surveys Decrease Nonresponse Bias, Measurement Error Bias, and Total Bias? An Experimental Study](<https://academic.oup.com/jssam/article/7/4/545/5288348>) |
| 88 | Accessibility of vaccination clinics by public transit | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 89 | Primary care appointment reminders and attendance | 7.9 | 0.0 | 2.6 | 0.0 | **3.5** | [Improving attendance in mental health using text message appointment reminders](<https://researchdiscovery.drexel.edu/esploro/outputs/doctoral/991014632190004721>) |
| 90 | Open datasets for rehabilitation exercise assessment | 3.3 | 0.0 | 1.0 | 0.0 | **1.5** | [X-AQA: Unifying Action Quality Assessment with Multimodal Large Language Models and Multi-Domain Learning](<https://arxiv.org/abs/2611.28548>) |
| 91 | Spanish-language migration narratives in digital archives | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 92 | Women authors in eighteenth-century printed catalogs | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 93 | Digitizing oral histories in community archives | 10.0 | 0.0 | 4.7 | 0.0 | **4.7** | [Little Big Stories: Case Studies in Diversifying the Archival Record through Community Oral Histories](<https://digitalcommons.usu.edu/westernarchives/vol12/iss1/4>) |
| 94 | Museum visitor wayfinding and multilingual signage | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 95 | Digital restitution of cultural heritage collections | 7.8 | 0.0 | 1.7 | 0.0 | **3.4** | [Graphic Restitution and Recovery of the Chronos Pavement of the Marquis of Benicarlo’s House](<https://doi.org/10.20944/preprints202406.1944.v1>) |
| 96 | Accent variation in spontaneous spoken French | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 97 | Comment les arbres urbains réduisent-ils la chaleur ? | 9.5 | 5.3 | 4.7 | 0.0 | **5.8** | [Leaf Functional Trait Responses of Urban Street Trees to Point-Source Heat Stress: A Shift Toward Resource-Conservative Strategies Driven by Air-Conditioner Exhausts.](<https://europepmc.org/articles/PMC13364412>) |
| 98 | Efectos de la sequía sobre el rendimiento del maíz | 2.2 | 0.0 | 1.6 | 3.3 | **1.8** | [Interactive effects of deficit irrigation and weed management on weed growth, maize productivity and grain quality.](<https://europepmc.org/articles/PMC13794826>) / [Temporada de lluvias y rendimiento del maíz de temporal en el occidente de México, 1981-2025](<https://zenodo.org/records/24793026>) |
| 99 | Self-supervised learning | 10.0 | 6.7 | 6.0 | 9.7 | **8.5** | [Jigsaw-based hierarchical modeling self-supervised learning method for explainable ultrasound images recognition.](<https://doi.org/10.1016/j.media.2026.104435>) / [introvoyz041/Additive-Manufacturing-Self-Supervised-Learning-Coaxial-DED-Process-Zone-Imaging](<https://huggingface.co/datasets/introvoyz041/Additive-Manufacturing-Self-Supervised-Learning-Coaxial-DED-Process-Zone-Imaging>) |
| 100 | What can studies tell us about nighttime bus accessibility for wheelchair users? | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |

## Provider response counts

| Provider or catalog | Status counts |
|---|---|
| arxiv | ok: 19, rate_limited: 9, timeout: 72 |
| crossref | ok: 42, rate_limited: 13, timeout: 45 |
| DataCite | timeout: 100 |
| europe_pmc | ok: 40, partial: 7, timeout: 53 |
| Figshare | ok: 60, timeout: 40 |
| Harvard Dataverse | rate_limited: 57, timeout: 43 |
| Hugging Face | ok: 62, timeout: 38 |
| Kaggle | not_configured: 100 |
| openalex | rate_limited: 62, timeout: 38 |
| pubmed | ok: 16, partial: 9, rate_limited: 30, timeout: 45 |
| semantic_scholar | ok: 2, partial: 6, rate_limited: 51, timeout: 41 |
| unpaywall | not_configured: 100 |
| Zenodo | error: 5, ok: 55, timeout: 40 |

## Ranked result samples

### 1. Small Language Models (SLMs): Evaluating the performance and efficiency of lightweight AI models on resource-constrained devices.

- Facets: small language model / slm / lightweight language model / compact language model, edge / on-device / resource-constrained / mobile / embedded
- 4 close papers, 0 abstract-linked gaps or questions and 1 close datasets. Service run took 30.45s.
- Paper: [Toward Sustainable On-Device Intelligence: A Survey on Energy-Efficient RAG Systems with Small Language Models](<https://doi.org/10.21203/rs.3.rs-10597421/v1>)
- Paper: [Where the Loop Meets the Budget: Analyzing On-Device Recursive Self-Improvement](<https://doi.org/10.20944/preprints202610.0582.v1>)
- Paper: [ScaleCal: Scale-Aware Confidence Calibration for Small Language Models](<https://doi.org/10.21203/rs.3.rs-10911915/v1>)
- Dataset: [Supplemental materials to "Benchmarking Local Language Models for Social Robots using Edge Devices"](<https://zenodo.org/records/19643021>) · cc-by-4.0

### 2. Crop yield prediction

- Facets: crop / maize / wheat / rice, yield, predict / forecast / estimat
- 38 close papers, 2 abstract-linked gaps or questions and 16 close datasets. Service run took 32s.
- Paper: [A CNN-RNN Framework for Crop Yield Prediction.](<https://pubmed.ncbi.nlm.nih.gov/32038699/>)
- Paper: [Agent-based post-hoc correction of agricultural yield forecasts.](<https://europepmc.org/articles/PMC13627362>)
- Paper: [An explainable spatio-temporal deep learning framework for crop yield prediction and recommendation.](<https://europepmc.org/articles/PMC13454622>)
- Gap candidate: [Author-reported future direction in UAV remote sensing for yield prediction in staple crops: a review.](<https://pubmed.ncbi.nlm.nih.gov/42523927/>)
- Gap candidate: [Author-reported future direction in Application of crop growth models in crop yield assessment.](<https://pubmed.ncbi.nlm.nih.gov/42199228/>)
- Dataset: [0x365/crop-yield-eu](<https://huggingface.co/datasets/0x365/crop-yield-eu>) · cc-by-4.0
- Dataset: [Contrasting effects of landscape composition on crop yield mediated by specialist herbivores](<https://zenodo.org/records/4995454>) · cc-zero
- Dataset: [Crop yield - Togo](<https://zenodo.org/records/14635988>) · cc-by-4.0

### 3. Urban trees and heat exposure

- Facets: tree / canopy / forest / greening, heat / thermal / temperature
- 2 close papers, 2 abstract-linked gaps or questions and 1 close datasets. Service run took 25.91s.
- Paper: [Street trees provide an opportunity to mitigate urban heat and reduce risk of high heat exposure](<https://www.nature.com/articles/s41598-024-51921-y>)
- Paper: [Leaf Functional Trait Responses of Urban Street Trees to Point-Source Heat Stress: A Shift Toward Resource-Conservative Strategies Driven by Air-Conditioner Exhausts.](<https://europepmc.org/articles/PMC13364412>)
- Gap candidate: [Author-reported future direction in Street trees provide an opportunity to mitigate urban heat and reduce risk of high heat exposure](<https://www.nature.com/articles/s41598-024-51921-y>)
- Gap candidate: [Author-reported future direction in Leaf Functional Trait Responses of Urban Street Trees to Point-Source Heat Stress: A Shift Toward Resource-Conservative Strategies Driven by Air-Conditioner Exhausts.](<https://europepmc.org/articles/PMC13364412>)
- Dataset: [Towards climate-responsible tree positioning: detailed effects of trees on heat exposure in complex urban environments](<https://zenodo.org/records/10797800>) · cc-by-4.0

### 4. School start times and student sleep

- Facets: school / adolescent / student, start / timing / schedule, sleep
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 13.5s.
- Paper: [School Start Times in Alabama.](<https://europepmc.org/articles/PMC13043803>)
- Paper: [Sleep Is Integral to School Health and Adolescent Wellbeing: An Evidence-Based Call to Action.](<https://europepmc.org/articles/PMC13659250>)
- Paper: [Sleep Health: The Neglected Third Pillar of Global Health.](<https://europepmc.org/articles/PMC13809407>)

### 5. Solar panel recycling methods

- Facets: solar / photovoltaic, recycl / recover / end-of-life
- 0 close papers, 0 abstract-linked gaps or questions and 1 close datasets. Service run took 35.97s.
- Dataset: [PRISMA Final Articles ( Recycling solar photovoltaic panels as an EOL scenario: Review considering environmental, economic, social, political, and educational dimensions )](<https://figshare.com/articles/dataset/PRISMA_Final_Articles_i_Recycling_solar_photovoltaic_panels_as_an_EOL_scenario_Review_considering_environmental_economic_social_political_and_educational_dimensions_i_/30193903>) · license unreported

### 6. Electric vehicle charging station placement

- Facets: electric vehicle / charging, station / charger, placement / location / siting / allocation
- 19 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 60.22s.
- Paper: [Stochastic economic placement and sizing of electric vehicles charging station with renewable units and battery bank in smart distribution network.](<https://pubmed.ncbi.nlm.nih.gov/40624083/>)
- Paper: [Hybrid genetic algorithm-simulated annealing based electric vehicle charging station placement for optimizing distribution network resilience.](<https://pubmed.ncbi.nlm.nih.gov/38561394/>)
- Paper: [Optimal electric vehicle charging stations and distributed generation placement by partitioning the distribution network using the modified newman fast algorithm.](<https://pubmed.ncbi.nlm.nih.gov/41673029/>)

### 7. Building energy demand forecasting

- Facets: building, energy / load / power, forecast / predict / estimat
- 12 close papers, 0 abstract-linked gaps or questions and 12 close datasets. Service run took 34.42s.
- Paper: [Explainable Machine Learning and Rule-Based Decision Support for Building Energy Prediction and Renewable-Aware Grid Demand Estimation](<https://doi.org/10.22541/authorea.15009479/v1>)
- Paper: [Privacy-Preserving Federated Learning for Building Energy Forecasting: A Differential Privacy Analysis of Aggregation Strategies](<https://doi.org/10.20944/preprints202608.1257.v1>)
- Paper: [SMARTEN v2.0: A Scalable Framework for Multiscale Energy Forecasting in Interconnected Buildings Toward Smarter Grid Management](<https://doi.org/10.21203/rs.3.rs-10922744/v1>)
- Dataset: [An Explainable Machine Learning Framework for Healthcare Building Energy Demand Forecasting](<https://zenodo.org/records/21313884>) · cc-by-4.0
- Dataset: [Data supporting "Predicting the energy demand of buildings during triad peaks in GB"](<https://research-data.cardiff.ac.uk/articles/dataset/Data_supporting_Predicting_the_energy_demand_of_buildings_during_triad_peaks_in_GB_/27052042>) · license unreported
- Dataset: [Dataset for: Multivariate analysis of building envelope and morphological parameters influencing simulated energy demand in residential buildings](<https://zenodo.org/records/18944307>) · cc-by-4.0

### 8. Bike sharing demand prediction

- Facets: bike / bicycle / bikeshar, demand / usage / ridership, predict / forecast / estimat
- 12 close papers, 0 abstract-linked gaps or questions and 5 close datasets. Service run took 27.89s.
- Paper: [Bike-Sharing Demand Prediction at Community Level under COVID-19 Using Deep Learning.](<https://europepmc.org/articles/PMC8838375>)
- Paper: [A bike-sharing demand prediction model based on Spatio-Temporal Graph Convolutional Networks.](<https://europepmc.org/articles/PMC11623223>)
- Paper: [Ebike Sharing vs. Bike Sharing: Demand Prediction Using Deep Neural Networks and Random Forests](<https://www.mdpi.com/2071-1050/15/18/13898>)
- Dataset: [Dataset of bike-sharing Demand Prediction model based on Spatio-Temporal Graph Convolutional Networks](<https://zenodo.org/records/12719791>) · cc-by-4.0
- Dataset: [Replication Data: Measuring the Resilience of Bike-Sharing Systems Under Three Disruption Types](<https://zenodo.org/records/22045659>) · cc-by-4.0
- Dataset: [Shenzhen dockless bike-sharing trips](<https://zenodo.org/records/24440955>) · cc-by-nc-4.0

### 9. Urban flood mapping with satellite imagery

- Facets: flood, urban / city, satellite / remote sensing / sentinel
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 43.03s.

### 10. Mangrove restoration and carbon storage

- Facets: mangrove, restor / rehabilit, carbon
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 42.14s.

### 11. Soil organic carbon mapping

- Facets: soil, organic carbon / carbon stock, map / spatial / estimat
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 32.95s.

### 12. Rainfall variability and maize yield

- Facets: rain / precipitation / drought, maize / corn, yield
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 43.08s.

### 13. Remote sensing of lake surface temperature

- Facets: lake, temperature / thermal, remote sensing / satellite / landsat
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 31.36s.

### 14. Public transit accessibility for wheelchair users

- Facets: transit / bus / transport / rail, wheelchair / disab / mobility, access
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 36.06s.

### 15. Open educational resources and textbook costs

- Facets: open educational / open textbook / oer, cost / afford / save / price
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 25.8s.

### 16. Formative feedback in undergraduate mathematics

- Facets: feedback / formative / assessment, math / calculus, undergraduate / university / college
- 1 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 28.75s.
- Paper: [Calcyon: An AI-Based Chatbot Framework for Calculus Learning to Support Computational Thinking Skill and Self-Regulated Learning](<https://doi.org/10.12688/f1000research.180626.1>)
- Gap candidate: [Author-reported uncertainty in Calcyon: An AI-Based Chatbot Framework for Calculus Learning to Support Computational Thinking Skill and Self-Regulated Learning](<https://doi.org/10.12688/f1000research.180626.1>)

### 17. Second language vocabulary through spaced repetition

- Facets: vocabulary / word / lexical, spaced / spacing / spaced-repetition
- 2 close papers, 0 abstract-linked gaps or questions and 3 close datasets. Service run took 24.73s.
- Paper: [The impact of technology use on cognitive development and lexical attrition in L1 and L2 among younger students with ADHD: Opportunities and challenges.](<https://pubmed.ncbi.nlm.nih.gov/40400573/>)
- Paper: [How Memory Shapes Second-Language Vocabulary Acquisition in Primary School Learners.](<https://europepmc.org/articles/PMC13302240>)
- Dataset: [EFFECTIVE STRATEGIES FOR MEMORIZING NEW VOCABULARY IN ENGLISH LANGUAGE LEARNING](<https://zenodo.org/records/15717358>) · license unreported
- Dataset: [EFFECTIVE STRATEGIES FOR MEMORIZING NEW VOCABULARY IN ENGLISH LANGUAGE LEARNING](<https://zenodo.org/records/15738747>) · license unreported
- Dataset: [The Role of Mobile-Assisted Language Learning in Enhancing EFL Learners' Vocabulary Development: A Critical Review of Opportunities, Challenges, and Pedagogical Implications](<https://zenodo.org/records/25015474>) · cc-by-4.0

### 18. Household food waste measurement

- Facets: household / domestic / consumer, food waste, measur / estimat / quantif / composition
- 8 close papers, 0 abstract-linked gaps or questions and 2 close datasets. Service run took 30.42s.
- Paper: [Predicting curbside food waste generation from responses to Self-Administered Surveys: An Application of Machine learning to improve household estimates.](<https://europepmc.org/articles/PMC13397379>)
- Paper: [Prevalence of household food insecurity and its association with food waste.](<https://pubmed.ncbi.nlm.nih.gov/39223326/>)
- Paper: [Comparing Apples and Oranges? Assessing Household Food Waste Measurement Methods - Self-Reported Survey, Electronic Diary and Bin Audit](<https://www.ssrn.com/abstract=4251346>)
- Dataset: [How much measurement is behind the number? A Measurement Effort Score for household food waste studies](<https://zenodo.org/records/25193083>) · cc-by-4.0
- Dataset: [High resolution global dataset of human-provided food wastes in 2021](<https://zenodo.org/records/10627569>) · mit-license

### 19. Microplastics in freshwater sediment

- Facets: microplastic, freshwater / river / lake / stream, sediment
- 17 close papers, 1 abstract-linked gaps or questions and 2 close datasets. Service run took 17.77s.
- Paper: [Microplastics in freshwater sediment: A review on methods, occurrence, and sources.](<https://doi.org/10.1016/j.scitotenv.2020.141948>)
- Paper: [Mechanical weathering of polystyrene microplastics intensifies biological stress but enhances ecosystem multifunctionality in a freshwater-sediment microcosm.](<https://doi.org/10.1016/j.envpol.2026.128969>)
- Paper: [Protocol for extraction and analysis of microplastics in freshwater, sediment, and fish samples](<https://linkinghub.elsevier.com/retrieve/pii/S2666166725004630>)
- Gap candidate: [Author-reported uncertainty in Microplastic contamination in the Karnaphuli River, Bangladesh: a PRISMA-guided critical appraisal of evidence reliability, source-attribution uncertainty, and receptor pathways.](<https://doi.org/10.1007/s11356-026-38317-3>)
- Dataset: [Methodology for extraction of microplastics associated with sediments from freshwater environments](<https://scielo.figshare.com/articles/dataset/Methodology_for_extraction_of_microplastics_associated_with_sediments_from_freshwater_environments/19923727>) · license unreported
- Dataset: [Including Impacts of Microplastics and Cellulosic Microfibers in Marine Water and Sediments in Life Cycle Assessment](<https://zenodo.org/records/18561652>) · cc-by-4.0

### 20. Seasonal electricity consumption in households

- Facets: season / winter / summer / temperature, electricity / energy / power, household / residential / domestic
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27.91s.

### 21. Sentiment analysis of film reviews

- Facets: sentiment / opinion, film / movie / imdb / cinema, review
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.55s.

### 22. Optical character recognition for historical newspapers

- Facets: ocr / character recognition / text recognition, newspaper / press / gazette, historic / archive / heritage
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 38.59s.

### 23. Air quality near schools and road traffic

- Facets: air quality / pollut / particulate / no2, school, traffic / road / vehicle
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 31.39s.

### 24. Open access publishing in humanities

- Facets: open access / oa publishing, humanities / arts / history / literature
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 41.19s.

### 25. Income inequality and public library access

- Facets: income / poverty / socioeconomic / inequal, librar, access / use / distribution
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 31.3s.

### 26. Endangered language documentation and speech recognition

- Facets: endangered / low resource, language, speech / audio
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 36.09s.

### 27. Municipal composting and methane emissions

- Facets: compost / organic waste, methane / greenhouse gas
- 3 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 24.94s.
- Paper: [Sustainability in Jordan's Municipal Solid Waste Management System: Reduction of Methane Emissions and Benefits to Public Health](<https://doi.org/10.21203/rs.3.rs-9283805/v1>)
- Paper: [Measuring greenhouse gas emissions from composting: A comparative review of methods.](<https://doi.org/10.1016/j.wasman.2025.115250>)
- Paper: [Sustainable solid waste management: The German case and lessons for South America.](<https://europepmc.org/articles/PMC12476474>)
- Gap candidate: [Author-reported future direction in Measuring greenhouse gas emissions from composting: A comparative review of methods.](<https://doi.org/10.1016/j.wasman.2025.115250>)

### 28. Green roofs and stormwater runoff

- Facets: green roof / vegetated roof, stormwater / runoff
- 8 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 56.47s.
- Paper: [Estimation of possible locations for green roofs and bioswales and analysis of the effect of their implementation on stormwater runoff control](<https://www.frontiersin.org/articles/10.3389/fclim.2024.1287386/full>)
- Paper: [Characterization of Urban Green Roofs’ Stormwater Runoff](<https://www.chijournal.org/R235-18>)
- Paper: [Green Envelopes: Contribution of Green Roofs, Green Facades, and Green Streets to Reducing Stormwater Runoff, CO 2 Emissions, and Energy Demand in Cities](<https://ascelibrary.org/doi/10.1061/41009%28333%2913>)

### 29. Accessibility of online exams for blind students

- Facets: exam / assessment, blind / visual impair / screen reader, online / digital
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 34.62s.

### 30. Battery degradation in electric buses

- Facets: batter, degrad / aging / ageing / health, bus / transit
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 59.47s.

### 31. Urban heat islands and cool pavements

- Facets: urban heat / heat island, pavement / asphalt / albedo, cool / temperatur
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 48.09s.

### 32. Rain gardens for removing nutrients from stormwater

- Facets: rain garden / bioretention / biofiltration, stormwater / runoff, nutrient / nitrogen / phosphor
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 60.02s.

### 33. Climate change and alpine snowpack

- Facets: climate / warming, alpine / mountain, snowpack / snow cover / snow water
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 47.02s.

### 34. Seagrass restoration and carbon sequestration

- Facets: seagrass, restor / rehabilit, carbon / sequestrat
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 49.19s.

### 35. Measuring drought stress in grapes with remote sensing

- Facets: grape / vineyard / grapevine, drought / water stress, remote sensing / satellite / imagery
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 32.05s.

### 36. Pollinator habitat in field margins

- Facets: pollinator / bee, field margin / buffer strip / flower strip, habitat / diversity
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 41.47s.

### 37. Flood forecasting in ungauged basins

- Facets: flood, predict / forecast / estimat, ungauged / unmonitored
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 30.62s.

### 38. Sea level rise and coastal wetland migration

- Facets: sea level / sea-level / inundation, wetland / marsh, migrat / transgress / retreat
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 39.06s.

### 39. Mapping wildfire recovery using satellite imagery

- Facets: wildfire / burn, recover / regrowth / regenerat, satellite / remote sensing / landsat / sentinel
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 28.84s.

### 40. Agricultural irrigation efficiency with soil moisture sensors

- Facets: irrigat, soil moistur, sensor / monitor, efficien / schedul / water sav
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 34.78s.

### 41. Second-life electric vehicle batteries for grid storage

- Facets: second life / repurpos / reuse, electric vehicle / ev batter, grid / stationary energy stor
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 25.17s.

### 42. Heat pumps in cold climates

- Facets: heat pump, cold climat / low temperature / winter, perform / efficien / cop
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 31.98s.

### 43. Offshore wind turbine maintenance scheduling

- Facets: offshore wind, maintenan / repair, schedul / optim / plan
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 24.17s.

### 44. Thermal comfort in naturally ventilated classrooms

- Facets: thermal comfort / indoor temperature, naturally ventil / natural ventil, classroom / school
- 2 close papers, 1 abstract-linked gaps or questions and 1 close datasets. Service run took 29.33s.
- Paper: [Indoor environmental quality assessment of naturally-ventilated school classrooms within a dense arid urban setting of Cairo, Egypt.](<https://europepmc.org/articles/PMC12064696>)
- Paper: [Improving classroom air quality and ventilation with IoT-driven acoustic and visual CO 2 feedback system.](<https://doi.org/10.1016/j.scitotenv.2025.179543>)
- Gap candidate: [Potential gap in sample size](<https://europepmc.org/articles/PMC12064696>)
- Dataset: [Thermal comfort and IAQ conditions of naturally ventilated classrooms during the Covid-19 pandemic](<https://scielo.figshare.com/articles/dataset/Thermal_comfort_and_IAQ_conditions_of_naturally_ventilated_classrooms_during_the_Covid-19_pandemic/21076205>) · license unreported

### 45. Embodied carbon in mass timber construction

- Facets: embodied carbon / life cycle / carbon footprint, mass timber / cross laminated timber / clt, construct / build
- 5 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 26.39s.
- Paper: [The potential use of mass timber in mid-to high-rise construction and the associated carbon benefits in the United States.](<https://pubmed.ncbi.nlm.nih.gov/38507362/>)
- Paper: [Sustainable Building Materials and Methods: A Technical Review of Low-Carbon Construction, Building Finishes, Maintenance and Circular Restoration](<https://doi.org/10.21203/rs.3.rs-10718058/v1>)
- Paper: [Economic and environmental life cycle perspectives on two engineered wood products: comparison of LVL and GLT construction materials.](<https://pubmed.ncbi.nlm.nih.gov/36374387/>)
- Gap candidate: [Author-reported future direction in The potential use of mass timber in mid-to high-rise construction and the associated carbon benefits in the United States.](<https://pubmed.ncbi.nlm.nih.gov/38507362/>)

### 46. Structural health monitoring using vibration sensors

- Facets: structural health / damage detection, vibrat / dynamic / modal, sensor / monitor / acceleromet
- 27 close papers, 0 abstract-linked gaps or questions and 8 close datasets. Service run took 29.95s.
- Paper: [Microwire vs. Micro-Ribbon Magnetoelastic Sensors for Vibration-Based Structural Health Monitoring of Rectangular Concrete Beams.](<https://pubmed.ncbi.nlm.nih.gov/40573477/>)
- Paper: [Smartphone Prospects in Bridge Structural Health Monitoring, a Literature Review.](<https://pubmed.ncbi.nlm.nih.gov/38894080/>)
- Paper: [Structural Monitoring of a Large-Span Arch Bridge Using Customized Sensors.](<https://pubmed.ncbi.nlm.nih.gov/37447819/>)
- Dataset: [Zenodo-ML/Bridge-Structural-Health-Monitoring-Train-Induced-Vibration-Multiple-Damage](<https://huggingface.co/datasets/Zenodo-ML/Bridge-Structural-Health-Monitoring-Train-Induced-Vibration-Multiple-Damage>) · cc-by-4.0
- Dataset: [Global Wireless Vibration Sensor Market 2025 To 2034](<https://zenodo.org/records/15003945>) · cc-by-4.0
- Dataset: [OfficeVibe Dataset: Office Activity Classification through Human-Induced Structural Vibrations](<https://zenodo.org/records/14590384>) · cc-by-4.0

### 47. Recycled aggregate concrete strength prediction

- Facets: recycled aggregate / recycled concrete, concrete, strength, predict / estimat / model
- 20 close papers, 0 abstract-linked gaps or questions and 10 close datasets. Service run took 18.59s.
- Paper: [Assessing machine learning prediction of recycled aggregate concrete strength with a tabular foundation model.](<https://europepmc.org/articles/PMC13631657>)
- Paper: [Predicting the strength of waste aggregate concrete blocks using novel hybrid machine learning models and graphical user interface deployment.](<https://europepmc.org/articles/PMC13350711>)
- Paper: [Hybrid Deep Learning with Conformal Prediction for Recycled Aggregate Self-Compacting Concrete Strength Prediction](<https://www.mdpi.com/2075-5309/15/24/4419>)
- Dataset: [Database of compressive and flexural strength of concrete containing recycled coarse aggregate at 20.6 MPa (210 kg/cm²) design strength: ten Peruvian primary studies, 203 records (179 in the principal analysis)](<https://zenodo.org/records/23724978>) · cc-by-4.0
- Dataset: [Dataset for manuscript: Strength–Durability Trade-Offs of Low-Carbon Concrete with Recycled Plastic Coarse Aggregate under Laboratory and Marine Exposure](<https://figshare.com/articles/dataset/Dataset_for_manuscript_Strength_Durability_Trade-Offs_of_Low-Carbon_Concrete_with_Recycled_Plastic_Coarse_Aggregate_under_Laboratory_and_Marine_Exposure/33270918>) · license unreported
- Dataset: [Investigations on recycled aggregate material behavior and its effect on concrete strength](<https://zenodo.org/records/4075536>) · cc-zero

### 48. Hydrogen storage in salt caverns

- Facets: hydrogen, salt cavern / halite / salt dome, stor
- 10 close papers, 0 abstract-linked gaps or questions and 2 close datasets. Service run took 22.2s.
- Paper: [Geological and Geochemical Controls on Hydrogen Storage in Zechstein Salt Caverns](<https://meetingorganizer.copernicus.org/EGU26/EGU26-20386.html>)
- Paper: [Numerical Assessment of Hydrogen and Gas Mixture Storage in Salt Caverns](<https://meetingorganizer.copernicus.org/EGU23/EGU23-4237.html>)
- Paper: [Assessment of Kinetic Geochemical Reactions during Hydrogen Storage in Salt Caverns](<https://pubs.acs.org/doi/suppl/10.1021/acs.energyfuels.5c00642/suppl_file/ef5c00642_si_001.pdf>)
- Dataset: [Input Geological data/models for paper 'Capturing geological uncertainty in salt cavern developments for hydrogen storage: Case study from Southern North Sea'](<https://outputs.ncl.ac.uk/articles/dataset/Input_Geological_data_models_for_paper_Capturing_geological_uncertainty_in_salt_cavern_developments_for_hydrogen_storage_Case_study_from_Southern_North_Sea_/24968754>) · license unreported
- Dataset: [Output geospatial data from paper 'Capturing geological uncertainty in salt cavern developments for hydrogen storage: Case study from Southern North Sea'](<https://outputs.ncl.ac.uk/articles/dataset/Output_geospatial_data_from_paper_Capturing_geological_uncertainty_in_salt_cavern_developments_for_hydrogen_storage_Case_study_from_Southern_North_Sea_/24967767>) · license unreported

### 49. Residential rooftop solar adoption and electricity tariffs

- Facets: rooftop solar / residential photovoltaic / residential pv, adopt / install / deploy, tariff / price / net meter
- 3 close papers, 1 abstract-linked gaps or questions and 2 close datasets. Service run took 21.86s.
- Paper: [The potential of urban distributed solar energy in transition economies: The case of Beirut city.](<https://pubmed.ncbi.nlm.nih.gov/33581459/>)
- Paper: [Global Warming Impacts of Residential Electricity Consumption: Agent-Based Modeling of Rooftop Solar Panel Adoption in Los Angeles County, California](<https://academic.oup.com/ieam/article/16/6/1008/7726239>)
- Paper: [Residential Rooftop Solar Demand in the U.S. and the Impact of Net Energy Metering and Electricity Prices](<https://www.ssrn.com/abstract=4014290>)
- Gap candidate: [Author-reported future direction in Global Warming Impacts of Residential Electricity Consumption: Agent-Based Modeling of Rooftop Solar Panel Adoption in Los Angeles County, California](<https://academic.oup.com/ieam/article/16/6/1008/7726239>)
- Dataset: [Data download guide: Are rooftop-solar adoption elasticities portable across electricity markets?](<https://zenodo.org/records/23582063>) · cc-by-4.0
- Dataset: [Data, model and simulation outputs for: "From potential to adoption: A calibrated spatial agent-based model of sectorally asymmetric rooftop solar PV diffusion"](<https://zenodo.org/records/25533287>) · cc-by-4.0

### 50. Peak electricity demand and household air conditioning

- Facets: peak demand / peak load, air condition / cooling, household / residential
- 4 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.94s.
- Paper: [Air-conditioning as a Dominant Driver of Residential Electricity Demand: a Metered Study of Bahrain’s Domestic Sector](<https://www.ssrn.com/abstract=7314697>)
- Paper: [The impact of heatwave-driven air conditioning adoption on electricity demand: A spatio-temporal case study for Germany](<https://arxiv.org/abs/2507.13534>)
- Paper: [Daily operating states of residential electricity demand in India: Within-household variation, thermal conditions and peak demand](<https://www.researchsquare.com/article/rs-11004597/v1>)

### 51. Reading fluency and text-to-speech support for dyslexic students

- Facets: dyslex, text to speech / read aloud / speech synthes, read / fluency
- 1 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.47s.
- Paper: [Characteristics of scenario text reading fluency in middle school students with poor reading skills*](<http://www.eksss.org/archive/view_article?doi=10.13064/KSSS.2024.16.3.039>)

### 52. Retrieval practice in introductory psychology courses

- Facets: retrieval practice / testing effect / practice test, psycholog, course / student / class
- 1 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.34s.
- Paper: [Supplemental Material for No Interleaved Advantage for Retrieval Practice in Introductory Psychology: A Translational Study](<https://supp.apa.org/psycarticles/supplemental/stl0000469/stl0000469_supp.html>)

### 53. Peer instruction in introductory physics

- Facets: peer instruction / peer discussion, physics, introduct / student / course
- 0 close papers, 0 abstract-linked gaps or questions and 1 close datasets. Service run took 22.08s.
- Dataset: [TEAM-BASED LEARNING FOR DEVELOPING COMMUNICATIVE COMPETENCE IN AN UNDERGRADUATE ELECTROMAGNETISM COURSE: A METHODOLOGICAL FRAMEWORK](<https://zenodo.org/records/24051284>) · cc-by-4.0

### 54. Coding workshops for older adult learners

- Facets: coding / programming / computational thinking, older adult / senior / elder, workshop / teach / learn
- 1 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.38s.
- Paper: [Reach more reluctant adult learners with low‐cost technology workshops](<https://onlinelibrary.wiley.com/doi/10.1002/nsr.30454>)

### 55. Bilingual education and math achievement

- Facets: bilingual / dual language / dual immersion, math / numeracy, achieve / perform / outcome
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.53s.

### 56. Rubric-based grading in university writing courses

- Facets: rubric / criteria based, writ, university / college / undergraduate, grad / assess
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 29.05s.

### 57. Adaptive reading exercises for primary school students

- Facets: adaptive / personalized / differentiated, read / literacy, primary school / elementary / child
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 18.08s.

### 58. Feedback timing in online courses

- Facets: feedback, timing / delay / immediate, online / digital / e learning, cours / learn
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 25.42s.

### 59. Multilingual subtitle use in second language listening

- Facets: subtitle / caption, second language / foreign language / l2, listen / comprehension
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.86s.

### 60. Library makerspaces and undergraduate learning

- Facets: makerspace / maker space / fabrication lab, librar, undergraduate / universit / college, learn / skill
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 28.11s.

### 61. Public transit fare abolition and ridership

- Facets: transit / bus / transport, fare free / free fare / zero fare / fare abolition, ridership / passenger / travel
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27.73s.

### 62. Food accessibility in rural communities

- Facets: food access / food desert / food environment, rural, communit / household / resident
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.09s.
- Paper: [Food availability and food access in rural agricultural communities: use of mixed methods.](<https://pubmed.ncbi.nlm.nih.gov/29769045/>)
- Paper: [Local Food System Approaches to Address Food and Nutrition Security among Low-Income Populations: A Systematic Review.](<https://pubmed.ncbi.nlm.nih.gov/38616069/>)
- Paper: [Restoring One Health: The Impact of Food Safety Legislation on Bison as an Indigenous Food Source in Western Canada](<https://doi.org/10.21203/rs.3.rs-11279688/v1>)

### 63. Digital public services and older adults

- Facets: digital / online / e government, public servic / government servic, older adult / senior / elder
- 24 close papers, 4 abstract-linked gaps or questions and 1 close datasets. Service run took 26.2s.
- Paper: [Older adults’ self-perception, technology anxiety, and intention to use digital public services](<https://www.semanticscholar.org/paper/9789a2e36498d570a982e529d4d4b4d92c557d0b>)
- Paper: [Awareness, want, and adoption of digital health services among older adults in China: a cross-sectional study.](<https://pubmed.ncbi.nlm.nih.gov/42110273/>)
- Paper: [Invisible Digital Care Work: Formal and Informal Proxy Use of Patient-Facing Digital Health Services for Older Adults-An Integrative Review.](<https://doi.org/10.1111/phn.70219>)
- Gap candidate: [Author-reported future direction in Older adults' preferences in the utilization of digital health and social services: a qualitative analysis of responses to open-ended questions.](<https://pubmed.ncbi.nlm.nih.gov/39367429/>)
- Gap candidate: [Author-reported limitation in Effectiveness of Digital Health Literacy Interventions in Older Adults: Single-Arm Meta-Analysis.](<https://pubmed.ncbi.nlm.nih.gov/37379077/>)
- Gap candidate: [Author-reported uncertainty in Perceived changes in digital service use and life satisfaction among older adults during the COVID-19 pandemic.](<https://europepmc.org/articles/PMC13912372>)
- Dataset: [Digital exclusion of older adults and primary care facility density in Chilean communes: data and code](<https://zenodo.org/records/25722574>) · cc-by-sa-4.0

### 64. Housing affordability and commuting distance

- Facets: housing / rent, afford / price / cost, commut / travel distance
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.97s.

### 65. Public parks and neighborhood income inequality

- Facets: park / green spac, income / socioeconom / depriv, neighborhood / urban / city, inequal / dispar / access
- 1 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27.34s.
- Paper: [Neighborhood factors and the geography of type 2 diabetes in Malaysia: an ecological based geospatial modelling study.](<https://pubmed.ncbi.nlm.nih.gov/42351080/>)

### 66. Rural broadband and small business formation

- Facets: broadband / internet access, rural, small business / entrepreneur / firm / startup / start up
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.08s.
- Paper: [Federal Broadband Investment and Rural Business Formation: Evidence from Rejected Applicants](<https://www.ssrn.com/abstract=6916092>)
- Paper: [FORMATION AND REALIZATION OF SMALL BUSINESS DEVELOPMENT IN RURAL AREAS](<http://business-navigator.ks.ua/journals/2020/57_2020/15.pdf>)

### 67. Remote work and downtown retail foot traffic

- Facets: remote work / telework / work from home, downtown / city center / central business, retail / foot traffic / pedestrian
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 17.12s.

### 68. Public bike lanes and commuter cycling

- Facets: bike lane / cycling infrastructure / cycle lane, commut / journey to work, bicycl / bike / cycling
- 5 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 25.36s.
- Paper: [Exposure to airborne particulate matter during commuting using portable sensors: Effects of transport modes in a French metropolis study case.](<https://doi.org/10.1016/j.jenvman.2024.121400>)
- Paper: [Effectiveness and equity impacts of town-wide cycling initiatives in England: a longitudinal, controlled natural experimental study.](<https://pubmed.ncbi.nlm.nih.gov/24075196/>)
- Paper: [Improving cycling safety for children and youth.](<https://pubmed.ncbi.nlm.nih.gov/39281363/>)

### 69. Community-led participatory budgeting outcomes

- Facets: participatory budget, communit / citizen, outcome / impact / spend / allocat
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 25.81s.
- Paper: [Health economics and financing for health systems transformation: lessons from five African epistemological frameworks.](<https://europepmc.org/articles/PMC13477186>)
- Paper: [Participatory action research in rural and vulnerable settings for community health: a systematic literature review.](<https://europepmc.org/articles/PMC13700319>)
- Paper: [“We make a direct impact on people's lives”: Youth empowerment in the context of a youth‐led participatory budgeting project](<https://onlinelibrary.wiley.com/doi/10.1002/jcop.22131>)

### 70. Digital accessibility of municipal websites

- Facets: accessib / wcag, municipal / local government / city government, website / web portal
- 0 close papers, 0 abstract-linked gaps or questions and 2 close datasets. Service run took 21.41s.
- Dataset: [Digital Waste and Communicative Noise in Age‐Friendly Municipal Communication](<https://zenodo.org/records/19467514>) · cc-by-4.0
- Dataset: [Territorial analysis of web accessibility in Portuguese local public administration](<https://zenodo.org/records/24292798>) · cc-by-4.0

### 71. Retrieval augmented generation citation accuracy

- Facets: retrieval augmented / rag, citation / source attribution, accuracy / correctness / faithful / ground
- 20 close papers, 3 abstract-linked gaps or questions and 3 close datasets. Service run took 16.62s.
- Paper: [CiteFix: Enhancing RAG Accuracy Through Post-Processing Citation Correction](<https://arxiv.org/abs/2504.15629>)
- Paper: [CG-RAG: Research Question Answering by Citation Graph Retrieval-Augmented LLMs](<https://arxiv.org/abs/2501.15067>)
- Paper: [RAG-MedDx: A Preliminary Offline Prototype of a Citation-Traced Retrieval-Augmented Framework for Intelligent Medical Diagnosis Support](<https://doi.org/10.21203/rs.3.rs-11514301/v1>)
- Gap candidate: [Author-reported uncertainty in A Self-Controlled Benchmark of Retrieval-Augmented Generation for Large Language Models on Clinical Guideline Questions.](<https://europepmc.org/articles/PMC13465324>)
- Gap candidate: [Author-reported limitation in Applications, Technical Characteristics, and Evaluation Approaches of Retrieval-Augmented Generation in Nursing: Scoping Review.](<https://europepmc.org/articles/PMC13738005>)
- Gap candidate: [Author-reported uncertainty in TrustRAG: An Information Assistant with Retrieval Augmented Generation](<https://arxiv.org/abs/2502.13719>)
- Dataset: [Retrieval-Augmented Generation and Bibliography-Guided Prompting Add Citations but Not Accuracy in Clinical Knowledge Assessment Dataset](<https://zenodo.org/records/22821346>) · cc-by-4.0
- Dataset: [PersonaShield Quest — English–Thai scenario generation, ontology, retrieval and reproducibility materials](<https://zenodo.org/records/25316655>) · license unreported
- Dataset: [Searching with AI: data from a comparison of AI-assisted search tools and Boolean database searching](<https://zenodo.org/records/23981635>) · cc-by-4.0

### 72. Low-resource speech recognition for accented English

- Facets: speech recognition / asr, accent, english, low resource / limited data / few shot
- 10 close papers, 2 abstract-linked gaps or questions and 0 close datasets. Service run took 12.05s.
- Paper: [Multi-pass Training and Cross-information Fusion for Low-resource End-to-end Accented Speech Recognition](<https://arxiv.org/abs/2306.11309>)
- Paper: [Advancing African-Accented Speech Recognition: Epistemic Uncertainty-Driven Data Selection for Generalizable ASR Models](<https://arxiv.org/abs/2306.02105>)
- Paper: [Low-resource Accent Classification in Geographically-proximate Settings: A Forensic and Sociophonetics Perspective](<https://arxiv.org/abs/2206.12759>)
- Gap candidate: [Author-reported uncertainty in Low-resource Accent Classification in Geographically-proximate Settings: A Forensic and Sociophonetics Perspective](<https://arxiv.org/abs/2206.12759>)
- Gap candidate: [Author-reported uncertainty in An Empirical Recipe for Universal Phone Recognition](<https://arxiv.org/abs/2603.29042>)

### 73. Comparing BM25 and dense retrieval for scientific search

- Facets: bm25 / sparse retriev, dense retriev / embedding, scientific / scholarly / academic, retriev / search
- 4 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 25.25s.
- Paper: [Novelty-Aware Agentic Retrieval: Comparing Research Contributions Through Structured Multi-Step Reasoning](<https://arxiv.org/abs/2606.22151>)
- Paper: [Deep Retrieval at CheckThat! 2025: Identifying Scientific Papers from Implicit Social Media Mentions via Hybrid Retrieval and Re-Ranking](<https://arxiv.org/abs/2505.23250>)
- Paper: [A corrective agentic hybrid RAG and an operations-grounded evaluation for a scientific facility](<https://arxiv.org/abs/2607.24663>)

### 74. Question answering over scientific tables

- Facets: question answer / qa, table / tabular, scientific / scholarly / research paper
- 1 close papers, 0 abstract-linked gaps or questions and 2 close datasets. Service run took 25.42s.
- Paper: [DocuStore: Domain Constrained Retrieval Augmented Generation for Drug Discovery Documents](<https://doi.org/10.21203/rs.3.rs-11294579/v1>)
- Dataset: [CPIQA: Climate Paper Image Question Answering Dataset for Retrieval-Augmented Generation with Context-based Query Expansion](<https://zenodo.org/records/17143939>) · cc-by-4.0
- Dataset: [FAR-MKQA: code, analysis plans, predictions and evaluator outputs](<https://zenodo.org/records/25388500>) · cc-by-4.0

### 75. Document layout analysis for digitized manuscripts

- Facets: layout analy / document segmentation / page segmentation, manuscript / historical document, digitiz / scan / imag
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.81s.

### 76. Image captioning for museum collections

- Facets: image caption / image description, museum / heritage / art collection
- 2 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 16.09s.
- Paper: [Images, Words, and Imagination: Accessible Descriptions to Support Blind and Low Vision Art Exploration and Engagement.](<https://europepmc.org/articles/PMC10817527>)
- Paper: [CANVAS: Captioning Art with Narrative Visual-Audio AI Systems](<https://arxiv.org/abs/2606.09846>)

### 77. Multilingual entity linking for historical archives

- Facets: entity link / entity disambiguation, multilingual / cross lingual, historical / archive / heritage
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.67s.

### 78. Interactive visualizations for exploring biodiversity data

- Facets: visualization / visualisation / dashboard, biodiversity / species occurrence, interact / explor
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 28.3s.
- Paper: [Color Quest: An interactive tool for exploring color palettes and enhancing accessibility in data visualization.](<https://pubmed.ncbi.nlm.nih.gov/38502671/>)
- Paper: [stana: an R package for metagenotyping analysis and interactive application based on clinical data.](<https://pubmed.ncbi.nlm.nih.gov/39781512/>)
- Paper: [BinaRena: a dedicated interactive platform for human-guided exploration and binning of metagenomes.](<https://pubmed.ncbi.nlm.nih.gov/37596696/>)

### 79. Recommender systems for academic papers

- Facets: recommend / suggestion, academic paper / scholarly / scientific paper / publication
- 10 close papers, 0 abstract-linked gaps or questions and 5 close datasets. Service run took 28.45s.
- Paper: [Hybrid Quality-Based Recommender Systems: A Systematic Literature Review.](<https://pubmed.ncbi.nlm.nih.gov/39852325/>)
- Paper: [Recommender Systems in Health Professions Education: Protocol for a Scoping Review.](<https://pubmed.ncbi.nlm.nih.gov/40839865/>)
- Paper: [We don't need more apps, we need connection: recommender systems as under-explored chance to promote students' mental health at universities.](<https://europepmc.org/articles/PMC12813139>)
- Dataset: [Multi-Stakeholder Challenges and Opportunities of News Recommender Systems in Newsrooms: A Comparative Systematic Literature Review](<https://zenodo.org/records/14720116>) · cc-by-4.0
- Dataset: [Multidimensional Algorithmic Trust in Financial Recommender Systems](<https://zenodo.org/records/20571051>) · license unreported
- Dataset: [Pubmed Journal Recommendation System dataset](<https://zenodo.org/records/8386011>) · cc-by-4.0

### 80. Version identification in scholarly metadata

- Facets: version / preprint, scholarly / bibliographic / publication, metadata / identif / dedup / link
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 12.98s.

### 81. Telehealth access for rural older adults

- Facets: telehealth / telemedicine / virtual care, rural, older adult / elder / senior, access / use / utiliz
- 17 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 22.23s.
- Paper: [Effectiveness of Ambulatory Telemedicine Care in Older Adults: A Systematic Review.](<https://pubmed.ncbi.nlm.nih.gov/31066916/>)
- Paper: [Increasing primary and specialty healthcare access for rural older adults: Facilitators, barriers, and opportunities of telehealth in rural community centers](<https://alz-journals.onlinelibrary.wiley.com/doi/10.1002/alz.095045>)
- Paper: [Enabling Rural Telehealth: Focus Group Study with Older Adults in Underserved Rural Communities (Preprint)](<http://preprints.jmir.org/preprint/35864>)
- Gap candidate: [Author-reported future direction in Telemedicine interventions for older adults: A systematic review.](<https://pubmed.ncbi.nlm.nih.gov/34825609/>)

### 82. Patient portal use and health literacy

- Facets: patient portal / electronic patient record, health literacy / digital literacy, use / engag / adopt / access
- 8 close papers, 4 abstract-linked gaps or questions and 3 close datasets. Service run took 20.74s.
- Paper: [Measuring Health Literacy Levels of a Patient Portal Using the CDC’s Clear Communication Index](<https://journals.sagepub.com/doi/10.1177/1524839916643703>)
- Paper: [Saudi Diabetic Patients' Attitudes Towards Patient Portal Use and Their Perceived E-Health Literacy](<https://www.medra.org/servlet/aliasResolver?alias=iospressISBN&isbn=978-1-61499-829-7&spage=1211&doi=10.3233/978-1-61499-830-3-1211>)
- Paper: [Associations of Health Literacy and eHealth Literacy With Patient Portal Access and Use: Systematic Review](<https://humanfactors.jmir.org/2026/1/e104485>)
- Gap candidate: [Author-reported future direction in Associations of Health Literacy and eHealth Literacy With Patient Portal Access and Use: Systematic Review](<https://humanfactors.jmir.org/2026/1/e104485>)
- Gap candidate: [Author-reported uncertainty in Associations of Health Literacy and eHealth Literacy With Patient Portal Access and Use: Systematic Review](<https://humanfactors.jmir.org/2026/1/e104485>)
- Gap candidate: [Author-reported future direction in Associations of Health Literacy and eHealth Literacy With Patient Portal Access and Use: Systematic Review (Preprint)](<http://preprints.jmir.org/preprint/104485>)
- Dataset: [Data Sheet 1_Digital health literacy and use of patient portals among Spanish-preferred patients in the United States: a cross-sectional assessment.pdf](<https://frontiersin.figshare.com/articles/dataset/Data_Sheet_1_Digital_health_literacy_and_use_of_patient_portals_among_Spanish-preferred_patients_in_the_United_States_a_cross-sectional_assessment_pdf/27998864>) · license unreported
- Dataset: [Data Sheet 2_Digital health literacy and use of patient portals among Spanish-preferred patients in the United States: a cross-sectional assessment.pdf](<https://frontiersin.figshare.com/articles/dataset/Data_Sheet_2_Digital_health_literacy_and_use_of_patient_portals_among_Spanish-preferred_patients_in_the_United_States_a_cross-sectional_assessment_pdf/27998858>) · license unreported
- Dataset: [Table 1_Digital health literacy and use of patient portals among Spanish-preferred patients in the United States: a cross-sectional assessment.docx](<https://frontiersin.figshare.com/articles/dataset/Table_1_Digital_health_literacy_and_use_of_patient_portals_among_Spanish-preferred_patients_in_the_United_States_a_cross-sectional_assessment_docx/27998867>) · license unreported

### 83. Wearable sensors for measuring walking speed in older adults

- Facets: wearable / accelerometer / inertial sensor, walk / gait, speed / velocity, older adult / elder
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.86s.

### 84. Noise exposure and sleep in urban apartment buildings

- Facets: noise / sound, sleep, urban / apartment / residential
- 2 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.83s.
- Paper: [Urban environment, health, and equity: A population-based study of symptoms and annoyances related to air pollution, traffic noise, and greenness.](<https://europepmc.org/articles/PMC13521496>)
- Paper: [Effects of noise on health-related quality of life: The roles of outdoor noise, indoor noise, and noise sensitivity.](<https://europepmc.org/articles/PMC12960197>)

### 85. Emergency department crowding and waiting times

- Facets: emergency department / emergency room, crowd / overcrowd, wait / delay / length of stay
- 9 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 20.95s.
- Paper: [Wearable Biosensors Increase Vital Sign Acquisition in Emergency Department Waiting Room Patients During Crowding](<https://escholarship.org/uc/item/5dd3h606>)
- Paper: [The Impact of a Clinical Nurse Specialist in Emergency Medicine on Patient Satisfaction and Waiting Times in the Emergency Department](<https://journalofmedical.org/articles/179>)
- Paper: [ASSOCIATIONS BETWEEN EMERGENCY DEPARTMENT CROWDING, PATIENT WAITING TIMES, AND NURSING TRIAGE WORKLOAD: EVIDENCE FROM A NATIONAL HOSPITAL-BASED SURVEY IN THE UNITED STATES](<https://actainnovations.com/index.php/pub/article/view/3437>)
- Gap candidate: [Author-reported future direction in Wearable Biosensors Increase Vital Sign Acquisition in Emergency Department Waiting Room Patients During Crowding](<https://escholarship.org/uc/item/5dd3h606>)

### 86. Outdoor green space and physical activity among adolescents

- Facets: green space / park / greenspace, physical activity / exercise, adolescen / teen / youth
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.42s.

### 87. Dietary survey nonresponse and measurement bias

- Facets: dietary / food intake / nutrition, survey / questionnaire, nonresponse / non response / bias
- 4 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.97s.
- Paper: [Do Sequential Mixed-Mode Surveys Decrease Nonresponse Bias, Measurement Error Bias, and Total Bias? An Experimental Study](<https://academic.oup.com/jssam/article/7/4/545/5288348>)
- Paper: [Effects of Nonresponse, Measurement, and Coverage Bias in Survey Estimates of Voting](<https://onlinelibrary.wiley.com/doi/10.1111/ssqu.12935>)
- Paper: [Following Up with Nonrespondents via Mode Switch and Shortened Questionnaire in an Economic Survey: Evaluating Nonresponse Bias, Measurement Error Bias, and Total Bias](<http://academic.oup.com/jssam/article/5/4/454/3746976>)

### 88. Accessibility of vaccination clinics by public transit

- Facets: vaccin / immuniz, clinic / site / cent, access / travel, transit / public transport
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.98s.

### 89. Primary care appointment reminders and attendance

- Facets: primary care / general practice, remind / sms / text messag, attend / no show / missed appoint
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.41s.
- Paper: [Improving attendance in mental health using text message appointment reminders](<https://researchdiscovery.drexel.edu/esploro/outputs/doctoral/991014632190004721>)
- Paper: [The Effect of Automated Telephone Appointment Reminders on HIV Primary Care No-Shows by Veterans](<https://www.ovid.com/00001782-201209000-00005>)
- Paper: [Texting appointment reminders to repeated non-attenders in primary care: randomised controlled study](<https://qualitysafety.bmj.com/lookup/doi/10.1136/qshc.2006.020768>)

### 90. Open datasets for rehabilitation exercise assessment

- Facets: rehabilitat / physiotherap / physical ther, exercise / movem, assess / evaluat / dataset / benchmark
- 1 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.92s.
- Paper: [X-AQA: Unifying Action Quality Assessment with Multimodal Large Language Models and Multi-Domain Learning](<https://arxiv.org/abs/2611.28548>)

### 91. Spanish-language migration narratives in digital archives

- Facets: spanish / hispan / español, migrat / immigr / migración, narrat / story / oral histor, digital / archiv
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.22s.

### 92. Women authors in eighteenth-century printed catalogs

- Facets: women / female, author / writer, eighteenth / 18th, catalog / bibliograph / print
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 17.2s.

### 93. Digitizing oral histories in community archives

- Facets: oral histor / oral tradition, communit, archiv / digitiz / digitis
- 5 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.61s.
- Paper: [Little Big Stories: Case Studies in Diversifying the Archival Record through Community Oral Histories](<https://digitalcommons.usu.edu/westernarchives/vol12/iss1/4>)
- Paper: [Sparking Rural Community Dialogues with Digital Oral Histories](<https://journals.sagepub.com/doi/10.1177/155019061601200405>)
- Paper: [Hidden Voices: Preserving and Digitizing Oral Histories on Industry, Community, and the Catholic Church](<https://scholarlypublishingcollective.org/pa-history/article/90/3/503/381398/Hidden-Voices-Preserving-and-Digitizing-Oral>)

### 94. Museum visitor wayfinding and multilingual signage

- Facets: museum, wayfind / navigation / signag, multilingual / translation / bilingual
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.8s.

### 95. Digital restitution of cultural heritage collections

- Facets: digital / virtual, restitution / repatriation, cultural heritage / museum / collection
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 25.25s.
- Paper: [Graphic Restitution and Recovery of the Chronos Pavement of the Marquis of Benicarlo’s House](<https://doi.org/10.20944/preprints202406.1944.v1>)
- Paper: [Online cultural heritage as a social machine: a socio-technical approach to digital infrastructure and ecosystems.](<https://europepmc.org/articles/PMC12202677>)
- Paper: [Restitution and cultural heritage policy within museums](<https://researchdiscovery.drexel.edu/esploro/outputs/graduate/991014632567304721>)

### 96. Accent variation in spontaneous spoken French

- Facets: accent / pronunciat / phonetic, spontaneous / conversation / spoken, french / français
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 16.38s.

### 97. Comment les arbres urbains réduisent-ils la chaleur ?

- Facets: arbre / urban tree / canop / street tree / urban forest, chaleur / heat / temperatur / températur, urbain / urban / cit / ville
- 4 close papers, 2 abstract-linked gaps or questions and 0 close datasets. Service run took 16.47s.
- Paper: [Leaf Functional Trait Responses of Urban Street Trees to Point-Source Heat Stress: A Shift Toward Resource-Conservative Strategies Driven by Air-Conditioner Exhausts.](<https://europepmc.org/articles/PMC13364412>)
- Paper: [Street trees provide an opportunity to mitigate urban heat and reduce risk of high heat exposure](<https://www.nature.com/articles/s41598-024-51921-y>)
- Paper: [Heat tolerance of urban trees − A review](<https://linkinghub.elsevier.com/retrieve/pii/S1618866723001929>)
- Gap candidate: [Author-reported future direction in Leaf Functional Trait Responses of Urban Street Trees to Point-Source Heat Stress: A Shift Toward Resource-Conservative Strategies Driven by Air-Conditioner Exhausts.](<https://europepmc.org/articles/PMC13364412>)
- Gap candidate: [Author-reported future direction in Street trees provide an opportunity to mitigate urban heat and reduce risk of high heat exposure](<https://www.nature.com/articles/s41598-024-51921-y>)

### 98. Efectos de la sequía sobre el rendimiento del maíz

- Facets: sequía / sequia / drought / water stress, rendimiento / yield, maíz / maiz / maize / corn
- 1 close papers, 0 abstract-linked gaps or questions and 1 close datasets. Service run took 20.75s.
- Paper: [Interactive effects of deficit irrigation and weed management on weed growth, maize productivity and grain quality.](<https://europepmc.org/articles/PMC13794826>)
- Dataset: [Temporada de lluvias y rendimiento del maíz de temporal en el occidente de México, 1981-2025](<https://zenodo.org/records/24793026>) · cc-by-4.0

### 99. Self-supervised learning

- Facets: self supervised / self-supervised, learn / representation / pretrain
- 35 close papers, 3 abstract-linked gaps or questions and 3 close datasets. Service run took 16.69s.
- Paper: [Jigsaw-based hierarchical modeling self-supervised learning method for explainable ultrasound images recognition.](<https://doi.org/10.1016/j.media.2026.104435>)
- Paper: [MC-Former: Motion Correction in Brain MRI Using Vision Transformers and Self-Supervised Learning.](<https://doi.org/10.3390/jimaging12120625>)
- Paper: [Self-Supervised Learning for Accelerated MRI: A Critical Review of Paradigms, Trustworthiness, and Translational Challenges.](<https://doi.org/10.1002/jmri.70618>)
- Gap candidate: [Author-reported uncertainty in Computational model for Rumination as Self-Supervised Learning in a World Model](<https://doi.org/10.64898/2026.11.22.768285>)
- Gap candidate: [Potential gap in geographic coverage](<https://doi.org/10.1111/risa.70458>)
- Gap candidate: [Author-reported uncertainty in Systematic comparison of color representations between humans and deep neural networks: Towards predicting human color perception in a vast color space.](<https://europepmc.org/articles/PMC13832970>)
- Dataset: [introvoyz041/Additive-Manufacturing-Self-Supervised-Learning-Coaxial-DED-Process-Zone-Imaging](<https://huggingface.co/datasets/introvoyz041/Additive-Manufacturing-Self-Supervised-Learning-Coaxial-DED-Process-Zone-Imaging>) · mit
- Dataset: [Supplementary file 1_Deep learning framework for leaf disease detection in precision agriculture utilizing self supervised deep learning approach.zip](<https://frontiersin.figshare.com/articles/dataset/Supplementary_file_1_Deep_learning_framework_for_leaf_disease_detection_in_precision_agriculture_utilizing_self_supervised_deep_learning_approach_zip/35312251>) · license unreported
- Dataset: [dd12345789/Self-Supervised_RL](<https://huggingface.co/datasets/dd12345789/Self-Supervised_RL>) · cc-by-nc-4.0

### 100. What can studies tell us about nighttime bus accessibility for wheelchair users?

- Facets: night / evening / overnight, bus / public transit, wheelchair / mobility / disab, access
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 12.48s.

## Comparison on topics with provider responses in both captures

The same scoring rules and current evidence analysis were applied to both captures. This subset excludes topics without a response in either run. The provider mix may still differ.

| Feature | Paired topics | Earlier capture | Current capture |
|---|---:|---:|---:|
| Papers | 40 | 7.8 | 5.9 |
| Research gaps | 40 | 1.9 | 1.4 |
| Comparison | 40 | 4.3 | 3.1 |
| Datasets | 40 | 1.4 | 2.0 |
