from __future__ import annotations

import html
import re
from urllib.parse import unquote

_TAG_RE = re.compile(r"<[^>]+>")
_WHITESPACE_RE = re.compile(r"\s+")
_DOI_PREFIX_RE = re.compile(r"^(?:https?://(?:dx\.)?doi\.org/|doi:\s*)", re.IGNORECASE)
_ARXIV_URL_RE = re.compile(
    r"(?:arxiv\.org/(?:abs|pdf)/|arxiv:)([a-z\-]+(?:\.[a-z\-]+)?/\d{7}|\d{4}\.\d{4,5})(?:v\d+)?",
    re.IGNORECASE,
)
_ARXIV_VERSION_RE = re.compile(r"v\d+$", re.IGNORECASE)
_ORCID_RE = re.compile(r"\d{4}-\d{4}-\d{4}-\d{3}[\dX]", re.IGNORECASE)


def clean_text(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = _WHITESPACE_RE.sub(" ", html.unescape(value)).strip()
    return cleaned or None


def strip_markup(value: str | None) -> str | None:
    if value is None:
        return None
    unescaped = html.unescape(value)
    without_tags = _TAG_RE.sub(" ", unescaped)
    return clean_text(without_tags)


def normalize_doi(value: str | None) -> str | None:
    if not value:
        return None
    cleaned = unquote(value.strip())
    cleaned = _DOI_PREFIX_RE.sub("", cleaned)
    cleaned = cleaned.strip().rstrip(".,;")
    cleaned = cleaned.rstrip("/")
    if not cleaned.lower().startswith("10.") or "/" not in cleaned:
        return None
    return cleaned.lower()


def normalize_arxiv_id(value: str | None) -> str | None:
    if not value:
        return None
    match = _ARXIV_URL_RE.search(value.strip())
    if match:
        return _ARXIV_VERSION_RE.sub("", match.group(1))
    cleaned = value.strip()
    if re.fullmatch(
        r"(?:[a-z\-]+(?:\.[a-z\-]+)?/\d{7}|\d{4}\.\d{4,5})(?:v\d+)?",
        cleaned,
        re.IGNORECASE,
    ):
        return _ARXIV_VERSION_RE.sub("", cleaned)
    return None


def normalize_orcid(value: str | None) -> str | None:
    if not value:
        return None
    match = _ORCID_RE.search(value)
    return match.group(0).upper() if match else None


def parse_year(value: object) -> int | None:
    if isinstance(value, bool) or value is None:
        return None
    if isinstance(value, int):
        return value if 1000 <= value <= 3000 else None
    match = re.search(r"(1[5-9]\d{2}|20\d{2}|2100)", str(value))
    return int(match.group(1)) if match else None


def extract_year_from_date_parts(value: object) -> int | None:
    """Read a Crossref-style date-parts value such as [[2024, 5, 1]]."""

    if not isinstance(value, list) or not value:
        return None
    first = value[0]
    if isinstance(first, list) and first:
        return parse_year(first[0])
    return parse_year(first)


def normalize_whitespace_lower(value: str) -> str:
    return _WHITESPACE_RE.sub(" ", value).strip().lower()
