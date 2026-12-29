"""Deterministic research intelligence report builders.

Markdown and JSON exports are generated only from the retrieved analysis
record. References are built from retrieved paper metadata only; nothing is
invented, and every evidence excerpt keeps its provenance.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.schemas.citation import CitationInput, CitationStyle
from app.schemas.gap_explorer import EVIDENCE_DISCLAIMER, GAP_LABEL
from app.services.citations.service import CitationService

GENERATED_NOTE = (
    "Generated from the retrieved corpus for this analysis only. "
    "Potential gaps are not proof that research is absent from the wider literature."
)


def _as_dict(value: Any) -> Dict[str, Any]:
    if isinstance(value, dict):
        return value
    if hasattr(value, "model_dump"):
        return value.model_dump()
    return {}


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _doi_url(doi: Optional[str]) -> Optional[str]:
    if not doi:
        return None
    cleaned = doi.strip()
    if not cleaned:
        return None
    if cleaned.startswith("http://") or cleaned.startswith("https://"):
        return cleaned
    return f"https://doi.org/{cleaned}"


def _source_url(paper: Dict[str, Any]) -> Optional[str]:
    return _doi_url(paper.get("doi")) or paper.get("url") or paper.get("pdf_url") or None


def _evidence_ids(analysis: Dict[str, Any]) -> Dict[str, List[str]]:
    """Map paper_id -> evidence excerpt ids referenced anywhere in the analysis."""
    mapping: Dict[str, List[str]] = {}

    def add(paper_id: Optional[str], ev_id: Optional[str]) -> None:
        if not paper_id:
            return
        bucket = mapping.setdefault(paper_id, [])
        if ev_id and ev_id not in bucket:
            bucket.append(ev_id)

    for key in ("limitations", "future_work", "evidence"):
        for ev in analysis.get(key) or []:
            add(ev.get("paper_id"), ev.get("id"))
    for gap in analysis.get("gaps") or []:
        for ev in gap.get("evidence") or []:
            add(ev.get("paper_id"), ev.get("id"))
        for item in gap.get("contradictory_evidence") or []:
            ev = item.get("evidence") or {}
            add(ev.get("paper_id"), ev.get("id"))
            add(ev.get("paper_id"), f"contradiction:{ev.get('id')}")
        for paper in gap.get("supporting_papers") or []:
            add(paper.get("paper_id"), None)
    for question in analysis.get("questions") or []:
        for ev in question.get("evidence") or []:
            add(ev.get("paper_id"), ev.get("id"))
    return mapping


def _format_reference(paper: Dict[str, Any], citation_service: CitationService) -> str:
    title = str(paper.get("title") or "Untitled work")
    authors = [str(a) for a in (paper.get("authors") or []) if a]
    year = paper.get("publication_year")
    journal = paper.get("journal")
    doi = paper.get("doi")
    url = paper.get("url")
    try:
        result = citation_service.generate(
            CitationInput(
                title=title,
                authors=authors,
                publication_year=year,
                journal=journal,
                doi=doi,
                url=url,
            ),
            [CitationStyle.APA7],
        )
        if result.citations and result.citations[0].formatted:
            formatted = result.citations[0].formatted
            if doi and doi.lower() not in formatted.lower() and _doi_url(doi):
                formatted = f"{formatted} {_doi_url(doi)}"
            return formatted
    except Exception:
        pass
    author_text = ", ".join(authors[:6]) + (" et al." if len(authors) > 6 else "")
    if not author_text:
        author_text = "Unknown authors"
    ref = f"{author_text} ({year if year else 'n.d.'}). {title}."
    if journal:
        ref += f" {journal}."
    link = _source_url(paper)
    if link:
        ref += f" {link}"
    return ref


def build_references(
    analysis: Dict[str, Any], citation_service: Optional[CitationService] = None
) -> List[Dict[str, Any]]:
    service = citation_service or CitationService()
    evidence_map = _evidence_ids(analysis)
    papers = list(analysis.get("papers") or [])
    indexed = list(enumerate(papers))
    indexed.sort(key=lambda item: (0 if item[1].get("id") in evidence_map else 1, item[0]))
    references: List[Dict[str, Any]] = []
    for position, (_, paper) in enumerate(indexed, start=1):
        pid = paper.get("id") or ""
        references.append(
            {
                "key": f"R{position}",
                "paper_id": pid,
                "citation": _format_reference(paper, service),
                "title": paper.get("title"),
                "authors": list(paper.get("authors") or []),
                "year": paper.get("publication_year"),
                "venue": paper.get("journal"),
                "doi": paper.get("doi"),
                "canonical_url": _source_url(paper),
                "pdf_url": paper.get("pdf_url"),
                "providers": list(paper.get("providers") or []),
                "is_open_access": paper.get("is_open_access"),
                "analysis_level": paper.get("analysis_level"),
                "full_text_status": paper.get("full_text_status"),
                "evidence_ids": evidence_map.get(pid, []),
            }
        )
    return references


def build_json_report(
    analysis: Dict[str, Any], *, generated_at: Optional[str] = None
) -> Dict[str, Any]:
    record = _as_dict(analysis)
    request = record.get("request") or {}
    coverage = record.get("coverage") or {}
    coverage_analysis = record.get("coverage_analysis") or {}
    references = build_references(record)
    return {
        "report_type": "awork_research_intelligence",
        "schema_version": "1.0",
        "generated_at": generated_at or _utc_now_iso(),
        "notice": f"{EVIDENCE_DISCLAIMER} {GENERATED_NOTE}",
        "analysis": {
            "id": record.get("id"),
            "status": record.get("status"),
            "gap_status": record.get("gap_status"),
            "evidence_status_message": record.get("evidence_status_message", ""),
            "retrieved_at": record.get("retrieved_at"),
            "completed_at": record.get("completed_at"),
            "providers_requested": record.get("providers_requested") or [],
            "provider_statuses": record.get("provider_statuses") or [],
            "provider_errors": record.get("provider_errors") or [],
            "analysis_version": 1,
        },
        "request": request,
        "overview": {
            "summary": record.get("overview", ""),
            "corpus_note": record.get("corpus_note", EVIDENCE_DISCLAIMER),
            "corpus_size": coverage.get("corpus_size", len(record.get("papers") or [])),
            "coverage": coverage,
        },
        "literature_landscape": {
            "coverage": coverage,
            "coverage_analysis": coverage_analysis,
            "themes": record.get("themes") or [],
        },
        "author_reported_limitations": record.get("limitations") or [],
        "author_reported_future_directions": record.get("future_work") or [],
        "potential_research_gaps": record.get("gaps") or [],
        "suggested_research_questions": record.get("questions") or [],
        "cross_paper_intelligence": {
            "paper_comparisons": record.get("paper_comparisons") or [],
            "contradictions": record.get("contradictions") or [],
            "rejected_contradiction_candidates": record.get(
                "rejected_contradiction_candidates"
            )
            or [],
            "gap_validations": record.get("gap_validations") or [],
            "validated_gaps": record.get("validated_gaps") or [],
            "summary": record.get("cross_paper_summary") or {},
            "note": record.get("cross_paper_note") or "",
            "method_note": record.get("cross_paper_method_note") or "",
        },
        "supporting_evidence": record.get("evidence") or [],
        "retrieved_papers": record.get("papers") or [],
        "references": references,
        "report_sections": [
            "Research Overview",
            "Literature Landscape",
            "Research Themes",
            "Author-Reported Limitations",
            "Future Research Directions",
            "Potential Research Gaps",
            "Evidence-Backed Research Questions",
            "Supporting Evidence",
            "References",
            "Export",
        ],
        "export": {
            "formats": ["markdown", "json", "pdf_browser_print"],
            "scope": "retrieved_corpus_only",
            "notice": GENERATED_NOTE,
        },
        "analysis_limitations": [
            EVIDENCE_DISCLAIMER,
            GENERATED_NOTE,
            "Metadata-only papers contribute to corpus counts but never to excerpt-based findings.",
            "Potential gaps and research questions require validation against the cited papers and wider literature before being treated as established gaps.",
        ],
    }


def _evidence_markdown(ev: Dict[str, Any]) -> List[str]:
    lines = [f"  - Excerpt: \"{ev.get('excerpt', '')}\""]
    lines.append(
        f"    - Paper: {ev.get('paper_title') or 'Untitled work'} "
        f"(paper ID: {ev.get('paper_id', '')}; year: {ev.get('year') if ev.get('year') is not None else 'not available'}; "
        f"DOI: {ev.get('doi') or 'not available'})"
    )
    lines.append(
        f"    - Provider: {ev.get('provider', '')}; access level: {ev.get('access_level', '')}; "
        f"section: {ev.get('section', '')}; page: "
        f"{ev.get('page_number') if ev.get('page_number') is not None else 'not available (not inferred)'}; "
        f"extraction method: {ev.get('extraction_method', '')}; extracted at: {ev.get('extracted_at', '')}"
    )
    link = ev.get("canonical_url") or _doi_url(ev.get("doi"))
    lines.append(f"    - Source link: {link or 'not available'}")
    return lines


def _facet_line(facets: List[Dict[str, Any]], corpus_size: int) -> str:
    if not facets:
        return "None detected in the retrieved corpus."
    parts = []
    for facet in facets[:12]:
        ids = ", ".join(facet.get("paper_ids") or []) or "no paper IDs"
        parts.append(
            f"{facet.get('label', 'Unlabelled')} ({facet.get('paper_count', 0)}/{corpus_size} retrieved paper(s); paper IDs: {ids})"
        )
    return "; ".join(parts)


def _cross_paper_markdown(record: Dict[str, Any]) -> List[str]:
    """Render deterministic cross-paper screening under the gaps section."""
    comparisons = record.get("paper_comparisons") or []
    contradictions = record.get("contradictions") or []
    rejected = record.get("rejected_contradiction_candidates") or []
    validations = record.get("gap_validations") or []
    validated_gaps = record.get("validated_gaps") or []
    summary = record.get("cross_paper_summary") or {}
    if not (
        comparisons
        or contradictions
        or rejected
        or validations
        or validated_gaps
        or int(summary.get("papers_compared") or 0) > 0
    ):
        return []
    lines = [
        "",
        "### Cross-Paper Intelligence (retrieved corpus only)",
        f"- Scope: {summary.get('scope', 'observed_retrieved_corpus_only')}; "
        f"papers compared: {summary.get('papers_compared', len(comparisons))}; "
        f"potential contradictions: {summary.get('contradiction_count', len(contradictions))}; "
        f"wording-only candidates rejected: {summary.get('rejected_wording_only_count', 0)}; "
        f"gap validations: {summary.get('gap_validation_count', len(validations))}; "
        f"validated gaps: {summary.get('validated_gap_count', len(validated_gaps))}.",
        f"- Note: {record.get('cross_paper_note', '')}",
        f"- Method: {record.get('cross_paper_method_note', '')}",
    ]
    for comp in comparisons[:12]:
        unknown = ", ".join(comp.get("unknown_fields") or []) or "none"
        lines.append(
            f"- Comparison: {comp.get('title') or 'Untitled'} (paper ID: {comp.get('paper_id')}; "
            f"access: {comp.get('access_level')}; Unknown fields: {unknown}; "
            f"objectives: {(comp.get('objectives') or {}).get('value', 'Unknown')}; "
            f"methodology: {(comp.get('methodology') or {}).get('value', 'Unknown')}; "
            f"findings: {(comp.get('findings_conclusions') or {}).get('value', 'Unknown')})"
        )
    for item in contradictions:
        lines.append(
            f"- Potential contradiction: {item.get('claim')} (confidence: {item.get('confidence')}; "
            f"papers: {', '.join(item.get('paper_ids') or []) or 'none'})"
        )
        lines.append(f"  - Finding A: \"{item.get('finding_a', '')}\"")
        lines.append(f"  - Finding B: \"{item.get('finding_b', '')}\"")
        for diff in item.get("methodological_differences") or []:
            lines.append(f"  - Method difference: {diff}")
        for diff in item.get("contextual_differences") or []:
            lines.append(f"  - Context/dataset difference: {diff}")
        lines.append(f"  - Explanation: {item.get('explanation', '')}")
    for item in rejected:
        lines.append(
            f"- Rejected contradiction candidate ({item.get('reason')}): papers "
            f"{', '.join(item.get('paper_ids') or []) or 'unknown'}; {item.get('detail', '')}"
        )
        if item.get("excerpt_a"):
            lines.append(f"  - Compared excerpt A: \"{item.get('excerpt_a')}\"")
        if item.get("excerpt_b"):
            lines.append(f"  - Compared excerpt B: \"{item.get('excerpt_b')}\"")
    for item in validations:
        lines.append(
            f"- Gap validation: {item.get('gap_title')} (status: {item.get('validation_status')}; "
            f"validated: {item.get('validated')}; independent papers: "
            f"{item.get('independent_paper_count')}; traceability: {item.get('traceability')}; "
            f"corpus support ratio: {item.get('corpus_support_ratio')}; years: "
            f"{item.get('year_span')}; contradictions linked: "
            f"{item.get('contradiction_finding_count', 0)} + {item.get('contradictory_evidence_count', 0)} mapped)"
        )
        for criterion in item.get("criteria") or []:
            lines.append(
                f"  - [{'met' if criterion.get('passed') else 'not met'}] "
                f"{criterion.get('label')}: {criterion.get('detail')}"
            )
        lines.append(f"  - Conclusion: {item.get('conclusion', '')}")
    for item in validated_gaps:
        lines.append(
            f"- Validated potential gap in the retrieved literature: {item.get('title')} "
            f"(validated gap ID: {item.get('id')}; gap ID: {item.get('gap_id')})"
        )
        lines.append(f"  - Explanation: {item.get('explanation', '')}")
        supporting_papers = item.get("supporting_papers") or []
        if supporting_papers:
            lines.append(
                "  - Supporting papers: "
                + "; ".join(
                    f"{paper.get('paper_title', 'Untitled')} "
                    f"({paper.get('year') or 'year not reported'})"
                    for paper in supporting_papers
                )
            )
        supporting_excerpts = item.get("supporting_excerpts") or []
        if supporting_excerpts:
            lines.append(f"  - Supporting excerpts ({len(supporting_excerpts)}):")
            for excerpt in supporting_excerpts[:6]:
                lines.append(
                    f"    - \"{excerpt.get('excerpt', '')}\" "
                    f"({excerpt.get('paper_title', 'Untitled')}; "
                    f"{excerpt.get('section', 'section not reported')}; "
                    f"{excerpt.get('access_level', 'access not reported')})"
                )
        lines.append(f"  - Methodological context: {item.get('methodological_context', '')}")
        lines.append(f"  - Evidence strength: {item.get('evidence_strength_explanation', '')}")
        lines.append(f"  - Research opportunity: {item.get('research_opportunity', '')}")
        lines.append(f"  - Why it matters: {item.get('why_it_matters', '')}")
        linked_contradictions = item.get("contradictions") or []
        mapped_contradictions = item.get("contradictory_evidence") or []
        lines.append(
            f"  - Linked contradictions: {len(linked_contradictions)} finding(s), "
            f"{len(mapped_contradictions)} mapped contradictory excerpt(s)"
        )
        for contradiction in linked_contradictions:
            lines.append(
                f"    - {contradiction.get('claim', '')}: "
                f"\"{contradiction.get('finding_a', '')}\" vs "
                f"\"{contradiction.get('finding_b', '')}\" — "
                f"{contradiction.get('explanation', '')}"
            )
        linked_questions = item.get("linked_questions") or []
        lines.append(
            "  - Linked questions: "
            + ("; ".join(q.get("question", "") for q in linked_questions) or "none")
        )
        lines.append(f"  - Disclaimer: {item.get('disclaimer', '')}")
    return lines


def build_markdown_report(
    analysis: Dict[str, Any], *, generated_at: Optional[str] = None
) -> str:
    record = _as_dict(analysis)
    request = record.get("request") or {}
    coverage = record.get("coverage") or {}
    coverage_analysis = record.get("coverage_analysis") or {}
    references = build_references(record)
    generated = generated_at or _utc_now_iso()
    corpus_size = int(coverage.get("corpus_size") or len(record.get("papers") or []))

    lines: List[str] = [
        f"# Research Intelligence Report: {request.get('topic') or 'Untitled topic'}",
        "",
        f"_Generated at {generated} by AWORK.RE — Academic Research Intelligence Platform._",
        "",
        f"> **{EVIDENCE_DISCLAIMER}**",
        f"> {GENERATED_NOTE}",
        "",
        "## 1. Research Overview",
        f"- Research topic: {request.get('topic') or 'not provided'}",
        f"- Research question: {request.get('research_question') or 'not provided'}",
        f"- Discipline: {request.get('domain') or 'not provided'}",
        f"- Keywords: {', '.join(request.get('keywords') or []) or 'not provided'}",
        f"- Year range: {request.get('year_from') or 'any'} to {request.get('year_to') or 'any'}",
        f"- Analysis status: {record.get('status')} (gap status: {record.get('gap_status')})",
        f"- Retrieved at: {record.get('retrieved_at') or 'not recorded'}",
        f"- Summary: {record.get('overview', '')}",
        "",
        "## 2. Literature Landscape",
        f"- Unique retrieved records: {corpus_size}",
        f"- Records with abstracts: {coverage.get('papers_with_abstract', 0)}",
        f"- Records with retrieved open-access full text: {coverage.get('papers_full_text_retrieved', 0)}",
        f"- Abstract-only records: {coverage.get('papers_abstract_only', 0)}",
        f"- Metadata-only records: {coverage.get('papers_metadata_only', 0)}",
        f"- Open-access records: {coverage.get('open_access_papers', 0)}",
        f"- Providers requested: {', '.join(record.get('providers_requested') or []) or 'none'}",
        f"- Providers available: {coverage.get('providers_available', 0)}; failed: {coverage.get('providers_failed', 0)}; not configured: {coverage.get('providers_not_configured', 0)}",
    ]
    for error in record.get("provider_errors") or []:
        lines.append(f"- Provider issue: {error.get('provider')} — {error.get('message')}")
    for status in record.get("provider_statuses") or []:
        lines.append(
            f"- Provider status: {status.get('name') or status.get('id')} — "
            f"{status.get('state_label') or status.get('state')}: {status.get('message') or ''}".rstrip()
        )

    lines += [
        "",
        "### Corpus coverage and provenance",
        f"- Evidence excerpts extracted: {coverage.get('evidence_total', 0)} "
        f"(full text: {coverage.get('evidence_full_text', 0)}, abstract: {coverage.get('evidence_abstract', 0)}, metadata: {coverage.get('evidence_metadata', 0)})",
        f"- Author-reported limitation excerpts: {coverage.get('limitation_excerpts', 0)}",
        f"- Author-reported future-work excerpts: {coverage.get('future_work_excerpts', 0)}",
        f"- Publication years: {coverage.get('years_min') or 'not available'} to {coverage.get('years_max') or 'not available'}",
        "",
        "### Coverage facets in the retrieved corpus",
        f"- Topics: {_facet_line(coverage_analysis.get('topics') or [], corpus_size)}",
        f"- Methods detected: {_facet_line(coverage_analysis.get('methods') or [], corpus_size)}",
        f"- Datasets explicitly named: {_facet_line(coverage_analysis.get('datasets') or [], corpus_size)}",
        f"- Populations detected: {_facet_line(coverage_analysis.get('populations') or [], corpus_size)}",
        "- Publication-year distribution: "
        + (
            "; ".join(
                f"{item.get('year')}: {item.get('paper_count', 0)} paper(s)"
                for item in (coverage_analysis.get("publication_trends") or [])
            )
            or "No publication years available."
        ),
        f"- Under-represented within the retrieved corpus: {_facet_line(coverage_analysis.get('underrepresented_areas') or [], corpus_size)}",
        f"- Coverage note: {coverage_analysis.get('note', '')}",
        f"- Method note: {coverage_analysis.get('method_note', '')}",
        "",
        "## 3. Research Themes",
    ]
    themes = record.get("themes") or []
    if themes:
        for theme in themes:
            lines.append(
                f"- **{theme.get('label', 'Unlabelled theme')}** — {theme.get('paper_count', 0)} paper(s); "
                f"papers: {', '.join(theme.get('paper_ids') or []) or 'none'}; "
                f"terms: {', '.join(theme.get('terms') or []) or 'none'}; basis: {theme.get('basis', 'not recorded')}"
            )
            if theme.get("explanation"):
                lines.append(f"  - Basis explanation: {theme.get('explanation')}")
            if theme.get("recurring") is False:
                lines.append(
                    "  - Observed in a single retrieved record only; not a recurring pattern in this corpus."
                )
    else:
        lines.append("- No recurring research themes were detected in the retrieved metadata.")
    for item in record.get("ai_theme_interpretations") or []:
        lines.append(
            f"- AI-assisted theme interpretation (verify against cited papers): {item.get('theme_label')} — {item.get('interpretation')} "
            f"[papers: {', '.join(item.get('paper_ids') or []) or 'none'}]"
        )

    lines += ["", "## 4. Author-Reported Limitations"]
    limitations = record.get("limitations") or []
    if limitations:
        for ev in limitations:
            lines.extend(_evidence_markdown(ev))
    else:
        lines.append(
            "- No explicit author-reported limitation excerpts were extracted from the retrieved corpus."
        )

    lines += ["", "## 5. Future Research Directions"]
    future_work = record.get("future_work") or []
    if future_work:
        for ev in future_work:
            lines.extend(_evidence_markdown(ev))
    else:
        lines.append(
            "- No explicit author-reported future-work excerpts were extracted from the retrieved corpus."
        )
    lines += ["", "## 6. Potential Research Gaps"]
    gaps = record.get("gaps") or []
    if not gaps:
        lines.append(
            "- No evidence-backed potential gaps were generated for this retrieved corpus. "
            "Insufficient explicit evidence is not evidence that gaps do not exist."
        )
    for index, gap in enumerate(gaps, start=1):
        gap_cov = gap.get("evidence_coverage") or {}
        lines += [
            f"### 6.{index}. {gap.get('title', 'Potential gap')}",
            f"- Label: {gap.get('label', GAP_LABEL)}",
            f"- Gap class: {gap.get('gap_class_label') or gap.get('gap_class', 'explicit')} ({gap.get('gap_class', 'explicit')}) — {gap.get('gap_class_note', '')}",
            f"- Gap type: {gap.get('gap_type_label') or gap.get('gap_type', 'empirical')}",
            f"- Evidence strength: {gap.get('evidence_strength', 'limited')}; confidence is not proof",
            f"- Confidence explanation: {gap.get('confidence_explanation', '')}",
            f"- Supporting papers: {gap.get('support_count', 0)}; excerpts: {len(gap.get('evidence') or [])}",
            f"- Evidence coverage: {gap_cov.get('supporting_papers_count', 0)} of {gap_cov.get('corpus_size', corpus_size)} retrieved paper(s) "
            f"({gap_cov.get('coverage_label', 'limited')}); excerpts: {gap_cov.get('supporting_excerpts_count', 0)} "
            f"(full text: {gap_cov.get('full_text_excerpts', 0)}, abstract: {gap_cov.get('abstract_excerpts', 0)}, metadata: {gap_cov.get('metadata_excerpts', 0)}); "
            f"contradictory mapped: {gap_cov.get('contradictory_evidence_count', 0)}",
            f"- Description: {gap.get('description', '')}",
            f"- Disclaimer: {gap.get('disclaimer', EVIDENCE_DISCLAIMER)}",
            "- Supporting evidence with provenance:",
        ]
        if gap.get("evidence"):
            for ev in gap.get("evidence") or []:
                lines.extend(_evidence_markdown(ev))
        else:
            lines.append("  - No supporting excerpt is attached; this gap is unsupported and must not be treated as a finding.")
        contradictions = gap.get("contradictory_evidence") or []
        if contradictions:
            lines.append("- Contradictory or complicating evidence mapped in the retrieved corpus:")
            for item in contradictions:
                lines.append(
                    f"  - Reason: {item.get('reason', '')}; matched terms: {', '.join(item.get('matched_terms') or []) or 'none'}; note: {item.get('note', '')}"
                )
                lines.extend(_evidence_markdown(item.get("evidence") or {}))
        else:
            lines.append(
                "- Contradictory evidence: none mapped in the retrieved corpus (not evidence of consensus)."
            )
        lines.append("")

    lines.extend(_cross_paper_markdown(record))

    lines += ["## 7. Evidence-Backed Research Questions"]
    questions = record.get("questions") or []
    if not questions:
        lines.append(
            "- No evidence-linked research questions were generated because no evidence-backed potential gaps were found."
        )
    for question in questions:
        refs = ", ".join(question.get("paper_ids") or []) or "none"
        lines += [
            f"### {question.get('question', '')}",
            f"- Label: {question.get('label', 'Suggested research question')}",
            "- Status: Suggestion for further investigation, not an established finding",
            f"- Rationale: {question.get('rationale', '')}",
        ]
        if question.get("gap_title"):
            lines.append(
                f"- Related potential gap: {question.get('gap_title')}"
                + (f" (ID: {question.get('gap_id')})" if question.get("gap_id") else "")
            )
        if question.get("research_direction"):
            lines.append(f"- Possible research direction: {question.get('research_direction')}")
        lines += [
            f"- Supporting papers: {refs}",
            f"- Evidence excerpts: {len(question.get('evidence') or [])}",
            f"- Disclaimer: {question.get('disclaimer', '')}",
            "- Evidence:",
        ]
        for ev in question.get("evidence") or []:
            lines.extend(_evidence_markdown(ev))
        lines.append("")

    lines += ["", "## 8. Supporting Evidence"]
    all_evidence = record.get("evidence") or []
    if all_evidence:
        lines.append(
            f"- Excerpts below are verbatim (whitespace-collapsed) from the retrieved corpus only ({len(all_evidence)} excerpt(s))."
        )
        for ev in all_evidence:
            lines.extend(_evidence_markdown(ev))
    else:
        lines.append(
            "- No evidence excerpts were extracted from the retrieved corpus. Findings are never fabricated when excerpts are unavailable."
        )

    lines += ["", "## 9. References"]
    if references:
        for ref in references:
            lines.append(f"- **[{ref['key']}]** {ref['citation']}")
            lines.append(
                f"  - Paper ID: {ref['paper_id']}; DOI: {ref['doi'] or 'not available'}; "
                f"providers: {', '.join(ref['providers']) or 'unknown'}; source: {ref['canonical_url'] or 'not available'}; "
                f"access level: {ref['analysis_level']}; evidence IDs: {', '.join(ref['evidence_ids']) or 'none'}"
            )
    else:
        lines.append("- No papers were retrieved; no references are available.")

    lines += [
        "",
        "## 10. Export",
        "- Available export formats: Markdown (this file), JSON (machine-readable analysis record) and PDF via browser print/save.",
        "- Exports contain only retrieved metadata, verbatim evidence excerpts and derived findings from this analysis; nothing is fabricated.",
        f"- {coverage.get('note', EVIDENCE_DISCLAIMER)}",
        f"- {GENERATED_NOTE}",
        f"- Retrieved corpus scope: {corpus_size} paper(s); metadata-only: {coverage.get('papers_metadata_only', 0)}; abstract-only: {coverage.get('papers_abstract_only', 0)}; full text retrieved: {coverage.get('papers_full_text_retrieved', 0)}.",
        "- Full-text retrieval was limited to legally accessible open-access sources; paywalls were not bypassed.",
        "- Metadata-only papers contribute to corpus counts but never to excerpt-based findings.",
        "- Evidence-backed research questions require validation against the cited papers and wider literature before being treated as a research gap.",
        "",
    ]
    return "\n".join(lines).strip() + "\n"
