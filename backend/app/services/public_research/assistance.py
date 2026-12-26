"""Context builders for optional, secondary AI assistance in public analyses.

Assistance is strictly grounded in the completed analysis record: prompts only
contain metadata and excerpts already returned to the visitor, and the model is
instructed never to introduce new citations, papers or findings.
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional, Tuple

from app.core.exceptions import BadRequestException
from app.schemas.ai import AIChatRequest


ACTION_INSTRUCTIONS: Dict[str, str] = {
    "explain_paper": (
        "Explain this paper in plain academic language using only the supplied context. "
        "Cover its stated focus, methods mentioned in the abstract or metadata, and its "
        "reported limitations or future work if present. Do not add outside citations."
    ),
    "explain_theme": (
        "Explain what this recurring theme means in this retrieved corpus and how the "
        "listed papers support it. Separate what the sources state from interpretation."
    ),
    "challenge_gap": (
        "Critically challenge this potential gap. Identify assumptions, alternative "
        "explanations, counter-evidence present in the context, or reasons the evidence "
        "coverage may be too limited. Do not claim the gap is proven or absent."
    ),
    "improve_question": (
        "Suggest a sharper, more testable version of this research question while keeping "
        "it anchored to the cited gap and evidence excerpts. Do not introduce new citations."
    ),
    "compare_methodologies": (
        "Compare the methods represented in this retrieved corpus using only the supplied "
        "facets, titles and abstracts. Note where comparison is limited by missing information."
    ),
}

DEFAULT_INSTRUCTIONS: Dict[str, str] = {
    "explain_paper": "Explain this paper using only the retrieved context.",
    "explain_theme": "Explain this theme using only the retrieved context.",
    "challenge_gap": "Challenge this potential gap using only the retrieved context.",
    "improve_question": "Improve this research question using only the retrieved context.",
    "compare_methodologies": "Compare the methodologies represented in this retrieved corpus.",
}

MAX_CONTEXT_CHARS = 14000


def _clip(text: Optional[str], limit: int = 900) -> str:
    value = " ".join((text or "").split())
    if len(value) <= limit:
        return value
    return value[: limit - 1].rstrip() + "\u2026"


def _paper_lines(papers: List[Dict[str, Any]], ids: List[str], limit: int = 6) -> List[str]:
    by_id = {str(p.get("id")): p for p in papers if p.get("id")}
    lines: List[str] = []
    for paper_id in ids:
        paper = by_id.get(str(paper_id))
        if not paper:
            continue
        authors = ", ".join(str(a) for a in (paper.get("authors") or [])[:4]) or "Unknown authors"
        year = paper.get("publication_year") or "n.d."
        lines.append(f"- {paper.get('title') or 'Untitled'} ({year}) by {authors}")
        if paper.get("journal"):
            lines.append(f"  Journal/Venue: {paper.get('journal')}")
        if paper.get("doi"):
            lines.append(f"  DOI: {paper.get('doi')}")
        if paper.get("abstract"):
            lines.append(f"  Abstract: {_clip(paper.get('abstract'), 700)}")
        lines.append(
            "  Analysis level: "
            + str(paper.get("analysis_level") or "metadata")
            + f"; full-text status: {paper.get('full_text_status') or 'not_attempted'}"
        )
        if lines and len(lines) >= limit:
            break
    return lines


def _evidence_lines(items: List[Dict[str, Any]], limit: int = 6) -> List[str]:
    lines: List[str] = []
    for item in items[:limit]:
        section = item.get("section") or "evidence"
        access = item.get("access_level") or "metadata"
        title = item.get("paper_title") or "Untitled"
        year = item.get("year") or "n.d."
        lines.append(
            f"- [{section}; {access}; {title} ({year})]: {_clip(item.get('excerpt'), 600)}"
        )
    return lines


def build_assistance_request(
    action: str,
    target_id: Optional[str],
    instruction: Optional[str],
    result: Dict[str, Any],
) -> Tuple[AIChatRequest, str]:
    """Return a grounded AI chat request and a label for the selected target."""
    request_summary = result.get("request") or {}
    topic = str(request_summary.get("topic") or "the research topic")
    papers = list(result.get("papers") or [])
    evidence = list(result.get("evidence") or [])
    lines: List[str] = [
        f"Research topic: {topic}",
        f"Corpus size: {len(papers)} paper(s)",
        "Only use the context below. If something is not present, say it is not available in the retrieved context.",
    ]
    target_label = ""

    if action == "explain_paper":
        paper = next((p for p in papers if str(p.get("id")) == str(target_id)), None)
        if not paper:
            raise BadRequestException("The selected paper was not found in this analysis.")
        target_label = str(paper.get("title") or "Selected paper")
        lines.append(f"\nSelected paper: {target_label}")
        lines.extend(_paper_lines(papers, [str(paper.get("id"))], limit=1))
        related = [
            ev
            for ev in evidence
            if str(ev.get("paper_id")) == str(paper.get("id"))
        ]
        if related:
            lines.append("\nExtracted excerpts from this paper:")
            lines.extend(_evidence_lines(related, limit=5))
    elif action == "explain_theme":
        theme = next(
            (t for t in (result.get("themes") or []) if str(t.get("id")) == str(target_id)),
            None,
        )
        if not theme:
            raise BadRequestException("The selected theme was not found in this analysis.")
        target_label = str(theme.get("label") or "Selected theme")
        paper_ids = [str(pid) for pid in (theme.get("paper_ids") or [])]
        lines.append(f"\nSelected theme: {target_label}")
        lines.append(f"Theme explanation (system-derived): {_clip(theme.get('explanation'), 600)}")
        lines.append(f"Terms: {', '.join(str(t) for t in (theme.get('terms') or [])[:12])}")
        lines.append(f"Supporting papers ({len(paper_ids)}):")
        lines.extend(_paper_lines(papers, paper_ids, limit=8))
        paper_id_set = set(paper_ids)
        related = [ev for ev in evidence if str(ev.get("paper_id")) in paper_id_set]
        if related:
            lines.append("\nRelated excerpts:")
            lines.extend(_evidence_lines(related, limit=5))
    elif action == "challenge_gap":
        gap = next(
            (g for g in (result.get("gaps") or []) if str(g.get("id")) == str(target_id)),
            None,
        )
        if not gap:
            raise BadRequestException("The selected gap was not found in this analysis.")
        target_label = str(gap.get("title") or "Selected gap")
        coverage = gap.get("evidence_coverage") or {}
        lines.append(f"\nSelected potential gap: {target_label}")
        lines.append(f"System label: {gap.get('label') or 'Potential gap in the retrieved literature.'}")
        lines.append(f"Description: {_clip(gap.get('description'), 1200)}")
        lines.append(
            f"Evidence coverage: {coverage.get('supporting_papers_count', 0)} paper(s), "
            f"{coverage.get('supporting_excerpts_count', 0)} excerpt(s), "
            f"coverage label: {coverage.get('coverage_label', 'limited')}"
        )
        supporting = list(gap.get("evidence") or [])
        if supporting:
            lines.append("\nSupporting evidence excerpts:")
            lines.extend(_evidence_lines(supporting, limit=6))
        contradictions = list(gap.get("contradictory_evidence") or [])
        if contradictions:
            lines.append("\nCounter-evidence or complicating excerpts:")
            for item in contradictions[:4]:
                ev = item.get("evidence") or {}
                lines.append(
                    f"- {_clip(ev.get('excerpt'), 500)} (reason: {item.get('reason') or 'contrast'})"
                )
        paper_ids = [str(s.get("paper_id")) for s in (gap.get("supporting_papers") or []) if s.get("paper_id")]
        if paper_ids:
            lines.append("\nSupporting paper metadata:")
            lines.extend(_paper_lines(papers, paper_ids, limit=6))
    elif action == "improve_question":
        question = next(
            (q for q in (result.get("questions") or []) if str(q.get("id")) == str(target_id)),
            None,
        )
        if not question:
            raise BadRequestException("The selected question was not found in this analysis.")
        target_label = str(question.get("question") or "Selected question")
        lines.append(f"\nSelected research question: {target_label}")
        lines.append(f"Rationale: {_clip(question.get('rationale'), 900)}")
        if question.get("gap_title"):
            lines.append(f"Linked gap: {question.get('gap_title')}")
        related = list(question.get("evidence") or [])
        if related:
            lines.append("\nLinked evidence excerpts:")
            lines.extend(_evidence_lines(related, limit=6))
        if question.get("paper_ids"):
            lines.append("\nLinked paper metadata:")
            lines.extend(_paper_lines(papers, [str(pid) for pid in question.get("paper_ids") or []], limit=6))
    elif action == "compare_methodologies":
        coverage_analysis = result.get("coverage_analysis") or {}
        methods = list(coverage_analysis.get("methods") or [])
        target_label = "Methodologies in the retrieved corpus"
        lines.append("\nDetected method facets in this corpus:")
        if methods:
            for facet in methods[:10]:
                paper_ids = [str(pid) for pid in (facet.get("paper_ids") or [])]
                lines.append(
                    f"- {facet.get('label')}: {facet.get('paper_count', len(paper_ids))} paper(s)"
                )
                lines.extend(_paper_lines(papers, paper_ids, limit=3))
        else:
            lines.append("- No method facets were detected in the retrieved corpus.")
        lines.append("\nRetrieved paper metadata:")
        lines.extend(_paper_lines(papers, [str(p.get("id")) for p in papers], limit=10))
    else:
        raise BadRequestException("Unsupported assistance action.")

    context = "\n".join(lines)[:MAX_CONTEXT_CHARS]
    base_instruction = ACTION_INSTRUCTIONS.get(action, DEFAULT_INSTRUCTIONS.get(action, ""))
    if instruction:
        base_instruction = f"{base_instruction}\nVisitor instruction: {_clip(instruction, 800)}"
    chat_request = AIChatRequest(
        messages=[{"role": "user", "content": base_instruction}],
        context_text=context,
        paper_title=target_label or topic,
        task_type=f"public_{action}",
    )
    return chat_request, target_label
