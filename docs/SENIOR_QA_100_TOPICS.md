# Awork.Re senior QA audit — 100 live topics

## Results at a glance

- Overall research output: **3.4/10** across 100 topics.
- Papers: **6.1/10**. 66/100 topics had an app-screened close paper. 169/189 sampled titles and abstracts covered every predeclared facet.
- Gap discovery: **1.1/10**. 27/100 topics surfaced an excerpt-linked candidate or study question from the deterministic abstract pipeline.
- Comparison: **2.9/10**. 38/100 topics had two selected papers with at least one linked comparison field each.
- Dataset discovery: **1.4/10**. 20/100 topics had an app-screened close dataset. 36/45 sampled dataset records covered every predeclared facet.
- No provider completed successfully in 28 literature cases and 36 dataset cases.
- 11 cases exceeded 60s by audit wall clock. They remain in the ratings. Across the 89 cases lasting at most 60s, average overall score was 3.6/10 and median elapsed time was 21.9s. The capture contained large host timing interruptions, so a product tail-latency figure is not reported.

## Feature QA

Frontend type checking passed. The automated suites passed 72 frontend and 81 backend tests. Browser checks used the running app and sampled desktop, 768px tablet, and 390px phone layouts. Scores in this table are functional tester judgments. The 100-topic output scores above use the separate checklist below.

| Feature | Rating /10 | What passed and what reduced the rating |
|---|---:|---|
| Landing page, FAQ, mobile drawer and workspace navigation | 9 | Shared navigation, FAQ via keyboard, and workspace tabs worked. The comparison scrolled inside its own region without widening the phone page. |
| Topic intake and search controls | 8 | Direct and guided intake worked. Automated checks cover validation, cancellation and history-off confirmation. Input limits differ between the homepage and assistant. |
| Paper filters and details | 8 | An unmatched filter showed an honest empty state. The paper details modal showed provider provenance and dismissed with Escape. The results score is lower because of coverage and ordering. |
| Research gap workflow | 6 | Source excerpts, save/filter, and distinct study-question labels worked. Abstract-only analysis yielded linked candidates on 27/100 topics. A link to a source does not guarantee the excerpt supports the full claim. |
| Comparison workflow | 7 | The matrix displayed reported fields and saved a report that survived reload. The phone experience required sideways scrolling. CSV download contents were outside the live browser check. |
| Dataset workflow | 7 | Crop yield returned close records, and shortlisting persisted across reload. Empty catalog coverage remains the main problem. |
| Guided assistant | 7 | Crop yield returned 104 close papers, 8 gaps or study questions, and 16 datasets. **See more research gaps** opened the correct workspace. The action remained disabled while the final step ran even when partial results were already visible. |
| Workspace assistant and local model | 5 | The live SLM reply linked sources and preserved the study-question distinction. It also appended a minority-class sentiment-analysis excerpt that did not address the SLM efficiency question. |
| Saved research and session recovery | 8 | The history list, opening a saved session, and dismissal of New analysis worked live. Automated checks cover deletion safeguards, interruption recovery and older storage formats. A complete browser backup round-trip was not verified. |
| Contact form | 8 | Required fields and malformed email were checked live. Automated checks cover saving receipts, failure and retry. The production contact inbox was not used. |
| Keyboard accessibility | 7 | FAQ interaction, dialog dismissal and automated checks passed. A focused text field has no dedicated visual focus marker beyond its caret. Full screen-reader coverage was outside this pass. |
| Failure handling | 7 | Tests cover typed errors, timeout, retry, cancellation and preserving partial results. Real provider failures still caused substantial losses in output coverage under load. |

## Release blockers and retests

1. **Provider availability and fallback.** During the bounded bulk run, no literature provider completed successfully on 28 topics and no dataset repository completed successfully on 36. The shortened timeout profile and host interruptions contributed. These are audit observations and do not estimate production uptime. The UI should clearly distinguish an uncompleted search from a completed search with no close match.
2. **Gap and assistant grounding.** Only 27 of the 100 abstract scans surfaced a source-linked candidate or question. The live SLM assistant appended sentiment-analysis evidence about minority classes to an on-device efficiency answer. Supplemental evidence needs to pass the same topical checks as the primary answer.
3. **Comparability.** Only 38 topics had two selected papers with at least one linked comparison field each. Before giving a comparison, the app should explain when the studies lack compatible methods, outcomes or units.
4. **Dataset coverage.** Only 20 topics yielded a close catalog record. Catalog matches and task benchmarks serve different needs. For on-device SLMs, task-quality datasets should stay separate from measurements of latency, memory or power on hardware.
5. **Narrow intent and multilingual ranking.** The SLM case scored 10/10 on lexical paper coverage, but its leading hit focused on collision prediction. This illustrates why a term checklist overstates fit when a neighboring task shares the same model family and deployment setting.

Three zero-paper cases were rerun through the restarted app’s API using normal provider settings. These spot checks are separate from the original 100-topic ratings.

| Topic | Close papers in bulk run | Close papers in live retest | What the retest showed |
|---|---:|---:|---|
| Solar panel recycling methods | 0 | 18 of 51 | The leading three focused on solar panel recycling. The bulk zero did not reproduce. |
| Efectos de la sequía sobre el rendimiento del maíz | 0 | 11 of 32 | Spanish-language results returned. The third title covered maize agronomy more broadly than drought and yield. |
| Accessibility of online exams for blind students | 0 | 7 of 39 | Top titles addressed accessible distance learning. They did not establish coverage of online exams from their titles. |

**Release verdict:** The application runs, but I would hold a public launch on research quality. Passing the software suites does not establish reliable retrieval or evidence quality across normal user topics.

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
| 1 | Small Language Models (SLMs): Evaluating the performance and efficiency of lightweight AI models on resource-constrained devices. | 10.0 | 3.3 | 6.0 | 0.0 | **5.7** | [Collision Prediction Using Small Language Models on Edge Devices for Autonomous Vehicles](<https://doi.org/10.1109/ic-aida68291.2026.11564418>) |
| 2 | Crop yield prediction | 10.0 | 0.0 | 7.3 | 7.4 | **6.6** | [An interaction regression model for crop yield prediction](<https://doi.org/10.1038/s41598-021-97221-7>) / [hkaman/california-crop-yield-benchmark](<https://huggingface.co/datasets/hkaman/california-crop-yield-benchmark>) |
| 3 | Urban trees and heat exposure | 10.0 | 8.0 | 6.0 | 3.3 | **7.6** | [Street trees provide an opportunity to mitigate urban heat and reduce risk of high heat exposure](<https://doi.org/10.1038/s41598-024-51921-y>) / [Towards climate-responsible tree positioning: detailed effects of trees on heat exposure in complex urban environments](<https://zenodo.org/records/10797800>) |
| 4 | School start times and student sleep | 10.0 | 8.0 | 7.3 | 0.0 | **7.1** | [Delayed school start-times and adolescent sleep duration: A systematic umbrella review](<https://doi.org/10.1016/j.smrv.2026.102379>) |
| 5 | Solar panel recycling methods | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 6 | Electric vehicle charging station placement | 10.0 | 0.0 | 6.0 | 0.0 | **4.9** | [A Data-Driven Approach for Optimizing Early-Stage Electric Vehicle Charging Station Placement](<https://doi.org/10.1109/tii.2023.3245633>) |
| 7 | Building energy demand forecasting | 10.0 | 0.0 | 3.3 | 5.2 | **5.5** | [Explainable Machine Learning and Rule-Based Decision Support for Building Energy Prediction and Renewable-Aware Grid Demand Estimation](<https://doi.org/10.22541/authorea.15009479/v1>) / [Data supporting "Predicting the energy demand of buildings during triad peaks in GB"](<https://research-data.cardiff.ac.uk/articles/dataset/Data_supporting_Predicting_the_energy_demand_of_buildings_during_triad_peaks_in_GB_/27052042>) |
| 8 | Bike sharing demand prediction | 10.0 | 0.0 | 6.0 | 2.2 | **5.3** | [Bike-Sharing Demand Prediction at Community Level under COVID-19 Using Deep Learning](<https://doi.org/10.3390/s22031060>) / [t22000t/bike-sharing-tabular](<https://huggingface.co/datasets/t22000t/bike-sharing-tabular>) |
| 9 | Urban flood mapping with satellite imagery | 10.0 | 2.2 | 4.7 | 0.0 | **5.3** | [Mapping Urban Flash Flood Damage Using High-Resolution Satellite Imagery](<https://doi.org/10.21203/rs.3.rs-11039001/v1>) |
| 10 | Mangrove restoration and carbon storage | 10.0 | 0.0 | 7.3 | 9.7 | **7.0** | [Mangrove restoration elevates local carbon storage but changes centennial-scale carbon burial dynamics](<https://doi.org/10.5194/oos2025-224>) / [Data_Sheet_1_Enhancement effects of mangrove restoration on blue carbon storage in Qinzhou Bay.doc](<https://frontiersin.figshare.com/articles/dataset/Data_Sheet_1_Enhancement_effects_of_mangrove_restoration_on_blue_carbon_storage_in_Qinzhou_Bay_doc/25156718>) |
| 11 | Soil organic carbon mapping | 10.0 | 2.2 | 6.0 | 8.9 | **7.2** | [Open Remote Sensing Data in Digital Soil Organic Carbon Mapping: A Review](<https://doi.org/10.3390/agriculture14071005>) / [Divergent environmental drivers reveal global vulnerability of soil organic carbon fractions](<https://zenodo.org/records/21847475>) |
| 12 | Rainfall variability and maize yield | 10.0 | 0.0 | 6.0 | 0.0 | **4.9** | [Effects of Spatial and Temporal Rainfall Variability on Maize Yields in Ndhiwa Sub-County, Kenya](<https://jsre.jkuat.ac.ke/index.php/jsre/article/view/267>) |
| 13 | Remote sensing of lake surface temperature | 10.0 | 0.0 | 2.0 | 10.0 | **6.3** | [Spatio-temporal Modelling of Remote-sensing Lake Surface Water Temperature Data](<http://eprints.gla.ac.uk/169858/1/169858.pdf>) / [An integrated dataset of daily lake surface water temperature over Tibetan Plateau](<https://zenodo.org/records/6637526>) |
| 14 | Public transit accessibility for wheelchair users | 10.0 | 0.0 | 6.0 | 0.0 | **4.9** | [Ramps remain a barrier to safe wheelchair user transit bus ingress/egress](<https://doi.org/10.1080/17483107.2019.1604824>) |
| 15 | Open educational resources and textbook costs | 10.0 | 0.0 | 2.0 | 3.3 | **5.0** | [Open Educational Resources Adoption Reduces Textbook Costs without Sacrificing Student Performance in Business and Economics Courses at a Community College](<https://doi.org/10.37256/ser.4120231842>) / [ZTC Degree Feasibility Study: Deidentified Survey Dataset](<https://zenodo.org/records/23599194>) |
| 16 | Formative feedback in undergraduate mathematics | 10.0 | 0.0 | 4.7 | 0.0 | **4.7** | [Feedback without marks: a mixed-methods study of optional formative problem sheets in first-year undergraduate mathematics](<https://doi.org/10.35542/osf.io/7r4td_v1>) |
| 17 | Second language vocabulary through spaced repetition | 10.0 | 0.0 | 2.0 | 9.3 | **6.2** | [Enhancing Vocabulary Acquisition in Second Language Learners through Self-Regulation, Spaced Repetition, and Cognitive Load Management Strategies](<https://doi.org/10.9734/bpi/lleru/v9/6355>) / [EFFECTIVE STRATEGIES FOR MEMORIZING NEW VOCABULARY IN ENGLISH LANGUAGE LEARNING](<https://zenodo.org/records/15717358>) |
| 18 | Household food waste measurement | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 19 | Microplastics in freshwater sediment | 10.0 | 0.0 | 4.7 | 6.3 | **6.0** | [Protocol for extraction and analysis of microplastics in freshwater, sediment, and fish samples](<https://doi.org/10.1016/j.xpro.2025.104057>) / [Methodology for extraction of microplastics associated with sediments from freshwater environments](<https://scielo.figshare.com/articles/dataset/Methodology_for_extraction_of_microplastics_associated_with_sediments_from_freshwater_environments/19923727>) |
| 20 | Seasonal electricity consumption in households | 10.0 | 1.8 | 3.3 | 0.0 | **4.9** | [Forecasting Household Electricity Consumption by Seasonal Autoregressive Integrated Moving Average (SARIMA) Method](<https://doi.org/10.55324/josr.v4i7.2669>) |
| 21 | Sentiment analysis of film reviews | 10.0 | 0.0 | 4.7 | 9.7 | **6.6** | [A Systematic Review - Sentiment Analysis Based on Movie Review](<https://doi.org/10.48175/ijarsct-29495>) / [Lais/Sentiment-Analysis-on-Movie-Reviews](<https://huggingface.co/datasets/Lais/Sentiment-Analysis-on-Movie-Reviews>) |
| 22 | Optical character recognition for historical newspapers | 10.0 | 0.0 | 2.0 | 0.0 | **4.3** | [Evaluating the Accuracy of Optical Character Recognition of Historical Newspapers Published in Colonial Lagos](<https://komazawa-u.repo.nii.ac.jp/records/2012328>) |
| 23 | Air quality near schools and road traffic | 10.0 | 0.0 | 6.0 | 0.0 | **4.9** | [Air pollution from road traffic near schools and its impact on the physical and psycho-cognitive health of schoolchildren](<https://doi.org/10.56334/sei/9.2.14>) |
| 24 | Open access publishing in humanities | 10.0 | 0.0 | 2.0 | 10.0 | **6.3** | [The Humanities and Open-Access Publishing](<https://doi.org/10.1057/9781137361356_11>) / [Journal Selection Factors and Opinions about Open Access of Austrian Researchers in the Humanities and Social Sciences](<https://zenodo.org/records/17824>) |
| 25 | Income inequality and public library access | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 26 | Endangered language documentation and speech recognition | 10.0 | 0.0 | 4.7 | 0.0 | **4.7** | [Highland Puebla Nahuatl Speech Translation Corpus for Endangered Language Documentation](<https://doi.org/10.18653/v1/2021.americasnlp-1.7>) |
| 27 | Municipal composting and methane emissions | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 28 | Green roofs and stormwater runoff | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 29 | Accessibility of online exams for blind students | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 30 | Battery degradation in electric buses | 6.7 | 0.0 | 3.3 | 0.0 | **3.2** | [Advancing electric bus transit system optimization with bus rotation across routes.](<https://europepmc.org/articles/PMC12827050>) |
| 31 | Urban heat islands and cool pavements | 7.8 | 0.0 | 1.7 | 0.0 | **3.4** | [What the World Studies, Invents and Reports About Urban Heat](<https://doi.org/10.20944/preprints202609.2322.v1>) |
| 32 | Rain gardens for removing nutrients from stormwater | 10.0 | 5.3 | 2.0 | 0.0 | **5.6** | [Nutrient Removal by Halloysite-Amended Mineral Matrices and Heavy Metal Retention in Rain Gardens Under Dynamic Hydraulic Flow Conditions](<https://doi.org/10.3390/ma19163466>) |
| 33 | Climate change and alpine snowpack | 10.0 | 2.2 | 6.0 | 10.0 | **7.5** | [An impact analysis of enhanced-greenhouse climate change on the Australian alpine snowpack](<http://hdl.handle.net/11343/229556>) / [Dataset of "Resource waves across snowpacks and alpine vegetation extend seasonal resource availability in alpine ecosystems"](<https://figshare.com/articles/dataset/Dataset_of_Resource_waves_across_snowpacks_and_alpine_vegetation_extend_seasonal_resource_availability_in_alpine_ecosystems_/32494254>) |
| 34 | Seagrass restoration and carbon sequestration | 10.0 | 2.2 | 4.7 | 0.0 | **5.3** | [Ecological outcomes of seagrass restoration in the Bohai Sea: Five-year shifts in sediment carbon, microbial diversity, and macrobenthic communities underscore the need for long-term monitoring.](<https://pubmed.ncbi.nlm.nih.gov/40179574/>) |
| 35 | Measuring drought stress in grapes with remote sensing | 2.2 | 0.0 | 1.6 | 0.0 | **1.1** | [A Crop Water Stress Index for Hazelnuts Using Low-Cost Infrared Thermometers.](<https://europepmc.org/articles/PMC11644836>) |
| 36 | Pollinator habitat in field margins | 10.0 | 2.7 | 6.0 | 9.7 | **7.5** | [Selected flowering plants as a habitat for pollinators and natural enemies in field margins of a watermelon crop—implications for crop yield](<https://doi.org/10.1080/09670874.2022.2055194>) / [Selected flowering plants as a habitat for pollinators and natural enemies in field margins of a watermelon crop—implications for crop yield](<https://tandf.figshare.com/articles/dataset/Selected_flowering_plants_as_a_habitat_for_pollinators_and_natural_enemies_in_field_margins_of_a_watermelon_crop_implications_for_crop_yield/19425233>) |
| 37 | Flood forecasting in ungauged basins | 10.0 | 1.8 | 4.7 | 4.4 | **6.0** | [Neural network flash flood forecasting : generalizing to ungauged basins](<https://imt-mines-ales.hal.science/hal-02510794>) / [Code and data: Unit-hydrograph velocity in ungauged flat basins: a depth-based screen, a hydraulic-model check and design floods for the Punpun River, India](<https://zenodo.org/records/25317234>) |
| 38 | Sea level rise and coastal wetland migration | 10.0 | 1.8 | 3.3 | 0.0 | **4.9** | [Networked shorelines: A review of vulnerability interactions between human adaptation to sea level rise and wetland migration](<https://europepmc.org/article/AGR/IND609301694>) |
| 39 | Mapping wildfire recovery using satellite imagery | 3.3 | 0.0 | 2.3 | 0.0 | **1.7** | [CalFireSegNet: a lightweight hybrid attention-transformer network for post-wildfire building footprint change analysis using high-resolution satellite imagery.](<https://europepmc.org/articles/PMC13482386>) |
| 40 | Agricultural irrigation efficiency with soil moisture sensors | 10.0 | 5.0 | 4.7 | 3.3 | **6.6** | [Smart Irrigation Based on Soil Moisture Sensors with Photovoltaic Energy for Efficient Agricultural Water Management: A Systematic Literature Review](<https://doi.org/10.3390/engproc2025107017>) / [THEORETICAL AND PRACTICAL FOUNDATIONS OF DEVELOPMENT OF SMART IRRIGATION SYSTEMS BASED ON ARTIFICIAL INTELLIGENCE AND IOT TECHNOLOGIES](<https://zenodo.org/records/19199326>) |
| 41 | Second-life electric vehicle batteries for grid storage | 10.0 | 4.4 | 6.0 | 0.0 | **6.0** | [Electrical and Thermal Performance Evaluations for Repurposed Electric Vehicle Batteries in Second Life Electricity Grid Energy Storage](<https://hdl.handle.net/10222/84995>) |
| 42 | Heat pumps in cold climates | 10.0 | 0.0 | 2.0 | 0.0 | **4.3** | [Potential and Feasibility Study of Sewer Based Heat Recovery Energy Systems for Urban University Campus in Cold Climates](<https://doi.org/10.20944/preprints202601.0263.v1>) |
| 43 | Offshore wind turbine maintenance scheduling | 8.9 | 0.0 | 3.3 | 0.0 | **4.1** | [Mother-Daughter Vessel Operation and Maintenance Routing Optimization for Offshore Wind Farms Using Restructuring Particle Swarm Optimization.](<https://pubmed.ncbi.nlm.nih.gov/39329558/>) |
| 44 | Thermal comfort in naturally ventilated classrooms | 10.0 | 4.0 | 4.7 | 3.0 | **6.3** | [A REVIEW BASED STUDY ON THERMAL COMFORT OF NATURALLY VENTILATED CLASSROOMS](<https://doi.org/10.29121/shodhkosh.v5.i1.2024.3702>) / [Thermal comfort and IAQ conditions of naturally ventilated classrooms during the Covid-19 pandemic](<https://scielo.figshare.com/articles/dataset/Thermal_comfort_and_IAQ_conditions_of_naturally_ventilated_classrooms_during_the_Covid-19_pandemic/21076205>) |
| 45 | Embodied carbon in mass timber construction | 10.0 | 4.4 | 4.7 | 0.0 | **5.8** | [Concurrent Modeling of Embodied Carbon and Construction Costs for Mass Timber Construction](<https://doi.org/10.1061/9780784485279.018>) |
| 46 | Structural health monitoring using vibration sensors | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 47 | Recycled aggregate concrete strength prediction | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 48 | Hydrogen storage in salt caverns | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 49 | Residential rooftop solar adoption and electricity tariffs | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 50 | Peak electricity demand and household air conditioning | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 51 | Reading fluency and text-to-speech support for dyslexic students | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 52 | Retrieval practice in introductory psychology courses | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 53 | Peer instruction in introductory physics | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 54 | Coding workshops for older adult learners | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 55 | Bilingual education and math achievement | 10.0 | 0.0 | 6.0 | 0.0 | **4.9** | [Effects Of Self Contained, Independent Learning Plan And Integrated Education Programs On Achievement In Reading And Math For Punjabi-English K-3 Bilingual Students](<https://scholarlycommons.pacific.edu/cgi/viewcontent.cgi?article=4346&context=uop_etds>) |
| 56 | Rubric-based grading in university writing courses | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 57 | Adaptive reading exercises for primary school students | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 58 | Feedback timing in online courses | 10.0 | 0.0 | 6.0 | 0.0 | **4.9** | [Fighting for the Users: Using Action Research to Examine the Impact of Sustained Dialogue Through Effective Instructor Feedback on Student Satisfaction in an Online Undergraduate Course: A Dissertation in Practice](<https://scholarcommons.sc.edu/etd/5609>) |
| 59 | Multilingual subtitle use in second language listening | 6.7 | 0.0 | 2.0 | 0.0 | **3.0** | [Subtitling New Media: Audiovisual Translation and Second Language Vocabulary Acquisition](<http://hdl.handle.net/10379/3979>) |
| 60 | Library makerspaces and undergraduate learning | 10.0 | 0.0 | 3.3 | 0.0 | **4.5** | [Cultivating Inclusive Learning: Assessing Self-Guided Resources in Library Makerspaces For Diverse Student Populations](<https://doi.org/10.17615/psdv-rv28>) |
| 61 | Public transit fare abolition and ridership | 9.5 | 0.0 | 4.7 | 0.0 | **4.5** | [Fare-Free Public Transport Schemes and Their Effects on Ridership, Mode Shift and Equity: A Systematic Review](<https://doi.org/10.62486/tms2024129>) |
| 62 | Food accessibility in rural communities | 8.9 | 0.0 | 7.3 | 0.0 | **4.7** | [Rural Community Gardens Capacity to Increase Accessibility and Affordability of Healthy Foods in Alabama](<https://doi.org/10.21767/2577-0586.100044>) |
| 63 | Digital public services and older adults | 8.9 | 0.0 | 4.8 | 2.2 | **4.7** | [Digital Divide in Older Adults’ Access to Public Services: A Systematic Literature Review](<https://doi.org/10.52316/jap.v22i2.1074>) / [Digital exclusion of older adults and primary care facility density in Chilean communes: data and code](<https://zenodo.org/records/25722574>) |
| 64 | Housing affordability and commuting distance | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 65 | Public parks and neighborhood income inequality | 10.0 | 4.0 | 4.7 | 0.0 | **5.7** | [Income and Racial Disparities in Access to Public Parks and Private Recreation Facilities](<https://doi.org/10.1016/j.amepre.2007.09.030>) |
| 66 | Rural broadband and small business formation | 6.7 | 0.0 | 1.3 | 0.0 | **2.9** | [Government involvement and learning in business model experimentation: NGA deployment in rural areas in the Netherlands](<https://www.econstor.eu/bitstream/10419/169479/1/Lelie-et-al.pdf>) |
| 67 | Remote work and downtown retail foot traffic | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 68 | Public bike lanes and commuter cycling | 7.8 | 0.0 | 3.4 | 0.0 | **3.6** | [ความปลอดภัยของทางเดินเท้าและเส้นทางจักรยานในการเข้าถึงสวนสาธารณะ ในกรุงเทพมหานครและปริมณฑล Safety of Pedestrian and Bike Trail Accessing to Parks in Bangkok and Vicinities](<https://so04.tci-thaijo.org/index.php/archkmitl/article/view/65060>) |
| 69 | Community-led participatory budgeting outcomes | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 70 | Digital accessibility of municipal websites | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 71 | Retrieval augmented generation citation accuracy | 10.0 | 6.2 | 7.3 | 9.7 | **8.6** | [Retrieval-Augmented Generation and Bibliography-Guided Prompting Add Citations but Not Accuracy in Clinical Knowledge Assessment Dataset](<https://doi.org/10.5281/zenodo.22821345>) / [Retrieval-Augmented Generation and Bibliography-Guided Prompting Add Citations but Not Accuracy in Clinical Knowledge Assessment Dataset](<https://zenodo.org/records/22821346>) |
| 72 | Low-resource speech recognition for accented English | 10.0 | 2.3 | 4.7 | 0.0 | **5.3** | [Multi-pass Training and Cross-information Fusion for Low-resource End-to-end Accented Speech Recognition](<https://doi.org/10.21437/interspeech.2023-142>) |
| 73 | Comparing BM25 and dense retrieval for scientific search | 9.2 | 0.0 | 4.7 | 0.0 | **4.4** | [Context-Aware Search for Environmental Data Using Dense Retrieval](<https://doi.org/10.3390/ijgi13110380>) |
| 74 | Question answering over scientific tables | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 75 | Document layout analysis for digitized manuscripts | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 76 | Image captioning for museum collections | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 77 | Multilingual entity linking for historical archives | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 78 | Interactive visualizations for exploring biodiversity data | 10.0 | 0.0 | 2.0 | 0.0 | **4.3** | [Phinch: An interactive, exploratory data visualization framework for –Omic datasets](<https://doi.org/10.1101/009944>) |
| 79 | Recommender systems for academic papers | 5.0 | 0.0 | 1.7 | 8.2 | **3.9** | [Recommender Systems in Health Professions Education: Protocol for a Scoping Review.](<https://europepmc.org/articles/PMC12411800>) / [Multi-Stakeholder Challenges and Opportunities of News Recommender Systems in Newsrooms: A Comparative Systematic Literature Review](<https://zenodo.org/records/14720116>) |
| 80 | Version identification in scholarly metadata | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 81 | Telehealth access for rural older adults | 10.0 | 4.7 | 4.7 | 0.0 | **5.9** | [Planning Telehealth for Older Adults With Atrial Fibrillation in Rural Communities: Understanding Stakeholder Perspectives.](<https://pubmed.ncbi.nlm.nih.gov/29460639/>) |
| 82 | Patient portal use and health literacy | 8.9 | 5.3 | 4.7 | 0.0 | **5.6** | [Associations of Health Literacy and eHealth Literacy With Patient Portal Access and Use: Systematic Review.](<https://europepmc.org/articles/PMC13774912>) |
| 83 | Wearable sensors for measuring walking speed in older adults | 10.0 | 0.0 | 4.7 | 0.0 | **4.7** | [A Walking Speed Measurement System Using PIR Sensors for Early Detection of Pre-Frailty](<https://doi.org/10.1109/bmeicon53485.2021.9745244>) |
| 84 | Noise exposure and sleep in urban apartment buildings | 10.0 | 0.0 | 6.0 | 0.0 | **4.9** | [Noise Levels Associated with Urban Land Use](<https://doi.org/10.1007/s11524-012-9721-7>) |
| 85 | Emergency department crowding and waiting times | 10.0 | 7.8 | 7.3 | 0.0 | **7.0** | [THE EFFECTIVENESS OF DIGITAL PATIENT FLOW MANAGEMENT SYSTEMS IN REDUCING EMERGENCY DEPARTMENT WAITING TIMES AND HOSPITAL OVERCROWDING: A SYSTEMATIC REVIEW](<https://doi.org/10.62441/actainnovations.vi.7113>) |
| 86 | Outdoor green space and physical activity among adolescents | 10.0 | 1.8 | 7.3 | 0.0 | **5.5** | [Context-Specific Outdoor Time and Physical Activity among School-Children Across Gender and Age: Using Accelerometers and GPS to Advance Methods](<https://doi.org/10.3389/fpubh.2014.00020>) |
| 87 | Dietary survey nonresponse and measurement bias | 4.4 | 0.0 | 1.3 | 0.0 | **2.0** | [The Missing Drink: Nonresponse and data quality in mail surveys on alcohol consumption](<https://pure.eur.nl/en/publications/9ee76d11-2487-4251-8767-bf2c9c36ee4b>) |
| 88 | Accessibility of vaccination clinics by public transit | 5.8 | 1.7 | 1.8 | 0.0 | **3.0** | [Queueing Models and Assessment Tools for Improving Mass Dispensing and Vaccination Clinic Planning](<http://hdl.handle.net/1903/3567>) |
| 89 | Primary care appointment reminders and attendance | 10.0 | 6.7 | 7.3 | 0.0 | **6.8** | [Can Text Messages Improve Attendance to Primary Care Appointments in Underserved Populations?](<https://doi.org/10.1353/hpu.2016.0157>) |
| 90 | Open datasets for rehabilitation exercise assessment | 10.0 | 2.7 | 4.7 | 0.0 | **5.4** | [Assessing Human Motion During Exercise Using Machine Learning: A Literature Review](<https://doi.org/10.1109/access.2022.3198935>) |
| 91 | Spanish-language migration narratives in digital archives | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 92 | Women authors in eighteenth-century printed catalogs | 5.8 | 0.0 | 1.8 | 0.0 | **2.6** | [From Culinary Practice to Printed Text: The Eighteenth-Century Language of London Cookbooks](<https://doi.org/10.2478/ewcp-2021-0001>) |
| 93 | Digitizing oral histories in community archives | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 94 | Museum visitor wayfinding and multilingual signage | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 95 | Digital restitution of cultural heritage collections | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 96 | Accent variation in spontaneous spoken French | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 97 | Comment les arbres urbains réduisent-ils la chaleur ? | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 98 | Efectos de la sequía sobre el rendimiento del maíz | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |
| 99 | Self-supervised learning | 10.0 | 8.0 | 7.3 | 0.0 | **7.1** | [Adaptive self-supervised learning for sequential recommendation.](<https://pubmed.ncbi.nlm.nih.gov/39089151/>) |
| 100 | What can studies tell us about nighttime bus accessibility for wheelchair users? | 0.0 | 0.0 | 0.0 | 0.0 | **0.0** | — |

## Provider response counts

| Provider or catalog | Status counts |
|---|---|
| arxiv | error: 4, ok: 31, rate_limited: 3, timeout: 62 |
| crossref | error: 4, ok: 40, rate_limited: 11, timeout: 45 |
| DataCite | error: 4, ok: 2, timeout: 94 |
| europe_pmc | error: 4, ok: 37, partial: 5, timeout: 54 |
| Figshare | error: 4, ok: 60, timeout: 36 |
| Harvard Dataverse | error: 4, rate_limited: 56, timeout: 40 |
| Hugging Face | error: 4, ok: 61, timeout: 35 |
| Kaggle | not_configured: 100 |
| openalex | error: 4, ok: 50, partial: 7, rate_limited: 1, timeout: 38 |
| pubmed | error: 4, ok: 25, partial: 7, rate_limited: 21, timeout: 43 |
| semantic_scholar | error: 4, ok: 1, rate_limited: 62, timeout: 33 |
| unpaywall | not_configured: 100 |
| Zenodo | error: 7, ok: 53, timeout: 40 |

## Ranked result samples

### 1. Small Language Models (SLMs): Evaluating the performance and efficiency of lightweight AI models on resource-constrained devices.

- Facets: small language model / slm / lightweight language model / compact language model, edge / on-device / resource-constrained / mobile / embedded
- 25 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 37.56s.
- Paper: [Collision Prediction Using Small Language Models on Edge Devices for Autonomous Vehicles](<https://doi.org/10.1109/ic-aida68291.2026.11564418>)
- Paper: [DVFS for Small Language Model Inference on Mobile Edge Devices](<https://doi.org/10.1109/tmc.2026.3738470>)
- Paper: [Estimating the Carbon Footprint of Small Language Models Powering Edge Device Applications](<https://doi.org/10.1109/aixset62544.2024.00034>)
- Question: [How reproducible are on-device energy measurements?](<https://doi.org/10.1109/aixset62544.2024.00034>)

### 2. Crop yield prediction

- Facets: crop / maize / wheat / rice, yield, predict / forecast / estimat
- 40 close papers, 0 abstract-linked gaps or questions and 16 close datasets. Service run took 32.55s.
- Paper: [An interaction regression model for crop yield prediction](<https://doi.org/10.1038/s41598-021-97221-7>)
- Paper: [Crop Yield Prediction Using Deep Neural Networks](<https://doi.org/10.3389/fpls.2019.00621>)
- Paper: [A CNN-RNN Framework for Crop Yield Prediction](<https://doi.org/10.3389/fpls.2019.01750>)
- Dataset: [hkaman/california-crop-yield-benchmark](<https://huggingface.co/datasets/hkaman/california-crop-yield-benchmark>) · license unreported
- Dataset: [0x365/crop-yield-eu](<https://huggingface.co/datasets/0x365/crop-yield-eu>) · cc-by-4.0
- Dataset: [Contrasting effects of landscape composition on crop yield mediated by specialist herbivores](<https://zenodo.org/records/4995454>) · cc-zero

### 3. Urban trees and heat exposure

- Facets: tree / canopy / forest / greening, heat / thermal / temperature
- 8 close papers, 4 abstract-linked gaps or questions and 1 close datasets. Service run took 27.11s.
- Paper: [Street trees provide an opportunity to mitigate urban heat and reduce risk of high heat exposure](<https://doi.org/10.1038/s41598-024-51921-y>)
- Paper: [Role of urban trees in mitigating pedestrian heat exposure across diverse climates](<https://hdl.handle.net/11143/24105>)
- Paper: [Urban Trees and Human Health: A Scoping Review](<http://dx.doi.org/10.3390/ijerph17124371>)
- Gap candidate: [Author-reported future direction in Street trees provide an opportunity to mitigate urban heat and reduce risk of high heat exposure](<https://doi.org/10.1038/s41598-024-51921-y>)
- Gap candidate: [Author-reported future direction in Role of urban trees in mitigating pedestrian heat exposure across diverse climates](<https://hdl.handle.net/11143/24105>)
- Gap candidate: [Potential gap in geographic transferability](<https://hdl.handle.net/11143/24105>)
- Dataset: [Towards climate-responsible tree positioning: detailed effects of trees on heat exposure in complex urban environments](<https://zenodo.org/records/10797800>) · cc-by-4.0

### 4. School start times and student sleep

- Facets: school / adolescent / student, start / timing / schedule, sleep
- 22 close papers, 4 abstract-linked gaps or questions and 0 close datasets. Service run took 13.95s.
- Paper: [Delayed school start-times and adolescent sleep duration: A systematic umbrella review](<https://doi.org/10.1016/j.smrv.2026.102379>)
- Paper: [Delayed school start times to improve sleep duration and mitigate depression in adolescents: a systematic review and meta-analysis.](<https://pubmed.ncbi.nlm.nih.gov/42449039/>)
- Paper: [Adolescent sleep health and school start times: Setting the research agenda for California and beyond. A research summit summary.](<https://pubmed.ncbi.nlm.nih.gov/34991996/>)
- Gap candidate: [Author-reported uncertainty in Delayed school start times to improve sleep duration and mitigate depression in adolescents: a systematic review and meta-analysis.](<https://pubmed.ncbi.nlm.nih.gov/42449039/>)
- Gap candidate: [Author-reported future direction in Start Later, Sleep Later: School Start Times and Adolescent Sleep in Homeschool Versus Public/Private School Students](<https://doi.org/10.1080/15402002.2014.963584>)
- Gap candidate: [Author-reported future direction in School-Based Sleep Education Programs for Short Sleep Duration in Adolescents: A Systematic Review and Meta-Analysis.](<https://pubmed.ncbi.nlm.nih.gov/28463450/>)

### 5. Solar panel recycling methods

- Facets: solar / photovoltaic, recycl / recover / end-of-life
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.39s.

### 6. Electric vehicle charging station placement

- Facets: electric vehicle / charging, station / charger, placement / location / siting / allocation
- 27 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 33.64s.
- Paper: [A Data-Driven Approach for Optimizing Early-Stage Electric Vehicle Charging Station Placement](<https://doi.org/10.1109/tii.2023.3245633>)
- Paper: [Combining the optimization of electric vehicle charging station placement and charge scheduling](<https://doi.org/10.1016/j.apenergy.2026.128638>)
- Paper: [Electric Vehicle Charging Station Placement for Urban Public Bus Systems](<https://doi.org/10.1109/tits.2016.2563166>)

### 7. Building energy demand forecasting

- Facets: building, energy / load / power, forecast / predict / estimat
- 6 close papers, 0 abstract-linked gaps or questions and 2 close datasets. Service run took 23.61s.
- Paper: [Explainable Machine Learning and Rule-Based Decision Support for Building Energy Prediction and Renewable-Aware Grid Demand Estimation](<https://doi.org/10.22541/authorea.15009479/v1>)
- Paper: [Privacy-Preserving Federated Learning for Building Energy Forecasting: A Differential Privacy Analysis of Aggregation Strategies](<https://doi.org/10.20944/preprints202608.1257.v1>)
- Paper: [SMARTEN v2.0: A Scalable Framework for Multiscale Energy Forecasting in Interconnected Buildings Toward Smarter Grid Management](<https://doi.org/10.21203/rs.3.rs-10922744/v1>)
- Dataset: [Data supporting "Predicting the energy demand of buildings during triad peaks in GB"](<https://research-data.cardiff.ac.uk/articles/dataset/Data_supporting_Predicting_the_energy_demand_of_buildings_during_triad_peaks_in_GB_/27052042>) · license unreported
- Dataset: [Zenodo-ML/Hourly-Building-Energy-Demand-Profiles-Germany](<https://huggingface.co/datasets/Zenodo-ML/Hourly-Building-Energy-Demand-Profiles-Germany>) · other

### 8. Bike sharing demand prediction

- Facets: bike / bicycle / bikeshar, demand / usage / ridership, predict / forecast / estimat
- 16 close papers, 0 abstract-linked gaps or questions and 1 close datasets. Service run took 14.38s.
- Paper: [Bike-Sharing Demand Prediction at Community Level under COVID-19 Using Deep Learning](<https://doi.org/10.3390/s22031060>)
- Paper: [A bike-sharing demand prediction model based on Spatio-Temporal Graph Convolutional Networks](<https://doi.org/10.7717/peerj-cs.2391>)
- Paper: [Bike Sharing Demand Prediction based on Knowledge Sharing across Modes: A Graph-based Deep Learning Approach](<https://doi.org/10.1109/itsc55140.2022.9922276>)
- Dataset: [t22000t/bike-sharing-tabular](<https://huggingface.co/datasets/t22000t/bike-sharing-tabular>) · cc-by-4.0

### 9. Urban flood mapping with satellite imagery

- Facets: flood, urban / city, satellite / remote sensing / sentinel
- 20 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 23.69s.
- Paper: [Mapping Urban Flash Flood Damage Using High-Resolution Satellite Imagery](<https://doi.org/10.21203/rs.3.rs-11039001/v1>)
- Paper: [Patch Similarity Convolutional Neural Network for Urban Flood Extent Mapping Using Bi-Temporal Satellite Multispectral Imagery](<https://doi.org/10.3390/rs11212492>)
- Paper: [Flood detection and mapping through multi-resolution sensor fusion: integrating UAV optical imagery and satellite SAR data](<https://doi.org/10.1080/19475705.2025.2493225>)
- Gap candidate: [Potential gap in longer follow-up](<https://doi.org/10.1038/s41467-025-60973-1>)

### 10. Mangrove restoration and carbon storage

- Facets: mangrove, restor / rehabilit, carbon
- 17 close papers, 0 abstract-linked gaps or questions and 4 close datasets. Service run took 20.83s.
- Paper: [Mangrove restoration elevates local carbon storage but changes centennial-scale carbon burial dynamics](<https://doi.org/10.5194/oos2025-224>)
- Paper: [Restoration enhances carbon storage in mangroves after hurricane impacts](<https://doi.org/10.3389/fmars.2025.1722651>)
- Paper: [Restoration patterns and influencing factors for the vegetation structure and carbon storage in mangroves converted from abandoned ponds](<https://doi.org/10.1016/j.gecco.2025.e03430>)
- Dataset: [Data_Sheet_1_Enhancement effects of mangrove restoration on blue carbon storage in Qinzhou Bay.doc](<https://frontiersin.figshare.com/articles/dataset/Data_Sheet_1_Enhancement_effects_of_mangrove_restoration_on_blue_carbon_storage_in_Qinzhou_Bay_doc/25156718>) · license unreported
- Dataset: [Mangrove diversity enhances plant biomass production and carbon storage in Hainan Island, China](<https://zenodo.org/records/4433156>) · cc-zero
- Dataset: [Data from: Global patterns of tree stem growth and stand aboveground wood production in mangrove forests](<https://zenodo.org/records/4933747>) · cc-zero

### 11. Soil organic carbon mapping

- Facets: soil, organic carbon / carbon stock, map / spatial / estimat
- 21 close papers, 1 abstract-linked gaps or questions and 7 close datasets. Service run took 21.01s.
- Paper: [Open Remote Sensing Data in Digital Soil Organic Carbon Mapping: A Review](<https://doi.org/10.3390/agriculture14071005>)
- Paper: [Artificial intelligence for soil organic carbon prediction, mapping, and monitoring: a systematic review of methods, validation, and interpretability](<https://doi.org/10.1186/s13717-026-00769-3>)
- Paper: [GlobalSoilMap for Soil Organic Carbon Mapping and Modeling](<https://hal.science/hal-01604217>)
- Gap candidate: [Author-reported future direction in Open Remote Sensing Data in Digital Soil Organic Carbon Mapping: A Review](<https://doi.org/10.3390/agriculture14071005>)
- Dataset: [Divergent environmental drivers reveal global vulnerability of soil organic carbon fractions](<https://zenodo.org/records/21847475>) · cc-by-4.0
- Dataset: [Long time-series (2020-2100) high-resolution (1km) multi-scenario and multi-depth soil organic carbon dataset in China](<https://zenodo.org/records/10164674>) · cc-by-4.0
- Dataset: [Maps of soil organic carbon stocks in Brazil](<https://zenodo.org/records/6397568>) · cc-by-4.0

### 12. Rainfall variability and maize yield

- Facets: rain / precipitation / drought, maize / corn, yield
- 21 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.7s.
- Paper: [Effects of Spatial and Temporal Rainfall Variability on Maize Yields in Ndhiwa Sub-County, Kenya](<https://jsre.jkuat.ac.ke/index.php/jsre/article/view/267>)
- Paper: [RELATIONSHIP BETWEEN RAINFALL VARIABILITY AND MAIZE YIELD IN APA LOCAL GOVERNMENT AREA OF BENUE STATE, NIGERIA](<https://doi.org/10.56572/gjoee.2024.37.2.0002>)
- Paper: [Assessment of the Impact of Rainfall Variability on Maize Yields in Semi-Arid Kenya: Insights from Stochastic Weather Generation and Crop Modeling](<https://doi.org/10.22541/essoar.15002562/v1>)

### 13. Remote sensing of lake surface temperature

- Facets: lake, temperature / thermal, remote sensing / satellite / landsat
- 22 close papers, 0 abstract-linked gaps or questions and 3 close datasets. Service run took 21.12s.
- Paper: [Spatio-temporal Modelling of Remote-sensing Lake Surface Water Temperature Data](<http://eprints.gla.ac.uk/169858/1/169858.pdf>)
- Paper: [Progress of remote sensing inversion research on surface temperature of lakes and reservoirs](<http://dx.doi.org/10.61935/acetr.2.1.2024.p600>)
- Paper: [Remote Sensing of the Surface Temperature of the Great Salt Lake](<https://digitalcommons.usu.edu/runoff/2006/AllAbstracts/16>)
- Dataset: [An integrated dataset of daily lake surface water temperature over Tibetan Plateau](<https://zenodo.org/records/6637526>) · cc-by-4.0
- Dataset: [Satellite-ground synchronous in-situ dataset of water optical parameters and surface temperature for typical lakes in China](<https://zenodo.org/records/13777017>) · cc-by-4.0
- Dataset: [Data for: A persistent submesoscale frontal slick: A novel marker of the mesoscale flow field in a large lake (Lake Geneva)](<https://zenodo.org/records/7199358>) · cc-by-4.0

### 14. Public transit accessibility for wheelchair users

- Facets: transit / bus / transport / rail, wheelchair / disab / mobility, access
- 9 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.12s.
- Paper: [Ramps remain a barrier to safe wheelchair user transit bus ingress/egress](<https://doi.org/10.1080/17483107.2019.1604824>)
- Paper: [The Rights Model of Disabilities and Shanghai Rail Transit - Current Wheelchair Accessibility in Shanghai Rail Transit](<https://trid.trb.org/view/1127247>)
- Paper: [Manual wheelchair propulsion on ramp slopes encountered when boarding public transit buses](<https://doi.org/10.1080/17483107.2018.1465602>)

### 15. Open educational resources and textbook costs

- Facets: open educational / open textbook / oer, cost / afford / save / price
- 23 close papers, 0 abstract-linked gaps or questions and 1 close datasets. Service run took 21.09s.
- Paper: [Open Educational Resources Adoption Reduces Textbook Costs without Sacrificing Student Performance in Business and Economics Courses at a Community College](<https://doi.org/10.37256/ser.4120231842>)
- Paper: [Tips for Sources of Cost-Free and Open Educational Resources to Reduce Textbook Costs in IT Courses](<https://doi.org/10.1145/3349266.3351359>)
- Paper: [Cost-savings achieved in two semesters through the adoption of open educational resources](<https://doi.org/10.19173/irrodl.v15i2.1700>)
- Dataset: [ZTC Degree Feasibility Study: Deidentified Survey Dataset](<https://zenodo.org/records/23599194>) · cc-by-nc-sa-4.0

### 16. Formative feedback in undergraduate mathematics

- Facets: feedback / formative / assessment, math / calculus, undergraduate / university / college
- 9 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.81s.
- Paper: [Feedback without marks: a mixed-methods study of optional formative problem sheets in first-year undergraduate mathematics](<https://doi.org/10.35542/osf.io/7r4td_v1>)
- Paper: [Formative assessment of proof comprehension in undergraduate mathematics: Affordances of iterative lecturer feedback](<https://hal.science/hal-02422668>)
- Paper: [Grasping criteria for success: engaging undergraduate students in formative feedback by means of digital peer workshops](<https://doi.org/10.1093/teamat/hrac012>)

### 17. Second language vocabulary through spaced repetition

- Facets: vocabulary / word / lexical, spaced / spacing / spaced-repetition
- 17 close papers, 0 abstract-linked gaps or questions and 3 close datasets. Service run took 21.06s.
- Paper: [Enhancing Vocabulary Acquisition in Second Language Learners through Self-Regulation, Spaced Repetition, and Cognitive Load Management Strategies](<https://doi.org/10.9734/bpi/lleru/v9/6355>)
- Paper: [Enhancing Second Language Vocabulary Acquisition through Self-Regulation, Spaced Repetition, and Cognitive Load Management Strategies](<https://doi.org/10.9734/ajess/2025/v51i21762>)
- Paper: [Factors Affecting in Consciously Improving Vocabulary with a Spaced Repetition System](<https://doi.org/10.1504/ijsse.2024.138349>)
- Dataset: [EFFECTIVE STRATEGIES FOR MEMORIZING NEW VOCABULARY IN ENGLISH LANGUAGE LEARNING](<https://zenodo.org/records/15717358>) · license unreported
- Dataset: [EFFECTIVE STRATEGIES FOR MEMORIZING NEW VOCABULARY IN ENGLISH LANGUAGE LEARNING](<https://zenodo.org/records/15738747>) · license unreported
- Dataset: [The Role of Mobile-Assisted Language Learning in Enhancing EFL Learners' Vocabulary Development: A Critical Review of Opportunities, Challenges, and Pedagogical Implications](<https://zenodo.org/records/25015474>) · cc-by-4.0

### 18. Household food waste measurement

- Facets: household / domestic / consumer, food waste, measur / estimat / quantif / composition
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.44s.

### 19. Microplastics in freshwater sediment

- Facets: microplastic, freshwater / river / lake / stream, sediment
- 18 close papers, 0 abstract-linked gaps or questions and 2 close datasets. Service run took 21.34s.
- Paper: [Protocol for extraction and analysis of microplastics in freshwater, sediment, and fish samples](<https://doi.org/10.1016/j.xpro.2025.104057>)
- Paper: [Microplastics in freshwater sediment in the Indo-Sri Lankan region: a review of methodologies](<https://doi.org/10.1186/s43591-025-00123-y>)
- Paper: [Burial of microplastics in freshwater sediments facilitated by iron-organo flocs](<https://doi.org/10.1038/s41598-021-02748-4>)
- Dataset: [Methodology for extraction of microplastics associated with sediments from freshwater environments](<https://scielo.figshare.com/articles/dataset/Methodology_for_extraction_of_microplastics_associated_with_sediments_from_freshwater_environments/19923727>) · license unreported
- Dataset: [Including Impacts of Microplastics and Cellulosic Microfibers in Marine Water and Sediments in Life Cycle Assessment](<https://zenodo.org/records/18561652>) · cc-by-4.0

### 20. Seasonal electricity consumption in households

- Facets: season / winter / summer / temperature, electricity / energy / power, household / residential / domestic
- 10 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 21.16s.
- Paper: [Forecasting Household Electricity Consumption by Seasonal Autoregressive Integrated Moving Average (SARIMA) Method](<https://doi.org/10.55324/josr.v4i7.2669>)
- Paper: [Influence of Natural Parameters and Human Behaviour on Household Electricity Consumption: Analysis of Seasonal and Non-Seasonal Periods](<https://doi.org/10.21608/msamsj.2025.370150.1093>)
- Paper: [Analyzing Electricity Consumption in Apartment Households in Hanoi, Vietnam](<https://doi.org/10.1109/eee-am66675.2025.11473821>)
- Gap candidate: [Author-reported uncertainty in Dynamic linear modeling of monthly electricity demand in Japan: Time variation of electricity conservation effect.](<https://pubmed.ncbi.nlm.nih.gov/29708988/>)

### 21. Sentiment analysis of film reviews

- Facets: sentiment / opinion, film / movie / imdb / cinema, review
- 22 close papers, 0 abstract-linked gaps or questions and 9 close datasets. Service run took 21.44s.
- Paper: [A Systematic Review - Sentiment Analysis Based on Movie Review](<https://doi.org/10.48175/ijarsct-29495>)
- Paper: [Comparative Analysis of Machine Learning Algorithms for Sentiment Analysis in Film Reviews](<https://doi.org/10.56578/ataiml030301>)
- Paper: [Croatian Film Review Dataset (Cro-FiReDa): A Sentiment Annotated Dataset of Film Reviews](<http://dx.doi.org/10.18653/v1/2023.bsnlp-1.4>)
- Dataset: [Lais/Sentiment-Analysis-on-Movie-Reviews](<https://huggingface.co/datasets/Lais/Sentiment-Analysis-on-Movie-Reviews>) · license unreported
- Dataset: [Sentiment analysis in Galaxy with IMDB movie review dataset](<https://zenodo.org/records/4477881>) · cc-by-4.0
- Dataset: [Datasets for Sentiment Analysis](<https://zenodo.org/records/10157504>) · cc-by-4.0

### 22. Optical character recognition for historical newspapers

- Facets: ocr / character recognition / text recognition, newspaper / press / gazette, historic / archive / heritage
- 10 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.55s.
- Paper: [Evaluating the Accuracy of Optical Character Recognition of Historical Newspapers Published in Colonial Lagos](<https://komazawa-u.repo.nii.ac.jp/records/2012328>)
- Paper: [Optical character recognition quality affects subjective user perception of historical newspaper clippings](<https://doi.org/10.1108/jd-01-2023-0002>)
- Paper: [Research Agenda for Historical and Multilingual Optical Character Recognition](<http://hdl.handle.net/2047/D20297452>)

### 23. Air quality near schools and road traffic

- Facets: air quality / pollut / particulate / no2, school, traffic / road / vehicle
- 6 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.94s.
- Paper: [Air pollution from road traffic near schools and its impact on the physical and psycho-cognitive health of schoolchildren](<https://doi.org/10.56334/sei/9.2.14>)
- Paper: [Traffic and Meteorological Impacts on Near-Road Air Quality: Summary of Methods and Trends from the Raleigh Near-Road Study](<https://doi.org/10.3155/1047-3289.58.7.865>)
- Paper: [Health Impacts of Road Traffic near School – a Narrative Review](<https://doi.org/10.51253/pafmj.v75i1.11620>)

### 24. Open access publishing in humanities

- Facets: open access / oa publishing, humanities / arts / history / literature
- 17 close papers, 0 abstract-linked gaps or questions and 7 close datasets. Service run took 21.78s.
- Paper: [The Humanities and Open-Access Publishing](<https://doi.org/10.1057/9781137361356_11>)
- Paper: [Landscapes of Research: Perceptions of Open Access (OA) Publishing in the Arts and Humanities](<http://dx.doi.org/10.3390/publications3020065>)
- Paper: [Open Access monographic publishing in the humanities](<https://doi.org/10.3233/isu-2010-0611>)
- Dataset: [Journal Selection Factors and Opinions about Open Access of Austrian Researchers in the Humanities and Social Sciences](<https://zenodo.org/records/17824>) · cc-by-4.0
- Dataset: [Austrian Science Fund (FWF) Open Access Compliance Monitoring 2024](<https://zenodo.org/records/15690324>) · cc-by-4.0
- Dataset: [Data from the OPERAS business models survey on open access books](<https://zenodo.org/records/7685020>) · cc-by-4.0

### 25. Income inequality and public library access

- Facets: income / poverty / socioeconomic / inequal, librar, access / use / distribution
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.08s.

### 26. Endangered language documentation and speech recognition

- Facets: endangered / low resource, language, speech / audio
- 10 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 24.36s.
- Paper: [Highland Puebla Nahuatl Speech Translation Corpus for Endangered Language Documentation](<https://doi.org/10.18653/v1/2021.americasnlp-1.7>)
- Paper: [Speech Recognition for Endangered and Extinct Samoyedic languages](<http://hdl.handle.net/10138/341030>)
- Paper: [Building Speech Recognition Systems for Language Documentation: The CoEDL Endangered Language Pipeline and Inference System (ELPIS)](<https://doi.org/10.21437/sltu.2018-43>)

### 27. Municipal composting and methane emissions

- Facets: compost / organic waste, methane / greenhouse gas
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 19.14s.

### 28. Green roofs and stormwater runoff

- Facets: green roof / vegetated roof, stormwater / runoff
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 27.67s.

### 29. Accessibility of online exams for blind students

- Facets: exam / assessment, blind / visual impair / screen reader, online / digital
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 26.67s.

### 30. Battery degradation in electric buses

- Facets: batter, degrad / aging / ageing / health, bus / transit
- 2 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 29.58s.
- Paper: [Advancing electric bus transit system optimization with bus rotation across routes.](<https://europepmc.org/articles/PMC12827050>)
- Paper: [Operational Risks and Constraints in the Electrification of an Urban Bus Route: A Case Study of Pardubice, Czechia](<https://doi.org/10.20944/preprints202611.0735.v1>)

### 31. Urban heat islands and cool pavements

- Facets: urban heat / heat island, pavement / asphalt / albedo, cool / temperatur
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.39s.
- Paper: [What the World Studies, Invents and Reports About Urban Heat](<https://doi.org/10.20944/preprints202609.2322.v1>)
- Paper: [Site-Engineered Corundum-Structured Aesthetic Composites for Alleviating Heat Accumulation to Mitigate Urban Heat Islands.](<https://europepmc.org/articles/PMC13155059>)
- Paper: [Assessing the Impact of Cool Roofs on Health and Wellbeing: A Scoping Review.](<https://europepmc.org/articles/PMC13541873>)

### 32. Rain gardens for removing nutrients from stormwater

- Facets: rain garden / bioretention / biofiltration, stormwater / runoff, nutrient / nitrogen / phosphor
- 15 close papers, 2 abstract-linked gaps or questions and 0 close datasets. Service run took 25.36s.
- Paper: [Nutrient Removal by Halloysite-Amended Mineral Matrices and Heavy Metal Retention in Rain Gardens Under Dynamic Hydraulic Flow Conditions](<https://doi.org/10.3390/ma19163466>)
- Paper: [Activated Carbon and Diatomite as Filtration Materials for Nutrient Removal from Stormwater](<https://doi.org/10.3390/ma18204742>)
- Paper: [Development and Evaluation of a Biphasic Rain Garden for Stormwater Runoff Management](<http://rave.ohiolink.edu/etdc/view?acc_num=osu1268061826>)
- Gap candidate: [Author-reported future direction in Interactive effect of temperature and plant species on nitrogen cycling and treatment in stormwater biofiltration systems.](<https://pubmed.ncbi.nlm.nih.gov/35364143/>)
- Gap candidate: [Author-reported uncertainty in Interactive effect of temperature and plant species on nitrogen cycling and treatment in stormwater biofiltration systems.](<https://pubmed.ncbi.nlm.nih.gov/35364143/>)

### 33. Climate change and alpine snowpack

- Facets: climate / warming, alpine / mountain, snowpack / snow cover / snow water
- 21 close papers, 1 abstract-linked gaps or questions and 7 close datasets. Service run took 25.5s.
- Paper: [An impact analysis of enhanced-greenhouse climate change on the Australian alpine snowpack](<http://hdl.handle.net/11343/229556>)
- Paper: [Climate warming impacts on alpine snowpacks in western North America](<https://hdl.handle.net/10133/186>)
- Paper: [Effects of snowpack changes on functional traits and reproductive allocation of four perennial plants in an alpine meadow](<https://doi.org/10.1186/s12870-025-06855-6>)
- Gap candidate: [Author-reported uncertainty in Effects of snowpack changes on functional traits and reproductive allocation of four perennial plants in an alpine meadow](<https://doi.org/10.1186/s12870-025-06855-6>)
- Dataset: [Dataset of "Resource waves across snowpacks and alpine vegetation extend seasonal resource availability in alpine ecosystems"](<https://figshare.com/articles/dataset/Dataset_of_Resource_waves_across_snowpacks_and_alpine_vegetation_extend_seasonal_resource_availability_in_alpine_ecosystems_/32494254>) · cc-by-4.0
- Dataset: [Dataset of "Resource waves across snowpacks and alpine vegetation extend seasonal resource availability in alpine ecosystems"](<https://figshare.com/articles/dataset/Dataset_of_Resource_waves_across_snowpacks_and_alpine_vegetation_extend_seasonal_resource_availability_in_alpine_ecosystems_/32494254/1>) · cc-by-4.0
- Dataset: [Data from: Experimentally induced low flows indicate climate change may shrink trophic niches of mountain-stream predators](<https://datadryad.org/dataset/doi:10.5061/dryad.jdfn2z3pj>) · cc0-1.0

### 34. Seagrass restoration and carbon sequestration

- Facets: seagrass, restor / rehabilit, carbon / sequestrat
- 12 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 25.25s.
- Paper: [Ecological outcomes of seagrass restoration in the Bohai Sea: Five-year shifts in sediment carbon, microbial diversity, and macrobenthic communities underscore the need for long-term monitoring.](<https://pubmed.ncbi.nlm.nih.gov/40179574/>)
- Paper: [Threshold effect of seagrass transplantation density on blue carbon sequestration.](<https://pubmed.ncbi.nlm.nih.gov/41289835/>)
- Paper: [Seagrass restoration enhances "blue carbon" sequestration in coastal waters.](<https://pubmed.ncbi.nlm.nih.gov/23967303/>)
- Gap candidate: [Author-reported uncertainty in Effects of blue carbon restoration strategies on sediment carbon sinks and underlying mechanisms across contrasting hydrogeomorphic settings.](<https://doi.org/10.1016/j.watres.2026.126678>)

### 35. Measuring drought stress in grapes with remote sensing

- Facets: grape / vineyard / grapevine, drought / water stress, remote sensing / satellite / imagery
- 1 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.56s.
- Paper: [A Crop Water Stress Index for Hazelnuts Using Low-Cost Infrared Thermometers.](<https://europepmc.org/articles/PMC11644836>)

### 36. Pollinator habitat in field margins

- Facets: pollinator / bee, field margin / buffer strip / flower strip, habitat / diversity
- 9 close papers, 1 abstract-linked gaps or questions and 7 close datasets. Service run took 25.2s.
- Paper: [Selected flowering plants as a habitat for pollinators and natural enemies in field margins of a watermelon crop—implications for crop yield](<https://doi.org/10.1080/09670874.2022.2055194>)
- Paper: [Sown Wildflowers Enhance Habitats of Pollinators and Beneficial Arthropods in a Tomato Field Margin](<https://doi.org/10.3390/plants10051003>)
- Paper: [Linking pollinator occurrence in field margins to pollinator visitation to a mass-flowering crop](<https://doi.org/10.26786/1920-7603(2021)623>)
- Gap candidate: [Author-reported future direction in Sown Wildflowers Enhance Habitats of Pollinators and Beneficial Arthropods in a Tomato Field Margin](<https://doi.org/10.3390/plants10051003>)
- Dataset: [Selected flowering plants as a habitat for pollinators and natural enemies in field margins of a watermelon crop—implications for crop yield](<https://tandf.figshare.com/articles/dataset/Selected_flowering_plants_as_a_habitat_for_pollinators_and_natural_enemies_in_field_margins_of_a_watermelon_crop_implications_for_crop_yield/19425233>) · license unreported
- Dataset: [Agroecological farming, flowering phenology and the pollinator-herbivore-parasitoid nexus regulate non-crop plant reproduction](<https://zenodo.org/records/6544017>) · cc-zero
- Dataset: [Data for: Hedgerows have contrasting effects on pollinators and natural enemies and limited spillover effects on apple production](<https://zenodo.org/records/7552952>) · cc-zero

### 37. Flood forecasting in ungauged basins

- Facets: flood, predict / forecast / estimat, ungauged / unmonitored
- 29 close papers, 1 abstract-linked gaps or questions and 2 close datasets. Service run took 18.91s.
- Paper: [Neural network flash flood forecasting : generalizing to ungauged basins](<https://imt-mines-ales.hal.science/hal-02510794>)
- Paper: [Towards deep learning based flood forecasting for ungauged basins](<https://doi.org/10.5194/egusphere-egu2020-8932>)
- Paper: [Improved predictions in ungauged basins using flood marks](<https://doi.org/10.1016/j.jhydrol.2025.133145>)
- Gap candidate: [Author-reported future direction in GEOGloWS ECMWF Streamflow Service: A Global Hydrology-as-a-Service Platform for Operational River Forecasting and Water Resources Management](<https://doi.org/10.20944/preprints202609.2578.v1>)
- Dataset: [Code and data: Unit-hydrograph velocity in ungauged flat basins: a depth-based screen, a hydraulic-model check and design floods for the Punpun River, India](<https://zenodo.org/records/25317234>) · cc-by-4.0
- Dataset: [DELUGE: A global large-sample flood dataset combining inundation areas and meteorological time series](<https://zenodo.org/records/23733318>) · cc-by-4.0

### 38. Sea level rise and coastal wetland migration

- Facets: sea level / sea-level / inundation, wetland / marsh, migrat / transgress / retreat
- 5 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 24.95s.
- Paper: [Networked shorelines: A review of vulnerability interactions between human adaptation to sea level rise and wetland migration](<https://europepmc.org/article/AGR/IND609301694>)
- Paper: [Marsh Width and Elevation Govern Lateral Dynamics in Coastal Wetlands](<https://europepmc.org/article/AGR/IND609549405>)
- Paper: [Impacts of sea level rise on the world's shorebirds.](<https://europepmc.org/articles/PMC13457410>)
- Gap candidate: [Author-reported uncertainty in The accelerating loss and shifting dynamics of US tidal wetlands.](<https://europepmc.org/articles/PMC13187131>)

### 39. Mapping wildfire recovery using satellite imagery

- Facets: wildfire / burn, recover / regrowth / regenerat, satellite / remote sensing / landsat / sentinel
- 1 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.58s.
- Paper: [CalFireSegNet: a lightweight hybrid attention-transformer network for post-wildfire building footprint change analysis using high-resolution satellite imagery.](<https://europepmc.org/articles/PMC13482386>)

### 40. Agricultural irrigation efficiency with soil moisture sensors

- Facets: irrigat, soil moistur, sensor / monitor, efficien / schedul / water sav
- 34 close papers, 2 abstract-linked gaps or questions and 1 close datasets. Service run took 25.11s.
- Paper: [Smart Irrigation Based on Soil Moisture Sensors with Photovoltaic Energy for Efficient Agricultural Water Management: A Systematic Literature Review](<https://doi.org/10.3390/engproc2025107017>)
- Paper: [A Reliable Soil Moisture Sensing Methodology for Agricultural Irrigation](<https://doi.org/10.1109/ispa/iucc.2017.00204>)
- Paper: [Automation of soil moisture sensor-based basin irrigation system](<https://doi.org/10.1016/j.atech.2021.100032>)
- Gap candidate: [Author-reported future direction in Sensors for Soil Moisture Monitoring in Ugandan Rice Crops: Precision Control and Cost Savings Through Internet of Things Technology](<https://doi.org/10.5281/zenodo.18723453>)
- Gap candidate: [Author-reported future direction in Evaluating wireless soil moisture sensors for assessing the efficiency and uniformity of sprinkler irrigation](<https://meetingorganizer.copernicus.org/EGU26/EGU26-11846.html>)
- Dataset: [THEORETICAL AND PRACTICAL FOUNDATIONS OF DEVELOPMENT OF SMART IRRIGATION SYSTEMS BASED ON ARTIFICIAL INTELLIGENCE AND IOT TECHNOLOGIES](<https://zenodo.org/records/19199326>) · cc-by-4.0

### 41. Second-life electric vehicle batteries for grid storage

- Facets: second life / repurpos / reuse, electric vehicle / ev batter, grid / stationary energy stor
- 28 close papers, 2 abstract-linked gaps or questions and 0 close datasets. Service run took 20.45s.
- Paper: [Electrical and Thermal Performance Evaluations for Repurposed Electric Vehicle Batteries in Second Life Electricity Grid Energy Storage](<https://hdl.handle.net/10222/84995>)
- Paper: [Repurposing Electric Vehicle Batteries for Stationary Energy Storage: A Comprehensive Analysis of Second-Life Applications and Vehicle-to-Grid Integration](<https://doi.org/10.5281/zenodo.17966001>)
- Paper: [Electric vehicle batteries for a circular economy: Second life batteries as residential stationary storage](<https://doi.org/10.1016/j.jclepro.2022.134066>)
- Gap candidate: [Author-reported future direction in Cost, energy, and carbon footprint benefits of second-life electric vehicle battery use](<https://doi.org/10.1016/j.isci.2023.107195>)
- Gap candidate: [Author-reported uncertainty in Techno-economic model of a second-life energy storage system for utility-scale solar power considering li-ion calendar and cycle aging](<https://arxiv.org/abs/2003.03216>)

### 42. Heat pumps in cold climates

- Facets: heat pump, cold climat / low temperature / winter, perform / efficien / cop
- 7 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 25.48s.
- Paper: [Potential and Feasibility Study of Sewer Based Heat Recovery Energy Systems for Urban University Campus in Cold Climates](<https://doi.org/10.20944/preprints202601.0263.v1>)
- Paper: [Anti-Frost Coatings Reduce Winter Emissions from Heat Pumps Without Compromising Comfort.](<https://pubmed.ncbi.nlm.nih.gov/42262314/>)
- Paper: [In-situ evaluation of a fuel-switching heating system in Edmonton, Alberta, Canada: Lessons learned.](<https://pubmed.ncbi.nlm.nih.gov/43256537/>)

### 43. Offshore wind turbine maintenance scheduling

- Facets: offshore wind, maintenan / repair, schedul / optim / plan
- 4 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.89s.
- Paper: [Mother-Daughter Vessel Operation and Maintenance Routing Optimization for Offshore Wind Farms Using Restructuring Particle Swarm Optimization.](<https://pubmed.ncbi.nlm.nih.gov/39329558/>)
- Paper: [Failure Rate Analysis and AI-Driven Optimization Models for Offshore Wind Turbine Operation and Maintenance](<https://doi.org/10.20944/preprints202609.2308.v1>)
- Paper: [Cross-Sensor Consistency-Guided Dual-Spectrum Fusion for Offshore Wind Turbine Blade Defect Diagnosis and Risk Grading.](<https://europepmc.org/articles/PMC13307030>)

### 44. Thermal comfort in naturally ventilated classrooms

- Facets: thermal comfort / indoor temperature, naturally ventil / natural ventil, classroom / school
- 39 close papers, 2 abstract-linked gaps or questions and 1 close datasets. Service run took 2085.33s.
- Paper: [A REVIEW BASED STUDY ON THERMAL COMFORT OF NATURALLY VENTILATED CLASSROOMS](<https://doi.org/10.29121/shodhkosh.v5.i1.2024.3702>)
- Paper: [Adaptive thermal comfort of naturally ventilated classrooms of elementary schools in the tropics](<https://doi.org/10.1088/1755-1315/402/1/012021>)
- Paper: [Clothing and thermal comfort in naturally ventilated university classrooms: Adaptive capacity and limits](<https://doi.org/10.1016/j.rineng.2026.114346>)
- Gap candidate: [Potential gap in sample size](<https://pubmed.ncbi.nlm.nih.gov/40346264/>)
- Gap candidate: [Author-reported uncertainty in The effect of post-COVID-19 ventilation measures on indoor air quality in primary schools.](<https://pubmed.ncbi.nlm.nih.gov/38145248/>)
- Dataset: [Thermal comfort and IAQ conditions of naturally ventilated classrooms during the Covid-19 pandemic](<https://scielo.figshare.com/articles/dataset/Thermal_comfort_and_IAQ_conditions_of_naturally_ventilated_classrooms_during_the_Covid-19_pandemic/21076205>) · license unreported

### 45. Embodied carbon in mass timber construction

- Facets: embodied carbon / life cycle / carbon footprint, mass timber / cross laminated timber / clt, construct / build
- 19 close papers, 2 abstract-linked gaps or questions and 0 close datasets. Service run took 2080.72s.
- Paper: [Concurrent Modeling of Embodied Carbon and Construction Costs for Mass Timber Construction](<https://doi.org/10.1061/9780784485279.018>)
- Paper: [Building Sustainable Futures: Evaluating Embodied Carbon Emissions and Biogenic Carbon Storage in a Cross-Laminated Timber Wall and Floor (Honeycomb) Mass Timber Building](<https://doi.org/10.3390/su17125602>)
- Paper: [Comparison of Embodied Carbon Footprint of a Mass Timber Building Structure with a Steel Equivalent](<https://doi.org/10.3390/buildings14051276>)
- Gap candidate: [Author-reported future direction in Comparative LCAs of Conventional and Mass Timber Buildings in Regions with Potential for Mass Timber Penetration](<https://doi.org/10.3390/su132413987>)
- Gap candidate: [Author-reported uncertainty in Optimisation of embodied carbon and construction cost of concrete, steel and timber piles](<https://doi.org/10.1016/j.dibe.2025.100656>)

### 46. Structural health monitoring using vibration sensors

- Facets: structural health / damage detection, vibrat / dynamic / modal, sensor / monitor / acceleromet
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 2619.7s.

### 47. Recycled aggregate concrete strength prediction

- Facets: recycled aggregate / recycled concrete, concrete, strength, predict / estimat / model
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 2614.8s.

### 48. Hydrogen storage in salt caverns

- Facets: hydrogen, salt cavern / halite / salt dome, stor
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 568.17s.

### 49. Residential rooftop solar adoption and electricity tariffs

- Facets: rooftop solar / residential photovoltaic / residential pv, adopt / install / deploy, tariff / price / net meter
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.3s.

### 50. Peak electricity demand and household air conditioning

- Facets: peak demand / peak load, air condition / cooling, household / residential
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 33.92s.

### 51. Reading fluency and text-to-speech support for dyslexic students

- Facets: dyslex, text to speech / read aloud / speech synthes, read / fluency
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 24.31s.

### 52. Retrieval practice in introductory psychology courses

- Facets: retrieval practice / testing effect / practice test, psycholog, course / student / class
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 32.01s.

### 53. Peer instruction in introductory physics

- Facets: peer instruction / peer discussion, physics, introduct / student / course
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 32.03s.

### 54. Coding workshops for older adult learners

- Facets: coding / programming / computational thinking, older adult / senior / elder, workshop / teach / learn
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 30.56s.

### 55. Bilingual education and math achievement

- Facets: bilingual / dual language / dual immersion, math / numeracy, achieve / perform / outcome
- 9 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 28.66s.
- Paper: [Effects Of Self Contained, Independent Learning Plan And Integrated Education Programs On Achievement In Reading And Math For Punjabi-English K-3 Bilingual Students](<https://scholarlycommons.pacific.edu/cgi/viewcontent.cgi?article=4346&context=uop_etds>)
- Paper: [A Longitudinal Study of Language Minority Students' Academic Achievement and Transitional Bilingual Education Program Effectiveness on Mainstream Education](<http://hdl.handle.net/2142/80310>)
- Paper: [Transitional Bilingual Education and Latino Student Achievement](<https://via.library.depaul.edu/soe_etd/103>)

### 56. Rubric-based grading in university writing courses

- Facets: rubric / criteria based, writ, university / college / undergraduate, grad / assess
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 26.17s.

### 57. Adaptive reading exercises for primary school students

- Facets: adaptive / personalized / differentiated, read / literacy, primary school / elementary / child
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.78s.

### 58. Feedback timing in online courses

- Facets: feedback, timing / delay / immediate, online / digital / e learning, cours / learn
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.06s.
- Paper: [Fighting for the Users: Using Action Research to Examine the Impact of Sustained Dialogue Through Effective Instructor Feedback on Student Satisfaction in an Online Undergraduate Course: A Dissertation in Practice](<https://scholarcommons.sc.edu/etd/5609>)
- Paper: [Does the Type of Assessment Feedback I Give Make a Difference?: The Impact of Qualitative and Quantitative Assessment Feedback](<https://library.iated.org/view/NORTHCOTE2014DOE>)
- Paper: [Unveiling the role of learning design on feedback in MOOCs](<https://doi.org/10.22318/icls2024.740299>)

### 59. Multilingual subtitle use in second language listening

- Facets: subtitle / caption, second language / foreign language / l2, listen / comprehension
- 2 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.61s.
- Paper: [Subtitling New Media: Audiovisual Translation and Second Language Vocabulary Acquisition](<http://hdl.handle.net/10379/3979>)
- Paper: [Systematic literature review on audio-visual multimodal input in listening comprehension](<https://doi.org/10.3389/fpsyg.2022.980133>)

### 60. Library makerspaces and undergraduate learning

- Facets: makerspace / maker space / fabrication lab, librar, undergraduate / universit / college, learn / skill
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.89s.
- Paper: [Cultivating Inclusive Learning: Assessing Self-Guided Resources in Library Makerspaces For Diverse Student Populations](<https://doi.org/10.17615/psdv-rv28>)
- Paper: [Making Spaces to Supporting Formal, Informal, and Nonformal Learning Spanning a University’s Design and Makerspace Learning Ecology](<https://doi.org/10.18260/1-2--43525>)
- Paper: [EXAMINING STUDENT INNOVATIVE BEHAVIOR IN UNDERGRADUATE MAKERSPACE-BASED COURSES VIA INDUSTRY-BASED ENTREPRENEURIAL FRAMEWORK](<https://doi.org/10.21125/iceri.2022.0504>)

### 61. Public transit fare abolition and ridership

- Facets: transit / bus / transport, fare free / free fare / zero fare / fare abolition, ridership / passenger / travel
- 4 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 22.28s.
- Paper: [Fare-Free Public Transport Schemes and Their Effects on Ridership, Mode Shift and Equity: A Systematic Review](<https://doi.org/10.62486/tms2024129>)
- Paper: [Fare-Free Public Transport and Fare Cuts: Quasi-Experimental Evidence on Bus Ridership and Demand Elasticity in Brazil](<https://www.ssrn.com/abstract=6866624>)
- Paper: [Impacts of Free Fare Policy on Public Transit Ridership: Case of Columbus, Ohio during COVID-19](<https://www.ssrn.com/abstract=5509124>)

### 62. Food accessibility in rural communities

- Facets: food access / food desert / food environment, rural, communit / household / resident
- 10 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.2s.
- Paper: [Rural Community Gardens Capacity to Increase Accessibility and Affordability of Healthy Foods in Alabama](<https://doi.org/10.21767/2577-0586.100044>)
- Paper: [Dietary diversity as an indicator of intra-household food accessibility: Findings from a rural community of Varanasi district](<http://ijpsm.co.in/index.php/ijpsm/article/download/21/19>)
- Paper: [Community Perspectives on Access to and Availability of Healthy Food in Rural, Low-Resource, Latino Communities](<https://doi.org/10.5888/pcd13.160250>)

### 63. Digital public services and older adults

- Facets: digital / online / e government, public servic / government servic, older adult / senior / elder
- 19 close papers, 0 abstract-linked gaps or questions and 1 close datasets. Service run took 21.78s.
- Paper: [Digital Divide in Older Adults’ Access to Public Services: A Systematic Literature Review](<https://doi.org/10.52316/jap.v22i2.1074>)
- Paper: [Digital governance in public social and health care services from the perspective of older adults’ use of services: a scoping review protocol](<https://osf.io/sf627>)
- Paper: [Exploring stakeholder perspectives on user involvement in designing digital public services for older adults](<https://doi.org/10.5210/fm.v29i9.13330>)
- Dataset: [Digital exclusion of older adults and primary care facility density in Chilean communes: data and code](<https://zenodo.org/records/25722574>) · cc-by-sa-4.0

### 64. Housing affordability and commuting distance

- Facets: housing / rent, afford / price / cost, commut / travel distance
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.11s.

### 65. Public parks and neighborhood income inequality

- Facets: park / green spac, income / socioeconom / depriv, neighborhood / urban / city, inequal / dispar / access
- 11 close papers, 2 abstract-linked gaps or questions and 0 close datasets. Service run took 20.88s.
- Paper: [Income and Racial Disparities in Access to Public Parks and Private Recreation Facilities](<https://doi.org/10.1016/j.amepre.2007.09.030>)
- Paper: [The Poorer the Neighborhood, the Harder It Is to Reach the Park: A GIS Equity Analysis from Salt Lake City](<https://doi.org/10.3390/su17093774>)
- Paper: [Analysis of the Impact of Park Scale on Urban Park Equity Based on 21 Incremental Scenarios in the Urban Core Area of Chongqing, China](<https://doi.org/10.1002/adsu.202100171>)
- Gap candidate: [Author-reported uncertainty in Examining the effectiveness of place-based interventions to improve public health and reduce health inequalities: an umbrella review.](<https://pubmed.ncbi.nlm.nih.gov/34666742/>)
- Gap candidate: [Author-reported uncertainty in Does Urban Greenspace Reduce Mortality Inequalities Based on Poverty, Race, or Both in Philadelphia, PA?](<https://pubmed.ncbi.nlm.nih.gov/37563520/>)

### 66. Rural broadband and small business formation

- Facets: broadband / internet access, rural, small business / entrepreneur / firm / startup / start up
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 21.36s.
- Paper: [Government involvement and learning in business model experimentation: NGA deployment in rural areas in the Netherlands](<https://www.econstor.eu/bitstream/10419/169479/1/Lelie-et-al.pdf>)
- Paper: [Findings on the Economic Benefits of Broadband Expansion to Rural and Remote Areas](<http://hdl.handle.net/11299/195530>)
- Paper: [Federal broadband investment and rural business formation: Evidence from rejected applicants](<https://doi.org/10.1016/j.telpol.2026.103327>)

### 67. Remote work and downtown retail foot traffic

- Facets: remote work / telework / work from home, downtown / city center / central business, retail / foot traffic / pedestrian
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 26.77s.

### 68. Public bike lanes and commuter cycling

- Facets: bike lane / cycling infrastructure / cycle lane, commut / journey to work, bicycl / bike / cycling
- 3 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 17.94s.
- Paper: [ความปลอดภัยของทางเดินเท้าและเส้นทางจักรยานในการเข้าถึงสวนสาธารณะ ในกรุงเทพมหานครและปริมณฑล Safety of Pedestrian and Bike Trail Accessing to Parks in Bangkok and Vicinities](<https://so04.tci-thaijo.org/index.php/archkmitl/article/view/65060>)
- Paper: [Commuter Mode Choice and Free Car Parking, Public Transportation Benefits, Showers/Lockers, and Bike Parking at Work: Evidence from the Washington, DC Region](<https://doi.org/10.5038/2375-0901.17.2.4>)
- Paper: [COVID‐19, commuter territories and the e‐bike boom](<https://doi.org/10.1111/area.12814>)

### 69. Community-led participatory budgeting outcomes

- Facets: participatory budget, communit / citizen, outcome / impact / spend / allocat
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.28s.

### 70. Digital accessibility of municipal websites

- Facets: accessib / wcag, municipal / local government / city government, website / web portal
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.55s.

### 71. Retrieval augmented generation citation accuracy

- Facets: retrieval augmented / rag, citation / source attribution, accuracy / correctness / faithful / ground
- 18 close papers, 3 abstract-linked gaps or questions and 3 close datasets. Service run took 23.42s.
- Paper: [Retrieval-Augmented Generation and Bibliography-Guided Prompting Add Citations but Not Accuracy in Clinical Knowledge Assessment Dataset](<https://doi.org/10.5281/zenodo.22821345>)
- Paper: [Evaluating Hallucination and Citation Accuracy in Retrieval-Augmented Question Answering Using Gold and Retrieved Evidence](<https://doi.org/10.5281/zenodo.20519470>)
- Paper: [RETRIEVAL-AUGMENTED GENERATION FOR SCIENTIFIC KNOWLEDGE DISCOVERY: IMPROVING FACTUALITY AND CITATION RELIABILITY](<http://optolaserjournal.com/index.php/JOL/article/view/195>)
- Gap candidate: [Author-reported limitation in Applications, Technical Characteristics, and Evaluation Approaches of Retrieval-Augmented Generation in Nursing: Scoping Review](<https://doi.org/10.2196/98495>)
- Gap candidate: [Author-reported future direction in Bridging AI and Healthcare: A Scoping Review of Retrieval-Augmented Generation—Ethics, Bias, Transparency, Improvements, and Applications](<https://doi.org/10.1101/2025.04.01.25325033>)
- Gap candidate: [Author-reported uncertainty in TrustRAG: An Information Assistant with Retrieval Augmented Generation](<https://arxiv.org/abs/2502.13719>)
- Dataset: [Retrieval-Augmented Generation and Bibliography-Guided Prompting Add Citations but Not Accuracy in Clinical Knowledge Assessment Dataset](<https://zenodo.org/records/22821346>) · cc-by-4.0
- Dataset: [PersonaShield Quest — English–Thai scenario generation, ontology, retrieval and reproducibility materials](<https://zenodo.org/records/25316655>) · license unreported
- Dataset: [Searching with AI: data from a comparison of AI-assisted search tools and Boolean database searching](<https://zenodo.org/records/23981635>) · cc-by-4.0

### 72. Low-resource speech recognition for accented English

- Facets: speech recognition / asr, accent, english, low resource / limited data / few shot
- 14 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 19.76s.
- Paper: [Multi-pass Training and Cross-information Fusion for Low-resource End-to-end Accented Speech Recognition](<https://doi.org/10.21437/interspeech.2023-142>)
- Paper: [Unsupervised End-to-End Accented Speech Recognition Under Low-Resource Conditions](<https://doi.org/10.1109/taslpro.2025.3557248>)
- Paper: [Automatic Speech Recognition for Nigerian-Accented English](<http://dx.doi.org/10.36227/techrxiv.24265738>)
- Gap candidate: [Author-reported uncertainty in Unsupervised End-to-End Accented Speech Recognition Under Low-Resource Conditions](<https://doi.org/10.1109/taslpro.2025.3557248>)

### 73. Comparing BM25 and dense retrieval for scientific search

- Facets: bm25 / sparse retriev, dense retriev / embedding, scientific / scholarly / academic, retriev / search
- 7 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 48256.84s.
- Paper: [Context-Aware Search for Environmental Data Using Dense Retrieval](<https://doi.org/10.3390/ijgi13110380>)
- Paper: [Novelty-Aware Agentic Retrieval: Comparing Research Contributions Through Structured Multi-Step Reasoning](<https://arxiv.org/abs/2606.22151>)
- Paper: [LitSearch: A Retrieval Benchmark for Scientific Literature Search](<https://doi.org/10.18653/v1/2024.emnlp-main.840>)

### 74. Question answering over scientific tables

- Facets: question answer / qa, table / tabular, scientific / scholarly / research paper
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 1741.73s.

### 75. Document layout analysis for digitized manuscripts

- Facets: layout analy / document segmentation / page segmentation, manuscript / historical document, digitiz / scan / imag
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 33590.55s.

### 76. Image captioning for museum collections

- Facets: image caption / image description, museum / heritage / art collection
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 33583.28s.

### 77. Multilingual entity linking for historical archives

- Facets: entity link / entity disambiguation, multilingual / cross lingual, historical / archive / heritage
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 46512.11s.

### 78. Interactive visualizations for exploring biodiversity data

- Facets: visualization / visualisation / dashboard, biodiversity / species occurrence, interact / explor
- 6 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 14678.53s.
- Paper: [Phinch: An interactive, exploratory data visualization framework for –Omic datasets](<https://doi.org/10.1101/009944>)
- Paper: [An Open-Source Web GIS for Biodiversity Data Cubes](<https://doi.org/10.3897/biss.10.228216>)
- Paper: [ranacapa: An R package and Shiny web app to explore environmental DNA data with exploratory statistics and interactive visualizations](<https://doi.org/10.12688/f1000research.16680.1>)

### 79. Recommender systems for academic papers

- Facets: recommend / suggestion, academic paper / scholarly / scientific paper / publication
- 4 close papers, 0 abstract-linked gaps or questions and 5 close datasets. Service run took 29.14s.
- Paper: [Recommender Systems in Health Professions Education: Protocol for a Scoping Review.](<https://europepmc.org/articles/PMC12411800>)
- Paper: [We don't need more apps, we need connection: recommender systems as under-explored chance to promote students' mental health at universities.](<https://europepmc.org/articles/PMC12813139>)
- Paper: [CoDeRS: a computing degree program recommender system using machine learning algorithms.](<https://europepmc.org/articles/PMC13368756>)
- Dataset: [Multi-Stakeholder Challenges and Opportunities of News Recommender Systems in Newsrooms: A Comparative Systematic Literature Review](<https://zenodo.org/records/14720116>) · cc-by-4.0
- Dataset: [Multidimensional Algorithmic Trust in Financial Recommender Systems](<https://zenodo.org/records/20571051>) · license unreported
- Dataset: [Pubmed Journal Recommendation System dataset](<https://zenodo.org/records/8386011>) · cc-by-4.0

### 80. Version identification in scholarly metadata

- Facets: version / preprint, scholarly / bibliographic / publication, metadata / identif / dedup / link
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 28.78s.

### 81. Telehealth access for rural older adults

- Facets: telehealth / telemedicine / virtual care, rural, older adult / elder / senior, access / use / utiliz
- 16 close papers, 2 abstract-linked gaps or questions and 0 close datasets. Service run took 12.3s.
- Paper: [Planning Telehealth for Older Adults With Atrial Fibrillation in Rural Communities: Understanding Stakeholder Perspectives.](<https://pubmed.ncbi.nlm.nih.gov/29460639/>)
- Paper: [Telehealth Challenges, Opportunities, and Policy Recommendations for Rural Older Adults Living with HIV in the United States.](<https://pubmed.ncbi.nlm.nih.gov/39494858/>)
- Paper: [A Student-Led Telehealth Group Falls Prevention Exercise Program for Older Adults in a Rural Community: A Pilot Study.](<https://pubmed.ncbi.nlm.nih.gov/41277746/>)
- Gap candidate: [Author-reported uncertainty in Planning Telehealth for Older Adults With Atrial Fibrillation in Rural Communities: Understanding Stakeholder Perspectives.](<https://pubmed.ncbi.nlm.nih.gov/29460639/>)
- Gap candidate: [Author-reported future direction in Telemedicine interventions for older adults: A systematic review.](<https://pubmed.ncbi.nlm.nih.gov/34825609/>)

### 82. Patient portal use and health literacy

- Facets: patient portal / electronic patient record, health literacy / digital literacy, use / engag / adopt / access
- 5 close papers, 2 abstract-linked gaps or questions and 0 close datasets. Service run took 21.56s.
- Paper: [Associations of Health Literacy and eHealth Literacy With Patient Portal Access and Use: Systematic Review.](<https://europepmc.org/articles/PMC13774912>)
- Paper: [Gaps Between Self-Reported and Documented Use of a Health Care Service Portal Among Older Adults: Cross-Sectional Survey and Retrospective Electronic Data Study.](<https://doi.org/10.2196/93057>)
- Paper: [Digital health literacy in safety-net primary care: a needs assessment and call to action for health equity](<https://www.ncbi.nlm.nih.gov/pmc/articles/PMC13656743/?tool=EBI>)
- Gap candidate: [Author-reported future direction in Associations of Health Literacy and eHealth Literacy With Patient Portal Access and Use: Systematic Review.](<https://europepmc.org/articles/PMC13774912>)
- Gap candidate: [Author-reported uncertainty in Associations of Health Literacy and eHealth Literacy With Patient Portal Access and Use: Systematic Review.](<https://europepmc.org/articles/PMC13774912>)

### 83. Wearable sensors for measuring walking speed in older adults

- Facets: wearable / accelerometer / inertial sensor, walk / gait, speed / velocity, older adult / elder
- 7 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 23.53s.
- Paper: [A Walking Speed Measurement System Using PIR Sensors for Early Detection of Pre-Frailty](<https://doi.org/10.1109/bmeicon53485.2021.9745244>)
- Paper: [Effect of wearable sensor-based Otago Exercise Program biofeedback in older adults with moderate to high risk of falling](<https://doi.org/10.1093/eurpub/ckaa040.003>)
- Paper: [A Wearable Haptic Feedback System for Arm-Swing Amplitude Modulation During Overground Walking in Older Adults](<https://doi.org/10.3390/s26051532>)

### 84. Noise exposure and sleep in urban apartment buildings

- Facets: noise / sound, sleep, urban / apartment / residential
- 8 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 15.64s.
- Paper: [Noise Levels Associated with Urban Land Use](<https://doi.org/10.1007/s11524-012-9721-7>)
- Paper: [Assessing Traffic Noise and Its Impact on High-Rise Apartment Buildings Adjacent to an Urban Expressway: A Case Study in Chengdu, China](<https://doi.org/10.3390/buildings14051377>)
- Paper: [A descriptive cross-sectional study of annoyance from low frequency noise installations in an urban environment.](<https://pubmed.ncbi.nlm.nih.gov/14558891/>)

### 85. Emergency department crowding and waiting times

- Facets: emergency department / emergency room, crowd / overcrowd, wait / delay / length of stay
- 38 close papers, 13 abstract-linked gaps or questions and 0 close datasets. Service run took 19.48s.
- Paper: [THE EFFECTIVENESS OF DIGITAL PATIENT FLOW MANAGEMENT SYSTEMS IN REDUCING EMERGENCY DEPARTMENT WAITING TIMES AND HOSPITAL OVERCROWDING: A SYSTEMATIC REVIEW](<https://doi.org/10.62441/actainnovations.vi.7113>)
- Paper: [ASSOCIATIONS BETWEEN EMERGENCY DEPARTMENT CROWDING, PATIENT WAITING TIMES, AND NURSING TRIAGE WORKLOAD: EVIDENCE FROM A NATIONAL HOSPITAL-BASED SURVEY IN THE UNITED STATES](<https://doi.org/10.62441/actainnovations.vi.3437>)
- Paper: [The Impact of a Clinical Nurse Specialist in Emergency Medicine on Patient Satisfaction and Waiting Times in the Emergency Department](<https://doi.org/10.55677/ijcsmr/v5i9-01/2025>)
- Gap candidate: [Potential gap in geographic coverage](<https://europepmc.org/articles/PMC13746519>)
- Gap candidate: [Author-reported future direction in THE EFFECTIVENESS OF DIGITAL PATIENT FLOW MANAGEMENT SYSTEMS IN REDUCING EMERGENCY DEPARTMENT WAITING TIMES AND HOSPITAL OVERCROWDING: A SYSTEMATIC REVIEW](<https://doi.org/10.62441/actainnovations.vi.7113>)
- Gap candidate: [Author-reported future direction in Predictive Analytics for Emergency Department Crowding and Patient Flow Optimization: A Systematic Review of Machine Learning Models, Input Features, and Operational Outcomes](<https://doi.org/10.68159/s711815341>)

### 86. Outdoor green space and physical activity among adolescents

- Facets: green space / park / greenspace, physical activity / exercise, adolescen / teen / youth
- 5 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 18.83s.
- Paper: [Context-Specific Outdoor Time and Physical Activity among School-Children Across Gender and Age: Using Accelerometers and GPS to Advance Methods](<https://doi.org/10.3389/fpubh.2014.00020>)
- Paper: [Physical activity in the era of climate change and COVID-19 pandemic: Results from the South Korea's 2022 Report Card on physical activity for children and adolescents](<https://doi.org/10.1016/j.jesf.2022.10.014>)
- Paper: [Outdoor public recreation spaces and social connectedness among adolescents](<https://doi.org/10.1186/s12889-022-12558-6>)
- Gap candidate: [Author-reported future direction in Outdoor public recreation spaces and social connectedness among adolescents](<https://doi.org/10.1186/s12889-022-12558-6>)

### 87. Dietary survey nonresponse and measurement bias

- Facets: dietary / food intake / nutrition, survey / questionnaire, nonresponse / non response / bias
- 2 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 17.12s.
- Paper: [The Missing Drink: Nonresponse and data quality in mail surveys on alcohol consumption](<https://pure.eur.nl/en/publications/9ee76d11-2487-4251-8767-bf2c9c36ee4b>)
- Paper: [Dietary investigations - what are the effects of invalid selection procedures and measurement errors?](<https://doi.org/10.3402/fnr.v42i0.1763>)

### 88. Accessibility of vaccination clinics by public transit

- Facets: vaccin / immuniz, clinic / site / cent, access / travel, transit / public transport
- 2 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 20.33s.
- Paper: [Queueing Models and Assessment Tools for Improving Mass Dispensing and Vaccination Clinic Planning](<http://hdl.handle.net/1903/3567>)
- Paper: [33 Moving people, missing protection: vaccination programmes overlook human migration and mobility](<https://doi.org/10.1136/innovations-2026-fhas.33>)
- Gap candidate: [Author-reported uncertainty in 33 Moving people, missing protection: vaccination programmes overlook human migration and mobility](<https://doi.org/10.1136/innovations-2026-fhas.33>)

### 89. Primary care appointment reminders and attendance

- Facets: primary care / general practice, remind / sms / text messag, attend / no show / missed appoint
- 38 close papers, 8 abstract-linked gaps or questions and 0 close datasets. Service run took 18.27s.
- Paper: [Can Text Messages Improve Attendance to Primary Care Appointments in Underserved Populations?](<https://doi.org/10.1353/hpu.2016.0157>)
- Paper: [Improving Attendance at Post–Emergency Department Follow‐up Via Automated Text Message Appointment Reminders: A Randomized Controlled Trial](<https://doi.org/10.1111/acem.12503>)
- Paper: [The Effect of Automated Telephone Appointment Reminders on HIV Primary Care No-Shows by Veterans](<https://doi.org/10.1016/j.jana.2011.11.001>)
- Gap candidate: [Author-reported future direction in A systematic review and meta-analysis of appointment reminders for enhancing hospital attendance](<https://doi.org/10.21037/jhmhp-25-51>)
- Gap candidate: [Author-reported future direction in Volunteer Outreach and Predictive Modeling: Rapid Randomized Quality Improvement Project for New Patient Attendance in a Primary Care Safety-Net.](<https://pubmed.ncbi.nlm.nih.gov/40975847/>)
- Gap candidate: [Author-reported limitation in Role of reminder by text message in enhancing postnatal clinic attendance](<https://doi.org/10.1016/j.ijgo.2014.02.009>)

### 90. Open datasets for rehabilitation exercise assessment

- Facets: rehabilitat / physiotherap / physical ther, exercise / movem, assess / evaluat / dataset / benchmark
- 6 close papers, 1 abstract-linked gaps or questions and 0 close datasets. Service run took 15.42s.
- Paper: [Assessing Human Motion During Exercise Using Machine Learning: A Literature Review](<https://doi.org/10.1109/access.2022.3198935>)
- Paper: [A Knee Rehabilitation Exercises Dataset for Postural Assessment using Wearable Devices](<https://doi.org/10.1038/s41597-025-04963-4>)
- Paper: [An upper limb stroke rehabilitation exercise video dataset](<https://doi.org/10.1016/j.dib.2026.112819>)
- Gap candidate: [Author-reported uncertainty in Independent AI pipelines for rehabilitation exercise assessment and cognitive status classification: a retrospective proof of concept study.](<https://europepmc.org/articles/PMC13713668>)

### 91. Spanish-language migration narratives in digital archives

- Facets: spanish / hispan / español, migrat / immigr / migración, narrat / story / oral histor, digital / archiv
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 12.38s.

### 92. Women authors in eighteenth-century printed catalogs

- Facets: women / female, author / writer, eighteenth / 18th, catalog / bibliograph / print
- 2 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 20.92s.
- Paper: [From Culinary Practice to Printed Text: The Eighteenth-Century Language of London Cookbooks](<https://doi.org/10.2478/ewcp-2021-0001>)
- Paper: [Translating Law for Women? The Institutes du droit civil pour les dames in Eighteenth-Century Helmstedt](<https://doi.org/10.12946/rg24/171-189>)

### 93. Digitizing oral histories in community archives

- Facets: oral histor / oral tradition, communit, archiv / digitiz / digitis
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 25.64s.

### 94. Museum visitor wayfinding and multilingual signage

- Facets: museum, wayfind / navigation / signag, multilingual / translation / bilingual
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 32.83s.

### 95. Digital restitution of cultural heritage collections

- Facets: digital / virtual, restitution / repatriation, cultural heritage / museum / collection
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 26.86s.

### 96. Accent variation in spontaneous spoken French

- Facets: accent / pronunciat / phonetic, spontaneous / conversation / spoken, french / français
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 36.17s.

### 97. Comment les arbres urbains réduisent-ils la chaleur ?

- Facets: arbre / urban tree / canop / street tree / urban forest, chaleur / heat / temperatur / températur, urbain / urban / cit / ville
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 38.45s.

### 98. Efectos de la sequía sobre el rendimiento del maíz

- Facets: sequía / sequia / drought / water stress, rendimiento / yield, maíz / maiz / maize / corn
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 33.94s.

### 99. Self-supervised learning

- Facets: self supervised / self-supervised, learn / representation / pretrain
- 32 close papers, 7 abstract-linked gaps or questions and 0 close datasets. Service run took 25.19s.
- Paper: [Adaptive self-supervised learning for sequential recommendation.](<https://pubmed.ncbi.nlm.nih.gov/39089151/>)
- Paper: [Learning generalizable agents via self-supervised exploration.](<https://pubmed.ncbi.nlm.nih.gov/40618470/>)
- Paper: [Self-Supervised Learning for Molecular Property Prediction: Methods, Multimodal Insights, and Benchmark Comparisons.](<https://pubmed.ncbi.nlm.nih.gov/42473865/>)
- Gap candidate: [Author-reported limitation in Adaptive self-supervised learning for sequential recommendation.](<https://pubmed.ncbi.nlm.nih.gov/39089151/>)
- Gap candidate: [Author-reported limitation in Adaptive self-supervised learning for sequential recommendation.](<https://pubmed.ncbi.nlm.nih.gov/39089151/>)
- Gap candidate: [Author-reported uncertainty in To Compress or Not to Compress-Self-Supervised Learning and Information Theory: A Review.](<https://pubmed.ncbi.nlm.nih.gov/38539763/>)

### 100. What can studies tell us about nighttime bus accessibility for wheelchair users?

- Facets: night / evening / overnight, bus / public transit, wheelchair / mobility / disab, access
- 0 close papers, 0 abstract-linked gaps or questions and 0 close datasets. Service run took 17.92s.
