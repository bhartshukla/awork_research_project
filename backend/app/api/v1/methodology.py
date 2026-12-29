from typing import Any, Dict, List

from fastapi import APIRouter, Depends, status

from app.core.security import AuthenticatedUser, get_current_user
from app.repositories.store import UserScopedRepository
from app.schemas.methodology import (
    MethodologyRequest,
    MethodologyResponse,
    MethodologySaveResponse,
    SampleSizeRequest,
    SampleSizeResponse,
)
from app.services.methodology.service import get_engine

router = APIRouter(prefix="/methodology", tags=["Research Methodology Assistant"])

_repo = UserScopedRepository("study_protocols")
_engine = get_engine()


@router.post(
    "/recommend",
    response_model=MethodologyResponse,
    status_code=status.HTTP_201_CREATED,
)
async def recommend(
    payload: MethodologyRequest,
    user: AuthenticatedUser = Depends(get_current_user),
) -> Dict[str, Any]:
    """Generate deterministic methodology, study design, sampling, data collection,
    analysis, ethics and protocol recommendations for a research question."""
    response = _engine.build(
        question_id=payload.question_id,
        question_text=payload.question_text,
        gap_id=payload.gap_id,
        gap_title=payload.gap_title,
        gap_kind=payload.gap_kind,
        gap_terms=payload.gap_terms,
        domain=payload.domain,
        population=payload.population,
        variables=payload.variables,
        paper_ids=payload.paper_ids,
        evidence_excerpts=payload.evidence_excerpts,
        researcher_constraints=payload.researcher_constraints,
    )
    return response.model_dump()


@router.post("/sample-size", response_model=SampleSizeResponse)
async def sample_size(
    payload: SampleSizeRequest,
    user: AuthenticatedUser = Depends(get_current_user),
) -> Dict[str, Any]:
    """Compute a sample-size estimate with transparent assumptions."""
    response = _engine.compute_sample_size(payload)
    return response.model_dump()


@router.get("/protocols")
async def list_protocols(
    user: AuthenticatedUser = Depends(get_current_user),
) -> List[Dict[str, Any]]:
    return _repo.list_for_user(user.uid)


@router.post("/protocols", status_code=status.HTTP_201_CREATED)
async def save_protocol(
    payload: Dict[str, Any],
    user: AuthenticatedUser = Depends(get_current_user),
) -> Dict[str, Any]:
    now = _now()
    data = dict(payload)
    data.update({"userId": user.uid, "saved_at": now, "updated_at": now})
    saved = _repo.create_for_user(user.uid, data)
    return {"id": saved["id"], "saved": True, "message": "Protocol saved."}


@router.patch("/protocols/{protocol_id}")
async def update_protocol(
    protocol_id: str,
    payload: Dict[str, Any],
    user: AuthenticatedUser = Depends(get_current_user),
) -> Dict[str, Any]:
    data = dict(payload)
    data["updated_at"] = _now()
    saved = _repo.update_for_user(protocol_id, user.uid, data)
    return {"id": saved["id"], "saved": True, "message": "Protocol updated."}


@router.delete("/protocols/{protocol_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_protocol(
    protocol_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> None:
    _repo.delete_for_user(protocol_id, user.uid)


def _now() -> str:
    from datetime import datetime, timezone

    return datetime.now(timezone.utc).isoformat()


__all__ = ["router"]
