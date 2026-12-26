from fastapi import APIRouter, Depends

from app.core.exceptions import NotFoundException
from app.core.security import AuthenticatedUser, get_current_user
from app.repositories.store import UserScopedRepository
from app.schemas.project_workspace import (
    ProjectWorkspaceResponse,
    ProjectWorkspaceUpdate,
)

router = APIRouter(prefix="/projects", tags=["Project Workspace"])
_projects_repo = UserScopedRepository("research_projects")
_workspace_repo = UserScopedRepository("project_workspaces")
_activity_repo = UserScopedRepository("user_activity")


def _require_project(project_id: str, user_id: str) -> dict:
    return _projects_repo.get_for_user(project_id, user_id)


@router.get("/{project_id}/workspace", response_model=ProjectWorkspaceResponse)
async def get_project_workspace(
    project_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    _require_project(project_id, user.uid)
    try:
        record = _workspace_repo.get_for_user(project_id, user.uid)
        return record
    except NotFoundException:
        return ProjectWorkspaceResponse(
            project_id=project_id,
            userId=user.uid,
        ).model_dump()


@router.put("/{project_id}/workspace", response_model=ProjectWorkspaceResponse)
async def save_project_workspace(
    project_id: str,
    payload: ProjectWorkspaceUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    project = _require_project(project_id, user.uid)
    data = payload.model_dump()
    data["project_id"] = project_id

    try:
        existing = _workspace_repo.get_for_user(project_id, user.uid)
    except NotFoundException:
        existing = None

    if existing is None:
        saved = _workspace_repo.create_for_user(
            user.uid, data, doc_id=project_id
        )
        event_title = f"Initialized workspace: {project.get('title', 'Research project')[:80]}"
    else:
        saved = _workspace_repo.update_for_user(project_id, user.uid, data)
        event_title = f"Updated workspace: {project.get('title', 'Research project')[:80]}"

    _activity_repo.create_for_user(
        user.uid,
        {
            "type": "workspace_updated",
            "title": event_title,
            "entityId": project_id,
        },
    )
    return saved
