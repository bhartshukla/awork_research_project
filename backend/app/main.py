from contextlib import asynccontextmanager
import re
from typing import Any
import uuid

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.router import api_router
from app.api.v1.public_research import configure_public_state, shutdown_public_state
from app.core.config import get_settings
from app.core.exceptions import AppException, app_exception_handler
from app.core.logging import get_logger, setup_logging
from app.services.public_research.jobs import get_job_store

settings = get_settings()
setup_logging(debug=settings.DEBUG)
logger = get_logger(__name__)

REQUEST_ID_RE = re.compile(r"^[A-Za-z0-9._-]{8,64}$")
PUBLIC_PREFIX = f"{settings.API_V1_PREFIX}/research-intelligence"


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Configure shared state and release resources gracefully on shutdown."""
    configure_public_state(settings)
    try:
        await get_job_store().initialize()
    except Exception:
        # Readiness (/health/ready) reports degraded shared state without
        # exposing configuration details; startup continues for legacy routes.
        pass
    try:
        yield
    finally:
        await shutdown_public_state()


class PublicBodySizeLimitMiddleware:
    """Reject oversized public-API request bodies with a safe 413 response."""

    def __init__(self, app: Any, *, prefix: str, max_bytes: int) -> None:
        self.app = app
        self.prefix = prefix
        self.max_bytes = max(1024, int(max_bytes))

    async def __call__(self, scope: dict, receive: Any, send: Any) -> None:
        if scope.get("type") != "http" or not str(scope.get("path", "")).startswith(self.prefix):
            await self.app(scope, receive, send)
            return
        headers = {
            key.decode("latin-1").lower(): value.decode("latin-1")
            for key, value in scope.get("headers", [])
        }
        content_length = headers.get("content-length")
        if content_length:
            try:
                if int(content_length) > self.max_bytes:
                    await self._send_too_large(scope, send)
                    return
            except ValueError:
                await self._send_too_large(scope, send)
                return

        received = 0
        too_large = False

        async def limited_receive() -> dict:
            nonlocal received, too_large
            message = await receive()
            if message.get("type") == "http.request":
                body = message.get("body", b"") or b""
                received += len(body)
                if received > self.max_bytes:
                    too_large = True
                    raise _BodyTooLarge()
            return message

        try:
            await self.app(scope, limited_receive, send)
        except _BodyTooLarge:
            if not too_large:
                raise
            await self._send_too_large(scope, send)

    async def _send_too_large(self, scope: dict, send: Any) -> None:
        request_id = _request_id_from_scope(scope)
        payload = (
            b'{"detail":"Request body is too large.","code":"PAYLOAD_TOO_LARGE",'
            b'"request_id":"' + request_id.encode("ascii", "ignore") + b'"}'
        )
        await send(
            {
                "type": "http.response.start",
                "status": 413,
                "headers": [
                    (b"content-type", b"application/json"),
                    (b"content-length", str(len(payload)).encode()),
                    (b"x-request-id", request_id.encode("ascii", "ignore")),
                    (b"x-content-type-options", b"nosniff"),
                ],
            }
        )
        await send({"type": "http.response.body", "body": payload})


class _BodyTooLarge(Exception):
    pass


def _request_id_from_scope(scope: dict) -> str:
    state = scope.get("state")
    if isinstance(state, dict):
        rid = state.get("request_id")
        if isinstance(rid, str) and rid:
            return rid
    return uuid.uuid4().hex


def _resolve_request_id(request: Request) -> str:
    supplied = (request.headers.get("x-request-id") or "").strip()
    if REQUEST_ID_RE.match(supplied):
        return supplied
    return uuid.uuid4().hex


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs" if not settings.is_production else None,
    redoc_url="/redoc" if not settings.is_production else None,
)

app.add_middleware(
    PublicBodySizeLimitMiddleware,
    prefix=PUBLIC_PREFIX,
    max_bytes=settings.PUBLIC_RESEARCH_MAX_REQUEST_BYTES,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Research-Session", "X-Request-ID"],
    expose_headers=["X-Request-ID", "Retry-After"],
)


@app.middleware("http")
async def request_context_and_security_headers(request: Request, call_next: Any):
    request_id = _resolve_request_id(request)
    request.state.request_id = request_id
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault(
        "Permissions-Policy", "camera=(), microphone=(), geolocation=()"
    )
    response.headers.setdefault("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
    if request.url.path.startswith(PUBLIC_PREFIX):
        response.headers.setdefault("Cache-Control", "no-store")
    if settings.is_production:
        response.headers.setdefault(
            "Strict-Transport-Security", "max-age=31536000; includeSubDomains"
        )
    return response


def _request_id(request: Request) -> str:
    rid = getattr(request.state, "request_id", None)
    return str(rid) if isinstance(rid, str) and rid else uuid.uuid4().hex


async def http_exception_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    rid = _request_id(request)
    headers = dict(exc.headers or {})
    headers.setdefault("X-Request-ID", rid)
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail, "request_id": rid},
        headers=headers,
    )


async def structured_app_exception_handler(request: Request, exc: AppException) -> JSONResponse:
    return await app_exception_handler(request, exc)


app.add_exception_handler(AppException, structured_app_exception_handler)
app.add_exception_handler(StarletteHTTPException, http_exception_handler)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Never leak stack traces or internal service details to clients."""
    rid = _request_id(request)
    logger.error("Unhandled server error [%s]: %s", rid, type(exc).__name__)
    return JSONResponse(
        status_code=500,
        content={
            "error": {
                "code": "INTERNAL_ERROR",
                "message": "An unexpected error occurred. Please try again.",
                "details": None,
                "request_id": rid,
            }
        },
        headers={"X-Request-ID": rid},
    )


app.include_router(api_router, prefix=settings.API_V1_PREFIX)
