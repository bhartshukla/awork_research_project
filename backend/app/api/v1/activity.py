from typing import List
from fastapi import APIRouter, Depends
from app.core.security import AuthenticatedUser, get_current_user
from app.repositories.store import UserScopedRepository

router = APIRouter(prefix="/activity", tags=["Activity"])
_repo = UserScopedRepository("user_activity")


@router.get("")
async def list_activity(user: AuthenticatedUser = Depends(get_current_user)) -> List[dict]:
    return _repo.list_for_user(user.uid)[:20]

