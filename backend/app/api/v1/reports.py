from typing import List
from fastapi import APIRouter, Depends, status
from app.core.security import AuthenticatedUser, get_current_user
from app.repositories.store import UserScopedRepository
from app.schemas.citation import CitationInput, CitationStyle
from app.schemas.report import (
    ReportCreate,
    ReportDraftRequest,
    ReportResponse,
    ReportSection,
    ReportUpdate,
)
from app.services.citations.service import CitationService

router = APIRouter(prefix="/reports", tags=["Research Reports"])
_repo = UserScopedRepository("research_reports")
_project_repo = UserScopedRepository("research_projects")
_paper_repo = UserScopedRepository("papers")
_citation_service = CitationService()

SECTION_TITLES = {
    "abstract": "Abstract",
    "introduction": "Introduction",
    "background": "Background",
    "literature_review": "Literature Review",
    "research_problem": "Research Problem",
    "research_objectives": "Research Objectives",
    "methodology": "Methodology",
    "findings": "Findings",
    "discussion": "Discussion",
    "limitations": "Limitations",
    "future_scope": "Future Scope",
    "conclusion": "Conclusion",
}


@router.get("", response_model=List[ReportResponse])
async def list_reports(user: AuthenticatedUser = Depends(get_current_user)) -> List[dict]:
    return _repo.list_for_user(user.uid)


@router.post("", response_model=ReportResponse, status_code=status.HTTP_201_CREATED)
async def create_report(
    payload: ReportCreate,
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    return _repo.create_for_user(user.uid, payload.model_dump())


@router.post("/draft")
async def generate_report_draft(
    payload: ReportDraftRequest,
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    project = None
    if payload.project_id:
        project = _project_repo.get_for_user(payload.project_id, user.uid)

    all_papers = _paper_repo.list_for_user(user.uid)
    selected_papers = [p for p in all_papers if p["id"] in set(payload.paper_ids)]

    references: List[str] = []
    for p in selected_papers:
        cit = _citation_service.generate(
            CitationInput(
                title=p.get("title"),
                authors=p.get("authors") or [],
                publication_year=p.get("publication_year"),
                journal=p.get("journal"),
                doi=p.get("doi"),
                url=p.get("url"),
            ),
            [CitationStyle.APA7],
        )
        if cit.citations:
            references.append(cit.citations[0].formatted)

    sections: List[ReportSection] = []
    for key in payload.selected_sections:
        title = SECTION_TITLES.get(key, key.replace("_", " ").title())
        content = ""
        if key == "research_objectives" and project and project.get("objectives"):
            content = "\n".join(f"- {obj}" for obj in project["objectives"])
        elif key == "literature_review" and selected_papers:
            lines = []
            for p in selected_papers:
                yr = p.get("publication_year") or "n.d."
                abs_text = p.get("abstract") or "Abstract not available."
                lines.append(f"### {p.get('title')} ({yr})\n{abs_text[:400]}")
            content = "\n\n".join(lines)
        elif key == "introduction" and project:
            content = project.get("description") or ""
        else:
            content = f"[Draft section for {title}. Add verified evidence from your saved papers and notes.]"

        sections.append(
            ReportSection(
                key=key,
                title=title,
                content=content,
                is_ai_draft=False,
            )
        )

    return {
        "title": payload.title,
        "project_id": payload.project_id,
        "paper_ids": payload.paper_ids,
        "selected_sections": payload.selected_sections,
        "sections": [s.model_dump() for s in sections],
        "references": references,
    }


@router.get("/{report_id}", response_model=ReportResponse)
async def get_report(
    report_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    return _repo.get_for_user(report_id, user.uid)


@router.patch("/{report_id}", response_model=ReportResponse)
async def update_report(
    report_id: str,
    payload: ReportUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    updates = payload.model_dump(exclude_unset=True)
    return _repo.update_for_user(report_id, user.uid, updates)


@router.delete("/{report_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_report(
    report_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> None:
    _repo.delete_for_user(report_id, user.uid)

