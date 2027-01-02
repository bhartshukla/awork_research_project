from __future__ import annotations

import asyncio
import re
import xml.etree.ElementTree as ET

import httpx
from fastapi import APIRouter, Path, Request
from pydantic import Field

from app.core.errors import AppError
from app.schemas.literature import CamelModel

router = APIRouter(tags=["open text"])
_XML_SIZE_LIMIT = 2_000_000
_LICENSE = re.compile(r"https?://creativecommons\.org/(?:licenses/by/(?:2\.0|2\.5|3\.0|4\.0)|publicdomain/zero/1\.0)/?", re.I)


class OpenSection(CamelModel):
    title: str
    text: str


class OpenText(CamelModel):
    pmcid: str
    source_url: str
    license_url: str
    sections: list[OpenSection] = Field(default_factory=list)


def parse_open_text(pmcid: str, body: bytes, *, from_pmc: bool = False) -> OpenText:
    if len(body) > _XML_SIZE_LIMIT or re.search(rb"<!\s*ENTITY", body, re.I):
        raise AppError(422, "open_text_unusable", "This source could not be safely processed.")
    try:
        article = ET.fromstring(body)
    except ET.ParseError:
        raise AppError(502, "open_text_unreadable", "The archive returned unreadable article text.") from None
    if from_pmc:
        article = article.find("./{*}GetRecord/{*}record/{*}metadata/{*}article")
        if article is None:
            raise AppError(404, "open_text_not_found", "PubMed Central did not provide a reusable full-text record.")
        for element in article.iter():
            element.tag = element.tag.rsplit("}", 1)[-1]
    own_id = next((item.text for item in article.findall("./front/article-meta/article-id")
                   if item.get("pub-id-type") in ("pmc", "pmcid")), None)
    if not own_id or own_id.strip().upper().removeprefix("PMC") != pmcid.removeprefix("PMC"):
        raise AppError(422, "open_text_identity", "The linked article identity could not be verified.")

    license_url = None
    for license_element in article.findall("./front/article-meta/permissions/license"):
        license_attributes = [value for element in license_element.iter() for value in element.attrib.values()]
        for value in [*license_attributes, *license_element.itertext()]:
            if match := _LICENSE.fullmatch(value.strip().rstrip(".")):
                license_url = match.group(0).replace("http://", "https://")
                break
        if license_url:
            break
    if not license_url:
        raise AppError(422, "open_text_license", "A supported CC BY or CC0 license could not be verified for this article.")

    sections = []
    remaining = 24000
    body_section = article.find("body")
    if body_section is not None:
        def priority(section: ET.Element) -> int:
            title = " ".join(section.findtext("title", "").lower().split())
            kind = f"{section.get('sec-type', '')} {title}"
            if re.search(r"limit|future|open questions|research directions", kind):
                return 0
            if re.search(r"discuss|conclu", kind):
                return 1
            if re.search(r"method|material|results?|findings|evaluation", kind):
                return 2
            return 3

        for section in sorted(body_section.iter("sec"), key=priority):
            title_element = section.find("title")
            title = " ".join("".join(title_element.itertext()).split())[:150] if title_element is not None else "Body"
            paragraphs = [" ".join("".join(p.itertext()).split()) for p in section.findall("p")]
            text = " ".join(p for p in paragraphs if p)
            if len(text) > 4000 or len(text) > remaining:
                limit = min(4000, remaining)
                boundary = max(text.rfind(". ", 0, limit), text.rfind("? ", 0, limit), text.rfind("! ", 0, limit))
                text = text[:boundary + 1] if boundary >= 0 else ""
            if text:
                sections.append(OpenSection(title=title or "Body", text=text))
                remaining -= len(text)
            if remaining < 150 or len(sections) >= 20:
                break

    if not sections:
        raise AppError(422, "open_text_empty", "No supported article sections were available.")
    source_url = f"https://pmc.ncbi.nlm.nih.gov/articles/{pmcid}/" if from_pmc else f"https://europepmc.org/articles/{pmcid}"
    return OpenText(pmcid=pmcid, source_url=source_url,
                    license_url=license_url, sections=sections)


async def read_bounded_xml(client: httpx.AsyncClient, url: str, params: dict[str, str] | None = None) -> bytes:
    try:
        async with client.stream("GET", url, params=params) as upstream:
            if upstream.status_code == 404:
                raise AppError(404, "open_text_not_found", "The archive did not provide an open full-text record.")
            upstream.raise_for_status()
            body = bytearray()
            async for chunk in upstream.aiter_bytes(chunk_size=32768):
                if len(body) + len(chunk) > _XML_SIZE_LIMIT:
                    raise AppError(413, "open_text_too_large", "This article exceeds the full-text processing limit.")
                body.extend(chunk)
    except httpx.TimeoutException:
        raise AppError(504, "open_text_timeout", "The full-text archive did not respond in time.") from None
    except httpx.HTTPError:
        raise AppError(502, "open_text_unavailable", "The full-text archive is currently unavailable.") from None
    return bytes(body)


@router.get("/papers/open-text/{pmcid}", response_model=OpenText)
async def load_open_text(request: Request, pmcid: str = Path(pattern=r"^PMC[1-9][0-9]{0,10}$")) -> OpenText:
    state = request.app.state
    try:
        async with asyncio.timeout(5), state.pmc_open_text_lock:
            loop = asyncio.get_running_loop()
            await asyncio.sleep(max(0, state.pmc_next_request_at - loop.time()))
            state.pmc_next_request_at = loop.time() + 0.35
            body = await read_bounded_xml(state.open_text_client, "https://pmc.ncbi.nlm.nih.gov/api/oai/v1/mh/", {
                "verb": "GetRecord", "metadataPrefix": "pmc", "identifier": f"oai:pubmedcentral.nih.gov:{pmcid[3:]}",
            })
        return parse_open_text(pmcid, body, from_pmc=True)
    except AppError as error:
        if error.code in {"open_text_identity", "open_text_license", "open_text_unusable", "open_text_too_large"}:
            raise
    except TimeoutError:
        pass

    url = f"https://www.ebi.ac.uk/europepmc/webservices/rest/{pmcid}/fullTextXML"
    try:
        async with asyncio.timeout(4):
            return parse_open_text(pmcid, await read_bounded_xml(state.open_text_client, url))
    except TimeoutError:
        raise AppError(504, "open_text_timeout", "The full-text archives did not respond in time.") from None
