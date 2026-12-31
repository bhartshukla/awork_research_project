# Live research benchmark

Run at 2026-12-31T14:21+00:00. 30 predeclared topics.

Two topics ran concurrently through the application's retrieval services. Dataset discovery used the first results page. Counts reflect the providers that responded.
Literature used the configured gap-search settings.

Each paper was screened by the application. A separate, predeclared title checklist looked for every concept group among the first three screened papers using word starts and phrase matches. The dataset check considers up to three screened titles and descriptions. A missed checklist can reflect different wording and a pass can still miss context. These are retrieval checks, not a measure of factual accuracy, bias or study quality.

- Close paper matches on 30/30 topics.
- Close dataset matches on 17/30 topics.
- Independent check: 74/90 sampled titles and 32/39 sampled dataset records contained all predeclared concept groups.

## Release assessment

The 30-topic run exercised the application’s live literature and dataset retrieval. The report was then reviewed in the browser. The Small Language Models workflow was separately exercised through the workspace UI, including a fresh search, source review, comparison, and dataset results. The original 30-topic run preceded the final SLM-specific ranking adjustment. It did not exercise every workspace tab for all 30 inputs.

Dataset coverage is the clearest release issue. The first page had no close match on 13 topics. Some catalogs timed out or rate-limited requests, while some returned related records for only one part of the question. Counts apply to the pages and providers reached. The urban flood search surfaced satellite flood-mapping data without a confirmed urban setting. The library search surfaced an income inequality dataset without local library access fields.

The title checklist flagged 16 of 90 papers. It exposed scope drift and also missed alternate wording and a non-English title. The public library and accessible online exam topics each scored 0/3 on title terms. Their abstracts and original records require review before the results can be treated as good matches. The checklist does not assess scientific quality, publication bias, missing literature, or whether any proposed gap is novel.

The final SLM browser review returned a study-design question on reproducing on-device energy measurements, supported by four method excerpts. The sources use different devices or workloads, so this is a comparability question. It does not establish an absence of prior research.

The SLM dataset tab separates task datasets and hardware benchmark references from catalog matches. [MLPerf Client](https://mlcommons.org/benchmarks/client/) documents on-device metrics. [MMLU](https://huggingface.co/datasets/cais/mmlu) covers multiple-choice answer quality and [GSM8K](https://huggingface.co/datasets/openai/gsm8k) covers math word problems. Energy and memory need to be measured on the target configuration.

## Small Language Models (SLMs): Evaluating the performance and efficiency of lightweight AI models on resource-constrained devices.

- Papers: 41 close of 116 retrieved. Independent title check 3/3.
- Datasets: 0 close of 13 retrieved. Independent metadata check 0/0.
- Concept groups: small language model / slm / lightweight language model / compact language model; edge / on-device / resource-constrained / mobile / embedded.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [Collision Prediction Using Small Language Models on Edge Devices for Autonomous Vehicles](https://doi.org/10.1109/ic-aida68291.2026.11564418) · title check passed.
- Paper: [ASSESSING SMALL LANGUAGE MODELS ON EDGE DEVICES WITH AUTHENTIC COURSE ASSESSMENTS: A METHODOLOGICAL FRAMEWORK FOR EDUCATORS](https://doi.org/10.21125/iceri.2026.2404) · title check passed.
- Paper: [Demystifying Small Language Models for Edge Deployment](https://doi.org/10.18653/v1/2025.acl-long.718) · title check passed.
- Leading broader dataset, excluded from the close set: Data set for: Small language models on a commodity smartphone: an empirical study of on-device detection of hybrid cyber threats under tight resource constraints.

## Crop yield prediction

- Papers: 98 close of 120 retrieved. Independent title check 3/3.
- Datasets: 16 close of 30 retrieved. Independent metadata check 1/3.
- Concept groups: crop / maize / wheat / rice; yield; predict / forecast / estimat.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [An interaction regression model for crop yield prediction](https://doi.org/10.1038/s41598-021-97221-7) · title check passed.
- Paper: [Crop Yield Prediction Using Deep Neural Networks](https://doi.org/10.3389/fpls.2019.00621) · title check passed.
- Paper: [Prediction of Crop Yield by Using Artificial Intelligence Techniques: A Systematic Review](https://doi.org/10.1109/icdsinc66221.2025.11448190) · title check passed.
- Dataset: [hkaman/california-crop-yield-benchmark](https://huggingface.co/datasets/hkaman/california-crop-yield-benchmark) · Hugging Face · license unreported.
- Dataset: [0x365/crop-yield-eu](https://huggingface.co/datasets/0x365/crop-yield-eu) · Hugging Face · license cc-by-4.0.

## Urban trees and heat exposure

- Papers: 12 close of 113 retrieved. Independent title check 2/3.
- Datasets: 1 close of 25 retrieved. Independent metadata check 1/1.
- Concept groups: tree / canopy / forest / greening; heat / thermal / temperature.
- Literature coverage: unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [Street trees provide an opportunity to mitigate urban heat and reduce risk of high heat exposure](https://doi.org/10.1038/s41598-024-51921-y) · title check passed.
- Paper: [Role of urban trees in mitigating pedestrian heat exposure across diverse climates](https://hdl.handle.net/11143/24105) · title check passed.
- Paper: [Urban Trees and Human Health: A Scoping Review](http://dx.doi.org/10.3390/ijerph17124371) · review title and abstract.
- Dataset: [Towards climate-responsible tree positioning: detailed effects of trees on heat exposure in complex urban environments](https://zenodo.org/records/10797800) · Zenodo · license cc-by-4.0.

## School start times and student sleep

- Papers: 35 close of 92 retrieved. Independent title check 3/3.
- Datasets: 0 close of 12 retrieved. Independent metadata check 0/0.
- Concept groups: school / adolescent / student; start / timing / schedule; sleep.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [Delayed school start-times and adolescent sleep duration: A systematic umbrella review](https://doi.org/10.1016/j.smrv.2026.102379) · title check passed.
- Paper: [Delayed school start times to improve sleep duration and mitigate depression in adolescents: a systematic review and meta-analysis](https://link.springer.com/article/10.1007/s44470-026-00116-5) · title check passed.
- Paper: [Adolescent sleep health and school start times: Setting the research agenda for California and beyond. A research summit summary.](https://pubmed.ncbi.nlm.nih.gov/34991996/) · title check passed.
- Leading broader dataset, excluded from the close set: Data_Sheet_1_Changing school start times: Impact on extracurricular activities and employment.docx.

## Solar panel recycling methods

- Papers: 33 close of 99 retrieved. Independent title check 3/3.
- Datasets: 1 close of 25 retrieved. Independent metadata check 1/1.
- Concept groups: solar / photovoltaic; recycl / recover / end-of-life.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [Life cycle assessment of different pre-treatment methods for silicon solar panel recycling](https://doi.org/10.1016/j.wasman.2026.115611) · title check passed.
- Paper: [Methods and Improvement Measures Based on Solar Panel Recycling](https://doi.org/10.54254/2755-2721/2025.gl24086) · title check passed.
- Paper: [Recycling Methods for Crystalline Silicon Solar Panels](http://dx.doi.org/10.1109/icaccs57279.2023.10112744) · title check passed.
- Dataset: [PRISMA Final Articles ( Recycling solar photovoltaic panels as an EOL scenario: Review considering environmental, economic, social, political, and educational dimensions )](https://figshare.com/articles/dataset/PRISMA_Final_Articles_i_Recycling_solar_photovoltaic_panels_as_an_EOL_scenario_Review_considering_environmental_economic_social_political_and_educational_dimensions_i_/30193903) · Figshare · license unreported.

## Electric vehicle charging station placement

- Papers: 83 close of 102 retrieved. Independent title check 3/3.
- Datasets: 0 close of 30 retrieved. Independent metadata check 0/0.
- Concept groups: electric vehicle / charging; station / charger; placement / location / siting / allocation.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [A Data-Driven Approach for Optimizing Early-Stage Electric Vehicle Charging Station Placement](https://doi.org/10.1109/tii.2023.3245633) · title check passed.
- Paper: [Combining the optimization of electric vehicle charging station placement and charge scheduling](https://doi.org/10.1016/j.apenergy.2026.128638) · title check passed.
- Paper: [Electric Vehicle Charging Station Placement for Urban Public Bus Systems](https://doi.org/10.1109/tits.2016.2563166) · title check passed.
- Leading broader dataset, excluded from the close set: Charging station placement optimization based on the location significance prediction.

## Building energy demand forecasting

- Papers: 51 close of 110 retrieved. Independent title check 3/3.
- Datasets: 12 close of 30 retrieved. Independent metadata check 2/3.
- Concept groups: building; energy / load / power; forecast / predict / estimat.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [Evaluating Forecasting Accuracy of Artificial Intelligence Models for Smart Grid and Building Energy Demand](https://doi.org/10.1109/icisessc68634.2026.11542761) · title check passed.
- Paper: [Forecasting Building Energy Demands With a Coupled Weather-Building Energy Model in a Dense Urban Environment](https://doi.org/10.1115/1.4034909) · title check passed.
- Paper: [A Forecast of Energy Demand in Building Sector using Energy System Model](http://dspace.kci.go.kr/handle/kci/173297?show=full) · title check passed.
- Dataset: [An Explainable Machine Learning Framework for Healthcare Building Energy Demand Forecasting](https://zenodo.org/records/21313884) · Zenodo · license cc-by-4.0.
- Dataset: [Data supporting "Predicting the energy demand of buildings during triad peaks in GB"](https://research-data.cardiff.ac.uk/articles/dataset/Data_supporting_Predicting_the_energy_demand_of_buildings_during_triad_peaks_in_GB_/27052042) · Figshare · license unreported.

## Bike sharing demand prediction

- Papers: 49 close of 93 retrieved. Independent title check 3/3.
- Datasets: 5 close of 26 retrieved. Independent metadata check 2/3.
- Concept groups: bike / bicycle / bikeshar; demand / usage / ridership; predict / forecast / estimat.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [A low dimensional model for bike sharing demand forecasting](https://doi.org/10.1109/mtits.2019.8883283) · title check passed.
- Paper: [Bike-Sharing Demand Prediction at Community Level under COVID-19 Using Deep Learning](https://doi.org/10.3390/s22031060) · title check passed.
- Paper: [A bike-sharing demand prediction model based on Spatio-Temporal Graph Convolutional Networks](https://doi.org/10.7717/peerj-cs.2391) · title check passed.
- Dataset: [Dataset of bike-sharing Demand Prediction model based on Spatio-Temporal Graph Convolutional Networks](https://zenodo.org/records/12719791) · Zenodo · license cc-by-4.0.
- Dataset: [Replication Data: Measuring the Resilience of Bike-Sharing Systems Under Three Disruption Types](https://zenodo.org/records/22045659) · Zenodo · license cc-by-4.0.

## Urban flood mapping with satellite imagery

- Papers: 49 close of 93 retrieved. Independent title check 2/3.
- Datasets: 0 close of 18 retrieved. Independent metadata check 0/0.
- Concept groups: flood; urban / city; satellite / remote sensing / sentinel.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [Mapping Urban Flash Flood Damage Using High-Resolution Satellite Imagery](https://doi.org/10.21203/rs.3.rs-11039001/v1) · title check passed.
- Paper: [Patch Similarity Convolutional Neural Network for Urban Flood Extent Mapping Using Bi-Temporal Satellite Multispectral Imagery](https://doi.org/10.3390/rs11212492) · title check passed.
- Paper: [Leveraging AI and multi-source satellite imagery for multi-hazard monitoring and susceptibility mapping in urban areas](https://doi.org/10.1038/s41598-026-52139-w) · review title and abstract.
- Leading broader dataset, excluded from the close set: Filling gaps in optical satellite images using SAR imagery for extreme flood mapping.

## Mangrove restoration and carbon storage

- Papers: 48 close of 93 retrieved. Independent title check 3/3.
- Datasets: 11 close of 28 retrieved. Independent metadata check 3/3.
- Concept groups: mangrove; restor / rehabilit; carbon.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), Kaggle (not_configured).
- Paper: [Mangrove restoration elevates local carbon storage but changes centennial-scale carbon burial dynamics](https://doi.org/10.5194/oos2025-224) · title check passed.
- Paper: [Restoration enhances carbon storage in mangroves after hurricane impacts](https://doi.org/10.3389/fmars.2025.1722651) · title check passed.
- Paper: [Restoration patterns and influencing factors for the vegetation structure and carbon storage in mangroves converted from abandoned ponds](https://doi.org/10.1016/j.gecco.2025.e03430) · title check passed.
- Dataset: [Data_Sheet_1_Enhancement effects of mangrove restoration on blue carbon storage in Qinzhou Bay.doc](https://frontiersin.figshare.com/articles/dataset/Data_Sheet_1_Enhancement_effects_of_mangrove_restoration_on_blue_carbon_storage_in_Qinzhou_Bay_doc/25156718) · Figshare · license unreported.
- Dataset: [Mangrove diversity enhances plant biomass production and carbon storage in Hainan Island, China](https://datadryad.org/dataset/doi:10.5061/dryad.c866t1g5s) · DataCite · license cc0-1.0.

## Soil organic carbon mapping

- Papers: 86 close of 110 retrieved. Independent title check 3/3.
- Datasets: 7 close of 21 retrieved. Independent metadata check 2/3.
- Concept groups: soil; organic carbon / carbon stock; map / spatial / estimat.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [Improving the Digital Mapping of Soil Organic Carbon using Environmental Covariates and Machine Learning Algorithms](https://hdl.handle.net/1959.11/56595) · title check passed.
- Paper: [Mapping soil organic carbon fractions for Australia, their stocks, and uncertainty](https://doi.org/10.5194/bg-20-1559-2023) · title check passed.
- Paper: [Open Remote Sensing Data in Digital Soil Organic Carbon Mapping: A Review](https://doi.org/10.3390/agriculture14071005) · title check passed.
- Dataset: [Divergent environmental drivers reveal global vulnerability of soil organic carbon fractions](https://zenodo.org/records/21847475) · Zenodo · license cc-by-4.0.
- Dataset: [Long time-series (2020-2100) high-resolution (1km) multi-scenario and multi-depth soil organic carbon dataset in China](https://zenodo.org/records/10164674) · Zenodo · license cc-by-4.0.

## Rainfall variability and maize yield

- Papers: 58 close of 104 retrieved. Independent title check 3/3.
- Datasets: 0 close of 20 retrieved. Independent metadata check 0/0.
- Concept groups: rain / precipitation / drought; maize / corn; yield.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [Effect of rainfall and temperature variability on maize yield in the Asante Akim North District, Ghana](https://doi.org/10.1016/j.crsust.2023.100222) · title check passed.
- Paper: [The Effects of Rainfall Variability on Cassava, Yam, and Maize Yields in Imo State, Nigeria, 1987-2016: A Correlational Analysis](https://doi.org/10.62154/ajasfr.2026.022.01015) · title check passed.
- Paper: [Effects of Spatial and Temporal Rainfall Variability on Maize Yields in Ndhiwa Sub-County, Kenya](https://jsre.jkuat.ac.ke/index.php/jsre/article/view/267) · title check passed.
- Leading broader dataset, excluded from the close set: Data, Code, Models, and Results for 'Empirical estimation of yield variability due to weather shocks using biophysical characteristics for U.S. rainfed and irrigated maize, soybeans, and winter wheat'.

## Remote sensing of lake surface temperature

- Papers: 55 close of 110 retrieved. Independent title check 3/3.
- Datasets: 3 close of 30 retrieved. Independent metadata check 3/3.
- Concept groups: lake; temperature / thermal; remote sensing / satellite / landsat.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [he134543/lake_temp_cloud: Code for assessing cloud impact on global lake surface water temperature remote sensing and modeling](https://doi.org/10.5281/zenodo.18691303) · title check passed.
- Paper: [Mind the Cloud: Propagation of Cloud‐Induced Bias in Lake Surface Water Temperature Remote Sensing and Modeling](https://doi.org/10.1029/2025wr041266) · title check passed.
- Paper: [Spatio-temporal Modelling of Remote-sensing Lake Surface Water Temperature Data](http://eprints.gla.ac.uk/169858/1/169858.pdf) · title check passed.
- Dataset: [An integrated dataset of daily lake surface water temperature over Tibetan Plateau](https://zenodo.org/records/6637526) · Zenodo · license cc-by-4.0.
- Dataset: [Satellite-ground synchronous in-situ dataset of water optical parameters and surface temperature for typical lakes in China](https://zenodo.org/records/13777017) · Zenodo · license cc-by-4.0.

## Public transit accessibility for wheelchair users

- Papers: 39 close of 97 retrieved. Independent title check 1/3.
- Datasets: 0 close of 10 retrieved. Independent metadata check 0/0.
- Concept groups: transit / bus / transport / rail; wheelchair / disab / mobility; access.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), Kaggle (not_configured).
- Paper: [Ramps remain a barrier to safe wheelchair user transit bus ingress/egress](https://doi.org/10.1080/17483107.2019.1604824) · review title and abstract.
- Paper: [The Rights Model of Disabilities and Shanghai Rail Transit - Current Wheelchair Accessibility in Shanghai Rail Transit](https://trid.trb.org/view/1127247) · title check passed.
- Paper: [Manual wheelchair propulsion on ramp slopes encountered when boarding public transit buses](https://doi.org/10.1080/17483107.2018.1465602) · review title and abstract.
- Leading broader dataset, excluded from the close set: Can Public Transport Improve Accessibility for the Poor Over the Long Term? Empirical Evidence in Paris, 1968-2010.

## Open educational resources and textbook costs

- Papers: 46 close of 98 retrieved. Independent title check 3/3.
- Datasets: 1 close of 25 retrieved. Independent metadata check 0/1.
- Concept groups: open educational / open textbook / oer; cost / afford / save / price.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), Kaggle (not_configured).
- Paper: [Open Educational Resources Adoption Reduces Textbook Costs without Sacrificing Student Performance in Business and Economics Courses at a Community College](https://doi.org/10.37256/ser.4120231842) · title check passed.
- Paper: [Tips for Sources of Cost-Free and Open Educational Resources to Reduce Textbook Costs in IT Courses](https://doi.org/10.1145/3349266.3351359) · title check passed.
- Paper: [Cost-savings achieved in two semesters through the adoption of open educational resources](https://doi.org/10.19173/irrodl.v15i2.1700) · title check passed.
- Dataset: [ZTC Degree Feasibility Study: Deidentified Survey Dataset](https://zenodo.org/records/23599194) · Zenodo · license cc-by-nc-sa-4.0.

## Formative feedback in undergraduate mathematics

- Papers: 16 close of 90 retrieved. Independent title check 2/3.
- Datasets: 1 close of 12 retrieved. Independent metadata check 1/1.
- Concept groups: feedback / formative / assessment; math / calculus; undergraduate / university / college.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), Kaggle (not_configured).
- Paper: [Feedback without marks: a mixed-methods study of optional formative problem sheets in first-year undergraduate mathematics](https://doi.org/10.35542/osf.io/7r4td_v1) · title check passed.
- Paper: [Formative assessment of proof comprehension in undergraduate mathematics: Affordances of iterative lecturer feedback](https://hal.science/hal-02422668) · title check passed.
- Paper: [Grasping criteria for success: engaging undergraduate students in formative feedback by means of digital peer workshops](https://doi.org/10.1093/teamat/hrac012) · review title and abstract.
- Dataset: [Supporting data for "Getting Students through the Gates: How Self-efficacy and Interest Trajectories Drive Learning Outcomes in Large Mathematics Courses"](https://datahub.hku.hk/articles/dataset/Supporting_data_for_Getting_Students_through_the_Gates_How_Self-efficacy_and_Interest_Trajectories_Drive_Learning_Outcomes_in_Large_Mathematics_Courses_/28782035/1) · DataCite · license cc-by-nc-4.0.

## Second language vocabulary through spaced repetition

- Papers: 32 close of 73 retrieved. Independent title check 3/3.
- Datasets: 3 close of 10 retrieved. Independent metadata check 3/3.
- Concept groups: vocabulary / word / lexical; spaced / spacing / spaced-repetition.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), Kaggle (not_configured).
- Paper: [Enhancing Vocabulary Acquisition in Second Language Learners through Self-Regulation, Spaced Repetition, and Cognitive Load Management Strategies](https://doi.org/10.9734/bpi/lleru/v9/6355) · title check passed.
- Paper: [Effectiveness of Spaced Repetition Techniques for Vocabulary Acquisition for English Language Learners in Maritime Industry](https://doi.org/10.54389/goja3394) · title check passed.
- Paper: [Enhancing Second Language Vocabulary Acquisition through Self-Regulation, Spaced Repetition, and Cognitive Load Management Strategies](https://doi.org/10.9734/ajess/2025/v51i21762) · title check passed.
- Dataset: [EFFECTIVE STRATEGIES FOR MEMORIZING NEW VOCABULARY IN ENGLISH LANGUAGE LEARNING](https://zenodo.org/doi/10.5281/zenodo.15717358) · DataCite · license unreported.
- Dataset: [EFFECTIVE STRATEGIES FOR MEMORIZING NEW VOCABULARY IN ENGLISH LANGUAGE LEARNING](https://zenodo.org/doi/10.5281/zenodo.15738746) · DataCite · license unreported.

## Household food waste measurement

- Papers: 32 close of 101 retrieved. Independent title check 3/3.
- Datasets: 2 close of 23 retrieved. Independent metadata check 2/2.
- Concept groups: household / domestic / consumer; food waste; measur / estimat / quantif / composition.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [A field experiment to assess barriers to accurate household food waste measurements](https://doi.org/10.1016/j.resconrec.2024.107644) · title check passed.
- Paper: [Surveys and Diaries and Scales, Oh My! A Critical Analysis of Household Food Waste Measurement](https://doi.org/10.3390/su16030968) · title check passed.
- Paper: [Towards automatic household food waste measurement with the smart compost bin](https://doi.org/10.1007/s43621-026-04774-6) · title check passed.
- Dataset: [How much measurement is behind the number? A Measurement Effort Score for household food waste studies](https://zenodo.org/records/25193083) · Zenodo · license cc-by-4.0.
- Dataset: [High resolution global dataset of human-provided food wastes in 2021](https://zenodo.org/records/10627569) · Zenodo · license mit-license.

## Microplastics in freshwater sediment

- Papers: 71 close of 104 retrieved. Independent title check 3/3.
- Datasets: 2 close of 20 retrieved. Independent metadata check 2/2.
- Concept groups: microplastic; freshwater / river / lake / stream; sediment.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [Protocol for extraction and analysis of microplastics in freshwater, sediment, and fish samples](https://doi.org/10.1016/j.xpro.2025.104057) · title check passed.
- Paper: [Microplastics in freshwater sediment in the Indo-Sri Lankan region: a review of methodologies](https://doi.org/10.1186/s43591-025-00123-y) · title check passed.
- Paper: [A straightforward protocol for extracting microplastics from freshwater sediment with high organic content](https://doi.org/10.1051/kmae/2025001) · title check passed.
- Dataset: [Methodology for extraction of microplastics associated with sediments from freshwater environments](https://scielo.figshare.com/articles/dataset/Methodology_for_extraction_of_microplastics_associated_with_sediments_from_freshwater_environments/19923727) · Figshare · license unreported.
- Dataset: [Including Impacts of Microplastics and Cellulosic Microfibers in Marine Water and Sediments in Life Cycle Assessment](https://zenodo.org/records/18561652) · Zenodo · license cc-by-4.0.

## Seasonal electricity consumption in households

- Papers: 21 close of 108 retrieved. Independent title check 2/3.
- Datasets: 0 close of 11 retrieved. Independent metadata check 0/0.
- Concept groups: season / winter / summer / temperature; electricity / energy / power; household / residential / domestic.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [Forecasting Household Electricity Consumption by Seasonal Autoregressive Integrated Moving Average (SARIMA) Method](https://doi.org/10.55324/josr.v4i7.2669) · title check passed.
- Paper: [Influence of Natural Parameters and Human Behaviour on Household Electricity Consumption: Analysis of Seasonal and Non-Seasonal Periods](https://doi.org/10.21608/msamsj.2025.370150.1093) · title check passed.
- Paper: [Analyzing Electricity Consumption in Apartment Households in Hanoi, Vietnam](https://doi.org/10.1109/eee-am66675.2025.11473821) · review title and abstract.
- Leading broader dataset, excluded from the close set: domOS Sion Living Lab: Household and Heat Pump Electricity Consumption Data.

## Sentiment analysis of film reviews

- Papers: 38 close of 116 retrieved. Independent title check 3/3.
- Datasets: 9 close of 26 retrieved. Independent metadata check 3/3.
- Concept groups: sentiment / opinion; film / movie / imdb / cinema; review.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [A Systematic Review - Sentiment Analysis Based on Movie Review](https://doi.org/10.48175/ijarsct-29495) · title check passed.
- Paper: [Comparative Analysis of Machine Learning Algorithms for Sentiment Analysis in Film Reviews](https://doi.org/10.56578/ataiml030301) · title check passed.
- Paper: [Croatian Film Review Dataset (Cro-FiReDa): A Sentiment Annotated Dataset of Film Reviews](http://dx.doi.org/10.18653/v1/2023.bsnlp-1.4) · title check passed.
- Dataset: [Lais/Sentiment-Analysis-on-Movie-Reviews](https://huggingface.co/datasets/Lais/Sentiment-Analysis-on-Movie-Reviews) · Hugging Face · license unreported.
- Dataset: [Sentiment analysis in Galaxy with IMDB movie review dataset](https://zenodo.org/records/4477881) · Zenodo · license cc-by-4.0.

## Optical character recognition for historical newspapers

- Papers: 32 close of 85 retrieved. Independent title check 2/3.
- Datasets: 3 close of 12 retrieved. Independent metadata check 2/3.
- Concept groups: ocr / character recognition / text recognition; newspaper / press / gazette; historic / archive / heritage.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [Evaluating the Accuracy of Optical Character Recognition of Historical Newspapers Published in Colonial Lagos](https://komazawa-u.repo.nii.ac.jp/records/2012328) · title check passed.
- Paper: [Optical character recognition quality affects subjective user perception of historical newspaper clippings](https://doi.org/10.1108/jd-01-2023-0002) · title check passed.
- Paper: [Research Agenda for Historical and Multilingual Optical Character Recognition](http://hdl.handle.net/2047/D20297452) · review title and abstract.
- Dataset: [Chinese Newspaper Similarity Dataset (1910–1945): TF-IDF cosine similarity across seven Republican-era newspapers](https://zenodo.org/records/22286183) · Zenodo · license cc-by-4.0.
- Dataset: [Gado2: multilingual newspapers from the Netherlands Indies](https://zenodo.org/records/4980170) · Zenodo · license cc-by-4.0.

## Air quality near schools and road traffic

- Papers: 38 close of 120 retrieved. Independent title check 1/3.
- Datasets: 0 close of 25 retrieved. Independent metadata check 0/0.
- Concept groups: air quality / pollut / particulate / no2; school; traffic / road / vehicle.
- Literature coverage: unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), Kaggle (not_configured).
- Paper: [A Comparative Study Characterizing Traffic Related Air Pollutant Concentrations at Near-Road Communities in El Paso, Texas](https://digitalcommons.utep.edu/open_etd/1524) · review title and abstract.
- Paper: [Air pollution from road traffic near schools and its impact on the physical and psycho-cognitive health of schoolchildren](https://doi.org/10.56334/sei/9.2.14) · title check passed.
- Paper: [Traffic and Meteorological Impacts on Near-Road Air Quality: Summary of Methods and Trends from the Raleigh Near-Road Study](https://doi.org/10.3155/1047-3289.58.7.865) · review title and abstract.
- Leading broader dataset, excluded from the close set: Schools Weather and Air Quality (SWAQ) –Metadata – Urban Network, Sydney (NSW).

## Open access publishing in humanities

- Papers: 34 close of 118 retrieved. Independent title check 3/3.
- Datasets: 7 close of 30 retrieved. Independent metadata check 3/3.
- Concept groups: open access / oa publishing; humanities / arts / history / literature.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [A Scalable and Sustainable Approach to Open Access Publishing and Archiving for Humanities and Social Sciences](https://doi.org/10.17613/2h0tk-zwc23) · title check passed.
- Paper: [Feasibility of Open Access Publishing for Journals Funded by the Social Science and Humanities Research Council of Canada](http://hdl.handle.net/1807/9748) · title check passed.
- Paper: [Freemium as a sustainable economic model for open access electronic publishing in humanities and social sciences](https://doi.org/10.3233/isu-2012-0652) · title check passed.
- Dataset: [Journal Selection Factors and Opinions about Open Access of Austrian Researchers in the Humanities and Social Sciences](https://zenodo.org/records/17824) · Zenodo · license cc-by-4.0.
- Dataset: [Austrian Science Fund (FWF) Open Access Compliance Monitoring 2024](https://zenodo.org/records/15690324) · Zenodo · license cc-by-4.0.

## Income inequality and public library access

- Papers: 19 close of 111 retrieved. Independent title check 0/3.
- Datasets: 0 close of 25 retrieved. Independent metadata check 0/0.
- Concept groups: income / poverty / socioeconomic / inequal; librar; access / use / distribution.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [The social impact of the Public Library on access to productive inclusion](https://doi.org/10.18225/ci.inf.v54i1.7578) · review title and abstract.
- Paper: [Mini Review of Structural Inequities in Public Library Funding, Spatial Access, and Digital Inclusion](https://doi.org/10.21203/rs.3.rs-10173321/v1) · review title and abstract.
- Paper: [Neighborhood Disparities in Access to Information Resources: Measuring and Mapping Public Libraries Funding and Service](https://doi.org/10.21203/rs.3.rs-10176572/v1) · review title and abstract.
- Leading broader dataset, excluded from the close set: electricsheepafrica/africa-owid-income-inequality-atkinson-index-undp.

## Endangered language documentation and speech recognition

- Papers: 28 close of 83 retrieved. Independent title check 3/3.
- Datasets: 1 close of 11 retrieved. Independent metadata check 1/1.
- Concept groups: endangered / low resource; language; speech / audio.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [Highland Puebla Nahuatl Speech Translation Corpus for Endangered Language Documentation](https://doi.org/10.18653/v1/2021.americasnlp-1.7) · title check passed.
- Paper: [Speech Recognition for Endangered and Extinct Samoyedic languages](http://hdl.handle.net/10138/341030) · title check passed.
- Paper: [Building Speech Recognition Systems for Language Documentation: The CoEDL Endangered Language Pipeline and Inference System (ELPIS)](https://doi.org/10.21437/sltu.2018-43) · title check passed.
- Dataset: [DIGITAL TOOLS FOR LANGUAGE PRESERVATION](https://zenodo.org/records/20521381) · Zenodo · license cc-by-4.0.

## Municipal composting and methane emissions

- Papers: 28 close of 116 retrieved. Independent title check 2/3.
- Datasets: 0 close of 11 retrieved. Independent metadata check 0/0.
- Concept groups: compost / organic waste; methane / greenhouse gas.
- Literature coverage: unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [Air Pollutant Emission Rates for Dry Anaerobic Digestion and Composting of Organic Municipal Solid Waste](https://doi.org/10.1021/acs.est.0c03953) · review title and abstract.
- Paper: [Delayed addition of nitrogen-rich substrates during composting of municipal waste: Effects on nitrogen loss, greenhouse gas emissions and compost stability](https://doi.org/10.1016/j.chemosphere.2016.09.123) · title check passed.
- Paper: [Methane and nitrous oxide emission from garden waste composting facilities – emission factors and mitigation potential](https://doi.org/10.5194/egusphere-egu26-15901) · title check passed.
- Leading broader dataset, excluded from the close set: Data for "biochar-composting substantially reduces methane and air pollutant emissions from dairy manure".

## Green roofs and stormwater runoff

- Papers: 60 close of 99 retrieved. Independent title check 3/3.
- Datasets: 0 close of 20 retrieved. Independent metadata check 0/0.
- Concept groups: green roof / vegetated roof; stormwater / runoff.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [A GREEN ROOF BUILD-OUT ANALYSIS FOR THE UNIVERSITY OF CINCINNATI: QUANTIFYING THE REDUCTION OF STORMWATER RUNOFF](http://rave.ohiolink.edu/etdc/view?acc_num=ucin1179454097) · title check passed.
- Paper: [AN ANALYSIS ON THE EFFICIENCY OF GREEN ROOF IN MANAGING URBAN STORMWATER RUNOFF](https://doi.org/10.21837/pm.v19i17.991) · title check passed.
- Paper: [ASSESSING THE PERFORMANCE OF GREEN ROOFS FOR STORMWATER RUNOFF MITIGATION IN THE SOUTH AFRICAN URBAN ENVIRONMENT](https://doi.org/10.4090/juee.2021.v15n2.159172) · title check passed.
- Leading broader dataset, excluded from the close set: DataSheet1_Review on inorganic pollutants in stormwater runoff of non-metal roofs.PDF.

## Accessibility of online exams for blind students

- Papers: 12 close of 78 retrieved. Independent title check 0/3.
- Datasets: 0 close of 11 retrieved. Independent metadata check 0/0.
- Concept groups: exam / assessment; blind / visual impair / screen reader; online / digital.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [Developing an understanding of the nature of accessibility and usability problems blind students face in web-enhanced instruction environments](http://libres.uncg.edu/ir/uncg/f/Babu_uncg_0154D_10785.pdf) · review title and abstract.
- Paper: [TEACHING COMPUTER SCIENCE STUDENTS WITH SPECIAL NEEDS DURING DISTANCE EDUCATION](https://doi.org/10.21125/inted.2022.0601) · review title and abstract.
- Paper: [Aplikasi Ujian Online Berbasis Android Menggunakan Fitur Aksesbilitas Khusus Tunanetra](https://doi.org/10.24036/voteteknika.v8i1.107752) · review title and abstract.
- Leading broader dataset, excluded from the close set: Students' perceptions of online and onsite exam paper review: anonymised dataset, codebook and analysis code.

## Battery degradation in electric buses

- Papers: 25 close of 108 retrieved. Independent title check 3/3.
- Datasets: 0 close of 20 retrieved. Independent metadata check 0/0.
- Concept groups: batter; degrad / aging / ageing / health; bus / transit.
- Literature coverage: semantic_scholar (rate_limited), unpaywall (not_configured). Dataset coverage: Harvard Dataverse (rate_limited), DataCite (timeout), Kaggle (not_configured).
- Paper: [Joint optimization of vehicle scheduling and charging strategies for electric buses to reduce battery degradation](https://doi.org/10.1063/5.0211698) · title check passed.
- Paper: [Battery degradation, operations, and charging in electric buses: a literature review](https://doi.org/10.2139/ssrn.6741291) · title check passed.
- Paper: [A multi-stage optimization of battery electric bus transit with battery degradation](https://doi.org/10.1016/j.energy.2024.131359) · title check passed.
- Leading broader dataset, excluded from the close set: Battery Charge Budgets Near Auxiliary Heating Setpoints In Electric Buses.
