from fastapi import APIRouter, Depends
from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.ai import (
    AIAnalyzePaperRequest,
    AIChatRequest,
    AIComparePapersRequest,
    AILiteratureReviewRequest,
    AIResearchQuestionsRequest,
    AIResponse,
    AISummarizeRequest,
)
from app.services.ai.service import AIService

router = APIRouter(prefix="/ai", tags=["AI Research Assistant"])
_ai_service = AIService()


@router.get("/status")
async def ai_status(_: AuthenticatedUser = Depends(get_current_user)) -> dict:
    return await _ai_service.status()


@router.post("/chat", response_model=AIResponse)
async def ai_chat(
    payload: AIChatRequest,
    _: AuthenticatedUser = Depends(get_current_user),
) -> AIResponse:
    return await _ai_service.chat(payload)


@router.post("/summarize", response_model=AIResponse)
async def ai_summarize(
    payload: AISummarizeRequest,
    _: AuthenticatedUser = Depends(get_current_user),
) -> AIResponse:
    return await _ai_service.summarize(payload)


@router.post("/analyze-paper", response_model=AIResponse)
async def ai_analyze_paper(
    payload: AIAnalyzePaperRequest,
    _: AuthenticatedUser = Depends(get_current_user),
) -> AIResponse:
    return await _ai_service.analyze_paper(payload)


@router.post("/compare-papers", response_model=AIResponse)
async def ai_compare_papers(
    payload: AIComparePapersRequest,
    _: AuthenticatedUser = Depends(get_current_user),
) -> AIResponse:
    return await _ai_service.compare_papers(payload)


@router.post("/generate-research-questions", response_model=AIResponse)
async def ai_research_questions(
    payload: AIResearchQuestionsRequest,
    _: AuthenticatedUser = Depends(get_current_user),
) -> AIResponse:
    return await _ai_service.generate_research_questions(payload)


@router.post("/literature-review", response_model=AIResponse)
async def ai_literature_review(
    payload: AILiteratureReviewRequest,
    _: AuthenticatedUser = Depends(get_current_user),
) -> AIResponse:
    return await _ai_service.literature_review(payload)

