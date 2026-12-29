from __future__ import annotations

import asyncio
import json
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Request
from pydantic import Field, field_validator

from app.core.errors import AppError
from app.schemas.literature import CamelModel

router = APIRouter(tags=["contact"])
EMAIL = re.compile(r"[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+")


class ContactMessage(CamelModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=3, max_length=254)
    message: str = Field(min_length=10, max_length=2500)
    website: str = Field(default="", max_length=200)

    @field_validator("name", "email", "message", mode="before")
    @classmethod
    def trim(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        if not EMAIL.fullmatch(value):
            raise ValueError("Enter a valid email address.")
        return value


def store_contact(directory: Path, receipt: str, payload: ContactMessage) -> None:
    directory.mkdir(parents=True, exist_ok=True)
    document = payload.model_dump(exclude={"website"})
    document.update(receipt=receipt, received_at=datetime.now(timezone.utc).isoformat())
    pending = directory / f"{receipt}.tmp"
    target = directory / f"{receipt}.json"
    try:
        with pending.open("x", encoding="utf-8") as output:
            json.dump(document, output, ensure_ascii=False)
        pending.replace(target)
    finally:
        pending.unlink(missing_ok=True)


@router.post("/contact", status_code=201)
async def submit_contact(payload: ContactMessage, request: Request) -> dict[str, str]:
    if payload.website:
        raise AppError(422, "invalid_contact", "Please review the form and try again.")
    inbox = request.app.state.settings.contact_inbox
    if not inbox:
        raise AppError(503, "contact_unavailable", "This deployment has not configured a contact inbox.")
    receipt = uuid.uuid4().hex
    try:
        await asyncio.to_thread(store_contact, Path(inbox), receipt, payload)
    except OSError:
        raise AppError(503, "contact_unavailable", "The message could not be saved right now. Please try again.") from None
    return {"status": "received", "receipt": receipt}
