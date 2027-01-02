from __future__ import annotations

import re
from collections import defaultdict
from itertools import combinations

from app.schemas.literature import Paper, PaperRelationship, ProviderRecord, RelationshipSource

_REGISTRATION = re.compile(
    r"(?:trial registration|registration number|registered (?:as|under|at)|clinicaltrials\.gov identifier)"
    r"[\s:().,-]*(?:clinicaltrials\.gov[\s:().,-]*)?(NCT\d{8}|ISRCTN\d{8})\b",
    re.I,
)


def _source(record: ProviderRecord, signal: str) -> RelationshipSource | None:
    url = next((url for url in (record.record_url, record.landing_page_url)
                if url and url.startswith(("https://", "http://"))), None)
    if not url:
        return None
    return RelationshipSource(provider=record.provider, provider_id=record.provider_id,
                              source_url=url, signal=signal)


def _title_key(title: str) -> str:
    return " ".join(re.findall(r"\w+", title.casefold()))


def attach_paper_relationships(papers: list[Paper], records: list[list[ProviderRecord]]) -> None:
    """Keep publication records separate and annotate observable links."""
    by_doi: dict[str, list[int]] = defaultdict(list)
    by_title: dict[str, list[int]] = defaultdict(list)
    by_registration: dict[str, dict[int, RelationshipSource]] = defaultdict(dict)
    for index, (paper, snapshots) in enumerate(zip(papers, records)):
        if paper.doi:
            by_doi[paper.doi].append(index)
        title = _title_key(paper.title)
        if len(title) >= 20:
            by_title[title].append(index)
        for snapshot in snapshots:
            for match in _REGISTRATION.finditer(snapshot.abstract or ""):
                source = _source(snapshot, match.group())
                if source:
                    by_registration[match[1].upper()].setdefault(index, source)

    seen: list[set[tuple[str, str | None, str | None]]] = [set() for _ in papers]

    def add(index: int, relationship: PaperRelationship) -> None:
        key = (relationship.kind, relationship.related_paper_id, relationship.related_doi)
        if key not in seen[index] and len(papers[index].relationships) < 24:
            seen[index].add(key)
            papers[index].relationships.append(relationship)

    def link_pair(left: int, right: int, kind: str, sources: list[RelationshipSource]) -> None:
        for index, other in ((left, right), (right, left)):
            add(index, PaperRelationship(kind=kind, confidence="candidate",
                related_paper_id=papers[other].id, related_doi=papers[other].doi, sources=sources))

    for index, snapshots in enumerate(records):
        for snapshot in snapshots:
            for link in snapshot.publication_links:
                source = _source(snapshot, f"{link.relation}: {link.doi}")
                if not source or link.doi == papers[index].doi:
                    continue
                matches = by_doi.get(link.doi, [])
                target = matches[0] if len(matches) == 1 else None
                add(index, PaperRelationship(kind="publication_version", confidence="provider_asserted",
                    related_paper_id=papers[target].id if target is not None else None, related_doi=link.doi,
                    sources=[source]))
                if target is not None:
                    add(target, PaperRelationship(kind="publication_version", confidence="provider_asserted",
                        related_paper_id=papers[index].id, related_doi=papers[index].doi, sources=[source]))

    for group in by_title.values():
        for left, right in combinations(group, 2):
            first, second = papers[left], papers[right]
            first_names = {_title_key(author.name) for author in first.authors if author.name}
            second_names = {_title_key(author.name) for author in second.authors if author.name}
            if (first.is_preprint == second.is_preprint or not first.year or not second.year
                    or abs(first.year - second.year) > 3 or not (first_names & second_names)
                    or any(link.related_paper_id == second.id for link in first.relationships)):
                continue
            sources = [next((source for record in records[index]
                             if (source := _source(record, "Matching title and author; preprint and publication dates within three years"))), None)
                       for index in (left, right)]
            if sources[0] and sources[1]:
                link_pair(left, right, "possible_publication_version", [sources[0], sources[1]])

    for group in by_registration.values():
        for (left, first), (right, second) in combinations(group.items(), 2):
            if papers[left].doi and papers[left].doi == papers[right].doi:
                continue
            link_pair(left, right, "possible_shared_study", [first, second])
