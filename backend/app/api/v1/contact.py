"""Public contact endpoint backed by real persistence."""

from __future__ import annotations

import asyncio

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.core.config import Settings, get_settings
from app.core.exceptions import AppException
from app.core.logging import get_logger
from app.core.rate_limit import extract_client_ip, get_rate_limiter
from app.repositories.contact import ContactRepository
from app.schemas.contact import ContactRequest, ContactResponse

logger = get_logger(__name__)

router = APIRouter(prefix="/contact", tags=["Contact"])
_repository = ContactRepository()


def get_contact_repository() -> ContactRepository:
    return _repository


@router.post("", response_model=ContactResponse, status_code=status.HTTP_201_CREATED)
async def submit_contact_message(
    payload: ContactRequest,
    request: Request,
    settings: Settings = Depends(get_settings),
    repository: ContactRepository = Depends(get_contact_repository),
) -> ContactResponse:
    if settings.RATE_LIMIT_ENABLED:
        client = extract_client_ip(request, settings)
        try:
            allowed, retry_after = await get_rate_limiter().acheck(
                f"contact:{client}",
                limit=settings.RATE_LIMIT_CONTACT_PER_WINDOW,
                window_seconds=float(settings.RATE_LIMIT_WINDOW_SECONDS),
                max_tracked_keys=settings.RATE_LIMIT_MAX_TRACKED_CLIENTS,
            )
        except Exception:
            raise AppException(
                status.HTTP_503_SERVICE_UNAVAILABLE,
                "CONTACT_UNAVAILABLE",
                "The contact service is temporarily unavailable. Please try again shortly.",
            )
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many messages. Please wait briefly and try again.",
                headers={"Retry-After": str(retry_after)},
            )

    record_payload = {
        "name": payload.name,
        "email": payload.email,
        "subject": payload.subject,
        "message": payload.message,
        "source": "website_contact_form",
    }
    try:
        record = await asyncio.to_thread(repository.create, record_payload)
    except Exception as exc:  # noqa: BLE001 - never expose storage details
        logger.warning("Contact message persistence failed: %s", type(exc).__name__)
        raise AppException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "CONTACT_UNAVAILABLE",
            "Your message could not be submitted right now. Please try again shortly.",
        )
    return ContactResponse(id=str(record["id"]))
