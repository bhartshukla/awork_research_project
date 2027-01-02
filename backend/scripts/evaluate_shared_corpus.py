"""Run the public, synthetic Part 0 regression evaluation without any network or writes."""
from __future__ import annotations

import json

from app.schemas.literature import ProviderRecord, ResearchInput
from app.services.dedup import build_papers, match_records
from app.services.query_expansion import expand_query

_TOPICS = [
    ("Public health", "Urban tree canopy and heat exposure", "walking routes", "street-tree pollen levels",
     "Pedestrian thermal burden under street trees"),
    ("Engineering", "Small language models on resource-constrained devices", "edge hardware", "remote model hosting",
     "Testing compact chat systems with limited embedded memory"),
    ("Environmental science", "Road salt and freshwater mussels", "freshwater streams", "road salt storage logistics",
     "Unionid shellfish responses to deicing chloride"),
    ("Education", "Retrieval practice and vocabulary retention", "language classrooms", "school enrollment trends",
     "Recalled word meanings after classroom quizzes"),
]
_DESIGNS = ("field study", "controlled experiment", "follow-up study", "comparative assessment",
            "replication", "prospective study", "measurement validation", "systematic review",
            "observational study", "pilot evaluation")


def _record(name: str, title: str, **overrides) -> ProviderRecord:
    fields = dict(provider="crossref", provider_id=name, title=title, year=2024,
                  authors=["Synthetic Author"], record_url=f"https://example.org/part0/{name}")
    return ProviderRecord(**(fields | overrides))


def _metrics(true_positive: int, accepted: int, expected: int, total: int) -> dict:
    precision = true_positive / accepted if accepted else 0.0
    recall = true_positive / expected if expected else 0.0
    return {"precision": round(precision, 3), "recall": round(recall, 3),
            "f1": round(2 * true_positive / (accepted + expected), 3) if accepted + expected else 0.0,
            "coverage": round(accepted / total, 3),
            "true_positive": true_positive, "predicted_positive": accepted, "expected_positive": expected,
            "cases": total}


def evaluate() -> dict:
    topic_rows = []
    for domain, topic, setting, alternate, paraphrase in _TOPICS:
        relevant = {f"direct-{i}": design for i, design in enumerate(_DESIGNS)}
        records = [_record(name, f"{topic}: {design}", abstract=f"We investigate {topic.lower()} in {setting}.")
                   for name, design in relevant.items()]
        relevant["paraphrase"] = "semantic paraphrase"
        records.extend([
            _record("paraphrase", paraphrase, abstract=f"We investigate this question in {setting}."),
            _record("background", f"An introduction to {alternate}", abstract=f"{topic} is one motivation. We examine {alternate}."),
            _record("unrelated", alternate, abstract=f"This study investigates {alternate}."),
            _record("terms-only", "Directory of available publications", keywords=[topic]),
            _record("no-text", "Research resource index"),
            _record("same-setting", f"A survey of {setting}", abstract=f"We evaluate {alternate} in {setting}."),
        ])
        plan = expand_query(ResearchInput(topic=topic))
        papers, _, _ = build_papers(records, plan)
        ranked = papers[:10]
        hits = sum(paper.provider_records[0].provider_id in relevant for paper in ranked)
        topic_rows.append({"discipline": domain, "topic": topic, "precision_at_10": hits / 10,
                           **_metrics(hits, len(ranked), len(relevant), len(papers)),
                           "insufficient_text_signals": sum(paper.relevance.evidence_level == "insufficient" for paper in papers),
                           "unreturned": len(papers) - len(ranked)})

    article = _record("article", "A controlled evaluation of a synthetic intervention",
                      doi="10.5555/article", publication_type="journal-article")
    preprint = _record("preprint", article.title, is_preprint=True, doi="10.5555/preprint",
                       publication_links=[{"doi": article.doi, "relation": "is_preprint_of"}])
    trial = _record("trial", "Primary results", doi="10.5555/trial", abstract="Trial registration: NCT12345678.")
    followup = _record("followup", "Secondary analysis", doi="10.5555/followup",
                       abstract="Registration number: NCT12345678.")
    different_trial = _record("independent", "External validation", doi="10.5555/independent",
                              abstract="Trial registration: NCT87654321.")
    cases = [
        (article, article.model_copy(update={"provider": "openalex", "provider_id": "article-alias"}), "same"),
        (_record("pmid-a", "One record", pmid="901"), _record("pmid-b", "One record", pmid="901"), "same"),
        (preprint, article, "version"),
        (preprint.model_copy(update={"publication_links": []}), article, "version"),
        (trial, followup, "study_candidate"),
        (trial, different_trial, "separate"),
        (followup, different_trial, "separate"),
        (trial, _record("reference", "A bibliography", abstract="Cites NCT12345678."), "separate"),
        (article, article.model_copy(update={"doi": "10.5555/separate", "provider_id": "separate"}), "separate"),
    ]
    results = []
    for left, right, expected in cases:
        if match_records(left, right):
            observed = "same"
        else:
            papers, _, _ = build_papers([left, right], expand_query(ResearchInput(topic=left.title or "Research")))
            kinds = {link.kind for paper in papers for link in paper.relationships}
            if kinds & {"publication_version", "possible_publication_version"}:
                observed = "version"
            elif "possible_shared_study" in kinds:
                observed = "study_candidate"
            else:
                observed = "separate"
        results.append((expected, observed))

    return {
        "scope": "Synthetic, development-only fixtures; no live retrieval or independent judgments",
        "target": 0.9,
        "retrieval": topic_rows,
        "macro_precision_at_10": round(sum(row["precision_at_10"] for row in topic_rows) / len(topic_rows), 3),
        "identity": {label: _metrics(sum(want == found == label for want, found in results),
                                     sum(found == label for _, found in results),
                                     sum(want == label for want, _ in results), len(results))
                     for label in ("same", "version", "study_candidate")},
        "separate_controls_preserved": sum(want == found == "separate" for want, found in results),
        "identity_no_link": sum(found == "separate" for _, found in results),
        "errors": [{"expected": want, "observed": found} for want, found in results if want != found],
    }


if __name__ == "__main__":
    print(json.dumps(evaluate(), indent=2))
