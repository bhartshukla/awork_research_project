"""Bounded open-access full-text retrieval and section extraction for Gap Explorer.

Only URLs explicitly exposed by retrieved academic metadata (or by Unpaywall when
the optional contact email is configured) are fetched. Paywalls are never
bypassed, HTML landing pages are not scraped, and downloads are size-bounded.
"""

from __future__ import annotations

import asyncio
import ipaddress
import re
import time
import xml.etree.ElementTree as ET
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlsplit, urlunsplit

import httpx

from app.core.config import get_settings
from app.integrations.academic.base import DEFAULT_USER_AGENT
from app.integrations.academic.unpaywall import UnpaywallClient
from app.schemas.paper import NormalizedPaper
from app.services.pdf.service import PDFService

MAX_FULLTEXT_CHARS = 160_000
MAX_SECTION_CHARS = 16_000


class FullTextFetchError(Exception):
    def __init__(self, message: str, *, status_code: Optional[int] = None) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class FullTextTooLarge(FullTextFetchError):
    pass


class FullTextUnsupported(FullTextFetchError):
    pass


def sanitize_url(url: Optional[str]) -> Optional[str]:
    """Return an http(s) URL without query string or fragment, for safe storage."""
    if not url or not isinstance(url, str):
        return None
    candidate = url.strip()
    try:
        parts = urlsplit(candidate)
    except ValueError:
        return None
    if parts.scheme.lower() not in {"http", "https"} or not parts.hostname:
        return None
    return urlunsplit((parts.scheme.lower(), parts.netloc, parts.path, "", ""))


def is_safe_public_url(url: Optional[str]) -> bool:
    """Allow only public http(s) URLs (no localhost/private/link-local targets)."""
    if not url or not isinstance(url, str):
        return False
    candidate = url.strip()
    try:
        parts = urlsplit(candidate)
    except ValueError:
        return False
    if parts.scheme.lower() not in {"http", "https"} or not parts.hostname:
        return False
    host = parts.hostname.strip().lower().rstrip(".")
    if not host or host == "localhost" or host.endswith(".localhost") or host.endswith(".local"):
        return False
    try:
        ip = ipaddress.ip_address(host)
        return ip.is_global
    except ValueError:
        # Hostnames must contain a dot and only safe characters.
        if "." not in host:
            return False
        return bool(re.fullmatch(r"[a-z0-9.-]+", host))
    return True


_HEADING_PATTERNS: List[Tuple[str, re.Pattern[str]]] = [
    ("references", re.compile(r"references|bibliography", re.I)),
    (
        "limitations",
        re.compile(
            r"(?:study\s+|research\s+|methodological\s+)?limitations?"
            r"(?:\s+of\s+(?:the|this)\s+(?:study|research|work|paper|approach|analysis))?"
            r"|threats?\s+to\s+validity|limitations?\s+and\s+future\s+(?:work|research|directions?)",
            re.I,
        ),
    ),
    (
        "future_scope",
        re.compile(
            r"future\s+(?:work|research|directions?|studies|scope|outlook|perspectives?|investigations?)"
            r"|further\s+(?:work|research|studies)"
            r"|conclusions?\s+and\s+future\s+(?:work|research|directions?)"
            r"|future\s+work\s+and\s+limitations?"
            r"|next\s+steps",
            re.I,
        ),
    ),
    (
        "discussion",
        re.compile(r"discussion(?:\s+and\s+(?:limitations?|future\s+work|conclusions?))?|general\s+discussion", re.I),
    ),
    (
        "conclusion",
        re.compile(r"conclusions?|concluding\s+remarks?|summary\s+and\s+conclusions?", re.I),
    ),
    ("abstract", re.compile(r"abstract|summary", re.I)),
    ("introduction", re.compile(r"introduction|background", re.I)),
    (
        "methodology",
        re.compile(
            r"methodology|methods?|materials?\s+and\s+methods|proposed\s+(?:method|approach|framework)"
            r"|experimental\s+(?:setup|section|methods?)",
            re.I,
        ),
    ),
    (
        "results",
        re.compile(r"results?(?:\s+and\s+discussion)?|experimental\s+results?|evaluation|findings", re.I),
    ),
]

_NUMBER_PREFIX = re.compile(r"^(?:\d+(?:\.\d+)*\.?|[IVXLC]+\.)\s+", re.I)


def classify_heading(raw: str) -> List[str]:
    """Return canonical section keys when ``raw`` is a recognised heading."""
    if not raw:
        return []
    text = _NUMBER_PREFIX.sub("", raw.strip())
    text = re.sub(r"\s+", " ", text).strip(" .:-\u2013\u2014")
    if not text or len(text) > 90:
        return []
    keys: List[str] = []
    for key, pattern in _HEADING_PATTERNS:
        if pattern.fullmatch(text) and key not in keys:
            keys.append(key)
    return keys


def _line_heading(line: str) -> Optional[Tuple[List[str], str]]:
    stripped = line.strip()
    if not stripped or len(stripped) > 180:
        return None
    without_number = _NUMBER_PREFIX.sub("", stripped).strip()
    if not without_number:
        return None
    # Short standalone heading line.
    if len(without_number.split()) <= 12:
        keys = classify_heading(without_number)
        if keys:
            return keys, ""
    # Inline heading such as "5. Limitations: Only English papers were included."
    match = re.match(r"^([^:.\u2013\u2014-]{2,75})[:.\u2013\u2014-]\s+(.+)$", without_number)
    if match:
        keys = classify_heading(match.group(1))
        if keys:
            return keys, match.group(2).strip()
    return None


def split_pdf_sections(text: str) -> Dict[str, str]:
    """Heuristic section split for extracted PDF text. Never infers page numbers."""
    if not text:
        return {}
    lines = text.splitlines()
    matches: List[Tuple[int, List[str], str]] = []
    for idx, line in enumerate(lines):
        detected = _line_heading(line)
        if detected:
            keys, inline = detected
            matches.append((idx, keys, inline))

    sections: Dict[str, List[str]] = {}
    for i, (line_idx, keys, inline) in enumerate(matches):
        end_idx = matches[i + 1][0] if i + 1 < len(matches) else len(lines)
        parts: List[str] = []
        if inline:
            parts.append(inline)
        parts.extend(lines[line_idx + 1 : end_idx])
        body = re.sub(r"\n{3,}", "\n\n", "\n".join(parts)).strip()
        if not body:
            continue
        for key in keys:
            sections.setdefault(key, []).append(body[:MAX_SECTION_CHARS])
    return {key: "\n\n".join(chunks).strip() for key, chunks in sections.items() if chunks}


def _local_name(tag: str) -> str:
    return tag.rsplit("}", 1)[-1].lower() if isinstance(tag, str) else ""


def _normalized_text(value: Optional[str]) -> str:
    return re.sub(r"\s+", " ", value or "").strip()


def _element_paragraphs(element: ET.Element) -> List[str]:
    paragraphs: List[str] = []
    for child in list(element):
        tag = _local_name(child.tag)
        if tag in {"p", "list-item", "disp-quote", "statement"}:
            text = _normalized_text("".join(child.itertext()))
            if text:
                paragraphs.append(text)
        elif tag in {"list", "def-list"}:
            for item in list(child):
                text = _normalized_text("".join(item.itertext()))
                if text:
                    paragraphs.append(text)
    return paragraphs


def parse_jats_xml(xml_text: str) -> Tuple[str, Dict[str, str]]:
    """Extract body text and canonical sections from a JATS/PMC XML article."""
    if not xml_text or not xml_text.strip():
        raise FullTextUnsupported("Full-text XML was empty.")
    try:
        root = ET.fromstring(xml_text.lstrip("\ufeff").strip())
    except ET.ParseError as exc:
        raise FullTextUnsupported("Full-text XML could not be parsed.") from exc

    sections: Dict[str, List[str]] = {}
    all_parts: List[str] = []

    for elem in root.iter():
        if _local_name(elem.tag) != "abstract":
            continue
        paragraph_texts = _element_paragraphs(elem)
        if not paragraph_texts:
            text = _normalized_text("".join(elem.itertext()))
            if text:
                paragraph_texts = [text]
        if paragraph_texts:
            sections.setdefault("abstract", []).extend(paragraph_texts)
            all_parts.extend(paragraph_texts)

    def walk(element: ET.Element) -> None:
        for child in list(element):
            tag = _local_name(child.tag)
            if tag == "sec":
                title = ""
                for sub in list(child):
                    if _local_name(sub.tag) == "title":
                        title = _normalized_text("".join(sub.itertext()))
                        break
                paragraphs = _element_paragraphs(child)
                if title:
                    keys = classify_heading(title)
                    if keys and paragraphs:
                        body = "\n".join(paragraphs)
                        for key in keys:
                            sections.setdefault(key, []).append(body[:MAX_SECTION_CHARS])
                if paragraphs:
                    all_parts.extend(paragraphs)
                walk(child)
            elif tag in {"body", "back", "article"}:
                walk(child)

    body = None
    for elem in root.iter():
        if _local_name(elem.tag) == "body":
            body = elem
            break
    if body is not None:
        walk(body)

    joined_sections = {
        key: "\n\n".join(chunks).strip()
        for key, chunks in sections.items()
        if chunks
    }
    full_text = "\n\n".join(all_parts).strip()
    if not full_text:
        fallback = _normalized_text("".join(root.itertext()))
        if fallback:
            full_text = fallback
    if not full_text:
        raise FullTextUnsupported("No extractable body text was found in the XML full text.")
    return full_text[:MAX_FULLTEXT_CHARS], joined_sections


class FullTextService:
    """Concurrent, bounded, cached retrieval of legal open-access full text."""

    def __init__(
        self,
        *,
        unpaywall: Optional[UnpaywallClient] = None,
        max_bytes: Optional[int] = None,
        timeout: Optional[float] = None,
        max_concurrent: Optional[int] = None,
        cache_ttl: Optional[float] = None,
    ) -> None:
        settings = get_settings()
        self.unpaywall = unpaywall or UnpaywallClient()
        self.max_bytes = int(max_bytes or settings.max_upload_size_bytes)
        self.timeout = float(timeout or settings.FULLTEXT_TIMEOUT_SECONDS)
        self.max_concurrent = max(1, int(max_concurrent or settings.FULLTEXT_MAX_CONCURRENT_DOWNLOADS))
        self.cache_ttl = float(cache_ttl or settings.PROVIDER_CACHE_TTL_SECONDS)
        self._semaphore = asyncio.Semaphore(self.max_concurrent)
        self._cache: Dict[str, Tuple[float, Dict[str, Any]]] = {}
        self._pdf_service = PDFService()

    def clear_cache(self) -> None:
        self._cache.clear()
        clear = getattr(self.unpaywall, "clear_cache", None)
        if callable(clear):
            clear()

    def get_unpaywall_status(self) -> Optional[Dict[str, Any]]:
        status = getattr(self.unpaywall, "status", None)
        return status() if callable(status) else None

    @staticmethod
    def _candidate_kind(url: str) -> Optional[str]:
        lowered = url.lower()
        if "fulltextxml" in lowered or lowered.split("?", 1)[0].endswith(".xml"):
            return "xml"
        if lowered.split("?", 1)[0].endswith(".pdf") or "pdf" in lowered or "download" in lowered:
            return "pdf"
        # Unknown direct links may still be PDFs (e.g. repository download URLs).
        return "pdf"

    def _candidates(self, paper: NormalizedPaper) -> List[Tuple[str, str]]:
        urls: List[str] = []
        for raw in list(paper.full_text_urls or []) + [paper.pdf_url]:
            if not isinstance(raw, str) or not raw.strip():
                continue
            url = raw.strip()
            if url not in urls:
                urls.append(url)
        candidates: List[Tuple[str, str]] = []
        for url in urls:
            if not is_safe_public_url(url):
                continue
            kind = self._candidate_kind(url)
            if kind:
                candidates.append((url, kind))
        return candidates

    def _cache_key(self, url: str, kind: str) -> str:
        return f"{kind}|{url}"

    def _read_cache(self, key: str) -> Optional[Dict[str, Any]]:
        entry = self._cache.get(key)
        if not entry:
            return None
        if time.monotonic() - entry[0] > self.cache_ttl:
            self._cache.pop(key, None)
            return None
        return entry[1]

    def _write_cache(self, key: str, value: Dict[str, Any]) -> None:
        if len(self._cache) > 128:
            oldest = min(self._cache.items(), key=lambda item: item[1][0])[0]
            self._cache.pop(oldest, None)
        self._cache[key] = (time.monotonic(), value)

    async def _fetch_bytes(self, url: str) -> bytes:
        headers = {"User-Agent": DEFAULT_USER_AGENT, "Accept": "application/pdf, application/xml, text/xml;q=0.9, */*;q=0.1"}
        try:
            async with httpx.AsyncClient(
                timeout=self.timeout, follow_redirects=True, headers=headers
            ) as client:
                async with client.stream("GET", url) as response:
                    status_code = response.status_code
                    if status_code == 429:
                        raise FullTextFetchError(
                            "Full-text host rate limited the download (HTTP 429).",
                            status_code=429,
                        )
                    if status_code in (401, 403):
                        raise FullTextFetchError(
                            f"Full-text host denied access (HTTP {status_code}); paywalls are not bypassed.",
                            status_code=status_code,
                        )
                    if status_code == 404:
                        raise FullTextFetchError(
                            "Full text was not found at the exposed URL (HTTP 404).",
                            status_code=404,
                        )
                    if status_code >= 400:
                        raise FullTextFetchError(
                            f"Full-text host returned HTTP {status_code}.",
                            status_code=status_code,
                        )
                    declared = response.headers.get("content-length")
                    if declared and declared.isdigit() and int(declared) > self.max_bytes:
                        raise FullTextTooLarge("Full-text download exceeds the configured size limit.")
                    chunks: List[bytes] = []
                    total = 0
                    async for chunk in response.aiter_bytes():
                        total += len(chunk)
                        if total > self.max_bytes:
                            raise FullTextTooLarge("Full-text download exceeds the configured size limit.")
                        chunks.append(chunk)
                    return b"".join(chunks)
        except FullTextFetchError:
            raise
        except httpx.TimeoutException as exc:
            raise FullTextFetchError("Full-text request timed out.") from exc
        except httpx.RequestError as exc:
            raise FullTextFetchError("Full-text host could not be reached.") from exc

    def _parse_download(self, content: bytes, kind: str) -> Dict[str, Any]:
        if not content:
            raise FullTextUnsupported("Full-text download was empty.")
        stripped = content.lstrip()
        if stripped.startswith(b"%PDF"):
            extracted = self._pdf_service.extract_from_bytes(
                content, "fulltext.pdf", self.max_bytes
            )
            text = (extracted.get("text") or "").strip()
            if not text:
                raise FullTextUnsupported("No extractable text was found in the PDF.")
            sections = split_pdf_sections(text)
            return {
                "format": "pdf",
                "text": text[:MAX_FULLTEXT_CHARS],
                "sections": sections,
                "pages": list(extracted.get("pages") or []),
            }
        looks_xml = stripped.startswith(b"<?xml") or b"<article" in stripped[:4000] or kind == "xml"
        if looks_xml and not stripped[:500].lower().startswith(b"<!doctype html"):
            try:
                text = content.decode("utf-8", errors="replace")
            except Exception as exc:  # pragma: no cover - decode with replace rarely fails
                raise FullTextUnsupported("Full-text XML could not be decoded.") from exc
            full_text, sections = parse_jats_xml(text)
            return {
                "format": "jats_xml",
                "text": full_text,
                "sections": sections,
                "pages": [],
            }
        if stripped[:500].lower().startswith(b"<!doctype html") or stripped[:200].lower().startswith(b"<html"):
            raise FullTextUnsupported(
                "Exposed URL returned an HTML landing page; landing pages are not scraped."
            )
        raise FullTextUnsupported(
            "Exposed URL did not return an extractable PDF or JATS XML document."
        )

    async def _try_candidate(self, url: str, kind: str) -> Dict[str, Any]:
        cache_key = self._cache_key(url, kind)
        cached = self._read_cache(cache_key)
        if cached is not None:
            result = dict(cached)
            result["cached"] = True
            return result
        try:
            async with self._semaphore:
                content = await self._fetch_bytes(url)
            parsed = self._parse_download(content, kind)
            result = {
                "status": "retrieved",
                "format": parsed["format"],
                "text": parsed["text"],
                "sections": parsed["sections"],
                "pages": list(parsed.get("pages") or []),
                "chars": len(parsed["text"]),
                "source_url": sanitize_url(url),
                "error": None,
            }
            self._write_cache(cache_key, result)
            return result
        except FullTextTooLarge as exc:
            return self._failure("too_large", exc.message)
        except FullTextUnsupported as exc:
            return self._failure("unsupported_type", exc.message)
        except FullTextFetchError as exc:
            return self._failure("failed", exc.message)
        except Exception as exc:  # PDF parsing or unexpected failures
            if type(exc).__name__ in {"BadRequestException", "AppException"}:
                message = getattr(exc, "message", "Full text could not be parsed.")
            else:
                message = "Full text could not be extracted from the downloaded document."
            return self._failure("unsupported_type", message)

    @staticmethod
    def _failure(status: str, message: str) -> Dict[str, Any]:
        return {
            "status": status,
            "format": None,
            "text": "",
            "sections": {},
            "pages": [],
            "chars": 0,
            "source_url": None,
            "error": message,
        }

    async def retrieve(
        self, paper: NormalizedPaper, *, include_full_text: bool = True
    ) -> Dict[str, Any]:
        if not include_full_text:
            return self._failure("not_attempted", "Full-text retrieval was not requested.")
        candidates = self._candidates(paper)
        last_result: Optional[Dict[str, Any]] = None
        tried_urls: set = set()

        for url, kind in candidates:
            tried_urls.add(url)
            result = await self._try_candidate(url, kind)
            if result["status"] == "retrieved":
                return result
            last_result = result

        # Optionally ask Unpaywall for every open-access location reported for
        # DOIs that did not expose a usable full-text URL.
        if paper.doi and getattr(self.unpaywall, "configured", False):
            try:
                location = await self.unpaywall.lookup_oa_location(paper.doi)
            except Exception:
                location = None
            pdf_urls: List[str] = []
            if isinstance(location, dict):
                raw_urls = list(location.get("pdf_urls") or [])
                if location.get("pdf_url"):
                    raw_urls.insert(0, location.get("pdf_url"))
                for raw_url in raw_urls:
                    if (
                        isinstance(raw_url, str)
                        and raw_url
                        and raw_url not in pdf_urls
                        and raw_url not in tried_urls
                        and is_safe_public_url(raw_url)
                    ):
                        pdf_urls.append(raw_url)
            for pdf_url in pdf_urls:
                tried_urls.add(pdf_url)
                result = await self._try_candidate(pdf_url, "pdf")
                if result["status"] == "retrieved":
                    return result
                last_result = result

        if last_result is not None:
            return last_result
        return self._failure(
            "not_available",
            "No accessible open-access full-text URL was exposed by the retrieved metadata.",
        )
