# Awork.Re research quality — 100 regression topics

## Results at a glance

- Overall research output: **2.0/10** across 100 topics.
- Papers: **3.7/10**. 46/100 topics had an app-screened close paper. 92/122 sampled titles and abstracts covered every predeclared facet.
- Gap discovery: **0.3/10**. 10/100 topics surfaced an excerpt-linked candidate or study question from the deterministic abstract pipeline.
- Comparison: **1.8/10**. 25/100 topics had two selected papers with at least one linked comparison field each.
- Dataset discovery: **0.9/10**. 16/100 topics had an app-screened close dataset. 23/29 sampled dataset records covered every predeclared facet.
- No provider returned a completed or partial response in 37 literature cases and 53 dataset cases.
- 0 cases exceeded 60s by audit wall clock. They remain in the ratings. Across the 100 cases lasting at most 60s, average overall score was 2.0/10 and median elapsed time was 23.3s. These are audit timings. They do not establish production tail latency.

## Evidence and metadata checks

| Check | Count |
|---|---:|
| Sampled papers with an abstract | 118/122 |
| Sampled papers with author, year, venue and DOI | 88/122 |
| Sampled papers with a well-formed source URL | 122/122 |
| Repeated normalized titles among close papers | 8/407 |
| Sampled gaps or questions with more than one supporting record | 0/13 |
| Sampled gap citations with an excerpt and well-formed source URL | 13/13 |
| Sampled datasets with description, year and license metadata | 22/29 |
| Sampled dataset records with a well-formed source URL | 29/29 |
| Sampled dataset records with explicit open-access metadata | 17/29 |
| Sampled dataset records with a file link | 0/29 |

## Method and limitations

One live run of 100 predeclared topic strings through the application’s retrieval services. Four topics were in flight, with retries disabled, six-second provider timeouts, a 16-second literature deadline, and up to ten records per primary provider call. Dataset scoring uses the first catalog page. Browser observations are reported separately.

All scores are out of 10. A missing result occupies an empty sample slot and earns zero for that slot. Results are scored by an independent, predeclared vocabulary checklist, not by the app’s relevance score. Prefix matching and known synonyms reduce exact-word bias but can miss paraphrases, translations and contextual drift. A source URL gets credit for valid format. The scan does not verify every linked page, study quality, statistical conclusion, or whether a gap is novel.

- Papers use the first three distinct close results. Each record gets up to 7 points for facet coverage and up to 1.5 each for a source URL and an abstract, with credit scaled by facet coverage.
- Datasets use the first three distinct close results. Each record gets up to 7 points for facet coverage, 2 for a URL, and 1 for declared license metadata, with credit scaled by facet coverage.
- Gaps use the first three candidates or questions that have a linked excerpt in the app’s abstract analysis. Each gets up to 4 points for topic coverage in the title and supporting excerpt, 2 for links, 2 for multiple sources, and 2 for explicit author support, a linked conflict, or a clearly labelled study question. Licensed full text and live Ollama synthesis are sampled separately in the browser.
- Comparison inspects two distinct close papers, using the app’s evidence-based selection. Each gets up to 8 points for linked Methodology, Findings and Limitations fields and 2 for a paper URL, with credit scaled by facet coverage.
- Overall result weights are 40% papers, 25% gaps, 15% comparison and 20% datasets. Scores are useful as coverage indicators for this case set. They do not establish unbiased retrieval or market readiness.

## Topic-by-topic ratings

| # | Topic | Papers | Gaps | Compare | Datasets | Overall | Leading paper / dataset |
|---:|---|---:|---:|---:|---:|---:|---|
| 1 | Small Language Models (SLMs): Evaluating the performance and efficiency of lightweight AI models on resource-constrained devices. | 10.0 | 0.0 | 4.7 | 0.0 | **4.7** | [Navigating the Seas of AI: Effectiveness of Small Language Models on Edge Devices for Maritime Applications.](<https://europepmc.org/articles/PMC12986793>) |
| 2 | Crop yield prediction | 10.0 | 0.0 | 7.3 | 7.8 | **6.7** | [Agent-based post-hoc correction of agricultural yield forecasts.](<https://europepmc.org/articles/PMC13627362>) / [Contrasting effects of landscape composition on crop yield mediated by specialist herbivores](<https://zenodo.org/records/4995454>) |
| 3 | Urban trees and heat exposure | 3.3 | 2.7 | 2.3 | 3.3 | **3.0** | [Leaf Functional Trait Responses of Urban Street Trees to Point-Source Heat Stress: A Shift Toward Resource-Conservative Strategies Driven by Air-Conditioner Exhausts.](<https://europepmc.org/articles/PMC13364412>) / [Towards climate-responsible tree positioning: detailed effects of trees on heat exposure in complex urban environments](<https://zenodo.org/records/10797800>) |
| 4 | School start times and student sleep | 10.0 | 0.0 | 2.0 | 0.0 | **4.3** | [School Start Times in Alabama.](<https://europepmc.org/articles/PMC13043803>) |
| 5 | Solar panel recycling methods | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 6 | Electric vehicle charging station placement | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 7 | Building energy demand forecasting | 10.0 | 0.0 | 4.7 | 5.2 | **5.7** | [Explainable Machine Learning and Rule-Based Decision Support for Building Energy Prediction and Renewable-Aware Grid Demand Estimation](<https://doi.org/10.22541/authorea.15009479/v1>) / [Zenodo-ML/Hourly-Building-Energy-Demand-Profiles-Germany](<https://huggingface.co/datasets/Zenodo-ML/Hourly-Building-Energy-Demand-Profiles-Germany>) |
| 8 | Bike sharing demand prediction | 10.0 | 0.0 | 7.3 | 2.2 | **5.5** | [A Short-Term Hybrid TCN-GRU Prediction Model of Bike-Sharing Demand Based on Travel Characteristics Mining.](<https://pubmed.ncbi.nlm.nih.gov/36141079/>) / [t22000t/bike-sharing-tabular](<https://huggingface.co/datasets/t22000t/bike-sharing-tabular>) |
| 9 | Urban flood mapping with satellite imagery | 10.0 | 0.0 | 4.7 | 0.0 | **4.7** | [Mapping Urban Flash Flood Damage Using High-Resolution Satellite Imagery](<https://doi.org/10.21203/rs.3.rs-11039001/v1>) |
| 10 | Mangrove restoration and carbon storage | 10.0 | 0.0 | 6.0 | 10.0 | **6.9** | [Carbon Storage Assessment under Mangrove Restoration of Dongzhai Harbor in Hainan Island, China](<https://spj.science.org/doi/10.34133/ehs.0257>) / [Mangrove diversity enhances plant biomass production and carbon storage in Hainan Island, China](<https://zenodo.org/records/4433156>) |
| 11 | Soil organic carbon mapping | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 12 | Rainfall variability and maize yield | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 13 | Remote sensing of lake surface temperature | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 14 | Public transit accessibility for wheelchair users | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 15 | Open educational resources and textbook costs | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 16 | Formative feedback in undergraduate mathematics | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 17 | Second language vocabulary through spaced repetition | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 18 | Household food waste measurement | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 19 | Microplastics in freshwater sediment | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 20 | Seasonal electricity consumption in households | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 21 | Sentiment analysis of film reviews | 10.0 | 0.0 | 3.3 | 0.0 | **4.5** | [MADTRAS: Dataset for aspect-based sentiment analysis of movie reviews in Tamil.](<https://europepmc.org/articles/PMC12538682>) |
| 22 | Optical character recognition for historical newspapers | 8.9 | 0.0 | 3.3 | 0.0 | **4.1** | [The Evolution of Written Chinese (1910-1945): A Computational Study of Newspapers](<https://doi.org/10.21203/rs.3.rs-7745967/v1>) |
| 23 | Air quality near schools and road traffic | 6.7 | 1.8 | 3.9 | 0.0 | **3.7** | [Health risk assessment of heavy metal exposure in children's playgrounds near air quality monitoring stations in Ankara, Türkiye.](<https://europepmc.org/articles/PMC13726230>) |
| 24 | Open access publishing in humanities | 8.3 | 0.0 | 2.0 | 10.0 | **5.6** | [Open Access Books in the Humanities and Social Sciences: an Open Access Altmetric Advantage](<https://arxiv.org/abs/2009.10442>) / [Journal Selection Factors and Opinions about Open Access of Austrian Researchers in the Humanities and Social Sciences](<https://zenodo.org/records/17824>) |
| 25 | Income inequality and public library access | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 26 | Endangered language documentation and speech recognition | 10.0 | 0.0 | 4.7 | 0.0 | **4.7** | [Automatic Speech Recognition for Documenting Endangered Languages: Case Study of Ikema Miyakoan](<https://arxiv.org/abs/2603.26248>) |
| 27 | Municipal composting and methane emissions | 10.0 | 2.7 | 4.7 | 0.0 | **5.4** | [Air Emissions from Municipal Solid Waste Management: Comparing Landfilling, Incineration, and Composting](<https://www.mdpi.com/2071-1050/18/1/108>) |
| 28 | Green roofs and stormwater runoff | 10.0 | 2.0 | 6.0 | 0.0 | **5.4** | [Contribution of different soil depths and water storage layers to the runoff reduction performance of green roofs: a combined field experiment and modeling study.](<https://doi.org/10.2166/wst.2026.257>) |
| 29 | Accessibility of online exams for blind students | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 30 | Battery degradation in electric buses | 8.9 | 0.0 | 3.9 | 0.0 | **4.1** | [A Data-Driven Approach to State of Health Estimation and Prediction for a Lithium-Ion Battery Pack of Electric Buses Based on Real-World Data.](<https://pubmed.ncbi.nlm.nih.gov/35957319/>) |
| 31 | Urban heat islands and cool pavements | 10.0 | 0.0 | 4.7 | 3.0 | **5.3** | [Urban-Scale Evaluation of Cool Pavement Impacts on the Urban Heat Island Effect and Climate Change.](<https://pubmed.ncbi.nlm.nih.gov/34370449/>) / [Urban-Scale Evaluation of Cool Pavement Impacts on the Urban Heat Island Effect and Climate Change](<https://acs.figshare.com/articles/dataset/Urban-Scale_Evaluation_of_Cool_Pavement_Impacts_on_the_Urban_Heat_Island_Effect_and_Climate_Change/15138335>) |
| 32 | Rain gardens for removing nutrients from stormwater | 10.0 | 0.0 | 2.0 | 0.0 | **4.3** | [Nutrient Removal by Halloysite-Amended Mineral Matrices and Heavy Metal Retention in Rain Gardens Under Dynamic Hydraulic Flow Conditions.](<https://europepmc.org/articles/PMC13514831>) |
| 33 | Climate change and alpine snowpack | 10.0 | 0.0 | 6.0 | 0.0 | **4.9** | [Fire and Snow: Effects of Snowpack Variation and Wildfire on Small Mammal Dynamics in Sub-Alpine Habitats.](<https://europepmc.org/articles/PMC13095868>) |
| 34 | Seagrass restoration and carbon sequestration | 10.0 | 2.2 | 4.7 | 0.0 | **5.3** | [Effects of blue carbon restoration strategies on sediment carbon sinks and underlying mechanisms across contrasting hydrogeomorphic settings.](<https://doi.org/10.1016/j.watres.2026.126678>) |
| 35 | Measuring drought stress in grapes with remote sensing | 2.2 | 0.0 | 1.6 | 0.0 | **1.1** | [A Crop Water Stress Index for Hazelnuts Using Low-Cost Infrared Thermometers.](<https://europepmc.org/articles/PMC11644836>) |
| 36 | Pollinator habitat in field margins | 10.0 | 0.0 | 6.0 | 10.0 | **6.9** | [Species-habitat networks inform pollinator conservation strategies in cities](<https://europepmc.org/article/AGR/IND609454924>) / [Agroecological farming, flowering phenology and the pollinator-herbivore-parasitoid nexus regulate non-crop plant reproduction](<https://zenodo.org/records/6544017>) |
| 37 | Flood forecasting in ungauged basins | 10.0 | 0.0 | 2.0 | 0.0 | **4.3** | [Improved Flood Forecasting in Ungauged Basins: Constrained Runoff Correction Using Multiple Satellite Products](<https://essopenarchive.org/doi/full/10.1002/essoar.10504273.1>) |
| 38 | Sea level rise and coastal wetland migration | 7.8 | 0.0 | 2.6 | 0.0 | **3.5** | [Coastal Wetland Response to Climate Change and Sea Level Rise](<https://ojs.library.queensu.ca/index.php/inquiryatqueens/article/view/19109>) |
| 39 | Mapping wildfire recovery using satellite imagery | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 40 | Agricultural irrigation efficiency with soil moisture sensors | 10.0 | 0.0 | 4.7 | 3.3 | **5.4** | [Performance triggered adaptive model reduction for soil moisture estimation in precision irrigation](<https://arxiv.org/abs/2404.01468>) / [THEORETICAL AND PRACTICAL FOUNDATIONS OF DEVELOPMENT OF SMART IRRIGATION SYSTEMS BASED ON ARTIFICIAL INTELLIGENCE AND IOT TECHNOLOGIES](<https://zenodo.org/records/19199326>) |
| 41 | Second-life electric vehicle batteries for grid storage | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 42 | Heat pumps in cold climates | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 43 | Offshore wind turbine maintenance scheduling | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 44 | Thermal comfort in naturally ventilated classrooms | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 45 | Embodied carbon in mass timber construction | 10.0 | 2.2 | 2.0 | 0.0 | **4.9** | [The potential use of mass timber in mid-to high-rise construction and the associated carbon benefits in the United States.](<https://pubmed.ncbi.nlm.nih.gov/38507362/>) |
| 46 | Structural health monitoring using vibration sensors | 10.0 | 0.0 | 4.7 | 0.0 | **4.7** | [Microwire vs. Micro-Ribbon Magnetoelastic Sensors for Vibration-Based Structural Health Monitoring of Rectangular Concrete Beams.](<https://pubmed.ncbi.nlm.nih.gov/40573477/>) |
| 47 | Recycled aggregate concrete strength prediction | 9.2 | 0.0 | 4.7 | 1.5 | **4.7** | [Assessing machine learning prediction of recycled aggregate concrete strength with a tabular foundation model.](<https://europepmc.org/articles/PMC13631657>) / [Dataset for manuscript: Strength–Durability Trade-Offs of Low-Carbon Concrete with Recycled Plastic Coarse Aggregate under Laboratory and Marine Exposure](<https://figshare.com/articles/dataset/Dataset_for_manuscript_Strength_Durability_Trade-Offs_of_Low-Carbon_Concrete_with_Recycled_Plastic_Coarse_Aggregate_under_Laboratory_and_Marine_Exposure/33270918>) |
| 48 | Hydrogen storage in salt caverns | 10.0 | 3.6 | 4.7 | 9.3 | **7.5** | [Microbial hydrogen consumption leads to a significant pH increase under high-saline-conditions: implications for hydrogen storage in salt caverns.](<https://europepmc.org/articles/PMC10310820>) / [Technical potential of salt caverns for Hydrogen Storage in Europe](<https://zenodo.org/records/16899309>) |
| 49 | Residential rooftop solar adoption and electricity tariffs | 6.7 | 0.0 | 3.3 | 0.0 | **3.2** | [Rooftop Solar Framework for New Residential Housing Developments in Saudi Arabia](<https://doi.org/10.21203/rs.3.rs-11270821/v1>) |
| 50 | Peak electricity demand and household air conditioning | 3.3 | 0.0 | 1.0 | 0.0 | **1.5** | [Air conditioning and the future electricity system in Great Britain.](<https://europepmc.org/articles/PMC7619388>) |
| 51 | Reading fluency and text-to-speech support for dyslexic students | 4.4 | 0.0 | 3.1 | 0.0 | **2.2** | [Characteristics of scenario text reading fluency in middle school students with poor reading skills*](<http://www.eksss.org/archive/view_article?doi=10.13064/KSSS.2024.16.3.039>) |
| 52 | Retrieval practice in introductory psychology courses | 5.1 | 0.0 | 1.9 | 0.0 | **2.3** | [U-Behavior: a method to promote spaced and interleaved retrieval practice in challenging undergraduate microbiology and biomedical sciences courses.](<https://europepmc.org/articles/PMC13436915>) |
| 53 | Peer instruction in introductory physics | 10.0 | 0.0 | 4.7 | 3.3 | **5.4** | [Enhancing students’ ability to apply introductory undergraduate physics concepts using a hybrid teacher-peer instruction](<https://iopscience.iop.org/article/10.1088/1361-6404/ae4843>) / [TEAM-BASED LEARNING FOR DEVELOPING COMMUNICATIVE COMPETENCE IN AN UNDERGRADUATE ELECTROMAGNETISM COURSE: A METHODOLOGICAL FRAMEWORK](<https://zenodo.org/records/24051284>) |
| 54 | Coding workshops for older adult learners | 2.2 | 0.0 | 0.7 | 0.0 | **1.0** | [Reach more reluctant adult learners with low‐cost technology workshops](<https://onlinelibrary.wiley.com/doi/10.1002/nsr.30454>) |
| 55 | Bilingual education and math achievement | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 56 | Rubric-based grading in university writing courses | 5.8 | 0.0 | 5.1 | 0.0 | **3.1** | [Ungrading in a third-year biology laboratory indicates positive student results without loss of outcomes.](<https://europepmc.org/articles/PMC13898460>) |
| 57 | Adaptive reading exercises for primary school students | 0.0 | 0.0 | 0.0 | 3.3 | **0.7** | [METHODOLOGY FOR DEVELOPING AN AI-BASED ADAPTIVE EXERCISE SYSTEM FOR MOTHER TONGUE INSTRUCTION IN PRIMARY EDUCATION](<https://zenodo.org/records/21289071>) |
| 58 | Feedback timing in online courses | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 59 | Multilingual subtitle use in second language listening | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 60 | Library makerspaces and undergraduate learning | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 61 | Public transit fare abolition and ridership | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 62 | Food accessibility in rural communities | 4.4 | 0.0 | 1.3 | 2.2 | **2.4** | [Restoring One Health: The Impact of Food Safety Legislation on Bison as an Indigenous Food Source in Western Canada](<https://doi.org/10.21203/rs.3.rs-11279688/v1>) / [Foot-and-Mouth Disease (FMD) Vaccine Market Survey at Agro-Veterinary Stores in Rural and Peri-urban Areas of Nigeria](<https://dataverse.harvard.edu/citation?persistentId=doi:10.7910/DVN/AJKGNS>) |
| 63 | Digital public services and older adults | 6.7 | 2.2 | 4.0 | 0.0 | **3.8** | [Invisible Digital Care Work: Formal and Informal Proxy Use of Patient-Facing Digital Health Services for Older Adults-An Integrative Review.](<https://doi.org/10.1111/phn.70219>) |
| 64 | Housing affordability and commuting distance | 0.0 | 0.0 | 0.0 | 3.3 | **0.7** | [The Time Tax of Distance: Housing Affordability and Commuting Burdens in the Capital Region](<https://dataverse.harvard.edu/citation?persistentId=doi:10.7910/DVN/N8RETC>) |
| 65 | Public parks and neighborhood income inequality | 3.3 | 0.0 | 3.7 | 0.0 | **1.9** | [Neighborhood factors and the geography of type 2 diabetes in Malaysia: an ecological based geospatial modelling study.](<https://europepmc.org/articles/PMC13555919>) |
| 66 | Rural broadband and small business formation | 6.3 | 0.0 | 1.3 | 0.0 | **2.7** | [Formation of Small Rural Business in the Republic of Belarus](<https://prs.sggw.edu.pl/article/view/5073>) |
| 67 | Remote work and downtown retail foot traffic | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 68 | Public bike lanes and commuter cycling | 7.8 | 0.0 | 3.1 | 0.0 | **3.6** | [People Protected Bike Lanes: Global Expansion of an Emergent Cycling Demonstration](<https://findingspress.org/article/128446-people-protected-bike-lanes-global-expansion-of-an-emergent-cycling-demonstration>) |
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
| 85 | Emergency department crowding and waiting times | 9.5 | 2.7 | 6.1 | 0.0 | **5.4** | [Wearable Biosensors Increase Vital Sign Acquisition in Emergency Department Waiting Room Patients During Crowding](<https://escholarship.org/uc/item/5dd3h606>) |
| 86 | Outdoor green space and physical activity among adolescents | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 87 | Dietary survey nonresponse and measurement bias | 6.7 | 0.0 | 3.1 | 0.0 | **3.1** | [Do Sequential Mixed-Mode Surveys Decrease Nonresponse Bias, Measurement Error Bias, and Total Bias? An Experimental Study](<https://academic.oup.com/jssam/article/7/4/545/5288348>) |
| 88 | Accessibility of vaccination clinics by public transit | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 89 | Primary care appointment reminders and attendance | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 90 | Open datasets for rehabilitation exercise assessment | 3.3 | 0.0 | 1.0 | 0.0 | **1.5** | [X-AQA: Unifying Action Quality Assessment with Multimodal Large Language Models and Multi-Domain Learning](<https://arxiv.org/abs/2611.28548>) |
| 91 | Spanish-language migration narratives in digital archives | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 92 | Women authors in eighteenth-century printed catalogs | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 93 | Digitizing oral histories in community archives | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 94 | Museum visitor wayfinding and multilingual signage | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 95 | Digital restitution of cultural heritage collections | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 96 | Accent variation in spontaneous spoken French | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 97 | Comment les arbres urbains réduisent-ils la chaleur ? | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 98 | Efectos de la sequía sobre el rendimiento del maíz | 10.0 | 0.0 | 4.7 | 0.0 | **4.7** | [Efecto de la selección recurrente por sequía sobre el rendimiento y características agronómicas de líneas S1 de maíz (Zea mays L.) evaluadas en tres ambientes de Centro América, 1989](<https://www.semanticscholar.org/paper/086c985239a1f5848160c17dd85264345e425eab>) |
| 99 | Self-supervised learning | 10.0 | 8.0 | 8.7 | 9.7 | **9.2** | [Adaptive self-supervised learning for sequential recommendation.](<https://pubmed.ncbi.nlm.nih.gov/39089151/>) / [dd12345789/Self-Supervised_RL](<https://huggingface.co/datasets/dd12345789/Self-Supervised_RL>) |
| 100 | What can studies tell us about nighttime bus accessibility for wheelchair users? | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |

## Provider response counts

| Provider or catalog | Status counts |
|---|---|
| arxiv | ok: 47, timeout: 53 |
| crossref | ok: 23, partial: 7, rate_limited: 8, timeout: 62 |
| DataCite | ok: 6, timeout: 94 |
| europe_pmc | ok: 45, partial: 5, timeout: 50 |
| Figshare | ok: 41, timeout: 59 |
| Harvard Dataverse | rate_limited: 38, timeout: 62 |
| Hugging Face | ok: 46, timeout: 54 |
| Kaggle | not_configured: 100 |
| openalex | rate_limited: 54, timeout: 46 |
| pubmed | ok: 13, partial: 9, rate_limited: 28, timeout: 50 |
| semantic_scholar | ok: 2, rate_limited: 44, timeout: 54 |
| unpaywall | not_configured: 100 |
| Zenodo | error: 24, ok: 29, timeout: 47 |

## Ranked result samples

### 1. Small Language Models (SLMs): Evaluating the performance and efficiency of lightweight AI models on resource-constrained devices.

- Facets: small language model / slm / lightweight language model / compact language model, edge / on-device / resource-constrained / mobile / embedded
- 10 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 43s.
- Paper: [Navigating the Seas of AI: Effectiveness of Small Language Models on Edge Devices for Maritime Applications.](<https://europepmc.org/articles/PMC12986793>)
- Paper: [THE RISE OF SMALL LANGUAGE MODELS (SLMS): EFFICIENCY, SPECIALIZATION, AND ON-DEVICE AI](<https://iipseries.org/viewpaper.php?pid=8919&pt=the-rise-of-small-language-models-slms-efficiency-specialization-and-on-device-ai>)
- Paper: [Evaluating Small Language Models for News Summarization: Implications and Factors Influencing Performance](<https://arxiv.org/abs/2502.00641>)

### 2. Crop yield prediction

- Facets: crop / maize / wheat / rice, yield, predict / forecast / estimat
- 32 close papers, 0 abstract-linked gaps or questions and 16 close datasets. Service run took 30.08s.
- Paper: [Agent-based post-hoc correction of agricultural yield forecasts.](<https://europepmc.org/articles/PMC13627362>)
- Paper: [An explainable spatio-temporal deep learning framework for crop yield prediction and recommendation.](<https://europepmc.org/articles/PMC13454622>)
- Paper: [Hierarchical cross-modal spatiotemporal attention network for crop yield prediction in complex Himalayan agroecosystems.](<https://europepmc.org/articles/PMC13713473>)
- Dataset: [Contrasting effects of landscape composition on crop yield mediated by specialist herbivores](<https://zenodo.org/records/4995454>) · cc-zero
- Dataset: [Data from: Landscape simplification reduces classical biological control and crop yield](<https://zenodo.org/records/4990046>) · cc-zero
- Dataset: [Dataset for paper "Marked impacts of pollution mitigation on crop yields in China"](<https://zenodo.org/records/7232790>) · cc-by-4.0

### 3. Urban trees and heat exposure

- Facets: tree / canopy / forest / greening, heat / thermal / temperature
- 1 close papers, 1 abstract-linked gaps or questions and 1 close datasets. Service run took 34.83s.
- Paper: [Leaf Functional Trait Responses of Urban Street Trees to Point-Source Heat Stress: A Shift Toward Resource-Conservative Strategies Driven by Air-Conditioner Exhausts.](<https://europepmc.org/articles/PMC13364412>)
- Gap candidate: [Author-reported future direction in Leaf Functional Trait Responses of Urban Street Trees to Point-Source Heat Stress: A Shift Toward Resource-Conservative Strategies Driven by Air-Conditioner Exhausts.](<https://europepmc.org/articles/PMC13364412>)
- Dataset: [Towards climate-responsible tree positioning: detailed effects of trees on heat exposure in complex urban environments](<https://zenodo.org/records/10797800>) · cc-by-4.0

### 4. School start times and student sleep

- Facets: school / adolescent / student, start / timing / schedule, sleep
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27.61s.
- Paper: [School Start Times in Alabama.](<https://europepmc.org/articles/PMC13043803>)
- Paper: [Sleep Is Integral to School Health and Adolescent Wellbeing: An Evidence-Based Call to Action.](<https://europepmc.org/articles/PMC13659250>)
- Paper: [Sleep Health: The Neglected Third Pillar of Global Health.](<https://europepmc.org/articles/PMC13809407>)

### 5. Solar panel recycling methods

- Facets: solar / photovoltaic, recycl / recover / end-of-life
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.03s.

### 6. Electric vehicle charging station placement

- Facets: electric vehicle / charging, station / charger, placement / location / siting / allocation
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.64s.

### 7. Building energy demand forecasting

- Facets: building, energy / load / power, forecast / predict / estimat
- 11 close papers, 0 abstract-linked gaps or questions and 2 close datasets. Service run took 26.8s.
- Paper: [Explainable Machine Learning and Rule-Based Decision Support for Building Energy Prediction and Renewable-Aware Grid Demand Estimation](<https://doi.org/10.22541/authorea.15009479/v1>)
- Paper: [Probabilistic Load Forecasting Optimization for Building Energy Models via Day Characterization.](<https://pubmed.ncbi.nlm.nih.gov/34068787/>)
- Paper: [Multiple Electric Energy Consumption Forecasting Using a Cluster-Based Strategy for Transfer Learning in Smart Building.](<https://pubmed.ncbi.nlm.nih.gov/32392858/>)
- Dataset: [Zenodo-ML/Hourly-Building-Energy-Demand-Profiles-Germany](<https://huggingface.co/datasets/Zenodo-ML/Hourly-Building-Energy-Demand-Profiles-Germany>) · other
- Dataset: [Data supporting "Predicting the energy demand of buildings during triad peaks in GB"](<https://research-data.cardiff.ac.uk/articles/dataset/Data_supporting_Predicting_the_energy_demand_of_buildings_during_triad_peaks_in_GB_/27052042>) · license unreported

### 8. Bike sharing demand prediction

- Facets: bike / bicycle / bikeshar, demand / usage / ridership, predict / forecast / estimat
- 16 close papers, 0 abstract-linked gaps or questions and 1 close datasets. Service run took 27.23s.
- Paper: [A Short-Term Hybrid TCN-GRU Prediction Model of Bike-Sharing Demand Based on Travel Characteristics Mining.](<https://pubmed.ncbi.nlm.nih.gov/36141079/>)
- Paper: [Bike-Sharing Demand Prediction at Community Level under COVID-19 Using Deep Learning.](<https://pubmed.ncbi.nlm.nih.gov/35161806/>)
- Paper: [A bike-sharing demand prediction model based on Spatio-Temporal Graph Convolutional Networks.](<https://pubmed.ncbi.nlm.nih.gov/39650531/>)
- Dataset: [t22000t/bike-sharing-tabular](<https://huggingface.co/datasets/t22000t/bike-sharing-tabular>) · cc-by-4.0

### 9. Urban flood mapping with satellite imagery

- Facets: flood, urban / city, satellite / remote sensing / sentinel
- 4 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27.02s.
- Paper: [Mapping Urban Flash Flood Damage Using High-Resolution Satellite Imagery](<https://doi.org/10.21203/rs.3.rs-11039001/v1>)
- Paper: [A Comprehensive Survey on Deep Learning Solutions for 3D Flood Mapping](<https://arxiv.org/abs/2506.13201>)
- Paper: [GLH-Water: A Large-Scale Dataset for Global Surface Water Detection in Large-Size Very-High-Resolution Satellite Imagery](<https://arxiv.org/abs/2303.09310>)

### 10. Mangrove restoration and carbon storage

- Facets: mangrove, restor / rehabilit, carbon
- 10 close papers, 0 abstract-linked gaps or questions and 4 close datasets. Service run took 21.58s.
- Paper: [Carbon Storage Assessment under Mangrove Restoration of Dongzhai Harbor in Hainan Island, China](<https://spj.science.org/doi/10.34133/ehs.0257>)
- Paper: [Enhancement effects of mangrove restoration on blue carbon storage in Qinzhou Bay](<https://www.frontiersin.org/articles/10.3389/ffgc.2024.1328783/full>)
- Paper: [Mangrove restoration elevates local carbon storage but changes centennial-scale carbon burial dynamics](<https://meetingorganizer.copernicus.org/OOS2025/OOS2025-224.html>)
- Dataset: [Mangrove diversity enhances plant biomass production and carbon storage in Hainan Island, China](<https://zenodo.org/records/4433156>) · cc-zero
- Dataset: [Data from: Global patterns of tree stem growth and stand aboveground wood production in mangrove forests](<https://zenodo.org/records/4933747>) · cc-zero
- Dataset: [Data from: Recovering wetland biogeomorphic feedbacks to restore the world's biotic carbon hotspots](<https://zenodo.org/records/6411400>) · cc-by-4.0

### 11. Soil organic carbon mapping

- Facets: soil, organic carbon / carbon stock, map / spatial / estimat
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 24.92s.

### 12. Rainfall variability and maize yield

- Facets: rain / precipitation / drought, maize / corn, yield
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 26.11s.

### 13. Remote sensing of lake surface temperature

- Facets: lake, temperature / thermal, remote sensing / satellite / landsat
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 29.77s.

### 14. Public transit accessibility for wheelchair users

- Facets: transit / bus / transport / rail, wheelchair / disab / mobility, access
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.27s.

### 15. Open educational resources and textbook costs

- Facets: open educational / open textbook / oer, cost / afford / save / price
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 30.97s.

### 16. Formative feedback in undergraduate mathematics

- Facets: feedback / formative / assessment, math / calculus, undergraduate / university / college
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 31.12s.

### 17. Second language vocabulary through spaced repetition

- Facets: vocabulary / word / lexical, spaced / spacing / spaced-repetition
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 29.56s.

### 18. Household food waste measurement

- Facets: household / domestic / consumer, food waste, measur / estimat / quantif / composition
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.77s.

### 19. Microplastics in freshwater sediment

- Facets: microplastic, freshwater / river / lake / stream, sediment
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 28.12s.

### 20. Seasonal electricity consumption in households

- Facets: season / winter / summer / temperature, electricity / energy / power, household / residential / domestic
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 28.19s.

### 21. Sentiment analysis of film reviews

- Facets: sentiment / opinion, film / movie / imdb / cinema, review
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 29.7s.
- Paper: [MADTRAS: Dataset for aspect-based sentiment analysis of movie reviews in Tamil.](<https://europepmc.org/articles/PMC12538682>)
- Paper: [Revolutionizing Chinese sentiment analysis: A knowledge-driven approach with multi-granularity semantic features.](<https://europepmc.org/articles/PMC12262853>)
- Paper: [Sentiment shifts in Chinese–English subtitle translation: a Python-based study of Ne Zha 2](<https://doi.org/10.21203/rs.3.rs-11313890/v1>)

### 22. Optical character recognition for historical newspapers

- Facets: ocr / character recognition / text recognition, newspaper / press / gazette, historic / archive / heritage
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.08s.
- Paper: [The Evolution of Written Chinese (1910-1945): A Computational Study of Newspapers](<https://doi.org/10.21203/rs.3.rs-7745967/v1>)
- Paper: [Reproducible Multimodal Artificial Intelligence Workflow for Historical Digital Archive Discovery.](<https://doi.org/10.3791/71698>)
- Paper: [A large-scale benchmark dataset for Urdu script optical character recognition with systematic augmentation.](<https://europepmc.org/articles/PMC13264114>)

### 23. Air quality near schools and road traffic

- Facets: air quality / pollut / particulate / no2, school, traffic / road / vehicle
- 8 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 27.94s.
- Paper: [Health risk assessment of heavy metal exposure in children's playgrounds near air quality monitoring stations in Ankara, Türkiye.](<https://europepmc.org/articles/PMC13726230>)
- Paper: [A Machine Learning Alternative to Dispersion Modeling for Estimating Near-Road Air Quality Impacts from Local to National Scales](<https://chemrxiv.org/doi/full/10.26434/chemrxiv.15000303/v1>)
- Paper: [Seasonal influence of road proximity and classroom type on school respirable dust levels in Chiang Rai Province, Thailand.](<https://doi.org/10.1007/s11356-026-38429-w>)
- Gap candidate: [Author-reported uncertainty in Differences in socio-demographic and environmental exposures at home vs. school in the ECHO cohort.](<https://europepmc.org/articles/PMC13622838>)

### 24. Open access publishing in humanities

- Facets: open access / oa publishing, humanities / arts / history / literature
- 12 close papers, 0 abstract-linked gaps or questions and 7 close datasets. Service run took 20.72s.
- Paper: [Open Access Books in the Humanities and Social Sciences: an Open Access Altmetric Advantage](<https://arxiv.org/abs/2009.10442>)
- Paper: [Quantum Game Theory and Open Access Publishing](<https://arxiv.org/abs/physics/0612234>)
- Paper: [Open publishing and the European Citation Index for the Humanities](<https://legacy.earlham.edu/~peters/fos/2005/01/open-publishing-and-european-citation.html>)
- Dataset: [Journal Selection Factors and Opinions about Open Access of Austrian Researchers in the Humanities and Social Sciences](<https://zenodo.org/records/17824>) · cc-by-4.0
- Dataset: [Data from the OPERAS business models survey on open access books](<https://zenodo.org/records/7685020>) · cc-by-4.0
- Dataset: [Social Sciences and Humanities Periodicals in the Arab Region, December 2023](<https://zenodo.org/records/14720006>) · cc-by-4.0

### 25. Income inequality and public library access

- Facets: income / poverty / socioeconomic / inequal, librar, access / use / distribution
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27.84s.

### 26. Endangered language documentation and speech recognition

- Facets: endangered / low resource, language, speech / audio
- 8 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.2s.
- Paper: [Automatic Speech Recognition for Documenting Endangered Languages: Case Study of Ikema Miyakoan](<https://arxiv.org/abs/2603.26248>)
- Paper: [Speech Recognition for Endangered and Extinct Samoyedic languages](<https://arxiv.org/abs/2012.05331>)
- Paper: [Leveraging End-to-End ASR for Endangered Language Documentation: An Empirical Study on Yoloxóchitl Mixtec](<https://arxiv.org/abs/2101.10877>)

### 27. Municipal composting and methane emissions

- Facets: compost / organic waste, methane / greenhouse gas
- 5 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 27.7s.
- Paper: [Air Emissions from Municipal Solid Waste Management: Comparing Landfilling, Incineration, and Composting](<https://www.mdpi.com/2071-1050/18/1/108>)
- Paper: [Sustainability in Jordan's Municipal Solid Waste Management System: Reduction of Methane Emissions and Benefits to Public Health](<https://doi.org/10.21203/rs.3.rs-9283805/v1>)
- Paper: [Measuring greenhouse gas emissions from composting: A comparative review of methods.](<https://doi.org/10.1016/j.wasman.2025.115250>)
- Gap candidate: [Author-reported future direction in Measuring greenhouse gas emissions from composting: A comparative review of methods.](<https://doi.org/10.1016/j.wasman.2025.115250>)

### 28. Green roofs and stormwater runoff

- Facets: green roof / vegetated roof, stormwater / runoff
- 23 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 21.94s.
- Paper: [Contribution of different soil depths and water storage layers to the runoff reduction performance of green roofs: a combined field experiment and modeling study.](<https://doi.org/10.2166/wst.2026.257>)
- Paper: [Estimation of possible locations for green roofs and bioswales and analysis of the effect of their implementation on stormwater runoff control](<https://www.frontiersin.org/articles/10.3389/fclim.2024.1287386/full>)
- Paper: [Urban green infrastructure suitability and its impacts on stormwater management: A geospatial and artificial intelligence-based assessment framework.](<https://doi.org/10.1016/j.jenvman.2026.130686>)
- Gap candidate: [Author-reported uncertainty in SWMM-Based Hydrological Modelling of Blue-Green Infrastructure for Climate-Resilient Stormwater Management and Urban Flood Reduction in F-North and G-North Wards of Greater Mumbai in India](<https://doi.org/10.20944/preprints202512.1821.v1>)

### 29. Accessibility of online exams for blind students

- Facets: exam / assessment, blind / visual impair / screen reader, online / digital
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27.76s.

### 30. Battery degradation in electric buses

- Facets: batter, degrad / aging / ageing / health, bus / transit
- 4 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.78s.
- Paper: [A Data-Driven Approach to State of Health Estimation and Prediction for a Lithium-Ion Battery Pack of Electric Buses Based on Real-World Data.](<https://pubmed.ncbi.nlm.nih.gov/35957319/>)
- Paper: [Optimization of urban and rural electric bus scheduling considering mobile battery pack deployment.](<https://pubmed.ncbi.nlm.nih.gov/41481563/>)
- Paper: [Advancing electric bus transit system optimization with bus rotation across routes.](<https://europepmc.org/articles/PMC12827050>)

### 31. Urban heat islands and cool pavements

- Facets: urban heat / heat island, pavement / asphalt / albedo, cool / temperatur
- 29 close papers, 0 abstract-linked gaps or questions and 1 close datasets. Service run took 29.67s.
- Paper: [Urban-Scale Evaluation of Cool Pavement Impacts on the Urban Heat Island Effect and Climate Change.](<https://pubmed.ncbi.nlm.nih.gov/34370449/>)
- Paper: [Building Climate-Resilient and Sustainable Cities in Sub-Saharan Africa: Synergistic Urban Heat Island Mitigation through Cool Pavements, Green Roofs, and Biodiversity](<https://www.researchsquare.com/article/rs-10020206/v1>)
- Paper: [Effectiveness of Road Cool Pavements, Greenery, and Canopies to Reduce the Urban Heat Island Effects](<https://www.mdpi.com/2071-1050/14/23/16027>)
- Dataset: [Urban-Scale Evaluation of Cool Pavement Impacts on the Urban Heat Island Effect and Climate Change](<https://acs.figshare.com/articles/dataset/Urban-Scale_Evaluation_of_Cool_Pavement_Impacts_on_the_Urban_Heat_Island_Effect_and_Climate_Change/15138335>) · license unreported

### 32. Rain gardens for removing nutrients from stormwater

- Facets: rain garden / bioretention / biofiltration, stormwater / runoff, nutrient / nitrogen / phosphor
- 4 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 24.77s.
- Paper: [Nutrient Removal by Halloysite-Amended Mineral Matrices and Heavy Metal Retention in Rain Gardens Under Dynamic Hydraulic Flow Conditions.](<https://europepmc.org/articles/PMC13514831>)
- Paper: [Activated Carbon and Diatomite as Filtration Materials for Nutrient Removal from Stormwater.](<https://europepmc.org/articles/PMC12566027>)
- Paper: [Design, Performance and Effectiveness of Rain Gardens as a Sponge City Feature in Urban Stormwater Management: A Systematic Literature Review](<https://www.ssrn.com/abstract=7780298>)

### 33. Climate change and alpine snowpack

- Facets: climate / warming, alpine / mountain, snowpack / snow cover / snow water
- 6 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 29.7s.
- Paper: [Fire and Snow: Effects of Snowpack Variation and Wildfire on Small Mammal Dynamics in Sub-Alpine Habitats.](<https://europepmc.org/articles/PMC13095868>)
- Paper: [Resource waves across snowpacks and alpine vegetation extend seasonal resource availability in alpine ecosystems.](<https://doi.org/10.1111/1365-2656.70371>)
- Paper: [Heterogeneous Warming, Snowmelt Timing, and Topography Shape Alpine Plant Phenology in Northeastern North America.](<https://europepmc.org/articles/PMC13817527>)

### 34. Seagrass restoration and carbon sequestration

- Facets: seagrass, restor / rehabilit, carbon / sequestrat
- 4 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 23.61s.
- Paper: [Effects of blue carbon restoration strategies on sediment carbon sinks and underlying mechanisms across contrasting hydrogeomorphic settings.](<https://doi.org/10.1016/j.watres.2026.126678>)
- Paper: [Carbon cycling and ecological functions of cultivated and natural macroalgae/seagrass in tropical coastal waters: Insights for blue carbon resource management in Hainan Island.](<https://doi.org/10.1016/j.jenvman.2026.131372>)
- Paper: [Natural Capital Accounting for Mediterranean Seagrass Restoration Across INTERREG EuroMed ARTEMIS Project Pilot Sites](<https://doi.org/10.20944/preprints202606.2077.v1>)
- Gap candidate: [Author-reported uncertainty in Effects of blue carbon restoration strategies on sediment carbon sinks and underlying mechanisms across contrasting hydrogeomorphic settings.](<https://doi.org/10.1016/j.watres.2026.126678>)

### 35. Measuring drought stress in grapes with remote sensing

- Facets: grape / vineyard / grapevine, drought / water stress, remote sensing / satellite / imagery
- 1 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 30.26s.
- Paper: [A Crop Water Stress Index for Hazelnuts Using Low-Cost Infrared Thermometers.](<https://europepmc.org/articles/PMC11644836>)

### 36. Pollinator habitat in field margins

- Facets: pollinator / bee, field margin / buffer strip / flower strip, habitat / diversity
- 3 close papers, 0 abstract-linked gaps or questions and 7 close datasets. Service run took 22.27s.
- Paper: [Species-habitat networks inform pollinator conservation strategies in cities](<https://europepmc.org/article/AGR/IND609454924>)
- Paper: [Pollinator Conservation Strategies: The Effectiveness of Agroecological Infrastructure in Agricultural Environments.](<https://europepmc.org/articles/PMC13705111>)
- Paper: [Assessing Pollinator Community Recovery in Restored Agroecosystems Using the Recovery Debt Framework](<https://europepmc.org/article/AGR/IND609554360>)
- Dataset: [Agroecological farming, flowering phenology and the pollinator-herbivore-parasitoid nexus regulate non-crop plant reproduction](<https://zenodo.org/records/6544017>) · cc-zero
- Dataset: [Data for: Hedgerows have contrasting effects on pollinators and natural enemies and limited spillover effects on apple production](<https://zenodo.org/records/7552952>) · cc-zero
- Dataset: [Data from: A critical analysis of the potential for EU Common Agricultural Policy measures to support wild pollinators on farmland](<https://zenodo.org/records/4991313>) · cc-zero

### 37. Flood forecasting in ungauged basins

- Facets: flood, predict / forecast / estimat, ungauged / unmonitored
- 9 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 29.12s.
- Paper: [Improved Flood Forecasting in Ungauged Basins: Constrained Runoff Correction Using Multiple Satellite Products](<https://essopenarchive.org/doi/full/10.1002/essoar.10504273.1>)
- Paper: [SETTING THE REAL-TIME FLOOD FORECASTING MODELS IN UKRINA, TINJA AND BRKA UNGAUGED BASINS](<https://stepgrad.aggf.unibl.org/article/477>)
- Paper: [Towards deep learning based flood forecasting for ungauged basins](<https://meetingorganizer.copernicus.org/EGU2020/EGU2020-8932.html>)

### 38. Sea level rise and coastal wetland migration

- Facets: sea level / sea-level / inundation, wetland / marsh, migrat / transgress / retreat
- 8 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.72s.
- Paper: [Coastal Wetland Response to Climate Change and Sea Level Rise](<https://ojs.library.queensu.ca/index.php/inquiryatqueens/article/view/19109>)
- Paper: [Coastal wetland substrate elevation is dynamically related to accommodation space and influenced by sea-level rise](<https://meetingorganizer.copernicus.org/EGU21/EGU21-14069.html>)
- Paper: [Modeling Sea Level Rise and Assessment of Coastal Wetland Loss](<https://inspire.redlands.edu/works/publication-dissertation/9vymk-tsv23>)

### 39. Mapping wildfire recovery using satellite imagery

- Facets: wildfire / burn, recover / regrowth / regenerat, satellite / remote sensing / landsat / sentinel
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 28.56s.

### 40. Agricultural irrigation efficiency with soil moisture sensors

- Facets: irrigat, soil moistur, sensor / monitor, efficien / schedul / water sav
- 6 close papers, 0 abstract-linked gaps or questions and 1 close datasets. Service run took 28.88s.
- Paper: [Performance triggered adaptive model reduction for soil moisture estimation in precision irrigation](<https://arxiv.org/abs/2404.01468>)
- Paper: [Optimizing Irrigation Efficiency using Deep Reinforcement Learning in the Field](<https://arxiv.org/abs/2304.01435>)
- Paper: [Prediction of Soil Moisture Content Based On Satellite Data and Sequence-to-Sequence Networks](<https://arxiv.org/abs/1907.03697>)
- Dataset: [THEORETICAL AND PRACTICAL FOUNDATIONS OF DEVELOPMENT OF SMART IRRIGATION SYSTEMS BASED ON ARTIFICIAL INTELLIGENCE AND IOT TECHNOLOGIES](<https://zenodo.org/records/19199326>) · cc-by-4.0

### 41. Second-life electric vehicle batteries for grid storage

- Facets: second life / repurpos / reuse, electric vehicle / ev batter, grid / stationary energy stor
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 26.38s.

### 42. Heat pumps in cold climates

- Facets: heat pump, cold climat / low temperature / winter, perform / efficien / cop
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 18.66s.

### 43. Offshore wind turbine maintenance scheduling

- Facets: offshore wind, maintenan / repair, schedul / optim / plan
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 24.89s.

### 44. Thermal comfort in naturally ventilated classrooms

- Facets: thermal comfort / indoor temperature, naturally ventil / natural ventil, classroom / school
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 24.83s.

### 45. Embodied carbon in mass timber construction

- Facets: embodied carbon / life cycle / carbon footprint, mass timber / cross laminated timber / clt, construct / build
- 4 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 28.23s.
- Paper: [The potential use of mass timber in mid-to high-rise construction and the associated carbon benefits in the United States.](<https://pubmed.ncbi.nlm.nih.gov/38507362/>)
- Paper: [Sustainable Building Materials and Methods: A Technical Review of Low-Carbon Construction, Building Finishes, Maintenance and Circular Restoration](<https://doi.org/10.21203/rs.3.rs-10718058/v1>)
- Paper: [Economic and environmental life cycle perspectives on two engineered wood products: comparison of LVL and GLT construction materials.](<https://pubmed.ncbi.nlm.nih.gov/36374387/>)
- Gap candidate: [Author-reported future direction in The potential use of mass timber in mid-to high-rise construction and the associated carbon benefits in the United States.](<https://pubmed.ncbi.nlm.nih.gov/38507362/>)

### 46. Structural health monitoring using vibration sensors

- Facets: structural health / damage detection, vibrat / dynamic / modal, sensor / monitor / acceleromet
- 14 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.3s.
- Paper: [Microwire vs. Micro-Ribbon Magnetoelastic Sensors for Vibration-Based Structural Health Monitoring of Rectangular Concrete Beams.](<https://pubmed.ncbi.nlm.nih.gov/40573477/>)
- Paper: [DYMOND: A Software Code for the Vibration-Based Structural Health Monitoring of Bridges.](<https://europepmc.org/articles/PMC13861946>)
- Paper: [Smartphone Prospects in Bridge Structural Health Monitoring, a Literature Review.](<https://pubmed.ncbi.nlm.nih.gov/38894080/>)

### 47. Recycled aggregate concrete strength prediction

- Facets: recycled aggregate / recycled concrete, concrete, strength, predict / estimat / model
- 19 close papers, 0 abstract-linked gaps or questions and 1 close datasets. Service run took 26.97s.
- Paper: [Assessing machine learning prediction of recycled aggregate concrete strength with a tabular foundation model.](<https://europepmc.org/articles/PMC13631657>)
- Paper: [Predicting the strength of waste aggregate concrete blocks using novel hybrid machine learning models and graphical user interface deployment.](<https://europepmc.org/articles/PMC13350711>)
- Paper: [Hybrid Deep Learning with Conformal Prediction for Recycled Aggregate Self-Compacting Concrete Strength Prediction](<https://www.mdpi.com/2075-5309/15/24/4419>)
- Dataset: [Dataset for manuscript: Strength–Durability Trade-Offs of Low-Carbon Concrete with Recycled Plastic Coarse Aggregate under Laboratory and Marine Exposure](<https://figshare.com/articles/dataset/Dataset_for_manuscript_Strength_Durability_Trade-Offs_of_Low-Carbon_Concrete_with_Recycled_Plastic_Coarse_Aggregate_under_Laboratory_and_Marine_Exposure/33270918>) · license unreported

### 48. Hydrogen storage in salt caverns

- Facets: hydrogen, salt cavern / halite / salt dome, stor
- 18 close papers, 2 abstract-linked gaps or questions and 3 close datasets. Service run took 20.69s.
- Paper: [Microbial hydrogen consumption leads to a significant pH increase under high-saline-conditions: implications for hydrogen storage in salt caverns.](<https://europepmc.org/articles/PMC10310820>)
- Paper: [Characterization and assessment of hydrogen leakage mechanisms in salt caverns.](<https://europepmc.org/articles/PMC11697019>)
- Paper: [A Decision-Making Tool for the Selection of Potential Hydrogen Storage Geological Sites: Application to Salt Caverns](<https://doi.org/10.20944/preprints202609.0683.v1>)
- Gap candidate: [Author-reported uncertainty in Predicting microbial activity potential in salt caverns based on brine chaotropicity analysis.](<https://europepmc.org/articles/PMC13031867>)
- Gap candidate: [Author-reported uncertainty in Salinity-Dependent H2 Aggregation and Retention in Calcite-Confined Brine Films.](<https://doi.org/10.1021/acs.langmuir.6c05842>)
- Dataset: [Technical potential of salt caverns for Hydrogen Storage in Europe](<https://zenodo.org/records/16899309>) · cc-by-4.0
- Dataset: [Input Geological data/models for paper 'Capturing geological uncertainty in salt cavern developments for hydrogen storage: Case study from Southern North Sea'](<https://outputs.ncl.ac.uk/articles/dataset/Input_Geological_data_models_for_paper_Capturing_geological_uncertainty_in_salt_cavern_developments_for_hydrogen_storage_Case_study_from_Southern_North_Sea_/24968754>) · license unreported
- Dataset: [Output geospatial data from paper 'Capturing geological uncertainty in salt cavern developments for hydrogen storage: Case study from Southern North Sea'](<https://outputs.ncl.ac.uk/articles/dataset/Output_geospatial_data_from_paper_Capturing_geological_uncertainty_in_salt_cavern_developments_for_hydrogen_storage_Case_study_from_Southern_North_Sea_/24967767>) · license unreported

### 49. Residential rooftop solar adoption and electricity tariffs

- Facets: rooftop solar / residential photovoltaic / residential pv, adopt / install / deploy, tariff / price / net meter
- 2 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 26.95s.
- Paper: [Rooftop Solar Framework for New Residential Housing Developments in Saudi Arabia](<https://doi.org/10.21203/rs.3.rs-11270821/v1>)
- Paper: [The potential of urban distributed solar energy in transition economies: The case of Beirut city.](<https://pubmed.ncbi.nlm.nih.gov/33581459/>)

### 50. Peak electricity demand and household air conditioning

- Facets: peak demand / peak load, air condition / cooling, household / residential
- 1 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.5s.
- Paper: [Air conditioning and the future electricity system in Great Britain.](<https://europepmc.org/articles/PMC7619388>)

### 51. Reading fluency and text-to-speech support for dyslexic students

- Facets: dyslex, text to speech / read aloud / speech synthes, read / fluency
- 2 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 32.84s.
- Paper: [Characteristics of scenario text reading fluency in middle school students with poor reading skills*](<http://www.eksss.org/archive/view_article?doi=10.13064/KSSS.2024.16.3.039>)
- Paper: [Using Repeated- Reading and Listening –While- Reading via Text-To- Speech APPs. in Developing Fluency and Comprehension](<https://www.sciedupress.com/journal/index.php/wjel/article/view/21552>)

### 52. Retrieval practice in introductory psychology courses

- Facets: retrieval practice / testing effect / practice test, psycholog, course / student / class
- 4 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27.23s.
- Paper: [U-Behavior: a method to promote spaced and interleaved retrieval practice in challenging undergraduate microbiology and biomedical sciences courses.](<https://europepmc.org/articles/PMC13436915>)
- Paper: [A longitudinal multisite study of the efficacy of retrieval and spaced practice in introductory psychology.](<https://doi.apa.org/doi/10.1037/stl0000206>)
- Paper: [No interleaved advantage for retrieval practice in introductory psychology: A translational study.](<https://doi.apa.org/doi/10.1037/stl0000469>)

### 53. Peer instruction in introductory physics

- Facets: peer instruction / peer discussion, physics, introduct / student / course
- 11 close papers, 0 abstract-linked gaps or questions and 1 close datasets. Service run took 28.38s.
- Paper: [Enhancing students’ ability to apply introductory undergraduate physics concepts using a hybrid teacher-peer instruction](<https://iopscience.iop.org/article/10.1088/1361-6404/ae4843>)
- Paper: [MO‐D‐303A‐03: Peer Instruction in the Teaching of An Introductory Medical Physics Course](<https://aapm.onlinelibrary.wiley.com/doi/10.1118/1.3182226>)
- Paper: [Evaluating the Effectiveness of Modified Peer Instruction in Large Introductory Physics Classes](<https://rshare.library.torontomu.ca/articles/report/Evaluating_the_Effectiveness_of_Modified_Peer_Instruction_in_Large_Introductory_Physics_Classes/21977009/1>)
- Dataset: [TEAM-BASED LEARNING FOR DEVELOPING COMMUNICATIVE COMPETENCE IN AN UNDERGRADUATE ELECTROMAGNETISM COURSE: A METHODOLOGICAL FRAMEWORK](<https://zenodo.org/records/24051284>) · cc-by-4.0

### 54. Coding workshops for older adult learners

- Facets: coding / programming / computational thinking, older adult / senior / elder, workshop / teach / learn
- 1 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23s.
- Paper: [Reach more reluctant adult learners with low‐cost technology workshops](<https://onlinelibrary.wiley.com/doi/10.1002/nsr.30454>)

### 55. Bilingual education and math achievement

- Facets: bilingual / dual language / dual immersion, math / numeracy, achieve / perform / outcome
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27.48s.

### 56. Rubric-based grading in university writing courses

- Facets: rubric / criteria based, writ, university / college / undergraduate, grad / assess
- 2 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.84s.
- Paper: [Ungrading in a third-year biology laboratory indicates positive student results without loss of outcomes.](<https://europepmc.org/articles/PMC13898460>)
- Paper: [Development and evaluation of a simple structured rubric for grading short answer questions.](<https://pubmed.ncbi.nlm.nih.gov/42790071/>)

### 57. Adaptive reading exercises for primary school students

- Facets: adaptive / personalized / differentiated, read / literacy, primary school / elementary / child
- 0 close papers, 0 abstract-linked gaps or questions and 1 close datasets. Service run took 27.44s.
- Dataset: [METHODOLOGY FOR DEVELOPING AN AI-BASED ADAPTIVE EXERCISE SYSTEM FOR MOTHER TONGUE INSTRUCTION IN PRIMARY EDUCATION](<https://zenodo.org/records/21289071>) · cc-by-4.0

### 58. Feedback timing in online courses

- Facets: feedback, timing / delay / immediate, online / digital / e learning, cours / learn
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27.78s.

### 59. Multilingual subtitle use in second language listening

- Facets: subtitle / caption, second language / foreign language / l2, listen / comprehension
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27.44s.

### 60. Library makerspaces and undergraduate learning

- Facets: makerspace / maker space / fabrication lab, librar, undergraduate / universit / college, learn / skill
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.75s.

### 61. Public transit fare abolition and ridership

- Facets: transit / bus / transport, fare free / free fare / zero fare / fare abolition, ridership / passenger / travel
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27.14s.

### 62. Food accessibility in rural communities

- Facets: food access / food desert / food environment, rural, communit / household / resident
- 2 close papers, 0 abstract-linked gaps or questions and 1 close datasets. Service run took 21.22s.
- Paper: [Restoring One Health: The Impact of Food Safety Legislation on Bison as an Indigenous Food Source in Western Canada](<https://doi.org/10.21203/rs.3.rs-11279688/v1>)
- Paper: [A Novel Low-Cost, Recyclable, Easy-to-Build Robot Blimp For Transporting Supplies in Hard-to-Reach Locations](<https://arxiv.org/abs/2309.06682>)
- Dataset: [Foot-and-Mouth Disease (FMD) Vaccine Market Survey at Agro-Veterinary Stores in Rural and Peri-urban Areas of Nigeria](<https://dataverse.harvard.edu/citation?persistentId=doi:10.7910/DVN/AJKGNS>) · cc0-1.0

### 63. Digital public services and older adults

- Facets: digital / online / e government, public servic / government servic, older adult / senior / elder
- 7 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 31.88s.
- Paper: [Invisible Digital Care Work: Formal and Informal Proxy Use of Patient-Facing Digital Health Services for Older Adults-An Integrative Review.](<https://doi.org/10.1111/phn.70219>)
- Paper: [Smart older adults care system adoption, social capital, and mental health among community-dwelling older adults in China: a cross-sectional survey and agent-based simulation study](<https://www.ncbi.nlm.nih.gov/pmc/articles/PMC13856937/?tool=EBI>)
- Paper: [Trends and Disparities in Telehealth Use for Mental Health Treatment Among US Adults From 2022 to 2024 Using Nationally Representative Data: Repeated Cross-Sectional Study.](<https://europepmc.org/articles/PMC13895572>)
- Gap candidate: [Author-reported uncertainty in Perceived changes in digital service use and life satisfaction among older adults during the COVID-19 pandemic.](<https://europepmc.org/articles/PMC13912372>)

### 64. Housing affordability and commuting distance

- Facets: housing / rent, afford / price / cost, commut / travel distance
- 0 close papers, 0 abstract-linked gaps or questions and 1 close datasets. Service run took 20.67s.
- Dataset: [The Time Tax of Distance: Housing Affordability and Commuting Burdens in the Capital Region](<https://dataverse.harvard.edu/citation?persistentId=doi:10.7910/DVN/N8RETC>) · cc0-1.0

### 65. Public parks and neighborhood income inequality

- Facets: park / green spac, income / socioeconom / depriv, neighborhood / urban / city, inequal / dispar / access
- 1 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 26.62s.
- Paper: [Neighborhood factors and the geography of type 2 diabetes in Malaysia: an ecological based geospatial modelling study.](<https://europepmc.org/articles/PMC13555919>)

### 66. Rural broadband and small business formation

- Facets: broadband / internet access, rural, small business / entrepreneur / firm / startup / start up
- 5 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27s.
- Paper: [Formation of Small Rural Business in the Republic of Belarus](<https://prs.sggw.edu.pl/article/view/5073>)
- Paper: [Federal Broadband Investment and Rural Business Formation: Evidence from Rejected Applicants](<https://www.ssrn.com/abstract=6916092>)
- Paper: [FORMATION AND REALIZATION OF SMALL BUSINESS DEVELOPMENT IN RURAL AREAS](<http://business-navigator.ks.ua/journals/2020/57_2020/15.pdf>)

### 67. Remote work and downtown retail foot traffic

- Facets: remote work / telework / work from home, downtown / city center / central business, retail / foot traffic / pedestrian
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.14s.

### 68. Public bike lanes and commuter cycling

- Facets: bike lane / cycling infrastructure / cycle lane, commut / journey to work, bicycl / bike / cycling
- 7 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.27s.
- Paper: [People Protected Bike Lanes: Global Expansion of an Emergent Cycling Demonstration](<https://findingspress.org/article/128446-people-protected-bike-lanes-global-expansion-of-an-emergent-cycling-demonstration>)
- Paper: [Bloor Bike Lanes: Assessing The Economic Impact Of Bike Lanes In The Planning Of A 21st Century Street](<https://rshare.library.ryerson.ca/articles/thesis/Bloor_Bike_Lanes_Assessing_The_Economic_Impact_Of_Bike_Lanes_In_The_Planning_Of_A_21st_Century_Street/14668677/1>)
- Paper: [Effectiveness and equity impacts of town-wide cycling initiatives in England: a longitudinal, controlled natural experimental study.](<https://pubmed.ncbi.nlm.nih.gov/24075196/>)

### 69. Community-led participatory budgeting outcomes

- Facets: participatory budget, communit / citizen, outcome / impact / spend / allocat
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23s.

### 70. Digital accessibility of municipal websites

- Facets: accessib / wcag, municipal / local government / city government, website / web portal
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.27s.

### 71. Retrieval augmented generation citation accuracy

- Facets: retrieval augmented / rag, citation / source attribution, accuracy / correctness / faithful / ground
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.2s.

### 72. Low-resource speech recognition for accented English

- Facets: speech recognition / asr, accent, english, low resource / limited data / few shot
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23s.

### 73. Comparing BM25 and dense retrieval for scientific search

- Facets: bm25 / sparse retriev, dense retriev / embedding, scientific / scholarly / academic, retriev / search
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.69s.

### 74. Question answering over scientific tables

- Facets: question answer / qa, table / tabular, scientific / scholarly / research paper
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.48s.

### 75. Document layout analysis for digitized manuscripts

- Facets: layout analy / document segmentation / page segmentation, manuscript / historical document, digitiz / scan / imag
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.86s.

### 76. Image captioning for museum collections

- Facets: image caption / image description, museum / heritage / art collection
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.2s.

### 77. Multilingual entity linking for historical archives

- Facets: entity link / entity disambiguation, multilingual / cross lingual, historical / archive / heritage
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.69s.

### 78. Interactive visualizations for exploring biodiversity data

- Facets: visualization / visualisation / dashboard, biodiversity / species occurrence, interact / explor
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.48s.

### 79. Recommender systems for academic papers

- Facets: recommend / suggestion, academic paper / scholarly / scientific paper / publication
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.66s.

### 80. Version identification in scholarly metadata

- Facets: version / preprint, scholarly / bibliographic / publication, metadata / identif / dedup / link
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.17s.

### 81. Telehealth access for rural older adults

- Facets: telehealth / telemedicine / virtual care, rural, older adult / elder / senior, access / use / utiliz
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.81s.

### 82. Patient portal use and health literacy

- Facets: patient portal / electronic patient record, health literacy / digital literacy, use / engag / adopt / access
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.27s.

### 83. Wearable sensors for measuring walking speed in older adults

- Facets: wearable / accelerometer / inertial sensor, walk / gait, speed / velocity, older adult / elder
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.12s.

### 84. Noise exposure and sleep in urban apartment buildings

- Facets: noise / sound, sleep, urban / apartment / residential
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.94s.

### 85. Emergency department crowding and waiting times

- Facets: emergency department / emergency room, crowd / overcrowd, wait / delay / length of stay
- 11 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 22.92s.
- Paper: [Wearable Biosensors Increase Vital Sign Acquisition in Emergency Department Waiting Room Patients During Crowding](<https://escholarship.org/uc/item/5dd3h606>)
- Paper: [The Impact of a Clinical Nurse Specialist in Emergency Medicine on Patient Satisfaction and Waiting Times in the Emergency Department](<https://journalofmedical.org/articles/179>)
- Paper: [ASSOCIATIONS BETWEEN EMERGENCY DEPARTMENT CROWDING, PATIENT WAITING TIMES, AND NURSING TRIAGE WORKLOAD: EVIDENCE FROM A NATIONAL HOSPITAL-BASED SURVEY IN THE UNITED STATES](<https://actainnovations.com/index.php/pub/article/view/3437>)
- Gap candidate: [Author-reported future direction in Wearable Biosensors Increase Vital Sign Acquisition in Emergency Department Waiting Room Patients During Crowding](<https://escholarship.org/uc/item/5dd3h606>)

### 86. Outdoor green space and physical activity among adolescents

- Facets: green space / park / greenspace, physical activity / exercise, adolescen / teen / youth
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.38s.

### 87. Dietary survey nonresponse and measurement bias

- Facets: dietary / food intake / nutrition, survey / questionnaire, nonresponse / non response / bias
- 12 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.95s.
- Paper: [Do Sequential Mixed-Mode Surveys Decrease Nonresponse Bias, Measurement Error Bias, and Total Bias? An Experimental Study](<https://academic.oup.com/jssam/article/7/4/545/5288348>)
- Paper: [The Effect of Survey Mode on Data Quality: Disentangling Nonresponse and Measurement Error Bias](<https://www.semanticscholar.org/paper/8b8913637916066246da7775364e7f5e04d59127>)
- Paper: [Effects of Nonresponse, Measurement, and Coverage Bias in Survey Estimates of Voting](<https://onlinelibrary.wiley.com/doi/10.1111/ssqu.12935>)

### 88. Accessibility of vaccination clinics by public transit

- Facets: vaccin / immuniz, clinic / site / cent, access / travel, transit / public transport
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 24.06s.

### 89. Primary care appointment reminders and attendance

- Facets: primary care / general practice, remind / sms / text messag, attend / no show / missed appoint
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.3s.

### 90. Open datasets for rehabilitation exercise assessment

- Facets: rehabilitat / physiotherap / physical ther, exercise / movem, assess / evaluat / dataset / benchmark
- 1 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.56s.
- Paper: [X-AQA: Unifying Action Quality Assessment with Multimodal Large Language Models and Multi-Domain Learning](<https://arxiv.org/abs/2611.28548>)

### 91. Spanish-language migration narratives in digital archives

- Facets: spanish / hispan / español, migrat / immigr / migración, narrat / story / oral histor, digital / archiv
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.55s.

### 92. Women authors in eighteenth-century printed catalogs

- Facets: women / female, author / writer, eighteenth / 18th, catalog / bibliograph / print
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.42s.

### 93. Digitizing oral histories in community archives

- Facets: oral histor / oral tradition, communit, archiv / digitiz / digitis
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.55s.

### 94. Museum visitor wayfinding and multilingual signage

- Facets: museum, wayfind / navigation / signag, multilingual / translation / bilingual
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.38s.

### 95. Digital restitution of cultural heritage collections

- Facets: digital / virtual, restitution / repatriation, cultural heritage / museum / collection
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.3s.

### 96. Accent variation in spontaneous spoken French

- Facets: accent / pronunciat / phonetic, spontaneous / conversation / spoken, french / français
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.44s.

### 97. Comment les arbres urbains réduisent-ils la chaleur ?

- Facets: arbre / urban tree / canop / street tree / urban forest, chaleur / heat / temperatur / températur, urbain / urban / cit / ville
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.42s.

### 98. Efectos de la sequía sobre el rendimiento del maíz

- Facets: sequía / sequia / drought / water stress, rendimiento / yield, maíz / maiz / maize / corn
- 6 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.55s.
- Paper: [Efecto de la selección recurrente por sequía sobre el rendimiento y características agronómicas de líneas S1 de maíz (Zea mays L.) evaluadas en tres ambientes de Centro América, 1989](<https://www.semanticscholar.org/paper/086c985239a1f5848160c17dd85264345e425eab>)
- Paper: [EFECTOS DE LA SELECCION FAMILIAL SOBRE LA FLORACION Y COMPONENTES DE RENDIMIENTO EN MAIZ](<https://www.semanticscholar.org/paper/61a66c934700445e0e4ca528cda8a8364026e03a>)
- Paper: [El impacto de la sequía en la producción agrícola española](<https://www.semanticscholar.org/paper/5409d724d31c8257bbb69f4c6c58cbe5b6df1205>)

### 99. Self-supervised learning

- Facets: self supervised / self-supervised, learn / representation / pretrain
- 54 close papers, 6 abstract-linked gaps or questions and 3 close datasets. Service run took 17.97s.
- Paper: [Adaptive self-supervised learning for sequential recommendation.](<https://pubmed.ncbi.nlm.nih.gov/39089151/>)
- Paper: [Learning generalizable agents via self-supervised exploration.](<https://pubmed.ncbi.nlm.nih.gov/40618470/>)
- Paper: [Self-Supervised Learning for Molecular Property Prediction: Methods, Multimodal Insights, and Benchmark Comparisons.](<https://pubmed.ncbi.nlm.nih.gov/42473865/>)
- Gap candidate: [Author-reported limitation in Adaptive self-supervised learning for sequential recommendation.](<https://pubmed.ncbi.nlm.nih.gov/39089151/>)
- Gap candidate: [Author-reported limitation in Adaptive self-supervised learning for sequential recommendation.](<https://pubmed.ncbi.nlm.nih.gov/39089151/>)
- Gap candidate: [Author-reported uncertainty in To Compress or Not to Compress-Self-Supervised Learning and Information Theory: A Review.](<https://pubmed.ncbi.nlm.nih.gov/38539763/>)
- Dataset: [dd12345789/Self-Supervised_RL](<https://huggingface.co/datasets/dd12345789/Self-Supervised_RL>) · cc-by-nc-4.0
- Dataset: [introvoyz041/Additive-Manufacturing-Self-Supervised-Learning-Coaxial-DED-Process-Zone-Imaging](<https://huggingface.co/datasets/introvoyz041/Additive-Manufacturing-Self-Supervised-Learning-Coaxial-DED-Process-Zone-Imaging>) · mit
- Dataset: [Supplementary file 1_Deep learning framework for leaf disease detection in precision agriculture utilizing self supervised deep learning approach.zip](<https://frontiersin.figshare.com/articles/dataset/Supplementary_file_1_Deep_learning_framework_for_leaf_disease_detection_in_precision_agriculture_utilizing_self_supervised_deep_learning_approach_zip/35312251>) · license unreported

### 100. What can studies tell us about nighttime bus accessibility for wheelchair users?

- Facets: night / evening / overnight, bus / public transit, wheelchair / mobility / disab, access
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 12.64s.

## Comparison on topics with provider responses in both captures

The same scoring rules and current evidence analysis were applied to both captures. This subset excludes topics without a response in either run. The provider mix may still differ.

| Feature | Paired topics | Earlier capture | Current capture |
|---|---:|---:|---:|
| Papers | 37 | 5.9 | 6.0 |
| Research gaps | 37 | 1.1 | 0.7 |
| Comparison | 37 | 2.7 | 3.0 |
| Datasets | 30 | 1.9 | 1.5 |
