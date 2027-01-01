"""Capture 100 live research cases with fixed relevance criteria and budgets."""
from __future__ import annotations

import asyncio
import json
import logging
from dataclasses import replace
from pathlib import Path
from time import monotonic

from app.core.config import get_settings
from app.main import create_app
from app.schemas.literature import LiteratureSearchRequest, Paper, QueryPlan
from app.services.datasets import DatasetSearch
from app.services.dedup import normalize_title
from app.services.orchestrator import run_literature_search
from app.services.relevance import score_relevance
from scripts.research_benchmark import CASES
from scripts.generalization_cases import CONFIRMATION, DEVELOPMENT, UNSEEN

# Each row is a topic followed by required facet groups. Pipes mark alternative wording.
ADDITIONAL = """
Urban heat islands and cool pavements;urban heat|heat island;pavement|asphalt|albedo;cool|temperatur
Rain gardens for removing nutrients from stormwater;rain garden|bioretention|biofiltration;stormwater|runoff;nutrient|nitrogen|phosphor
Climate change and alpine snowpack;climate|warming;alpine|mountain;snowpack|snow cover|snow water
Seagrass restoration and carbon sequestration;seagrass;restor|rehabilit;carbon|sequestrat
Measuring drought stress in grapes with remote sensing;grape|vineyard|grapevine;drought|water stress;remote sensing|satellite|imagery
Pollinator habitat in field margins;pollinator|bee;field margin|buffer strip|flower strip;habitat|diversity
Flood forecasting in ungauged basins;flood;predict|forecast|estimat;ungauged|unmonitored
Sea level rise and coastal wetland migration;sea level|sea-level|inundation;wetland|marsh;migrat|transgress|retreat
Mapping wildfire recovery using satellite imagery;wildfire|burn;recover|regrowth|regenerat;satellite|remote sensing|landsat|sentinel
Agricultural irrigation efficiency with soil moisture sensors;irrigat;soil moistur;sensor|monitor;efficien|schedul|water sav
Second-life electric vehicle batteries for grid storage;second life|repurpos|reuse;electric vehicle|ev batter;grid|stationary energy stor
Heat pumps in cold climates;heat pump;cold climat|low temperature|winter;perform|efficien|cop
Offshore wind turbine maintenance scheduling;offshore wind;maintenan|repair;schedul|optim|plan
Thermal comfort in naturally ventilated classrooms;thermal comfort|indoor temperature;naturally ventil|natural ventil;classroom|school
Embodied carbon in mass timber construction;embodied carbon|life cycle|carbon footprint;mass timber|cross laminated timber|clt;construct|build
Structural health monitoring using vibration sensors;structural health|damage detection;vibrat|dynamic|modal;sensor|monitor|acceleromet
Recycled aggregate concrete strength prediction;recycled aggregate|recycled concrete;concrete;strength;predict|estimat|model
Hydrogen storage in salt caverns;hydrogen;salt cavern|halite|salt dome;stor
Residential rooftop solar adoption and electricity tariffs;rooftop solar|residential photovoltaic|residential pv;adopt|install|deploy;tariff|price|net meter
Peak electricity demand and household air conditioning;peak demand|peak load;air condition|cooling;household|residential
Reading fluency and text-to-speech support for dyslexic students;dyslex;text to speech|read aloud|speech synthes;read|fluency
Retrieval practice in introductory psychology courses;retrieval practice|testing effect|practice test;psycholog;course|student|class
Peer instruction in introductory physics;peer instruction|peer discussion;physics;introduct|student|course
Coding workshops for older adult learners;coding|programming|computational thinking;older adult|senior|elder;workshop|teach|learn
Bilingual education and math achievement;bilingual|dual language|dual immersion;math|numeracy;achieve|perform|outcome
Rubric-based grading in university writing courses;rubric|criteria based;writ;university|college|undergraduate;grad|assess
Adaptive reading exercises for primary school students;adaptive|personalized|differentiated;read|literacy;primary school|elementary|child
Feedback timing in online courses;feedback;timing|delay|immediate;online|digital|e learning;cours|learn
Multilingual subtitle use in second language listening;subtitle|caption;second language|foreign language|l2;listen|comprehension
Library makerspaces and undergraduate learning;makerspace|maker space|fabrication lab;librar;undergraduate|universit|college;learn|skill
Public transit fare abolition and ridership;transit|bus|transport;fare free|free fare|zero fare|fare abolition;ridership|passenger|travel
Food accessibility in rural communities;food access|food desert|food environment;rural;communit|household|resident
Digital public services and older adults;digital|online|e government;public servic|government servic;older adult|senior|elder
Housing affordability and commuting distance;housing|rent;afford|price|cost;commut|travel distance
Public parks and neighborhood income inequality;park|green spac;income|socioeconom|depriv;neighborhood|urban|city;inequal|dispar|access
Rural broadband and small business formation;broadband|internet access;rural;small business|entrepreneur|firm|startup|start up
Remote work and downtown retail foot traffic;remote work|telework|work from home;downtown|city center|central business;retail|foot traffic|pedestrian
Public bike lanes and commuter cycling;bike lane|cycling infrastructure|cycle lane;commut|journey to work;bicycl|bike|cycling
Community-led participatory budgeting outcomes;participatory budget;communit|citizen;outcome|impact|spend|allocat
Digital accessibility of municipal websites;accessib|wcag;municipal|local government|city government;website|web portal
Retrieval augmented generation citation accuracy;retrieval augmented|rag;citation|source attribution;accuracy|correctness|faithful|ground
Low-resource speech recognition for accented English;speech recognition|asr;accent;english;low resource|limited data|few shot
Comparing BM25 and dense retrieval for scientific search;bm25|sparse retriev;dense retriev|embedding;scientific|scholarly|academic;retriev|search
Question answering over scientific tables;question answer|qa;table|tabular;scientific|scholarly|research paper
Document layout analysis for digitized manuscripts;layout analy|document segmentation|page segmentation;manuscript|historical document;digitiz|scan|imag
Image captioning for museum collections;image caption|image description;museum|heritage|art collection
Multilingual entity linking for historical archives;entity link|entity disambiguation;multilingual|cross lingual;historical|archive|heritage
Interactive visualizations for exploring biodiversity data;visualization|visualisation|dashboard;biodiversity|species occurrence;interact|explor
Recommender systems for academic papers;recommend|suggestion;academic paper|scholarly|scientific paper|publication
Version identification in scholarly metadata;version|preprint;scholarly|bibliographic|publication;metadata|identif|dedup|link
Telehealth access for rural older adults;telehealth|telemedicine|virtual care;rural;older adult|elder|senior;access|use|utiliz
Patient portal use and health literacy;patient portal|electronic patient record;health literacy|digital literacy;use|engag|adopt|access
Wearable sensors for measuring walking speed in older adults;wearable|accelerometer|inertial sensor;walk|gait;speed|velocity;older adult|elder
Noise exposure and sleep in urban apartment buildings;noise|sound;sleep;urban|apartment|residential
Emergency department crowding and waiting times;emergency department|emergency room;crowd|overcrowd;wait|delay|length of stay
Outdoor green space and physical activity among adolescents;green space|park|greenspace;physical activity|exercise;adolescen|teen|youth
Dietary survey nonresponse and measurement bias;dietary|food intake|nutrition;survey|questionnaire;nonresponse|non response|bias
Accessibility of vaccination clinics by public transit;vaccin|immuniz;clinic|site|cent;access|travel;transit|public transport
Primary care appointment reminders and attendance;primary care|general practice;remind|sms|text messag;attend|no show|missed appoint
Open datasets for rehabilitation exercise assessment;rehabilitat|physiotherap|physical ther;exercise|movem;assess|evaluat|dataset|benchmark
Spanish-language migration narratives in digital archives;spanish|hispan|español;migrat|immigr|migración;narrat|story|oral histor;digital|archiv
Women authors in eighteenth-century printed catalogs;women|female;author|writer;eighteenth|18th;catalog|bibliograph|print
Digitizing oral histories in community archives;oral histor|oral tradition;communit;archiv|digitiz|digitis
Museum visitor wayfinding and multilingual signage;museum;wayfind|navigation|signag;multilingual|translation|bilingual
Digital restitution of cultural heritage collections;digital|virtual;restitution|repatriation;cultural heritage|museum|collection
Accent variation in spontaneous spoken French;accent|pronunciat|phonetic;spontaneous|conversation|spoken;french|français
Comment les arbres urbains réduisent-ils la chaleur ?;arbre|urban tree|canop|street tree|urban forest;chaleur|heat|temperatur|températur;urbain|urban|cit|ville
Efectos de la sequía sobre el rendimiento del maíz;sequía|sequia|drought|water stress;rendimiento|yield;maíz|maiz|maize|corn
Self-supervised learning;self supervised|self-supervised;learn|representation|pretrain
What can studies tell us about nighttime bus accessibility for wheelchair users?;night|evening|overnight;bus|public transit;wheelchair|mobility|disab;access
"""

OUTPUT = Path(".local-data/senior-qa-100.jsonl")


def result(value):
    if isinstance(value, BaseException):
        return {"error": type(value).__name__}
    return value.model_dump(mode="json", by_alias=True)


async def audit(output_path: Path, cohort: str) -> None:
    regression = CASES + tuple((topic, tuple(facets)) for topic, *facets in (
        line.split(";") for line in ADDITIONAL.strip().splitlines()
    ))
    cohorts = {"regression": regression, "development": DEVELOPMENT, "unseen": UNSEEN, "confirmation": CONFIRMATION}
    topics = cohorts[cohort]
    all_topics = [topic.casefold() for group in cohorts.values() for topic, _ in group]
    assert len(regression) == 100 and len(all_topics) == len(set(all_topics))
    output_path.parent.mkdir(exist_ok=True)
    settings = replace(get_settings(), frontend_dir=None, provider_max_retries=0,
                       provider_timeout_seconds=6, search_deadline_seconds=16, queries_per_provider=2)
    slots = asyncio.Semaphore(4)
    logging.getLogger("awork.providers").setLevel(logging.ERROR)
    started = monotonic()
    with output_path.open("x", encoding="utf-8") as output:
        async def run(index: int, topic: str, facets: tuple[str, ...]) -> None:
            async with slots:
                start = monotonic()
                app = create_app(settings)
                async with app.router.lifespan_context(app):
                    literature, datasets = await asyncio.gather(
                        run_literature_search(
                            request=LiteratureSearchRequest(topic=topic, perProviderLimit=10, evidenceFocus="gaps"),
                            registry=app.state.provider_registry, settings=settings, request_id=f"qa-{index:03}",
                        ),
                        app.state.dataset_catalog.search(DatasetSearch(topic=topic)),
                        return_exceptions=True,
                    )
                row = {"index": index, "topic": topic, "facets": facets, "seconds": round(monotonic() - start, 2),
                       "cohort": cohort, "totalCases": len(topics),
                       "literature": result(literature), "datasets": result(datasets)}
                output.write(json.dumps(row, ensure_ascii=False) + "\n")
                output.flush()
                print(f"{index:03}/{len(topics)} · {row['seconds']:>5.1f}s · {topic}", flush=True)

        await asyncio.gather(*(run(index, topic, facets) for index, (topic, facets) in enumerate(topics, 1)))
    print(f"Completed {len(topics)} cases in {monotonic() - started:.0f}s: {output_path}", flush=True)


def rerank_capture(source_path: Path, output_path: Path) -> None:
    """Re-score captured papers in place in a copy, without changing upstream results."""
    output_path.parent.mkdir(exist_ok=True)
    with source_path.open(encoding="utf-8") as source, output_path.open("x", encoding="utf-8") as output:
        for line in source:
            row = json.loads(line)
            if corpus := row["literature"].get("corpus"):
                plan = QueryPlan.model_validate(corpus["queryPlan"])
                papers = [Paper.model_validate(raw) for raw in corpus["papers"]]
                for paper in papers:
                    paper.relevance = score_relevance(
                        plan, title=paper.title, abstract=paper.abstract, keywords=paper.keywords,
                        concepts=paper.concepts, venue=paper.venue,
                        retrieval_queries=[hit.query for hit in paper.retrieval_queries],
                    )
                papers.sort(key=lambda paper: (-paper.relevance.score, normalize_title(paper.title), paper.id))
                corpus["papers"] = [result(paper) for paper in papers]
            output.write(json.dumps(row, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Capture the 100-topic live research benchmark.")
    parser.add_argument("--output", type=Path, default=OUTPUT)
    parser.add_argument("--rerank", type=Path, help="Re-score a captured corpus offline and save a separate file.")
    parser.add_argument("--cohort", choices=("regression", "development", "unseen", "confirmation"), default="regression")
    args = parser.parse_args()
    if args.rerank:
        rerank_capture(args.rerank, args.output)
    else:
        asyncio.run(audit(args.output, args.cohort))
