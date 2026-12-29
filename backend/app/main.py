from __future__ import annotations

import asyncio
import re
import time
import uuid
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, AsyncIterator, Awaitable, Callable

import httpx
from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.routes.assistant import CompatibleChatRanker, OllamaEvidenceRanker, router as assistant_router
from app.api.routes.contact import router as contact_router
from app.api.routes.datasets import router as datasets_router
from app.services.datasets import DatasetCatalog
from app.api.routes.health import router as health_router
from app.api.routes.literature import router as literature_router
from app.api.routes.open_text import router as open_text_router
from app.core.config import Settings, get_settings
from app.core.errors import AppError
from app.core.logging import get_logger
from app.core.request_limits import RequestLimits
from app.providers.registry import ProviderRegistry, build_registry
from app.schemas.literature import ErrorDetail, ErrorResponse

logger = get_logger("awork.api")

_REQUEST_ID_RE = re.compile(r"^[A-Za-z0-9._-]{1,128}$")


def _request_id_from(request: Request) -> str:
    supplied = (request.headers.get("x-request-id") or "").strip()
    if supplied and _REQUEST_ID_RE.match(supplied):
        return supplied
    return uuid.uuid4().hex


def _request_id(request: Request) -> str | None:
    return getattr(request.state, "request_id", None)


def _error_response(
    request: Request,
    *,
    status_code: int,
    code: str,
    message: str,
    details: list[dict[str, str]] | None = None,
    headers: dict[str, str] | None = None,
) -> JSONResponse:
    request_id = _request_id(request)
    payload = ErrorResponse(
        error=ErrorDetail(
            code=code,
            message=message,
            request_id=request_id,
            details=details,
        )
    ).model_dump(by_alias=True)
    response_headers = dict(headers or {})
    if request_id:
        response_headers["X-Request-ID"] = request_id
    return JSONResponse(
        status_code=status_code,
        content=payload,
        headers=response_headers,
    )


def create_app(
    settings: Settings | None = None,
    *,
    registry: ProviderRegistry | None = None,
    transport: httpx.AsyncBaseTransport | None = None,
) -> FastAPI:
    active_settings = settings or get_settings()
    docs_enabled = active_settings.docs_enabled
    active_registry = registry or build_registry(active_settings, transport=transport)

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        try:
            yield
        finally:
            await app.state.provider_registry.aclose()
            await app.state.dataset_catalog.aclose()
            await app.state.open_text_client.aclose()
            await app.state.assistant_client.aclose()

    app = FastAPI(
        title=active_settings.app_name,
        version=active_settings.version,
        description=(
            "Live literature discovery, open-access evidence and dataset retrieval. "
            "The browser stores the research session in IndexedDB."
        ),
        docs_url="/docs" if docs_enabled else None,
        redoc_url="/redoc" if docs_enabled else None,
        openapi_url="/openapi.json" if docs_enabled else None,
        lifespan=lifespan,
    )
    app.state.settings = active_settings
    app.state.provider_registry = active_registry
    app.state.dataset_catalog = DatasetCatalog(active_settings, transport)
    app.state.open_text_client = httpx.AsyncClient(
        transport=transport, timeout=active_settings.provider_timeout_seconds,
        headers={"User-Agent": active_settings.polite_user_agent},
    )
    app.state.pmc_open_text_lock = asyncio.Lock()
    app.state.pmc_next_request_at = 0.0

    app.state.assistant_client = httpx.AsyncClient(timeout=10, transport=transport, follow_redirects=False, trust_env=False)
    app.state.evidence_ranker = None
    if active_settings.assistant_url and active_settings.assistant_model:
        app.state.evidence_ranker = CompatibleChatRanker(
            app.state.assistant_client, active_settings.assistant_url, active_settings.assistant_model,
            active_settings.assistant_token,
        )
    elif active_settings.ollama_base_url:
        app.state.evidence_ranker = OllamaEvidenceRanker(
            app.state.assistant_client, active_settings.ollama_base_url, active_settings.ollama_model,
        )
    app.add_middleware(RequestLimits)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(active_settings.cors_origins),
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "X-Request-ID"],
        expose_headers=["X-Request-ID"],
    )

    @app.middleware("http")
    async def request_context(
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        request_id = _request_id_from(request)
        request.state.request_id = request_id
        started = time.perf_counter()
        try:
            response = await call_next(request)
        except Exception:
            duration_ms = round((time.perf_counter() - started) * 1000, 2)
            logger.exception(
                "request_failed",
                extra={
                    "request_id": request_id,
                    "method": request.method,
                    "path": getattr(request.scope.get("route"), "path", "unmatched"),
                    "duration_ms": duration_ms,
                },
            )
            raise
        duration_ms = round((time.perf_counter() - started) * 1000, 2)
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        if request.url.path.startswith("/api/v1/"):
            response.headers["Cache-Control"] = "no-store"
        logger.info(
            "request_completed",
            extra={
                "request_id": request_id,
                "method": request.method,
                "path": getattr(request.scope.get("route"), "path", "unmatched"),
                "status_code": response.status_code,
                "duration_ms": duration_ms,
            },
        )
        return response

    @app.exception_handler(AppError)
    async def handle_app_error(request: Request, exc: AppError) -> JSONResponse:
        return _error_response(
            request,
            status_code=exc.status_code,
            code=exc.code,
            message=exc.message,
            details=exc.details,
            headers=exc.headers,
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        details: list[dict[str, str]] = []
        for error in exc.errors()[:10]:
            location = ".".join(
                str(part) for part in error.get("loc", ()) if isinstance(part, (str, int))
            )
            details.append(
                {
                    "field": location[:120] or "request",
                    "message": str(error.get("msg", "Invalid value."))[:240],
                }
            )
        return _error_response(
            request,
            status_code=422,
            code="invalid_request",
            message="The request could not be validated. Check the submitted fields.",
            details=details,
        )

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_exception(
        request: Request, exc: StarletteHTTPException
    ) -> JSONResponse:
        status_code = exc.status_code
        if status_code == 404:
            code = "not_found"
            message = "The requested endpoint or resource does not exist."
        elif status_code == 405:
            code = "method_not_allowed"
            message = "That HTTP method is not allowed for this endpoint."
        else:
            code = f"http_{status_code}"
            message = "The request could not be completed."
        return _error_response(
            request,
            status_code=status_code,
            code=code,
            message=message,
            headers=getattr(exc, "headers", None),
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(request: Request, exc: Exception) -> JSONResponse:
        logger.exception(
            "unhandled_error",
            extra={
                "request_id": _request_id(request),
                "method": request.method,
                "path": getattr(request.scope.get("route"), "path", "unmatched"),
            },
        )
        return _error_response(
            request,
            status_code=500,
            code="internal_error",
            message=(
                "An unexpected server error occurred. No partial or fabricated "
                "data was returned."
            ),
        )

    app.include_router(health_router, prefix="/api")
    app.include_router(open_text_router, prefix="/api/v1")
    app.include_router(literature_router, prefix="/api/v1")
    app.include_router(datasets_router, prefix="/api/v1")
    app.include_router(assistant_router, prefix="/api/v1")
    app.include_router(contact_router, prefix="/api/v1")
    if active_settings.frontend_dir:
        frontend_dir = Path(active_settings.frontend_dir).resolve()
        index = frontend_dir / "index.html"
        if not index.is_file():
            raise RuntimeError("AWORK_FRONTEND_DIR must contain a built frontend index.html.")
        app.mount("/assets", StaticFiles(directory=frontend_dir / "assets"), name="assets")

        @app.get("/favicon.png", include_in_schema=False)
        @app.get("/logo.png", include_in_schema=False)
        async def brand_asset(request: Request) -> FileResponse:
            asset = frontend_dir / request.url.path.rsplit("/", 1)[-1]
            if not asset.is_file():
                raise StarletteHTTPException(status_code=404)
            return FileResponse(asset, media_type="image/png")

        @app.get("/{client_path:path}", include_in_schema=False)
        async def client_application(client_path: str, request: Request) -> FileResponse:
            reserved = client_path.split("/", 1)[0] in {"api", "assets", "docs", "redoc", "openapi.json"}
            if reserved or (client_path and "text/html" not in request.headers.get("accept", "")):
                raise StarletteHTTPException(status_code=404)
            return FileResponse(index, headers={
                "Cache-Control": "no-cache",
                "Referrer-Policy": "strict-origin-when-cross-origin",
                "Content-Security-Policy": (
                    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
                    "img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; "
                    "base-uri 'self'; frame-ancestors 'none'; form-action 'self'"
                ),
            })
    return app


app = create_app()
