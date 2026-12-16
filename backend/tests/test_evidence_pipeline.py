from app.schemas.source import ResearchEvidence, ResearchSource, SourceCard
from app.services.evidence.service import EvidencePipelineService, INSUFFICIENT_MESSAGE


class _FakeSourceService:
    async def search_sources(self, query, provider_ids=None, filters=None):
        return []

    async def get_source(self, source_id):
        return None

    async def enrich_with_unpaywall(self, source):
        return source


def test_evidence_insufficient_when_no_sources(monkeypatch):
    pipeline = EvidencePipelineService()
    pipeline.source_service = _FakeSourceService()

    import asyncio

    async def run():
        return await pipeline.process(query="quantum entanglement applications")

    answer = asyncio.get_event_loop().run_until_complete(run())

    assert answer.insufficient_evidence is True
    assert answer.answer == ""
    assert len(answer.sources) == 0
    assert INSUFFICIENT_MESSAGE in (answer.insufficient_message or "")


def test_claim_mapping_links_evidence() -> None:
    pipeline = EvidencePipelineService()
    source = ResearchSource(
        id="src-1",
        title="Paper on Transformers",
        authors=["Vaswani"],
        publication_date="2017",
        doi="10.5555/x",
        original_url="https://example.com",
        source_type="academic_paper",
        verification_status="verified",
    )
    evidence = [
        ResearchEvidence(
            id="ev-1",
            source_id="src-1",
            excerpt="attention mechanism improves translation",
            section="abstract",
            relevance=0.9,
        )
    ]
    card = SourceCard(source=source, evidence=evidence, claims=[])

    claims = pipeline._extract_claims_from_answer(
        "The attention mechanism improves translation quality.",
        [card],
    )

    assert len(claims) >= 1
    mapped = [c for c in claims if "attention mechanism" in c.claim_text.lower()]
    assert len(mapped) >= 1
    assert mapped[0].evidence_ids == ["ev-1"]
    assert mapped[0].confidence > 0.3
