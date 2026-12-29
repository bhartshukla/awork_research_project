from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Query, status

from app.core.security import AuthenticatedUser, get_current_user
from app.repositories.store import UserScopedRepository
from app.schemas.question_builder import (
    QuestionBuilderRequest,
    QuestionBuilderResponse,
    QuestionEvaluation,
    QuestionListResponse,
    QuestionRefinementRequest,
    QuestionRefinementResponse,
    QuestionSaveResponse,
    SavedQuestionCreate,
    SavedQuestionResponse,
    ResearchQuestion,
)
from app.services.question_builder import (
    build_questions_from_gap,
    evaluate_question,
    refine_question,
    RefineType,
)

router = APIRouter(prefix="/question-builder", tags=["Research Question Builder"])

_repo = UserScopedRepository("research_questions")


@router.post(
    "/questions",
    response_model=QuestionBuilderResponse,
    status_code=status.HTTP_201_CREATED,
)
async def build_questions(
    payload: QuestionBuilderRequest,
    user: AuthenticatedUser = Depends(get_current_user),
) -> Dict[str, Any]:
    """Generate evidence-backed research questions from a validated gap.

    Deterministic-first. Requires a valid gap_id and supporting papers/excerpts.
    """
    questions = build_questions_from_gap(
        gap_id=payload.validated_gap_id,
        gap_title=payload.gap_title,
        gap_description=payload.gap_description,
        gap_kind=payload.gap_kind,
        gap_terms=payload.gap_terms,
        supporting_papers=payload.supporting_papers,
        supporting_excerpts=payload.supporting_excerpts,
        comparisons=payload.comparisons,
        contradictions=payload.contradictions,
        max_questions=payload.max_questions,
    )
    return QuestionBuilderResponse(
        gap_id=payload.validated_gap_id,
        gap_title=payload.gap_title,
        gap_kind=payload.gap_kind,
        questions=questions,
        generated_count=len(questions),
        note=(
            "Questions are grounded only in the retrieved corpus and attached "
            "evidence; they are suggestions, not findings."
        ),
    ).model_dump()


@router.post("/evaluate", response_model=QuestionEvaluation)
async def evaluate(
    question: ResearchQuestion,
    user: AuthenticatedUser = Depends(get_current_user),
) -> Dict[str, Any]:
    """Evaluate the quality of a research question deterministically."""
    # Minimal supporting context; papers/excerpts may be empty.
    evaluation = evaluate_question(
        question=question,
        gap_title=question.gap_title,
        gap_description="",
        gap_kind="limitation",
        papers=[],
        excerpts=[],
    )
    return evaluation.model_dump()


@router.post("/refine", response_model=QuestionRefinementResponse)
async def refine(
    payload: QuestionRefinementRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    ai_available: bool = Query(default=False, description="Allow optional AI wording improvement"),
) -> Dict[str, Any]:
    """Refine a research question deterministically, with optional AI wording help."""
    response = refine_question(
        request=payload,
        papers=[],
        excerpts=[],
        ai_available=ai_available,
    )
    return response.model_dump()


@router.get("/saved", response_model=QuestionListResponse)
async def list_saved_questions(
    user: AuthenticatedUser = Depends(get_current_user),
) -> Dict[str, Any]:
    """List user-saved research questions."""
    records = _repo.list_for_user(user.uid)
    questions = [SavedQuestionResponse(**r) for r in records]
    return QuestionListResponse(questions=questions).model_dump()


@router.post(
    "/saved",
    response_model=QuestionSaveResponse,
    status_code=status.HTTP_201_CREATED,
)
async def save_question(
    payload: SavedQuestionCreate,
    user: AuthenticatedUser = Depends(get_current_user),
) -> Dict[str, Any]:
    """Save a user-created or AI-assisted research question (never overwrites)."""
    now = _utc_now()
    data = payload.model_dump()
    data.update(
        {
            "userId": user.uid,
            "saved_at": now,
            "updated_at": now,
        }
    )
    saved = _repo.create_for_user(user.uid, data)
    return QuestionSaveResponse(id=saved["id"], saved=True, message="Question saved.").model_dump()


@router.patch("/saved/{question_id}", response_model=QuestionSaveResponse)
async def update_question(
    question_id: str,
    payload: SavedQuestionCreate,
    user: AuthenticatedUser = Depends(get_current_user),
) -> Dict[str, Any]:
    """Update a saved question (never silently overwrites)."""
    data = payload.model_dump(exclude_unset=True)
    data["updated_at"] = _utc_now()
    saved = _repo.update_for_user(question_id, user.uid, data)
    return QuestionSaveResponse(id=saved["id"], saved=True, message="Question updated.").model_dump()


@router.delete("/saved/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_question(
    question_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> None:
    """Delete a saved research question."""
    _repo.delete_for_user(question_id, user.uid)


def _utc_now() -> str:
    from datetime import datetime, timezone

    return datetime.now(timezone.utc).isoformat()


__all__ = ["router"]
