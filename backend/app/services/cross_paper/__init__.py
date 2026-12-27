from typing import Any, Dict, List


def _get(paper: Dict[str, Any], key: str) -> Any:
    val = paper.get(key)
    if val is None or val == "" or val == []:
        return "unknown"
    return val


def compare_papers(papers: List[Dict[str, Any]]) -> Dict[str, Any]:
    rows = []
    for p in papers:
        rows.append({
            "id": p.get("id") or p.get("paper_id") or "unknown",
            "title": _get(p, "title"),
            "objectives": _get(p, "objectives"),
            "research_questions": _get(p, "research_questions"),
            "methodology": _get(p, "methodology"),
            "dataset": _get(p, "dataset"),
            "context": _get(p, "context") or _get(p, "geographical_scope"),
            "findings": _get(p, "findings") or _get(p, "conclusions"),
            "limitations": _get(p, "limitations"),
            "future_directions": _get(p, "future_directions"),
            "year": _get(p, "publication_year"),
        })
    return {"papers": rows, "count": len(rows)}
