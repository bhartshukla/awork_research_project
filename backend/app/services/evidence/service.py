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

    def _extract_claims_from_answer(
        self, answer: str, sources: List[SourceCard]
    ) -> List[ResearchClaim]:
        """
        Map sentences in the AI answer to supporting source evidence.
        Each sentence becomes a claim; evidence is linked where source excerpts overlap.
        """
        sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", answer) if s.strip()]
        claims: List[ResearchClaim] = []
        source_text_map: Dict[str, str] = {}
        for sc in sources:
            combined = " ".join(e.excerpt for e in sc.evidence)
            source_text_map[sc.source.id] = combined

        for idx, sentence in enumerate(sentences):
            claim_id = self._stable_id("claim", f"{answer[:50]}:{idx}")
            evidence_ids: List[str] = []
            confidence = 0.3  # default low confidence for AI-generated
            claim_type: str = "suggestion"

            sentence_lower = sentence.lower()
            for sc in sources:
                for ev in sc.evidence:
                    ev_lower = ev.excerpt.lower()
                    # Simple overlap heuristic: if key terms of evidence appear in sentence
                    ev_terms = set(re.findall(r"[a-zA-Z0-9]{4,}", ev_lower))
                    sentence_terms = set(re.findall(r"[a-zA-Z0-9]{4,}", sentence_lower))
                    if ev_terms and ev_terms & sentence_terms:
                        evidence_ids.append(ev.id)
                        confidence = min(confidence + 0.25, 0.95)
                        claim_type = "fact"

            claims.append(
                ResearchClaim(
                    id=claim_id,
                    claim_text=sentence,
                    evidence_ids=evidence_ids,
                    confidence=round(confidence, 2),
                    claim_type=claim_type,
                )
            )
        return claims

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
        try:
            raw_sources = await self.source_service.search_sources(
                query=query, provider_ids=provider_ids, filters=filters
            )
        except Exception as exc:
            logger.error("Source search failed: %s", exc)
            raw_sources = []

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
            return EvidenceAnswer(
                answer="",
                sources=[],
                claims=[],
                insufficient_evidence=True,
                insufficient_message=INSUFFICIENT_MESSAGE,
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

        # Detect conflicting sources (naive: sources with contradictory keywords)
        conflicting: List[str] = []
        lower_answer = answer.lower()
        conflict_terms = ["not", "no evidence", "contradicts", "disagrees", "unclear", "inconclusive"]
        if any(t in lower_answer for t in conflict_terms):
            conflicting = [sc.source.id for sc in source_cards]

        return EvidenceAnswer(
            answer=answer,
            sources=source_cards,
            claims=claims,
            insufficient_evidence=False,
            insufficient_message=None,
            conflicting_sources=conflicting,
        )
