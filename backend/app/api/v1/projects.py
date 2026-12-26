from typing import List
from fastapi import APIRouter, Depends, status
from app.core.security import AuthenticatedUser, get_current_user
from app.repositories.store import UserScopedRepository
from app.schemas.project import ProjectCreate, ProjectResponse, ProjectUpdate

router = APIRouter(prefix="/projects", tags=["Projects"])
_repo = UserScopedRepository("research_projects")
_activity_repo = UserScopedRepository("user_activity")


@router.get("", response_model=List[ProjectResponse])
async def list_projects(user: AuthenticatedUser = Depends(get_current_user)) -> List[dict]:
    return _repo.list_for_user(user.uid)


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
async def create_project(
    payload: ProjectCreate,
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    created = _repo.create_for_user(user.uid, payload.model_dump())
    _activity_repo.create_for_user(
        user.uid,
        {
            "type": "project_created",
            "title": f"Created project: {created['title']}",
            "entityId": created["id"],
        },
    )
    return created


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(
    project_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    return _repo.get_for_user(project_id, user.uid)


@router.patch("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: str,
    payload: ProjectUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    updates = payload.model_dump(exclude_unset=True)
    updated = _repo.update_for_user(project_id, user.uid, updates)
    if updates:
        _activity_repo.create_for_user(
            user.uid,
            {
                "type": "project_updated",
                "title": f"Updated project: {updated.get('title', '')[:80]}",
                "entityId": project_id,
            },
        )
    return updated


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> None:
    _repo.delete_for_user(project_id, user.uid)
    # Best-effort cleanup of the workspace document following its project.
    try:
        UserScopedRepository("project_workspaces").delete_for_user(project_id, user.uid)
    except Exception:
        pass

