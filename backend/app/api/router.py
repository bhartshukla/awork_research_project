from fastapi import APIRouter
from app.api.v1 import (
    activity,
    ai,
    auth,
    citations,
    contact,
    evidence,
    gap_explorer,
    health,
    methodology,
    notes,
    papers,
    pdf,
    projects,
    project_workspace,
    public_research,
    question_builder,
    reports,
    research,
    workspace,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(public_research.router)
api_router.include_router(contact.router)
api_router.include_router(auth.router)
api_router.include_router(projects.router)
api_router.include_router(project_workspace.router)
api_router.include_router(question_builder.router)
api_router.include_router(research.router)
api_router.include_router(papers.router)
api_router.include_router(pdf.router)
api_router.include_router(ai.router)
api_router.include_router(notes.router)
api_router.include_router(reports.router)
api_router.include_router(citations.router)
api_router.include_router(activity.router)
api_router.include_router(evidence.router)
api_router.include_router(gap_explorer.router)
api_router.include_router(methodology.router)
api_router.include_router(workspace.router)

