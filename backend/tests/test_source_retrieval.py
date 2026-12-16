from app.schemas.source import ResearchSource
from app.services.source_retrieval.service import SourceRetrievalService


def test_paper_to_source_deduplication_by_doi() -> None:
    svc = SourceRetrievalService()
    from app.schemas.paper import NormalizedPaper

    p1 = NormalizedPaper(
        id="openalex:W1",
        title="Attention Is All You Need",
        abstract=None,
        authors=["Ashish Vaswani"],
        publication_year=2017,
        doi="10.5555/3295222.3295349",
        source="OpenAlex",
        citation_count=100000,
    )
    p2 = NormalizedPaper(
        id="s2:abc",
        title="Attention Is All You Need",
        abstract="We propose a new simple network architecture.",
        authors=["Ashish Vaswani"],
        publication_year=2017,
        doi="10.5555/3295222.3295349",
        source="Semantic Scholar",
        pdf_url="https://arxiv.org/pdf/1706.03762",
    )
    s1 = svc._paper_to_source(p1, "openalex")
    s2 = svc._paper_to_source(p2, "semantic_scholar")

    assert s1.doi == s2.doi == "10.5555/3295222.3295349"
    assert s1.id != s2.id  # different provider IDs
    assert s1.source_type == "academic_paper"
    assert s2.source_type == "academic_paper"


def test_source_validation_url() -> None:
    svc = SourceRetrievalService()
    assert svc.validate_source_url("https://doi.org/10.1000/xyz") is True
    assert svc.validate_source_url("http://example.com/paper") is True
    assert svc.validate_source_url(None) is False
    assert svc.validate_source_url("") is False
    assert svc.validate_source_url("not-a-url") is False


def test_list_providers() -> None:
    svc = SourceRetrievalService()
    providers = svc.list_providers()
    ids = {p["id"] for p in providers}
    assert {"openalex", "semantic_scholar", "crossref", "arxiv"} <= ids
    for p in providers:
        assert set(p.keys()) == {"id", "name", "type", "description"}
