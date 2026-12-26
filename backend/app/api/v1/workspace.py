from typing import Dict, List
from fastapi import APIRouter, Depends, status
from app.core.security import AuthenticatedUser, get_current_user
from app.repositories.store import UserScopedRepository

router = APIRouter(prefix="/workspace", tags=["Workspace Data"])

# Collections that make up a guest/user workspace in the backend store.
_WORKSPACE_COLLECTIONS = {
    "projects": UserScopedRepository("research_projects"),
    "papers": UserScopedRepository("papers"),
    "notes": UserScopedRepository("research_notes"),
    "reports": UserScopedRepository("research_reports"),
    "analyses": UserScopedRepository("paper_analyses"),
    "gap_analyses": UserScopedRepository("gap_analyses"),
    "project_workspaces": UserScopedRepository("project_workspaces"),
    "activity": UserScopedRepository("user_activity"),
}


@router.get("/export")
async def export_workspace(
    user: AuthenticatedUser = Depends(get_current_user),
) -> Dict[str, List[dict]]:
    """Return every backend-stored record owned by the authenticated identity."""
    return {
        name: repo.list_for_user(user.uid)
        for name, repo in _WORKSPACE_COLLECTIONS.items()
    }


@router.delete("/reset", status_code=status.HTTP_204_NO_CONTENT)
async def reset_workspace(
    user: AuthenticatedUser = Depends(get_current_user),
) -> None:
    """Delete every backend-stored record owned by the authenticated identity.

    Ownership is enforced by ``userId == user.uid``; other identities' records
    are never touched.
    """
    for repo in _WORKSPACE_COLLECTIONS.values():
        repo.delete_all_for_user(user.uid)
