"""Reproducible live academic-search relevance benchmark.

This script retrieves real records from the configured academic providers,
deduplicates the combined pool once, and compares two rankers over that *same*
pool:

* ``legacy``: the lexical scorer that existed before this change
  (git commit d160f5a, ``backend/app/services/research/ranking.py``).
* ``improved``: the deterministic lexical ranker in
  ``app.services.research.ranking``.

It also reports the effect of the improved API relevance view, which removes
clearly unmatched records when at least one supported record exists.

IMPORTANT: relevance labels are produced by the explicit keyword rubrics
below. They are transparent automated heuristics, NOT human relevance
judgments, and are not ground truth. Inspect the printed titles/abstracts (or
the JSON output) before drawing human-level conclusions. No result, label,
metadata value or statistic is fabricated: everything comes from the live
providers or from the deterministic formulas in this file.

Usage (from ``backend/``)::

    .venv\\Scripts\\python.exe scripts\\research_benchmark.py
    .venv\\Scripts\\python.exe scripts\\research_benchmark.py --output bench.json
"""
from __future__ import annotations

import argparse
import asyncio
import json
import re
import sys
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable, Dict, Iterable, List, Optional, Sequence, Set, Tuple

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.integrations.academic.base import (  # noqa: E402
    AcademicProvider,
    ProviderRequestError,
    SearchFilters,
)
from app.schemas.paper import NormalizedPaper  # noqa: E402
from app.services.research.ranking import (  # noqa: E402
    paper_has_query_support,
    rank_papers,
)
from app.services.research.service import ResearchSearchService  # noqa: E402

# ---------------------------------------------------------------------------
# Legacy scorer copied from main/d160f5a for a like-for-like comparison.
# ---------------------------------------------------------------------------
_LEGACY_STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "been", "being", "but",
    "by", "can", "could", "did", "do", "does", "for", "from", "had",
    "has", "have", "how", "in", "into", "is", "it", "its", "may",
    "might", "not", "of", "on", "or", "our", "should", "that", "the",
    "their", "there", "these", "this", "those", "through", "to", "under",
    "was", "were", "what", "when", "where", "which", "who", "why",
    "will", "with", "would",
}
_LEGACY_ALIASES = (
    {"india", "indian"},
    {"ai", "artificial", "intelligence"},
    {"frontier", "foundation", "large", "language", "llm", "llms"},
    {"model", "models"},
    {"develop", "developed", "developing", "development"},
    {"healthcare", "health", "medical"},
)


def _legacy_tokens(value: str) -> Set[str]:
    words = re.findall(r"[a-z][a-z0-9]+", (value or "").casefold())
    result: Set[str] = set()
    for word in words:
        if word in _LEGACY_STOP_WORDS or len(word) < 2:
            continue
        if len(word) > 5 and word.endswith("ies"):
            word = word[:-3] + "y"
        elif len(word) > 5 and word.endswith("ing"):
            word = word[:-3]
        elif len(word) > 4 and word.endswith("ed"):
            word = word[:-2]
        elif len(word) > 4 and word.endswith("s") and not word.endswith("ss"):
            word = word[:-1]
        result.add(word)
    return result


def _legacy_expand(tokens: Iterable[str]) -> Set[str]:
    expanded = set(tokens)
    for group in _LEGACY_ALIASES:
        normalized = set().union(*(_legacy_tokens(term) for term in group))
        if expanded.intersection(normalized):
            expanded.update(normalized)
    return expanded


def legacy_relevance_score(query: str, paper: NormalizedPaper) -> float:
    query_terms = _legacy_expand(_legacy_tokens(query))
    if not query_terms:
        return 0.0
    title_terms = _legacy_expand(_legacy_tokens(paper.title or ""))
    topic_terms = _legacy_expand(_legacy_tokens(" ".join(paper.topics or [])))
    abstract_terms = _legacy_expand(_legacy_tokens(paper.abstract or ""))
    title_hits = len(query_terms & title_terms)
    topic_hits = len(query_terms & topic_terms)
    abstract_hits = len(query_terms & abstract_terms)
    coverage = len(query_terms & (title_terms | topic_terms | abstract_terms))
    return (
        6.0 * title_hits
        + 3.5 * topic_hits
        + abstract_hits
        + 4.0 * coverage / len(query_terms)
    )


def legacy_rank_papers(query: str, papers: Sequence[NormalizedPaper]) -> List[NormalizedPaper]:
    return [
        paper
        for _, paper in sorted(
            enumerate(papers),
            key=lambda item: (-legacy_relevance_score(query, item[1]), item[0]),
        )
    ]


# ---------------------------------------------------------------------------
# Transparent automated relevance rubrics (not human ground truth).
# Each rubric requires every named keyword group to appear in title, abstract
# or provider topics. Patterns use word boundaries/regexes to avoid substring
# accidents (for example "rag" in "storage").
# ---------------------------------------------------------------------------
@dataclass(frozen=True)
class Rubric:
    query: str
    intent_note: str
    groups: Dict[str, str]


RUBRICS: List[Rubric] = [
    Rubric(
        query="Why has India not developed a frontier AI model?",
        intent_note=(
            "Requires India context AND a frontier/foundation/LLM/generative-AI "
            "model-specific reference; papers on generic AI or Indian IT are not counted."
        ),
        groups={
            "india": r"\b(?:india|indian|bharat)\b",
            "frontier_ai_model": (
                r"\b(?:large language models?|llms?|foundation models?|"
                r"frontier (?:ai )?models?|frontier ai|generative ai|"
                r"ai models?|artificial intelligence models?|"
                r"ai (?:research|ecosystems?|capabilities|sovereignty))\b"
            ),
        },
    ),
    Rubric(
        query="Federated learning for healthcare data privacy.",
        intent_note=(
            "Requires federated learning AND healthcare/clinical context AND a "
            "privacy/security/confidentiality term."
        ),
        groups={
            "federated_learning": r"\b(?:federated learning|federated machine learning)\b",
            "healthcare": (
                r"\b(?:healthcare|health care|medical|clinical|medicine|"
                r"biomedical|hospital|patient|ehr|electronic health records?)\b"
            ),
            "privacy": (
                r"\b(?:privacy|privacy-preserving|privacy-preserving|confidentiality|"
                r"data protection|secure|security)\b"
            ),
        },
    ),
    Rubric(
        query="Impact of climate change on Indian agriculture.",
        intent_note=(
            "Requires climate change/variability terminology AND agriculture/crop "
            "terminology AND India/Indian context."
        ),
        groups={
            "climate": r"\b(?:climate change|climate variability|global warming|climatic)\b",
            "agriculture": (
                r"\b(?:agriculture|agricultural|farming|crops?|cropping|"
                r"farmers?|agrarian)\b"
            ),
            "india": r"\b(?:india|indian|bharat)\b",
        },
    ),
    Rubric(
        query="Reducing hallucinations in Retrieval-Augmented Generation.",
        intent_note=(
            "Requires retrieval-augmented generation/RAG AND a hallucination, "
            "factual-error or faithfulness/groundedness term."
        ),
        groups={
            "rag": r"\b(?:retrieval[- ]augmented generation|retrieval augmentation|rag)\b",
            "hallucination": (
                r"\b(?:hallucinat\w*|factual (?:errors?|inaccuracies|inconsistenc\w*)|"
                r"fabricat\w*|faithful\w*|groundedness)\b"
            ),
        },
    ),
    Rubric(
        query="Explainable AI in medical diagnosis.",
        intent_note=(
            "Requires explainable-AI/interpretability/XAI terminology AND "
            "medical/clinical/diagnosis terminology."
        ),
        groups={
            "explainable_ai": (
                r"\b(?:explainable (?:ai|artificial intelligence)|"
                r"explainable machine learning|explainability|interpretab\w*|xai)\b"
            ),
            "medical": (
                r"\b(?:medical|clinical|healthcare|health care|diagnos\w*|"
                r"disease|patient|medicine|biomedical)\b"
            ),
        },
    ),
]


def _searchable_text(paper: NormalizedPaper) -> str:
    return " ".join(
        [
            paper.title or "",
            paper.abstract or "",
            " ".join(paper.topics or []),
        ]
    ).casefold()


def is_relevant_by_rubric(rubric: Rubric, paper: NormalizedPaper) -> bool:
    text = _searchable_text(paper)
    return all(re.search(pattern, text, re.IGNORECASE) for pattern in rubric.groups.values())


def precision_at_k(
    rubric: Rubric, ranked: Sequence[NormalizedPaper], k: int
) -> float:
    top = ranked[:k]
    hits = sum(1 for paper in top if is_relevant_by_rubric(rubric, paper))
    return round(hits / k, 4) if k > 0 else 0.0


def irrelevant_rate(
    rubric: Rubric, ranked: Sequence[NormalizedPaper], k: int
) -> float:
    top = ranked[:k]
    if not top:
        return 0.0
    irrelevant = sum(1 for paper in top if not is_relevant_by_rubric(rubric, paper))
    return round(irrelevant / len(top), 4)


def metadata_summary(papers: Sequence[NormalizedPaper]) -> Dict[str, Any]:
    total = len(papers)
    if not total:
        return {
            "n": 0,
            "title_rate": 0.0,
            "authors_rate": 0.0,
            "year_rate": 0.0,
            "doi_rate": 0.0,
            "source_rate": 0.0,
            "abstract_rate": 0.0,
            "minimum_core_rate": 0.0,
        }

    def rate(pred: Callable[[NormalizedPaper], bool]) -> float:
        return round(sum(1 for p in papers if pred(p)) / total, 4)

    doi_re = re.compile(r"^10\.\d{4,9}/\S+$", re.IGNORECASE)
    return {
        "n": total,
        "title_rate": rate(lambda p: bool((p.title or "").strip())),
        "authors_rate": rate(lambda p: bool(p.authors)),
        "year_rate": rate(
            lambda p: isinstance(p.publication_year, int)
            and 1900 <= p.publication_year <= 2030
        ),
        "doi_rate": rate(lambda p: bool(p.doi and doi_re.match(p.doi))),
        "source_rate": rate(lambda p: bool((p.source or "").strip())),
        "abstract_rate": rate(lambda p: bool((p.abstract or "").strip())),
        "minimum_core_rate": rate(
            lambda p: bool((p.title or "").strip())
            and bool(p.authors)
            and bool((p.source or "").strip())
        ),
    }


def paper_brief(rubric: Rubric, paper: NormalizedPaper, rank: int) -> Dict[str, Any]:
    return {
        "rank": rank,
        "relevant_by_rubric": is_relevant_by_rubric(rubric, paper),
        "has_query_support": paper_has_query_support(rubric.query, paper),
        "title": paper.title,
        "year": paper.publication_year,
        "source": paper.source,
        "providers": list(paper.providers or []),
        "doi": paper.doi,
        "has_abstract": bool((paper.abstract or "").strip()),
        "topics": list(paper.topics or [])[:5],
    }


async def _fetch_provider(
    svc: ResearchSearchService,
    provider: AcademicProvider,
    query: str,
    filters: SearchFilters,
) -> Tuple[str, List[NormalizedPaper], Optional[str], float]:
    started = time.perf_counter()
    timeout = svc._provider_timeout_seconds(provider)
    try:
        result = await asyncio.wait_for(
            provider.search(
                query,
                SearchFilters(
                    page=filters.page,
                    page_size=filters.page_size,
                    sort=filters.sort,
                ),
            ),
            timeout=timeout,
        )
        if result is None:
            result = []
        if not isinstance(result, list):
            return (
                provider.name,
                [],
                "Provider returned an unexpected response shape.",
                time.perf_counter() - started,
            )
        return provider.name, result, None, time.perf_counter() - started
    except asyncio.TimeoutError:
        return (
            provider.name,
            [],
            "Provider request timed out before a response was returned.",
            time.perf_counter() - started,
        )
    except ProviderRequestError as exc:
        return provider.name, [], exc.message, time.perf_counter() - started
    except Exception as exc:  # noqa: BLE001 - benchmark reports provider failures
        return (
            provider.name,
            [],
            f"{type(exc).__name__}: {exc}",
            time.perf_counter() - started,
        )


async def benchmark_query(
    svc: ResearchSearchService,
    rubric: Rubric,
    page_size: int,
) -> Dict[str, Any]:
    started = time.perf_counter()
    filters = SearchFilters(page=1, page_size=page_size, sort="relevance")
    provider_results = await asyncio.gather(
        *[
            _fetch_provider(svc, provider, rubric.query, filters)
            for provider in svc.providers.values()
        ]
    )

    raw: List[NormalizedPaper] = []
    provider_report: List[Dict[str, Any]] = []
    for pid, papers, error, elapsed in provider_results:
        for paper in papers:
            if pid not in paper.providers:
                paper.providers.append(pid)
        raw.extend(papers)
        provider_report.append(
            {
                "provider": pid,
                "count": len(papers),
                "elapsed_s": round(elapsed, 2),
                "error": error,
            }
        )
    deduped = svc._deduplicate(raw)
    legacy_ranked = legacy_rank_papers(rubric.query, deduped)
    improved_ranked = rank_papers(rubric.query, deduped)
    supported = [p for p in deduped if paper_has_query_support(rubric.query, p)]
    filtered_ranked = (
        rank_papers(rubric.query, supported)
        if supported and len(supported) < len(deduped)
        else improved_ranked
    )

    def score_block(ranked: Sequence[NormalizedPaper]) -> Dict[str, Any]:
        return {
            "n_results": len(ranked),
            "precision_at_5": precision_at_k(rubric, ranked, 5),
            "precision_at_10": precision_at_k(rubric, ranked, 10),
            "irrelevant_rate_top_10": irrelevant_rate(rubric, ranked, 10),
            "top_10": [
                paper_brief(rubric, paper, index + 1)
                for index, paper in enumerate(ranked[:10])
            ],
        }

    legacy_block = score_block(legacy_ranked)
    improved_block = score_block(improved_ranked)
    filtered_block = score_block(filtered_ranked)
    elapsed = time.perf_counter() - started

    return {
        "query": rubric.query,
        "rubric_note": rubric.intent_note,
        "rubric_groups": rubric.groups,
        "ranking_method": "deterministic_lexical",
        "providers": provider_report,
        "provider_errors": [
            {"provider": item["provider"], "message": item["error"]}
            for item in provider_report
            if item["error"]
        ],
        "raw_count": len(raw),
        "deduped_count": len(deduped),
        "duplicates_removed": len(raw) - len(deduped),
        "unrelated_filtered": len(deduped) - len(filtered_ranked),
        "elapsed_s": round(elapsed, 2),
        "metadata": {
            "deduped_pool": metadata_summary(deduped),
            "legacy_top_10": metadata_summary(legacy_ranked[:10]),
            "improved_top_10": metadata_summary(improved_ranked[:10]),
            "filtered_top_10": metadata_summary(filtered_ranked[:10]),
        },
        "legacy": legacy_block,
        "improved": improved_block,
        "improved_filtered_api_view": filtered_block,
    }


def _aggregate(results: Sequence[Dict[str, Any]]) -> Dict[str, Any]:
    def mean(values: Sequence[float]) -> float:
        return round(sum(values) / len(values), 4) if values else 0.0

    def collect(key: str, field: str) -> float:
        return mean([item[key][field] for item in results])

    return {
        "n_queries": len(results),
        "legacy_mean_precision_at_5": collect("legacy", "precision_at_5"),
        "legacy_mean_precision_at_10": collect("legacy", "precision_at_10"),
        "legacy_mean_irrelevant_rate_top_10": collect(
            "legacy", "irrelevant_rate_top_10"
        ),
        "improved_mean_precision_at_5": collect("improved", "precision_at_5"),
        "improved_mean_precision_at_10": collect("improved", "precision_at_10"),
        "improved_mean_irrelevant_rate_top_10": collect(
            "improved", "irrelevant_rate_top_10"
        ),
        "improved_filtered_mean_precision_at_5": collect(
            "improved_filtered_api_view", "precision_at_5"
        ),
        "improved_filtered_mean_precision_at_10": collect(
            "improved_filtered_api_view", "precision_at_10"
        ),
        "improved_filtered_mean_irrelevant_rate_top_10": collect(
            "improved_filtered_api_view", "irrelevant_rate_top_10"
        ),
        "total_raw_records": sum(item["raw_count"] for item in results),
        "total_deduped_records": sum(item["deduped_count"] for item in results),
        "total_duplicates_removed": sum(item["duplicates_removed"] for item in results),
        "total_unrelated_filtered": sum(item["unrelated_filtered"] for item in results),
        "provider_error_queries": sum(
            1 for item in results if item["provider_errors"]
        ),
    }


def _print_summary(report: Dict[str, Any]) -> None:
    print("LIVE ACADEMIC SEARCH BENCHMARK")
    print("Automated rubric labels are heuristic checks, NOT human judgments.")
    print("")
    for item in report["results"]:
        print("=" * 78)
        print("QUERY:", item["query"])
        print("Rubric:", item["rubric_note"])
        print(
            f"Pool: raw={item['raw_count']} deduped={item['deduped_count']} "
            f"duplicates_removed={item['duplicates_removed']} "
            f"unrelated_filtered={item['unrelated_filtered']} "
            f"elapsed={item['elapsed_s']}s"
        )
        if item["provider_errors"]:
            print(
                "Provider errors:",
                "; ".join(
                    f"{err['provider']}: {err['message']}"
                    for err in item["provider_errors"]
                ),
            )
        for label, key in (
            ("LEGACY (main d160f5a)", "legacy"),
            ("IMPROVED (same pool)", "improved"),
            ("IMPROVED + API unrelated filter", "improved_filtered_api_view"),
        ):
            block = item[key]
            print(
                f"  {label}: P@5={block['precision_at_5']} "
                f"P@10={block['precision_at_10']} "
                f"irrelevant@10={block['irrelevant_rate_top_10']} "
                f"n={block['n_results']}"
            )
        print("  Improved top 10:")
        for row in item["improved_filtered_api_view"]["top_10"]:
            flag = "REL" if row["relevant_by_rubric"] else "irr"
            print(
                f"    {row['rank']:>2}. [{flag}] {row['year']} | "
                f"{(row['title'] or '')[:110]} | {row['source']}"
            )
        meta = item["metadata"]["filtered_top_10"]
        print(
            "  Filtered top-10 metadata coverage: "
            f"title={meta['title_rate']} authors={meta['authors_rate']} "
            f"year={meta['year_rate']} doi={meta['doi_rate']} "
            f"source={meta['source_rate']} abstract={meta['abstract_rate']}"
        )
    agg = report["aggregate"]
    print("=" * 78)
    print("AGGREGATE")
    print(json.dumps(agg, indent=2))


async def run_benchmark(page_size: int) -> Dict[str, Any]:
    svc = ResearchSearchService()
    results: List[Dict[str, Any]] = []
    for rubric in RUBRICS:
        results.append(await benchmark_query(svc, rubric, page_size))
    return {
        "benchmark": "awork-research-live-ranking",
        "generated_at_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "labeling_method": (
            "Automated keyword/regex rubric over title+abstract+topics; "
            "NOT human relevance judgments and not ground truth."
        ),
        "legacy_ranker": "backend/app/services/research/ranking.py at main d160f5a",
        "improved_ranker": "backend/app/services/research/ranking.py (this change)",
        "page_size_per_provider": page_size,
        "aggregate": _aggregate(results),
        "results": results,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--page-size", type=int, default=20)
    parser.add_argument("--output", type=str, default="")
    parser.add_argument("--summary-only", action="store_true")
    args = parser.parse_args()
    page_size = max(1, min(args.page_size, 25))
    report = asyncio.run(run_benchmark(page_size))
    if args.output:
        output_path = Path(args.output)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_text(json.dumps(report, indent=2, ensure_ascii=True), encoding="utf-8")
        print(f"Wrote benchmark JSON: {output_path}")
    if args.summary_only and args.output:
        agg = report["aggregate"]
        print(json.dumps(agg, indent=2))
    else:
        _print_summary(report)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
