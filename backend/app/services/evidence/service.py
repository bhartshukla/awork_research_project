import asyncio
import hashlib
import re
import uuid
from typing import Any, Dict, List, Optional, Tuple

from app.core.exceptions import BadRequestException, ServiceUnavailableException
from app.core.logging import get_logger
from app.schemas.ai import AIResponse, ChatMessage
from app.schemas.paper import NormalizedPaper
from app.schemas.source import (
    ResearchClaim,
    ResearchEvidence,
    ResearchSource,
    SourceCard,
    EvidenceAnswer,
)
from app.services.ai.service import AIService
from app.services.source_retrieval.service import SourceRetrievalService

logger = get_logger(__name__)

INSUFFICIENT_MESSAGE = (
    "No reliable supporting sources were found for this query. "
    "Please refine your search or try another topic."
)


class EvidencePipelineService:
    """
    Centralized evidence processing pipeline.

    Implements the mandatory source-first sequence:
    1. Receive user query
    2. Identify query type and required evidence
    3. Search relevant academic APIs and permitted web sources
    4. Retrieve source metadata and accessible content
    5. Validate source URL, publication details and DOI
    6. Extract relevant evidence
    7. Map each factual claim to supporting source IDs
    8. Generate the answer using only retrieved evidence
    9. Attach citations and source cards
    10. Return insufficient-evidence response if reliable evidence is unavailable
    """

    def __init__(self) -> None:
        self.source_service = SourceRetrievalService()
        self.ai_service = AIService()

    def _query_terms(self, query: str) -> List[str]:
        """Extract meaningful terms from a query for evidence matching."""
        stop_words = {
            "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for",
            "of", "with", "by", "from", "as", "is", "are", "was", "were", "be",
            "been", "being", "have", "has", "had", "do", "does", "did", "will",
            "would", "could", "should", "may", "might", "can", "this", "that",
            "these", "those", "what", "which", "who", "when", "where", "why",
            "how", "about", "into", "through", "during", "before", "after",
            "above", "below", "between", "under", "again", "further", "then",
            "once", "here", "there", "when", "where", "why", "how", "all",
            "each", "few", "more", "most", "other", "some", "such", "no", "nor",
            "not", "only", "own", "same", "so", "than", "too", "very", "just",
        }
        terms = re.findall(r"[a-zA-Z0-9]+", query.lower())
        return [t for t in terms if t not in stop_words and len(t) > 2][:10]

    def _stable_id(self, prefix: str, content: str) -> str:
        return f"{prefix}:{hashlib.sha1(content.encode()).hexdigest()[:12]}"

    _MATCH_STOP_WORDS = {
        "the", "and", "for", "with", "that", "this", "these", "those", "from",
        "into", "onto", "over", "under", "about", "above", "below", "between",
        "through", "during", "before", "after", "while", "where", "when", "which",
        "what", "who", "whom", "whose", "why", "how", "are", "was", "were", "been",
        "being", "have", "has", "had", "does", "did", "doing", "will", "would",
        "could", "should", "may", "might", "can", "not", "but", "also", "than",
        "then", "there", "their", "them", "they", "its", "our", "your", "his",
        "her", "she", "him", "use", "used", "using", "based", "more", "most",
        "some", "such", "only", "other", "very", "much", "many", "each", "both",
    }

    def _content_terms(self, text: str) -> set:
        return {
            token
            for token in re.findall(r"[a-z0-9]{3,}", text.lower())
            if token not in self._MATCH_STOP_WORDS
        }

    def _extract_claims_from_answer(
        self, answer: str, sources: List[SourceCard]
    ) -> List[ResearchClaim]:
        """
        Map sentences in the AI answer to supporting source evidence.
        A claim is only marked as a supported fact when it shares multiple
        meaningful content terms (or one highly specific term) with evidence.
        """
        sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", answer) if s.strip()]
        claims: List[ResearchClaim] = []

        for idx, sentence in enumerate(sentences):
            claim_id = self._stable_id("claim", f"{answer[:50]}:{idx}")
            sentence_terms = self._content_terms(sentence)
            matched: List[Tuple[str, int, float]] = []  # (evidence_id, shared_count, coverage)

            for sc in sources:
                for ev in sc.evidence:
                    ev_terms = self._content_terms(ev.excerpt)
                    if not ev_terms or not sentence_terms:
                        continue
                    shared = ev_terms & sentence_terms
                    if not shared:
                        continue
                    # Require more than a single incidental token overlap.
                    if len(shared) < 2 and len(ev_terms) > 3:
                        continue
                    coverage = len(shared) / max(1, len(ev_terms))
                    matched.append((ev.id, len(shared), coverage))

            evidence_ids = [ev_id for ev_id, _, _ in matched]
            best_shared = max((shared for _, shared, _ in matched), default=0)
            best_coverage = max((coverage for _, _, coverage in matched), default=0.0)

            if matched:
                strong = best_shared >= 2 and best_coverage >= 0.34
                if strong:
                    claim_type = "fact"
                    confidence = min(0.92, 0.55 + 0.35 * best_coverage)
                else:
                    claim_type = "interpretation"
                    confidence = min(0.5, 0.3 + 0.15 * best_coverage)
            else:
                claim_type = "suggestion"
                confidence = 0.25

            claims.append(
                ResearchClaim(
                    id=claim_id,
                    claim_text=sentence,
                    evidence_ids=evidence_ids,
                    confidence=round(confidence, 2),
                    claim_type=claim_type,
                )
            )

        # Link claims back onto evidence and source cards.
        claims_by_evidence: Dict[str, List[str]] = {}
        for claim in claims:
            for eid in claim.evidence_ids:
                claims_by_evidence.setdefault(eid, []).append(claim.id)

        for sc in sources:
            ev_ids = {ev.id for ev in sc.evidence}
            for ev in sc.evidence:
                ev.supported_claim_ids = claims_by_evidence.get(ev.id, [])
            sc.claims = [
                claim
                for claim in claims
                if set(claim.evidence_ids) & ev_ids
            ]

        return claims

    _CONFLICT_PATTERN = re.compile(
        r"\b(?:contradict(?:s|ed|ing|ion|ory)?|disagree(?:s|d|ment)?|"
        r"conflict(?:s|ing|ed)?|inconsistent(?:cy)?|inconclusive|"
        r"uncertain(?:ty)?|unclear|insufficient evidence|no evidence|"
        r"mixed evidence|cannot determine)\b",
        re.IGNORECASE,
    )

    def _detect_conflicts(self, answer: str, sources: List[SourceCard], claims: List[ResearchClaim]) -> List[str]:
        """Flag conflicting sources only when the answer explicitly signals conflict."""
        if not self._CONFLICT_PATTERN.search(answer):
            return []
        evidence_to_source: Dict[str, str] = {}
        for sc in sources:
            for ev in sc.evidence:
                evidence_to_source[ev.id] = sc.source.id
        cited_source_ids: List[str] = []
        for claim in claims:
            for eid in claim.evidence_ids:
                source_id = evidence_to_source.get(eid)
                if source_id and source_id not in cited_source_ids:
                    cited_source_ids.append(source_id)
        if cited_source_ids:
            return cited_source_ids
        return [sc.source.id for sc in sources]

    async def process(
        self,
        query: str,
        provider_ids: Optional[List[str]] = None,
        max_sources: int = 8,
        user_context: Optional[str] = None,
        task_type: str = "general",
    ) -> EvidenceAnswer:
        """
        Run the full evidence pipeline for a user query.

        Returns an EvidenceAnswer with answer, sources, claims, and
        insufficient-evidence flag when no reliable sources are found.
        """
        if not query or len(query.strip()) < 3:
            raise BadRequestException("Query must be at least 3 characters.")

        filters = None  # Let providers apply default relevance
        search_failed = False
        try:
            raw_sources = await self.source_service.search_sources(
                query=query, provider_ids=provider_ids, filters=filters
            )
        except Exception as exc:
            logger.error("Source search failed: %s", exc)
            raw_sources = []
            search_failed = True

        provider_errors = getattr(self.source_service, "last_errors", []) or []

        # Enrich with Unpaywall where available
        enriched_sources: List[ResearchSource] = []
        for src in raw_sources[:max_sources]:
            try:
                enriched = await self.source_service.enrich_with_unpaywall(src)
                enriched_sources.append(enriched)
            except Exception as exc:
                logger.warning("Enrichment failed for %s: %s", src.id, exc)
                enriched_sources.append(src)

        if not enriched_sources:
            if search_failed or provider_errors:
                message = (
                    "Source providers were unavailable or returned errors, so no reliable "
                    "supporting evidence could be retrieved. Please try again or refine your query."
                )
            else:
                message = INSUFFICIENT_MESSAGE
            return EvidenceAnswer(
                answer="",
                sources=[],
                claims=[],
                insufficient_evidence=True,
                insufficient_message=message,
                conflicting_sources=[],
            )

        # Build source cards with evidence excerpts
        query_terms = self._query_terms(query)
        source_cards: List[SourceCard] = []
        for src in enriched_sources:
            metadata = src.metadata or {}
            abstract = metadata.get("abstract") or ""
            full_text = abstract  # We only have abstract/metadata, not full text unless provided
            excerpt, _ = self.source_service.extract_evidence_excerpt(full_text, query_terms)
            if not excerpt:
                excerpt = (src.title + ". " + (abstract or "")[:400]).strip()

            evidence = [
                ResearchEvidence(
                    id=self._stable_id("evidence", f"{src.id}:0"),
                    source_id=src.id,
                    excerpt=excerpt,
                    section="abstract" if abstract else "metadata",
                    relevance=0.7 if abstract else 0.4,
                )
            ]
            source_cards.append(
                SourceCard(source=src, evidence=evidence, claims=[])
            )

        # Build AI context from retrieved sources
        context_parts: List[str] = []
        for sc in source_cards:
            src = sc.source
            lines = [
                f"Source [{sc.source.id}]: {src.title}",
                f"Authors: {', '.join(src.authors) if src.authors else 'Unknown'}",
                f"Year: {src.publication_date or 'n.d.'}",
                f"DOI: {src.doi or 'n/a'}",
                f"URL: {src.original_url or 'n/a'}",
                f"Evidence: {sc.evidence[0].excerpt if sc.evidence else 'No excerpt available.'}",
            ]
            context_parts.append("\n".join(lines))
        context_text = "\n\n---\n\n".join(context_parts)

        # If user provided context, prepend it as user-provided material
        if user_context:
            context_text = f"USER-PROVIDED MATERIAL:\n{user_context[:4000]}\n\nRETRIEVED SOURCES:\n{context_text}"

        # Generate answer using evidence-aware AI
        try:
            ai_result: AIResponse = await self.ai_service.chat(
                type("Req", (), {
                    "messages": [
                        ChatMessage(role="user", content=query)
                    ],
                    "context_text": context_text,
                    "paper_title": None,
                    "task_type": task_type,
                })()  # type: ignore
            )
        except Exception as exc:
            logger.error("AI generation failed: %s", exc)
            ai_result = AIResponse(
                available=False,
                model="none",
                content="",
                error=str(exc),
            )

        if not ai_result.available or not ai_result.content.strip():
            # Sources exist, but no evidence-backed answer can be generated
            # without a working local model. Be explicit instead of claiming
            # that evidence itself was unavailable.
            ai_unavailable_message = (
                "Local AI is not configured or unavailable, so no evidence-backed "
                "answer could be generated. Retrieved sources are shown below."
            )
            return EvidenceAnswer(
                answer="",
                sources=source_cards,
                claims=[],
                insufficient_evidence=True,
                insufficient_message=ai_unavailable_message,
                conflicting_sources=[],
            )

        answer = ai_result.content.strip()

        # Map claims to evidence
        claims = self._extract_claims_from_answer(answer, source_cards)

        # Detect conflicting sources only on explicit conflict/uncertainty cues
        conflicting = self._detect_conflicts(answer, source_cards, claims)

        return EvidenceAnswer(
            answer=answer,
            sources=source_cards,
            claims=claims,
            insufficient_evidence=False,
            insufficient_message=None,
            conflicting_sources=conflicting,
        )
