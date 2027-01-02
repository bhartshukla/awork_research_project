"""Run from backend: python -m scripts.research_benchmark.

Makes bounded searches against public sources and writes a local evidence report.
The predeclared title checks measure face relevance, not scientific validity.
"""
from __future__ import annotations

import asyncio
import argparse
import re
from dataclasses import replace
from datetime import datetime, timezone
from pathlib import Path

from app.core.config import get_settings
from app.main import create_app
from app.schemas.literature import LiteratureSearchRequest
from app.services.datasets import DatasetSearch
from app.services.orchestrator import run_literature_search

CASES = (
    ("Small Language Models (SLMs): Evaluating the performance and efficiency of lightweight AI models on resource-constrained devices.",
     ("small language model|slm|lightweight language model|compact language model", "edge|on-device|resource-constrained|mobile|embedded")),
    ("Crop yield prediction", ("crop|maize|wheat|rice", "yield", "predict|forecast|estimat")),
    ("Urban trees and heat exposure", ("tree|canopy|forest|greening", "heat|thermal|temperature")),
    ("School start times and student sleep", ("school|adolescent|student", "start|timing|schedule", "sleep")),
    ("Solar panel recycling methods", ("solar|photovoltaic", "recycl|recover|end-of-life")),
    ("Electric vehicle charging station placement", ("electric vehicle|charging", "station|charger", "placement|location|siting|allocation")),
    ("Building energy demand forecasting", ("building", "energy|load|power", "forecast|predict|estimat")),
    ("Bike sharing demand prediction", ("bike|bicycle|bikeshar", "demand|usage|ridership", "predict|forecast|estimat")),
    ("Urban flood mapping with satellite imagery", ("flood", "urban|city", "satellite|remote sensing|sentinel")),
    ("Mangrove restoration and carbon storage", ("mangrove", "restor|rehabilit", "carbon")),
    ("Soil organic carbon mapping", ("soil", "organic carbon|carbon stock", "map|spatial|estimat")),
    ("Rainfall variability and maize yield", ("rain|precipitation|drought", "maize|corn", "yield")),
    ("Remote sensing of lake surface temperature", ("lake", "temperature|thermal", "remote sensing|satellite|landsat")),
    ("Public transit accessibility for wheelchair users", ("transit|bus|transport|rail", "wheelchair|disab|mobility", "access")),
    ("Open educational resources and textbook costs", ("open educational|open textbook|oer", "cost|afford|save|price")),
    ("Formative feedback in undergraduate mathematics", ("feedback|formative|assessment", "math|calculus", "undergraduate|university|college")),
    ("Second language vocabulary through spaced repetition", ("vocabulary|word|lexical", "spaced|spacing|spaced-repetition")),
    ("Household food waste measurement", ("household|domestic|consumer", "food waste", "measur|estimat|quantif|composition")),
    ("Microplastics in freshwater sediment", ("microplastic", "freshwater|river|lake|stream", "sediment")),
    ("Seasonal electricity consumption in households", ("season|winter|summer|temperature", "electricity|energy|power", "household|residential|domestic")),
    ("Sentiment analysis of film reviews", ("sentiment|opinion", "film|movie|imdb|cinema", "review")),
    ("Optical character recognition for historical newspapers", ("ocr|character recognition|text recognition", "newspaper|press|gazette", "historic|archive|heritage")),
    ("Air quality near schools and road traffic", ("air quality|pollut|particulate|no2", "school", "traffic|road|vehicle")),
    ("Open access publishing in humanities", ("open access|oa publishing", "humanities|arts|history|literature")),
    ("Income inequality and public library access", ("income|poverty|socioeconomic|inequal", "librar", "access|use|distribution")),
    ("Endangered language documentation and speech recognition", ("endangered|low resource", "language", "speech|audio")),
    ("Municipal composting and methane emissions", ("compost|organic waste", "methane|greenhouse gas")),
    ("Green roofs and stormwater runoff", ("green roof|vegetated roof", "stormwater|runoff")),
    ("Accessibility of online exams for blind students", ("exam|assessment", "blind|visual impair|screen reader", "online|digital")),
    ("Battery degradation in electric buses", ("batter", "degrad|aging|ageing|health", "bus|transit")),
)


def passes(text: str, terms: tuple[str, ...]) -> bool:
    normalized = " ".join(re.findall(r"[^\W_]+", text.casefold()))
    return all(any(re.search(r"\b" + re.escape(word.replace("-", " ")), normalized)
                   for word in group.split("|")) for group in terms)


def safe(text: str) -> str:
    return text.replace("\n", " ").replace("[", "(").replace("]", ")").strip()


async def run(topic: str, facets: tuple[str, ...], gate: asyncio.Semaphore, focused: bool = False):
    async with gate:
        # Separate provider registries keep retry counters local to each case.
        settings = replace(get_settings(), frontend_dir=None)
        if not focused:
            settings = replace(settings, search_deadline_seconds=17,
                               provider_timeout_seconds=7, provider_max_retries=1, queries_per_provider=1)
        app = create_app(settings)
        async with app.router.lifespan_context(app):
            literature_response, dataset_response = await asyncio.gather(
                asyncio.wait_for(run_literature_search(
                    request=LiteratureSearchRequest(topic=topic, perProviderLimit=settings.per_provider_limit if focused else 5,
                                                    evidenceFocus="gaps" if focused else None),
                    registry=app.state.provider_registry,
                    settings=settings,
                    request_id="research-benchmark",
                ), timeout=max(45, settings.search_deadline_seconds + 12)),
                asyncio.wait_for(app.state.dataset_catalog.search(DatasetSearch(topic=topic)),
                                 timeout=max(45, settings.search_deadline_seconds + 12)),
                return_exceptions=True,
            )
        literature, repository = [
            {"error": type(result).__name__} if isinstance(result, BaseException)
            else result.model_dump(mode="json", by_alias=True)
            for result in (literature_response, dataset_response)
        ]
        corpus = literature.get("corpus", {})
        papers = corpus.get("papers", [])
        datasets = repository.get("datasets", [])
        focus = [paper for paper in papers if paper["relevance"]["topicMatch"] is True]
        close = [dataset for dataset in datasets if dataset["topicMatch"] is True]
        sample = focus[:3]
        title_hits = sum(passes(paper["title"], facets) for paper in sample)
        confidence = [dataset for dataset in close[:3]
                      if passes(dataset["name"] + " " + (dataset.get("description") or ""), facets)]
        print(f"{topic}: {len(focus)}/{len(papers)} papers, {len(close)}/{len(datasets)} datasets, titles {title_hits}/{len(sample)}", flush=True)
        return topic, facets, corpus, repository, papers, datasets, focus, close, title_hits, len(sample), len(confidence)


def status(entries: list[dict], key: str) -> str:
    nonstandard = [f"{entry.get(key)} ({entry.get('status')})" for entry in entries if entry.get("status") != "ok"]
    return ", ".join(nonstandard) if nonstandard else ("All responded" if entries else "No provider status")


async def main(focused: bool, target: Path) -> None:
    if target.exists():
        raise FileExistsError(f"Choose a new report path: {target}")
    gate = asyncio.Semaphore(2)
    results = await asyncio.gather(*(run(topic, terms, gate, focused) for topic, terms in CASES))
    title_hits = sum(result[8] for result in results)
    title_total = sum(result[9] for result in results)
    dataset_hits = sum(result[10] for result in results)
    dataset_total = sum(min(len(result[7]), 3) for result in results)
    blocks = [
        "# Live research benchmark",
        "",
        f"Run at {datetime.now(timezone.utc).isoformat(timespec='minutes')}. {len(results)} predeclared topics.",
        "",
        "Two topics ran concurrently through the application's retrieval services. Dataset discovery used the first results page. Counts reflect the providers that responded.",
        "Literature used the configured gap-search settings." if focused else
        "Literature was limited to five results per provider and one query variant, with a 17-second deadline and one retry.",
        "",
        "Each paper was screened by the application. A separate, predeclared title checklist looked for every concept group among the first three screened papers using word starts and phrase matches. The dataset check considers up to three screened titles and descriptions. A missed checklist can reflect different wording and a pass can still miss context. These are retrieval checks, not a measure of factual accuracy, bias or study quality.",
        "",
        f"- Close paper matches on {sum(bool(r[6]) for r in results)}/{len(results)} topics.",
        f"- Close dataset matches on {sum(bool(r[7]) for r in results)}/{len(results)} topics.",
        f"- Independent check: {title_hits}/{title_total} sampled titles and {dataset_hits}/{dataset_total} sampled dataset records contained all predeclared concept groups.",
        "",
    ]
    for topic, facets, corpus, repository, papers, datasets, focus, close, hits, sampled, data_hits in results:
        blocks.extend([
            f"## {topic}", "",
            f"- Papers: {len(focus)} close of {len(papers)} retrieved. Independent title check {hits}/{sampled}.",
            f"- Datasets: {len(close)} close of {len(datasets)} retrieved. Independent metadata check {data_hits}/{min(len(close), 3)}.",
            f"- Concept groups: {'; '.join(group.replace('|', ' / ') for group in facets)}.",
            f"- Literature coverage: {status(corpus.get('providerStatuses', []), 'provider')}. "
            f"Dataset coverage: {status(repository.get('statuses', []), 'repository')}.",
        ])
        for paper in focus[:3]:
            access = paper.get("access", {})
            url = access.get("landingPageUrl") or (f"https://doi.org/{paper['doi']}" if paper.get("doi") else "")
            title = safe(paper["title"])
            label = "title check passed" if passes(title, facets) else "review title and abstract"
            blocks.append(f"- Paper: [{title}]({url}) · {label}." if url.startswith(("http://", "https://")) else f"- Paper: {title} · source URL unavailable · {label}.")
        for dataset in close[:2]:
            blocks.append(f"- Dataset: [{safe(dataset['name'])}]({dataset['sourceUrl']}) · {dataset['repository']} · license {dataset.get('license') or 'unreported'}.")
        if not focus and papers:
            blocks.append(f"- Leading broader result, excluded from the close set: {safe(papers[0]['title'])}.")
        if not close and datasets:
            blocks.append(f"- Leading broader dataset, excluded from the close set: {safe(datasets[0]['name'])}.")
        blocks.append("")
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("x", encoding="utf-8") as report:
        report.write("\n".join(blocks))
    print(f"Report: {target}", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--focused", action="store_true", help="Use the configured gap-search limits.")
    parser.add_argument(
        "--output", type=Path,
        default=Path(__file__).resolve().parents[1] / ".local-data" / "research-benchmark.md",
        help="New report path. Defaults to backend/.local-data/research-benchmark.md.",
    )
    options = parser.parse_args()
    asyncio.run(main(options.focused, options.output))
