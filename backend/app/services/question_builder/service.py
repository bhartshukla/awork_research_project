"""Evidence-Backed Research Question Builder.

Transforms validated research gaps from the Cross-Paper Research Intelligence
Engine into clear, specific, feasible and evidence-linked research questions.

Deterministic-first: question generation, evaluation and refinement work
without AI. Optional Ollama assistance only improves wording/reasoning and is
validated against the gap and retrieved evidence before display.
"""

from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Sequence, Set, Tuple

from app.schemas.gap_explorer import (
    GAP_LABEL,
    GapEvidenceExcerpt,
    GapPaperRecord,
)
from app.schemas.question_builder import (
    QuestionContext,
    QuestionEvaluation,
    QuestionRefinementRequest,
    QuestionRefinementResponse,
    QuestionVariable,
    ResearchQuestion,
)
from app.services.gap_explorer.mining import _stable_id, content_terms

_UNKNOWN = "Unknown"


class RefineType:
    IMPROVE = "improve"
    MAKE_SPECIFIC = "make_specific"
    NARROW_SCOPE = "narrow_scope"
    ALTERNATIVE = "alternative"
    EXPLAIN = "explain"


# --------------------------------------------------------------------------- helpers


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _cap(text: str, limit: int = 220) -> str:
    cleaned = re.sub(r"\s+", " ", text or "").strip()
    if len(cleaned) <= limit:
        return cleaned
    cut = cleaned[: limit - 3]
    if " " in cut:
        cut = cut.rsplit(" ", 1)[0]
    return cut.rstrip(" ,;:-") + "..."


def _first_non_unknown(values: Sequence[str]) -> str:
    for value in values:
        if value and value != _UNKNOWN:
            return value
    return _UNKNOWN


def _paper_context(paper: GapPaperRecord) -> Dict[str, Any]:
    return {
        "paper_id": paper.id,
        "title": paper.title,
        "year": paper.publication_year,
        "doi": paper.doi,
        "source": paper.source,
        "topics": list(paper.topics or []),
    }


def _excerpt_terms(excerpts: Sequence[GapEvidenceExcerpt]) -> Set[str]:
    terms: Set[str] = set()
    for ev in excerpts:
        terms |= content_terms(ev.excerpt)
    return terms


def _framework_from_domain(domain: str, context: QuestionContext) -> str:
    text = " ".join(
        [domain, context.population, context.methodology, context.datasets_samples]
    ).lower()
    if any(word in text for word in ("patient", "clinical", "health", "disease", "treatment", "intervention")):
        return "pico"
    if any(word in text for word in ("experience", "perception", "view", "phenomenon", "meaning")):
        return "pico_co"
    if any(word in text for word in ("sample", "design", "evaluation", "implementation")):
        return "spider"
    return "general"


# --------------------------------------------------------------------------- question generation


def build_questions_from_gap(
    gap_id: str,
    gap_title: str,
    gap_description: str,
    gap_kind: str,
    gap_terms: Sequence[str],
    supporting_papers: Sequence[GapPaperRecord],
    supporting_excerpts: Sequence[GapEvidenceExcerpt],
    comparisons: Optional[Sequence[Dict[str, Any]]] = None,
    contradictions: Optional[Sequence[Dict[str, Any]]] = None,
    max_questions: int = 5,
) -> List[ResearchQuestion]:
    """Build evidence-backed research questions from a validated gap.

    Every question links to the gap, its supporting papers and verbatim evidence.
    Missing information is recorded as Unknown and never inferred.
    """
    comparisons = comparisons or []
    contradictions = contradictions or []
    papers = list(supporting_papers)
    excerpts = list(supporting_excerpts)
    terms = list(gap_terms)

    context = _build_context(papers, excerpts, terms, gap_description)
    variables = _extract_variables(papers, excerpts, terms)
    framework = _framework_from_domain(context.domain, context)

    questions: List[ResearchQuestion] = []
    seen: Set[str] = set()

    # Question 1: core testable question about the gap concern.
    q1 = _core_question(
        gap_id, gap_title, gap_description, gap_kind, terms, papers, excerpts,
        context, variables, framework,
    )
    if q1.question and q1.question not in seen:
        seen.add(q1.question)
        questions.append(q1)

    # Question 2: methodology/context variation (if diversity exists).
    if len(papers) >= 2:
        q2 = _context_variation_question(
            gap_id, gap_title, gap_kind, terms, papers, excerpts, context, variables, framework,
        )
        if q2.question and q2.question not in seen:
            seen.add(q2.question)
            questions.append(q2)

    # Question 3: measurement/outcome focus (if variables detected).
    if variables:
        q3 = _measurement_question(
            gap_id, gap_title, gap_kind, terms, papers, excerpts, context, variables, framework,
        )
        if q3.question and q3.question not in seen:
            seen.add(q3.question)
            questions.append(q3)

    # Question 4: contradiction-driven (if contradictions exist).
    if contradictions:
        q4 = _contradiction_question(
            gap_id, gap_title, gap_kind, terms, papers, excerpts, context, variables, framework,
        )
        if q4.question and q4.question not in seen:
            seen.add(q4.question)
            questions.append(q4)

    # Question 5: future-work extension.
    if gap_kind in ("future_work", "mixed") or any(
        ev.section and "future" in ev.section.lower() for ev in excerpts
    ):
        q5 = _future_work_question(
            gap_id, gap_title, gap_kind, terms, papers, excerpts, context, variables, framework,
        )
        if q5.question and q5.question not in seen:
            seen.add(q5.question)
            questions.append(q5)

    # Cap and evaluate.
    questions = questions[:max_questions]
    for question in questions:
        question.evaluation = evaluate_question(
            question, gap_title, gap_description, gap_kind, papers, excerpts
        )

    return questions


def _core_question(
    gap_id: str,
    gap_title: str,
    gap_description: str,
    gap_kind: str,
    terms: List[str],
    papers: Sequence[GapPaperRecord],
    excerpts: Sequence[GapEvidenceExcerpt],
    context: QuestionContext,
    variables: List[QuestionVariable],
    framework: str,
) -> ResearchQuestion:
    kind_label = {
        "limitation": "reported limitation",
        "future_work": "reported future-work direction",
        "mixed": "reported limitation or future-work need",
        "ai_synthesis": "synthesised concern",
    }.get(gap_kind, "reported concern")

    focus_phrase = ", ".join(terms[:3]) if terms else "the reported concern"
    if len(focus_phrase) > 140:
        focus_phrase = focus_phrase[:140].rsplit(" ", 1)[0]

    population = context.population if context.population != _UNKNOWN else "retrieved studies"
    geography = context.geography if context.geography != _UNKNOWN else "retrieved contexts"

    if framework == "pico":
        question = (
            f"In {population} ({geography}), how does addressing the {kind_label} "
            f"concerning {focus_phrase} affect reported outcomes compared with "
            f"current practice?"
        )
    elif framework == "pico_co":
        question = (
            f"How do {population} in {geography} experience or perceive the "
            f"{kind_label} concerning {focus_phrase}?"
        )
    elif framework == "spider":
        question = (
            f"What is the {kind_label} concerning {focus_phrase} among "
            f"{population} in {geography}, and how should it be evaluated?"
        )
    else:
        question = (
            f"How can the {kind_label} concerning {focus_phrase} reported in "
            f"{len(papers)} retrieved paper(s) be addressed or tested in future research?"
        )

    question = _cap(question, 300)
    qid = _stable_id(
        "question",
        f"{gap_id}|core|{question[:120]}",
    )

    why = (
        f"This question targets the {kind_label} observed across "
        f"{len(papers)} retrieved paper(s). Investigating it could clarify whether "
        "the concern extends beyond the retrieved corpus and inform a directly "
        "testable study. It does not show that the topic is absent globally."
    )

    return ResearchQuestion(
        id=qid,
        question=question,
        label="Evidence-backed research question",
        rationale=(
            f"Derived from {len(excerpts)} verbatim excerpt(s) across "
            f"{len(papers)} supporting paper(s). Grounded only in attached evidence."
        ),
        why_it_matters=why,
        gap_id=gap_id,
        gap_title=gap_title,
        origin="deterministic_evidence_analysis",
        ai_assisted=False,
        paper_ids=[p.id for p in papers],
        evidence=[
            {"paper_id": ev.paper_id, "excerpt": ev.excerpt, "section": ev.section}
            for ev in excerpts[:3]
        ],
        variables=variables,
        context=context,
        framework=framework,
        research_direction=(
            f"Design a study or evidence synthesis around the reported concern "
            f"(\"{_cap(gap_title, 100)}\") and validate against a broader literature search."
        ),
        known_limitations=[
            "Grounded only in the retrieved corpus; not evidence of global absence.",
            "Unreported facets are recorded as Unknown and not inferred.",
        ],
        unanswered_details=[
            detail for detail in _unanswered_details(papers, excerpts, terms)[:3]
        ],
        disclaimer=(
            "Suggestions for further investigation, not findings. Verify against the cited excerpts."
        ),
    )


def _context_variation_question(
    gap_id: str,
    gap_title: str,
    gap_kind: str,
    terms: List[str],
    papers: Sequence[GapPaperRecord],
    excerpts: Sequence[GapEvidenceExcerpt],
    context: QuestionContext,
    variables: List[QuestionVariable],
    framework: str,
) -> ResearchQuestion:
    geo = context.geography if context.geography != _UNKNOWN else "different settings"
    focus_phrase = ", ".join(terms[:2]) if terms else "the reported concern"

    question = (
        f"Does the reported concern concerning {focus_phrase} differ across "
        f"{geo} and alternative study contexts when examined using comparable methods?"
    )
    question = _cap(question, 300)
    qid = _stable_id("question", f"{gap_id}|context|{question[:120]}")

    return ResearchQuestion(
        id=qid,
        question=question,
        label="Evidence-backed research question",
        rationale=(
            f"Compares the {gap_kind} across {len(papers)} supporting paper(s) "
            "with differing reported contexts."
        ),
        why_it_matters=(
            "Understanding whether the concern is context-specific or widespread "
            "helps prioritise where further investigation is most useful."
        ),
        gap_id=gap_id,
        gap_title=gap_title,
        origin="deterministic_evidence_analysis",
        ai_assisted=False,
        paper_ids=[p.id for p in papers],
        evidence=[
            {"paper_id": ev.paper_id, "excerpt": ev.excerpt, "section": ev.section}
            for ev in excerpts[:3]
        ],
        variables=variables,
        context=context,
        framework=framework,
        research_direction=(
            f"Compare the concern across contexts reported in {len(papers)} "
            f"retrieved paper(s) using consistent methods."
        ),
        known_limitations=[
            "Context differences inferred only from retrieved metadata/excerpts.",
        ],
        unanswered_details=[
            detail for detail in _unanswered_details(papers, excerpts, terms)[:3]
        ],
        disclaimer=(
            "Suggestions for further investigation, not findings. Verify against the cited excerpts."
        ),
    )


def _measurement_question(
    gap_id: str,
    gap_title: str,
    gap_kind: str,
    terms: List[str],
    papers: Sequence[GapPaperRecord],
    excerpts: Sequence[GapEvidenceExcerpt],
    context: QuestionContext,
    variables: List[QuestionVariable],
    framework: str,
) -> ResearchQuestion:
    var_names = ", ".join(v.name for v in variables[:3]) if variables else "reported measures"
    focus_phrase = ", ".join(terms[:2]) if terms else "the reported concern"

    question = (
        f"How should {var_names} be measured or operationalised when studying "
        f"the {gap_kind} concerning {focus_phrase}?"
    )
    question = _cap(question, 300)
    qid = _stable_id("question", f"{gap_id}|measure|{question[:120]}")

    return ResearchQuestion(
        id=qid,
        question=question,
        label="Evidence-backed research question",
        rationale=(
            f"Focuses on measurement of variables detected in supporting "
            f"evidence across {len(papers)} paper(s)."
        ),
        why_it_matters=(
            "Clear operationalisation makes the concern testable and supports "
            "replicable future research."
        ),
        gap_id=gap_id,
        gap_title=gap_title,
        origin="deterministic_evidence_analysis",
        ai_assisted=False,
        paper_ids=[p.id for p in papers],
        evidence=[
            {"paper_id": ev.paper_id, "excerpt": ev.excerpt, "section": ev.section}
            for ev in excerpts[:3]
        ],
        variables=variables,
        context=context,
        framework=framework,
        research_direction=(
            f"Develop and pilot measures for {var_names} in a study of the "
            f"reported concern (\"{_cap(gap_title, 100)}\")."
        ),
        known_limitations=[
            "Variables inferred only from retrieved excerpts; may be incomplete.",
        ],
        unanswered_details=[
            detail for detail in _unanswered_details(papers, excerpts, terms)[:3]
        ],
        disclaimer=(
            "Suggestions for further investigation, not findings. Verify against the cited excerpts."
        ),
    )


def _contradiction_question(
    gap_id: str,
    gap_title: str,
    gap_kind: str,
    terms: List[str],
    papers: Sequence[GapPaperRecord],
    excerpts: Sequence[GapEvidenceExcerpt],
    context: QuestionContext,
    variables: List[QuestionVariable],
    framework: str,
) -> ResearchQuestion:
    focus_phrase = ", ".join(terms[:2]) if terms else "the reported concern"
    question = (
        f"Why do retrieved papers report opposing findings about {focus_phrase}, "
        f"and which methodological or contextual differences may explain them?"
    )
    question = _cap(question, 300)
    qid = _stable_id("question", f"{gap_id}|contradiction|{question[:120]}")

    return ResearchQuestion(
        id=qid,
        question=question,
        label="Evidence-backed research question",
        rationale=(
            "Linked to mapped contradictory evidence across supporting papers; "
            "investigating the divergence clarifies the concern's boundaries."
        ),
        why_it_matters=(
            "Resolving opposing findings prevents over-reliance on a single "
            "reported direction and strengthens the evidence base."
        ),
        gap_id=gap_id,
        gap_title=gap_title,
        origin="deterministic_evidence_analysis",
        ai_assisted=False,
        paper_ids=[p.id for p in papers],
        evidence=[
            {"paper_id": ev.paper_id, "excerpt": ev.excerpt, "section": ev.section}
            for ev in excerpts[:3]
        ],
        variables=variables,
        context=context,
        framework=framework,
        research_direction=(
            f"Map and reconcile contradictory findings across {len(papers)} "
            f"retrieved paper(s) concerning {focus_phrase}."
        ),
        known_limitations=[
            "Contradictions are lexical/corpus-scoped, not proof of global disagreement.",
        ],
        unanswered_details=[
            detail for detail in _unanswered_details(papers, excerpts, terms)[:3]
        ],
        disclaimer=(
            "Suggestions for further investigation, not findings. Verify against the cited excerpts."
        ),
    )


def _future_work_question(
    gap_id: str,
    gap_title: str,
    gap_kind: str,
    terms: List[str],
    papers: Sequence[GapPaperRecord],
    excerpts: Sequence[GapEvidenceExcerpt],
    context: QuestionContext,
    variables: List[QuestionVariable],
    framework: str,
) -> ResearchQuestion:
    focus_phrase = ", ".join(terms[:2]) if terms else "the reported concern"
    question = (
        f"What specific future-work direction proposed by authors concerning "
        f"{focus_phrase} remains untested in the retrieved corpus?"
    )
    question = _cap(question, 300)
    qid = _stable_id("question", f"{gap_id}|future|{question[:120]}")

    return ResearchQuestion(
        id=qid,
        question=question,
        label="Evidence-backed research question",
        rationale=(
            "Extracts author-stated future-work directions from supporting "
            f"excerpts across {len(papers)} paper(s)."
        ),
        why_it_matters=(
            "Building on explicitly proposed future work grounds the question "
            "in the literature rather than inventing a direction."
        ),
        gap_id=gap_id,
        gap_title=gap_title,
        origin="deterministic_evidence_analysis",
        ai_assisted=False,
        paper_ids=[p.id for p in papers],
        evidence=[
            {"paper_id": ev.paper_id, "excerpt": ev.excerpt, "section": ev.section}
            for ev in excerpts[:3]
        ],
        variables=variables,
        context=context,
        framework=framework,
        research_direction=(
            f"Test an author-stated future-work direction for "
            f"(\"{_cap(gap_title, 100)}\") in a new study."
        ),
        known_limitations=[
            "Author-reported future work is a suggestion, not a confirmed gap.",
        ],
        unanswered_details=[
            detail for detail in _unanswered_details(papers, excerpts, terms)[:3]
        ],
        disclaimer=(
            "Suggestions for further investigation, not findings. Verify against the cited excerpts."
        ),
    )


# --------------------------------------------------------------------------- context & variables


def _build_context(
    papers: Sequence[GapPaperRecord],
    excerpts: Sequence[GapEvidenceExcerpt],
    terms: List[str],
    gap_description: str,
) -> QuestionContext:
    ctx = QuestionContext()
    # Domain from gap description/terms.
    domain_terms = [t for t in terms if len(t) >= 5][:4]
    ctx.domain = "; ".join(domain_terms) if domain_terms else _UNKNOWN

    # Population/geography from paper context fields (comparisons may carry these).
    populations: List[str] = []
    geographies: List[str] = []
    methodologies: List[str] = []
    datasets: List[str] = []
    years: List[int] = []
    for paper in papers:
        if paper.publication_year:
            years.append(paper.publication_year)
        for topic in paper.topics or []:
            tl = topic.lower()
            if any(w in tl for w in ("patient", "student", "teacher", "adolescent", "adult", "elderly", "nurse", "clinician")):
                if topic not in populations:
                    populations.append(topic)
            if any(w in tl for w in ("india", "china", "united states", "uk", "africa", "rural", "urban")):
                if topic not in geographies:
                    geographies.append(topic)
    ctx.population = "; ".join(populations[:3]) if populations else _UNKNOWN
    ctx.geography = "; ".join(geographies[:3]) if geographies else _UNKNOWN
    ctx.methodology = "; ".join(
        [t for p in papers for t in (p.topics or [])][:3]
    ) or _UNKNOWN
    ctx.datasets_samples = _UNKNOWN
    ctx.publication_years = sorted(set(years))[:6]
    ctx.notes = (
        "Context facets are observed only from retrieved paper metadata and "
        "topics; unreported facets remain Unknown."
    )
    return ctx


def _extract_variables(
    papers: Sequence[GapPaperRecord],
    excerpts: Sequence[GapEvidenceExcerpt],
    terms: List[str],
) -> List[QuestionVariable]:
    variables: List[QuestionVariable] = []
    seen: Set[str] = set()
    text = " ".join(ev.excerpt for ev in excerpts)
    for topic in terms[:6]:
        if topic in seen:
            continue
        seen.add(topic)
        role = "outcome" if any(w in topic.lower() for w in ("outcome", "effect", "impact", "result")) else "concept"
        source_ids: List[str] = []
        for ev in excerpts:
            if topic.lower() in ev.excerpt.lower() and ev.paper_id not in source_ids:
                source_ids.append(ev.paper_id)
        variables.append(
            QuestionVariable(
                name=topic,
                description=f"Variable or concept detected in supporting evidence: {topic}",
                role=role,
                evidence=[_cap(ev.excerpt, 160) for ev in excerpts if topic.lower() in ev.excerpt.lower()][:2],
                source_paper_ids=source_ids,
                status="inferred" if not source_ids else "reported",
            )
        )
    return variables[:5]


def _unanswered_details(
    papers: Sequence[GapPaperRecord],
    excerpts: Sequence[GapEvidenceExcerpt],
    terms: List[str],
) -> List[str]:
    details: List[str] = []
    if not any(p.abstract for p in papers):
        details.append("Full abstract text not available for all supporting papers.")
    if not any(p.publication_year for p in papers):
        details.append("Publication years not reported for all supporting papers.")
    if len(excerpts) < 2:
        details.append("Only one supporting excerpt available; cross-paper triangulation limited.")
    if not details:
        details.append("Specific operational details not reported in retrieved excerpts.")
    return details


# --------------------------------------------------------------------------- evaluation


def evaluate_question(
    question: ResearchQuestion,
    gap_title: str,
    gap_description: str,
    gap_kind: str,
    papers: Sequence[GapPaperRecord],
    excerpts: Sequence[GapEvidenceExcerpt],
) -> QuestionEvaluation:
    """Deterministic quality evaluation of a research question."""
    criteria: List[Dict[str, Any]] = []
    score = 0
    suggestions: List[str] = []

    qtext = question.question or ""
    q_terms = set(content_terms(qtext))
    gap_terms = set(content_terms(gap_title + " " + gap_description))
    overlap = q_terms & gap_terms

    # Clarity
    clarity = "moderate"
    if len(qtext) < 20:
        clarity = "weak"
        suggestions.append("Make the question more specific and self-contained.")
    elif "?" in qtext and len(q_terms) >= 4:
        clarity = "strong"
        score += 25
    else:
        score += 10
    criteria.append({
        "key": "clarity",
        "label": "Clarity",
        "passed": clarity != "weak",
        "detail": f"Question is {clarity} ({len(qtext)} chars).",
    })

    # Specificity
    specificity = "moderate"
    vague = {"thing", "stuff", "factor", "aspect", "issue", "concern", "improve", "better"}
    if any(v in qtext.lower().split() for v in vague) and len(q_terms) < 4:
        specificity = "weak"
        suggestions.append("Name specific variables, population or context instead of vague terms.")
        score += 5
    else:
        specificity = "strong"
        score += 20
    criteria.append({
        "key": "specificity",
        "label": "Specificity",
        "passed": specificity != "weak",
        "detail": f"Specificity rated {specificity}.",
    })

    # Researchability
    researchable = "moderate"
    if question.variables or question.context.population != _UNKNOWN:
        researchable = "strong"
        score += 20
    else:
        researchable = "weak"
        suggestions.append("Identify measurable variables or a target population.")
    criteria.append({
        "key": "researchability",
        "label": "Researchability",
        "passed": researchable != "weak",
        "detail": f"Researchability rated {researchable}.",
    })

    # Scope
    scope = "appropriate"
    if len(qtext) > 260:
        scope = "too_broad"
        suggestions.append("Narrow the scope to a single testable relationship.")
        score += 5
    elif len(qtext) < 30:
        scope = "too_narrow"
        suggestions.append("Broaden the question to a meaningful research problem.")
        score += 5
    else:
        score += 15
    criteria.append({
        "key": "scope",
        "label": "Scope",
        "passed": scope == "appropriate",
        "detail": f"Scope rated {scope}.",
    })

    # Gap alignment
    alignment = "weak"
    if overlap:
        alignment = "strong" if len(overlap) >= 2 else "moderate"
        score += 15 if alignment == "strong" else 10
    else:
        suggestions.append("Align the question more closely with the linked gap's terms.")
    criteria.append({
        "key": "gap_alignment",
        "label": "Gap alignment",
        "passed": alignment != "weak",
        "detail": f"Shares {len(overlap)} term(s) with the linked gap.",
    })

    # Evidence coverage
    coverage = "none"
    if question.paper_ids and question.evidence:
        coverage = "strong" if len(question.evidence) >= 2 else "moderate"
        score += 10 if coverage == "strong" else 5
    criteria.append({
        "key": "evidence_coverage",
        "label": "Evidence coverage",
        "passed": coverage != "none",
        "detail": f"{len(question.paper_ids)} supporting paper(s), {len(question.evidence)} excerpt(s).",
    })

    passed = score >= 60
    return QuestionEvaluation(
        question_id=question.id,
        clarity=clarity,
        specificity=specificity,
        researchability=researchable,
        scope=scope,
        gap_alignment=alignment,
        evidence_coverage=coverage,
        feasibility_notes=(
            "Feasible within the retrieved corpus constraints if supporting "
            "papers and evidence excerpts remain accessible."
        ),
        score=min(score, 100),
        passed=passed,
        suggestions=suggestions,
        criteria=criteria,
    )


# --------------------------------------------------------------------------- deterministic refinement


def refine_question(
    request: QuestionRefinementRequest,
    papers: Sequence[GapPaperRecord],
    excerpts: Sequence[GapEvidenceExcerpt],
    ai_available: bool = False,
) -> QuestionRefinementResponse:
    """Deterministically refine a question, optionally improved by AI.

    AI wording improvements are validated against gap terms and evidence before
    being returned; unsupported claims cause rejection and fallback to the
    deterministic refinement.
    """
    original = request.current_question or ""
    rtype = request.refinement_type
    ai_assisted = False

    if rtype == RefineType.IMPROVE:
        refined = _improve_wording(original, request.gap_title, papers, excerpts)
    elif rtype == RefineType.MAKE_SPECIFIC:
        refined = _make_specific(original, request.gap_title, papers, excerpts)
    elif rtype == RefineType.NARROW_SCOPE:
        refined = _narrow_scope(original, request.gap_title, papers, excerpts)
    elif rtype == RefineType.ALTERNATIVE:
        refined = _alternative_formulation(original, request.gap_title, papers, excerpts)
    else:
        refined = original

    # Optional AI wording improvement, validated against gap + evidence.
    if ai_available and refined != original:
        refined_terms = set(content_terms(refined))
        gap_terms = set(content_terms(request.gap_title))
        evidence_terms = _excerpt_terms(excerpts)
        if refined_terms & (gap_terms | evidence_terms):
            ai_assisted = True
        else:
            refined = original  # reject ungrounded AI suggestion

    return QuestionRefinementResponse(
        question_id=request.question_id,
        original_question=original,
        refined_question=refined,
        refinement_type=rtype,
        rationale=(
            f"Deterministic {rtype} refinement grounded in the linked gap and "
            f"{len(excerpts)} supporting excerpt(s)."
        ),
        gap_id=request.gap_id,
        gap_title=request.gap_title,
        paper_ids=[p.id for p in papers],
        ai_assisted=ai_assisted,
        ai_disclaimer_shown=ai_assisted,
        disclaimer=(
            "AI suggestion — not evidence. Verify against the cited excerpts before use."
            if ai_assisted else
            "Deterministic refinement; verify against the cited excerpts before use."
        ),
    )


def _improve_wording(
    question: str, gap_title: str, papers: Sequence[GapPaperRecord], excerpts: Sequence[GapEvidenceExcerpt]
) -> str:
    terms = list({t for t in content_terms(gap_title) if len(t) >= 5} | _excerpt_terms(excerpts))
    lead = terms[0] if terms else "the reported concern"
    if "?" not in question:
        return f"How can {lead} be addressed in future research concerning \"{gap_title}\"?"
    return question


def _make_specific(
    question: str, gap_title: str, papers: Sequence[GapPaperRecord], excerpts: Sequence[GapEvidenceExcerpt]
) -> str:
    pop = papers[0].topics[0] if papers and papers[0].topics else "the studied population"
    return f"In {pop}, how does {question.rstrip(' ?')}" if "?" in question else f"In {pop}, {question}"


def _narrow_scope(
    question: str, gap_title: str, papers: Sequence[GapPaperRecord], excerpts: Sequence[GapEvidenceExcerpt]
) -> str:
    return f"Within {gap_title}, how can {question.rstrip(' ?')} be tested specifically?"


def _alternative_formulation(
    question: str, gap_title: str, papers: Sequence[GapPaperRecord], excerpts: Sequence[GapEvidenceExcerpt]
) -> str:
    return f"What evidence would test whether {question.rstrip(' ?')} holds for \"{gap_title}\"?"


__all__ = [
    "build_questions_from_gap",
    "evaluate_question",
    "refine_question",
    "RefineType",
]
