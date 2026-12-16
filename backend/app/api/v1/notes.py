from typing import List
from fastapi import APIRouter, Depends, status
from app.core.security import AuthenticatedUser, get_current_user
from app.repositories.store import UserScopedRepository
from app.schemas.note import NoteCreate, NoteResponse, NoteUpdate

router = APIRouter(prefix="/notes", tags=["Research Notes"])
_repo = UserScopedRepository("research_notes")


@router.get("", response_model=List[NoteResponse])
async def list_notes(user: AuthenticatedUser = Depends(get_current_user)) -> List[dict]:
    return _repo.list_for_user(user.uid)


@router.post("", response_model=NoteResponse, status_code=status.HTTP_201_CREATED)
async def create_note(
    payload: NoteCreate,
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    return _repo.create_for_user(user.uid, payload.model_dump())


@router.patch("/{note_id}", response_model=NoteResponse)
async def update_note(
    note_id: str,
    payload: NoteUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    updates = payload.model_dump(exclude_unset=True)
    return _repo.update_for_user(note_id, user.uid, updates)


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_note(
    note_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> None:
    _repo.delete_for_user(note_id, user.uid)

