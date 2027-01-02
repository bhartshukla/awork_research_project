from __future__ import annotations

from app.schemas.literature import ProviderRecord, ResearchInput
from app.services.dedup import build_papers, match_records, normalize_title
from app.services.query_expansion import expand_query
from scripts.evaluate_shared_corpus import evaluate


def test_synthetic_shared_corpus_evaluation_keeps_control_denominators() -> None:
    result = evaluate()
    assert len(result["retrieval"]) == 4
    assert all(row["expected_positive"] == 11 and row["cases"] == 16 for row in result["retrieval"])
    assert all(row["precision_at_10"] == 1.0 and row["recall"] < 1.0 for row in result["retrieval"])
    assert result["separate_controls_preserved"] == 4
    assert not result["errors"]

def test_identifier_bridge_cannot_merge_conflicting_publications() -> None:
    records = [
        _record("openalex", doi="10.5555/a", pmid="123"),
        _record("crossref", pmid="123"),
        _record("pubmed", doi="10.5555/b", pmid="123"),
    ]
    papers, summary, _ = build_papers(records, _plan())
    assert {paper.doi for paper in papers} == {"10.5555/a", "10.5555/b"}
    assert len({paper.id for paper in papers}) == 2
    assert summary.duplicates_merged == 1
    assert all(len({record.doi for record in paper.provider_records if record.doi}) <= 1 for paper in papers)


def test_identifier_collision_keeps_unique_ids_and_is_repeatable() -> None:
    records = [
        _record("pubmed", doi="10.5555/collision", pmid="222"),
        _record("pubmed", doi="10.5555/collision", pmid="111"),
    ]
    left, _, _ = build_papers(records, _plan())
    right, _, _ = build_papers(list(reversed(records)), _plan())
    assert len({paper.id for paper in left}) == 2
    assert {paper.pmid: paper.id for paper in left} == {paper.pmid: paper.id for paper in right}


def test_version_links_keep_separate_records_and_original_provenance() -> None:
    first = _record("crossref", doi="10.5555/preprint", is_preprint=True,
                    publication_type="posted-content", record_url="https://example.org/preprint",
                    publication_links=[{"doi": "10.5555/article", "relation": "is_preprint_of"}])
    published = _record("pubmed", doi="10.5555/article", publication_type="journal-article",
                        record_url="https://example.org/article")
    papers, _, _ = build_papers([first, published], _plan())
    assert len(papers) == 2
    for paper in papers:
        link = paper.relationships[0]
        assert link.kind == "publication_version"
        assert link.related_paper_id != paper.id
        assert link.confidence == "provider_asserted"
        assert link.sources[0].source_url == first.record_url


def test_potential_study_relationship_uses_reported_registration_only() -> None:
    def study(identifier: str, text: str) -> ProviderRecord:
        return _record("pubmed", doi=f"10.5555/{identifier}", provider_id=identifier,
                       record_url=f"https://example.org/{identifier}", abstract=text)
    trial = "Trial registration: NCT12345678."
    papers, _, _ = build_papers([study("outcomes", trial), study("followup", trial),
        study("review", "This review cites NCT12345678."),
        study("independent", "Trial registration: NCT87654321.")], _plan())
    by_doi = {paper.doi: paper for paper in papers}
    assert by_doi["10.5555/review"].relationships == []
    assert by_doi["10.5555/independent"].relationships == []
    link = by_doi["10.5555/outcomes"].relationships[0]
    assert link.kind == "possible_shared_study" and link.confidence == "candidate"
    assert link.related_doi == "10.5555/followup"
    assert {source.provider_id for source in link.sources} == {"outcomes", "followup"}


def test_title_and_author_version_candidate_stays_separate_from_publication() -> None:
    papers, _, _ = build_papers([
        _record("arxiv", is_preprint=True, arxiv_id="2401.12345", record_url="https://arxiv.org/abs/2401.12345"),
        _record("crossref", publication_type="journal-article", record_url="https://example.org/published"),
    ], _plan())
    assert len(papers) == 2
    assert all(paper.relationships[0].kind == "possible_publication_version" for paper in papers)



def _record(provider: str, **overrides) -> ProviderRecord:
    base = {
        "provider": provider,
        "title": "Artificial intelligence in healthcare",
        "year": 2024,
        "authors": ["Asha Rao"],
        "author_details": [{"name": "Asha Rao"}],
    }
    base.update(overrides)
    return ProviderRecord(**base)


def _plan(topic: str = "Artificial intelligence in healthcare"):
    return expand_query(ResearchInput(topic=topic))


def test_normalize_title_handles_accents_case_and_articles() -> None:
    assert normalize_title("The Artificial-Intelligence: in Healthcare!") == (
        "artificial intelligence in healthcare"
    )
    assert normalize_title("Café naïve résumé") == "cafe naive resume"
    assert normalize_title(None) == ""


def test_exact_doi_match_is_high_confidence_and_normalized() -> None:
    left = _record("openalex", doi="https://doi.org/10.1000/ABC")
    right = _record("crossref", doi="doi:10.1000/abc", title="AI in healthcare")
    decision = match_records(left, right)
    assert decision is not None
    assert decision.method == "exact_doi"
    assert decision.confidence == "high"


def test_conflicting_dois_never_merge_even_with_identical_titles() -> None:
    left = _record("openalex", doi="10.1000/one")
    right = _record("crossref", doi="10.1000/two")
    assert match_records(left, right) is None


def test_title_year_author_match_requires_year_and_author_checks() -> None:
    left = _record(
        "openalex",
        title="Artificial intelligence in healthcare: a scoping review",
        year=2024,
        authors=["Asha Rao"],
        author_details=[{"name": "Asha Rao"}],
    )
    same = _record(
        "europe_pmc",
        title="Artificial intelligence in healthcare - a scoping review.",
        year=2024,
        authors=["Asha Rao"],
        author_details=[{"name": "Asha Rao"}],
    )
    decision = match_records(left, same)
    assert decision is not None
    assert decision.confidence == "medium"
    assert decision.method == "title_year_author"

    far_year = same.model_copy(update={"year": 2019})
    assert match_records(left, far_year) is None

    other_author = same.model_copy(update={"authors": ["Vikram Mehta"], "author_details": []})
    assert match_records(left, other_author) is None

    both_no_year = left.model_copy(update={"year": None})
    same_no_year = same.model_copy(update={"year": None})
    assert match_records(both_no_year, same_no_year) is not None
    same_no_year_no_author = same_no_year.model_copy(
        update={"authors": [], "author_details": []}
    )
    assert match_records(both_no_year, same_no_year_no_author) is None


def test_conflicting_identifier_blocks_title_based_merge() -> None:
    left = _record("pubmed", pmid="111", title="Artificial intelligence in healthcare")
    right = _record("europe_pmc", pmid="222", title="Artificial intelligence in healthcare")
    assert match_records(left, right) is None


def test_build_papers_merges_provenance_and_preserves_conflicts() -> None:
    records = [
        _record(
            "openalex",
            title="Artificial intelligence in healthcare",
            doi="https://doi.org/10.1000/ABC",
            year=2024,
            venue="Journal of AI Medicine",
            openalex_id="W123",
            abstract="Short.",
            open_access_status="open_access",
            open_access_evidence="OpenAlex open_access.is_oa=true",
            open_access=True,
            pdf_url="https://example.org/oa.pdf",
            cited_by_count=500,
            query="Artificial intelligence healthcare",
        ),
        _record(
            "crossref",
            title="Artificial intelligence in healthcare (updated title)",
            doi="10.1000/abc",
            year=2023,
            venue="Journal of AI Medicine (print)",
            publication_type="journal-article",
            abstract="A much longer abstract about artificial intelligence in healthcare.",
            open_access_status="unknown",
            pdf_url="https://example.org/maybe.pdf",
            cited_by_count=20,
            query="AI in healthcare",
        ),
        _record(
            "pubmed",
            title="Artificial intelligence in healthcare",
            doi="10.1000/abc",
            pmid="999",
            pmcid="PMC123",
            abstract="PubMed abstract text.",
            open_access_status="closed",
            open_access_evidence="Europe PMC isOpenAccess=N",
            open_access=False,
            landing_page_url="https://pubmed.ncbi.nlm.nih.gov/999/",
        ),
    ]
    papers, summary, _input = build_papers(records, _plan())
    assert len(papers) == 1
    paper = papers[0]
    assert paper.providers == ["openalex", "crossref", "pubmed"]
    assert paper.doi == "10.1000/abc"
    assert paper.pmid == "999" and paper.pmcid == "PMC123"
    assert paper.openalex_id == "W123"
    assert len(paper.provider_records) == 3
    assert {r.provider for r in paper.provider_records} == {"openalex", "crossref", "pubmed"}
    assert paper.abstract == (
        "A much longer abstract about artificial intelligence in healthcare."
    )
    assert paper.dedup.merged is True
    assert paper.dedup.confidence == "high"
    assert paper.dedup.methods == ["exact_doi"]
    assert paper.dedup.merged_provider_count == 3
    assert paper.dedup.merged_record_count == 3
    assert "doi" in paper.dedup.identifiers_matched
    assert paper.publication_type == "journal-article"
    assert paper.dedup.methods

    conflict_fields = {conflict.field: conflict for conflict in paper.metadata_conflicts}
    assert "title" in conflict_fields
    assert "year" in conflict_fields
    assert "venue" in conflict_fields
    title_values = {v.provider: v.value for v in conflict_fields["title"].values}
    assert title_values["openalex"] == "Artificial intelligence in healthcare"
    assert title_values["crossref"] == "Artificial intelligence in healthcare (updated title)"
    year_values = {v.provider: v.value for v in conflict_fields["year"].values}
    assert year_values == {"openalex": "2024", "crossref": "2023", "pubmed": "2024"}

    access = paper.access
    assert access.record_exists is True
    assert access.abstract_available is True
    assert access.verified_open_access is True
    assert access.open_access_status == "open_access"
    assert access.pdf_url is not None
    assert access.full_text_retrieved is False
    assert access.access_level == "abstract"
    assert {claim.provider for claim in access.open_access_claims} == {"openalex", "pubmed"}
    assert {claim.status for claim in access.open_access_claims} == {"open_access", "closed"}

    # Metrics use provider priority deterministically and never affect relevance.
    assert paper.metrics.cited_by_count == 500
    assert len(paper.retrieval_queries) == 2
    assert {hit.query for hit in paper.retrieval_queries} == {
        "Artificial intelligence healthcare",
        "AI in healthcare",
    }
    assert summary.input_records == 3
    assert summary.unique_papers == 1
    assert summary.duplicates_merged == 2
    assert summary.by_method == {"exact_doi": 2}
    assert summary.by_confidence == {"high": 2}
    assert summary.conflicts_detected == len(paper.metadata_conflicts)


def test_pdf_link_alone_does_not_imply_verified_open_access() -> None:
    record = _record(
        "crossref",
        doi="10.1000/pdf-only",
        pdf_url="https://example.org/paper.pdf",
        open_access_status="unknown",
    )
    papers, _, _ = build_papers([record], _plan())
    access = papers[0].access
    assert access.pdf_url == "https://example.org/paper.pdf"
    assert access.verified_open_access is None
    assert access.open_access_status == "unknown"
    assert access.open_access_claims == []
    assert access.full_text_retrieved is False


def test_closed_claim_sets_verified_open_access_false() -> None:
    record = _record(
        "openalex",
        doi="10.1000/closed",
        open_access_status="closed",
        open_access_evidence="OpenAlex open_access.is_oa=false",
        open_access=False,
    )
    papers, _, _ = build_papers([record], _plan())
    access = papers[0].access
    assert access.verified_open_access is False
    assert access.open_access_status == "closed"


def test_preprint_preserves_the_selected_abstract_source_and_bounds_other_snapshots() -> None:
    record = _record(
        "arxiv",
        doi=None,
        arxiv_id="2401.01234",
        title="Artificial intelligence in healthcare preprint",
        abstract="x" * 5000,
        is_preprint=True,
        publication_type="preprint",
        open_access_status="open_access",
        open_access_evidence="arXiv record is an open-access preprint",
    )
    second = _record(
        "openalex", doi=None, arxiv_id=record.arxiv_id, title=record.title,
        abstract="y" * 1600, is_preprint=True, publication_type="preprint",
    )
    papers, _, _ = build_papers([record, second], _plan())
    paper = papers[0]
    assert paper.is_preprint is True
    assert len(paper.abstract or "") == 5000
    snapshots = {snapshot.provider: snapshot.abstract for snapshot in paper.provider_records}
    assert snapshots["arxiv"] == paper.abstract
    assert snapshots["openalex"] == "y" * 1200 + "…"
    assert paper.id.startswith("paper_")
    assert paper.processing.corpus_version == "2.0"


def test_unrelated_same_title_different_years_and_authors_stay_separate() -> None:
    left = _record("openalex", title="A study of things", year=2001, authors=["A One"])
    right = _record("crossref", title="A study of things", year=2022, authors=["B Two"])
    papers, summary, _ = build_papers([left, right], _plan())
    assert len(papers) == 2
    assert summary.unique_papers == 2
    assert summary.duplicates_merged == 0


def test_ranking_is_deterministic_and_ignores_citation_counts() -> None:
    relevant_low_citations = _record(
        "openalex",
        doi="10.1000/relevant",
        title="Artificial intelligence in healthcare: evidence from India",
        abstract="Artificial intelligence improves healthcare diagnosis in India.",
        cited_by_count=0,
        year=2024,
    )
    irrelevant_high_citations = _record(
        "openalex",
        doi="10.1000/irrelevant",
        title="A history of pottery",
        abstract="Ceramics and kilns.",
        cited_by_count=1_000_000,
        year=2025,
    )
    first, _, _ = build_papers([irrelevant_high_citations, relevant_low_citations], _plan("Artificial intelligence in healthcare India"))
    second, _, _ = build_papers([relevant_low_citations, irrelevant_high_citations], _plan("Artificial intelligence in healthcare India"))
    assert [p.id for p in first] == [p.id for p in second]
    assert first[0].title.startswith("Artificial intelligence in healthcare")
    assert first[0].relevance.score > first[1].relevance.score
    assert first[0].relevance.category in {"highly_relevant", "relevant"}
    assert first[1].relevance.category in {"partially_relevant", "weakly_relevant"}
