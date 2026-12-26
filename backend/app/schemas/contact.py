"""Schemas for the public contact form."""

from __future__ import annotations

import re
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

_EMAIL_RE = re.compile(
    r"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?"
    r"(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$"
)


class ContactRequest(BaseModel):
    """Validated contact message. Unknown fields are rejected."""

    model_config = ConfigDict(extra="forbid")

    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=254)
    subject: str = Field(..., min_length=3, max_length=160)
    message: str = Field(..., min_length=10, max_length=4000)

    @field_validator("name", "subject")
    @classmethod
    def _single_line(cls, value: str) -> str:
        cleaned = " ".join((value or "").replace("\r", " ").replace("\n", " ").split())
        if len(cleaned) < 2:
            raise ValueError("This field must contain at least 2 characters")
        return cleaned

    @field_validator("email")
    @classmethod
    def _validate_email(cls, value: str) -> str:
        cleaned = (value or "").strip().lower()
        if ".." in cleaned or not _EMAIL_RE.match(cleaned):
            raise ValueError("Enter a valid email address")
        return cleaned

    @field_validator("message")
    @classmethod
    def _clean_message(cls, value: str) -> str:
        cleaned = (value or "").replace("\r\n", "\n").strip()
        if len(cleaned) < 10:
            raise ValueError("Message must contain at least 10 characters")
        return cleaned


class ContactResponse(BaseModel):
    id: str
    status: str = "received"
    message: str = "Your message has been received."


class ContactErrorResponse(BaseModel):
    code: str
    message: str
    request_id: Optional[str] = None
