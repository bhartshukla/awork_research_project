from fastapi import APIRouter, Depends
from app.core.security import AuthenticatedUser, get_current_user

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.get("/me")
async def get_me(user: AuthenticatedUser = Depends(get_current_user)) -> dict:
    return {
        "uid": user.uid,
        "email": user.email,
        "name": user.name,
        "picture": user.picture,
        "is_dev_user": user.is_dev_user,
    }

