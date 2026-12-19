from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Query, status

from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.gap_explorer import (
    CreateReportRequest,
    CreateReportResponse,
    GapAnalysisRequest,
    GapAnalysisResponse,
    GapAnalysisStatusResponse,
    GapAnalysisSummary,
    SaveFindingsRequest,
    SaveFindingsResponse,
    SupportingEvidenceResponse,
)
from app.services.gap_explorer.service import GapExplorerService

router = APIRouter(prefix="/gap-explorer", tags=["Research Gap Explorer"])
_service = GapExplorerService()


def get_gap_service() -> GapExplorerService:
    """Dependency provider so tests can inject controlled retrieval/AI doubles."""
    return _service


@router.get("/providers/health")
async def provider_health(
    probe: bool = Query(default=False, description="Send a lightweight live request to each provider"),
    _: AuthenticatedUser = Depends(get_current_user),
    service: GapExplorerService = Depends(get_gap_service),
) -> Dict[str, Any]:
    return await service.provider_health(probe=probe)


@router.post(
    "/analyses",
    response_model=GapAnalysisResponse,
    status_code=status.HTTP_201_CREATED,
)
async def start_analysis(
    payload: GapAnalysisRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    service: GapExplorerService = Depends(get_gap_service),
) -> Dict[str, Any]:
    return await service.start_analysis(user.uid, payload)


@router.get("/analyses", response_model=List[GapAnalysisSummary])
async def list_analyses(
    user: AuthenticatedUser = Depends(get_current_user),
    service: GapExplorerService = Depends(get_gap_service),
) -> List[Dict[str, Any]]:
    return service.list_analyses(user.uid)


@router.get("/analyses/{analysis_id}", response_model=GapAnalysisResponse)
async def get_analysis(
    analysis_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    service: GapExplorerService = Depends(get_gap_service),
) -> Dict[str, Any]:
    return service.get_analysis(user.uid, analysis_id)


@router.get("/analyses/{analysis_id}/status", response_model=GapAnalysisStatusResponse)
async def get_analysis_status(
    analysis_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    service: GapExplorerService = Depends(get_gap_service),
) -> Dict[str, Any]:
    return service.get_status(user.uid, analysis_id)


@router.get("/analyses/{analysis_id}/evidence", response_model=SupportingEvidenceResponse)
async def get_supporting_evidence(
    analysis_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    service: GapExplorerService = Depends(get_gap_service),
) -> Dict[str, Any]:
    return service.get_supporting_evidence(user.uid, analysis_id)


@router.post("/analyses/{analysis_id}/refresh", response_model=GapAnalysisResponse)
async def refresh_analysis(
    analysis_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    service: GapExplorerService = Depends(get_gap_service),
) -> Dict[str, Any]:
    return await service.refresh_analysis(user.uid, analysis_id)


@router.post(
    "/analyses/{analysis_id}/save-notes",
    response_model=SaveFindingsResponse,
    status_code=status.HTTP_201_CREATED,
)
async def save_findings_to_notes(
    analysis_id: str,
    payload: Optional[SaveFindingsRequest] = None,
    user: AuthenticatedUser = Depends(get_current_user),
    service: GapExplorerService = Depends(get_gap_service),
) -> Dict[str, Any]:
    return await service.save_findings_to_notes(
        user.uid, analysis_id, payload or SaveFindingsRequest()
    )


@router.post(
    "/analyses/{analysis_id}/create-report",
    response_model=CreateReportResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_report_from_findings(
    analysis_id: str,
    payload: Optional[CreateReportRequest] = None,
    user: AuthenticatedUser = Depends(get_current_user),
    service: GapExplorerService = Depends(get_gap_service),
) -> Dict[str, Any]:
    return await service.create_report_from_findings(
        user.uid, analysis_id, payload or CreateReportRequest()
    )
