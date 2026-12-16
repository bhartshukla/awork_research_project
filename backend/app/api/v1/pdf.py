from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_user
from app.repositories.store import UserScopedRepository
from app.schemas.analysis import PaperAnalysisResponse, PaperAnalysisResult
from app.services.pdf.service import PDFService

router = APIRouter(prefix="/pdf", tags=["PDF & Analysis"])
_pdf_service = PDFService()
_analysis_repo = UserScopedRepository("paper_analyses")
_activity_repo = UserScopedRepository("user_activity")


@router.post("/extract")
async def extract_pdf(
    file: UploadFile = File(...),
    _: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> dict:
    content = await file.read()
    return _pdf_service.extract_from_bytes(
        content=content,
        filename=file.filename or "document.pdf",
        max_bytes=settings.max_upload_size_bytes,
    )


@router.post("/analyze", response_model=PaperAnalysisResponse)
async def analyze_pdf_or_text(
    file: Optional[UploadFile] = File(default=None),
    title: Optional[str] = Form(default=None),
    abstract: Optional[str] = Form(default=None),
    text: Optional[str] = Form(default=None),
    paper_id: Optional[str] = Form(default=None),
    project_id: Optional[str] = Form(default=None),
    save: bool = Form(default=True),
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> dict:
    resolved_title = title or "Untitled Paper"
    resolved_text = text or ""

    if file is not None:
        content = await file.read()
        extracted = _pdf_service.extract_from_bytes(
            content=content,
            filename=file.filename or "document.pdf",
            max_bytes=settings.max_upload_size_bytes,
        )
        resolved_text = extracted["text"]
        if not title:
            resolved_title = extracted["metadata"].get("title") or (file.filename or "Untitled Paper")

    result: PaperAnalysisResult = _pdf_service.analyze_text(
        title=resolved_title,
        text=resolved_text,
        abstract=abstract,
    )
    result.paper_id = paper_id
    result.project_id = project_id

    if save:
        saved = _analysis_repo.create_for_user(user.uid, result.model_dump())
        _activity_repo.create_for_user(
            user.uid,
            {
                "type": "paper_analyzed",
                "title": f"Analyzed paper: {saved['title'][:80]}",
                "entityId": saved["id"],
            },
        )
        return saved

    return {
        **result.model_dump(),
        "id": "unsaved",
        "userId": user.uid,
        "createdAt": "",
        "updatedAt": "",
    }


@router.get("/analyses", response_model=List[PaperAnalysisResponse])
async def list_analyses(user: AuthenticatedUser = Depends(get_current_user)) -> List[dict]:
    return _analysis_repo.list_for_user(user.uid)


@router.delete("/analyses/{analysis_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_analysis(
    analysis_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> None:
    _analysis_repo.delete_for_user(analysis_id, user.uid)

