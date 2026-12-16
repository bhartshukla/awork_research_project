from typing import List
from fastapi import APIRouter, Depends, status
from app.core.security import AuthenticatedUser, get_current_user
from app.repositories.store import UserScopedRepository
from app.schemas.paper import SavedPaperCreate, SavedPaperResponse, SavedPaperUpdate

router = APIRouter(prefix="/papers", tags=["Paper Library"])
_repo = UserScopedRepository("papers")
_activity_repo = UserScopedRepository("user_activity")


@router.get("", response_model=List[SavedPaperResponse])
async def list_saved_papers(user: AuthenticatedUser = Depends(get_current_user)) -> List[dict]:
    return _repo.list_for_user(user.uid)


@router.post("", response_model=SavedPaperResponse, status_code=status.HTTP_201_CREATED)
async def save_paper(
    payload: SavedPaperCreate,
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    data = payload.model_dump(exclude={"id"})
    created = _repo.create_for_user(user.uid, data)
    _activity_repo.create_for_user(
        user.uid,
        {
            "type": "paper_saved",
            "title": f"Saved paper: {created['title'][:80]}",
            "entityId": created["id"],
        },
    )
    return created


@router.get("/{paper_id}", response_model=SavedPaperResponse)
async def get_saved_paper(
    paper_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    return _repo.get_for_user(paper_id, user.uid)


@router.patch("/{paper_id}", response_model=SavedPaperResponse)
async def update_saved_paper(
    paper_id: str,
    payload: SavedPaperUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    updates = payload.model_dump(exclude_unset=True)
    return _repo.update_for_user(paper_id, user.uid, updates)


@router.delete("/{paper_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_saved_paper(
    paper_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> None:
    _repo.delete_for_user(paper_id, user.uid)

