from typing import Any, Optional
from fastapi import HTTPException, Request, status
from fastapi.responses import JSONResponse


class AppException(HTTPException):
    """Base application exception with structured error code."""

    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        details: Optional[Any] = None,
    ) -> None:
        self.code = code
        self.message = message
        self.details = details
        super().__init__(status_code=status_code, detail=message)


class UnauthorizedException(AppException):
    def __init__(self, message: str = "Authentication required") -> None:
        super().__init__(status.HTTP_401_UNAUTHORIZED, "UNAUTHORIZED", message)


class ForbiddenException(AppException):
    def __init__(self, message: str = "You do not have permission to access this resource") -> None:
        super().__init__(status.HTTP_403_FORBIDDEN, "FORBIDDEN", message)


class NotFoundException(AppException):
    def __init__(self, resource: str = "Resource") -> None:
        super().__init__(status.HTTP_404_NOT_FOUND, "NOT_FOUND", f"{resource} not found")


class BadRequestException(AppException):
    def __init__(self, message: str, details: Optional[Any] = None) -> None:
        super().__init__(status.HTTP_400_BAD_REQUEST, "BAD_REQUEST", message, details)


class ServiceUnavailableException(AppException):
    def __init__(self, service: str, message: Optional[str] = None) -> None:
        msg = message or f"{service} is currently unavailable"
        super().__init__(status.HTTP_503_SERVICE_UNAVAILABLE, "SERVICE_UNAVAILABLE", msg)


async def app_exception_handler(request: Request, exc: AppException) -> JSONResponse:
    rid = getattr(request.state, "request_id", None)
    error_payload = {
        "code": exc.code,
        "message": exc.message,
        "details": exc.details,
    }
    headers = {}
    if isinstance(rid, str) and rid:
        error_payload["request_id"] = rid
        headers["X-Request-ID"] = rid
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": error_payload},
        headers=headers or None,
    )

