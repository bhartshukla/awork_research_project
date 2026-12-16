from typing import List
from app.integrations.academic.crossref import CrossrefProvider
from app.schemas.citation import (
    CitationEntry,
    CitationInput,
    CitationResponse,
    CitationStyle,
)
from app.schemas.paper import NormalizedPaper


def _format_author_apa(name: str) -> str:
    parts = name.strip().split()
    if len(parts) <= 1:
        return name.strip()
    last = parts[-1]
    initials = " ".join(f"{p[0].upper()}." for p in parts[:-1] if p)
    return f"{last}, {initials}".strip()


def _format_author_mla(name: str, first_author: bool) -> str:
    parts = name.strip().split()
    if len(parts) <= 1 or not first_author:
        return name.strip()
    last = parts[-1]
    rest = " ".join(parts[:-1])
    return f"{last}, {rest}"


def _format_author_ieee(name: str) -> str:
    parts = name.strip().split()
    if len(parts) <= 1:
        return name.strip()
    last = parts[-1]
    initials = " ".join(f"{p[0].upper()}." for p in parts[:-1] if p)
    return f"{initials} {last}".strip()


class CitationService:
    """Academic citation formatter supporting APA 7, MLA 9, IEEE, and Chicago."""

    def __init__(self) -> None:
        self.crossref = CrossrefProvider()

    def _missing_fields(self, p: CitationInput) -> List[str]:
        missing: List[str] = []
        if not p.authors:
            missing.append("authors")
        if not p.title:
            missing.append("title")
        if not p.publication_year:
            missing.append("publication_year")
        if not p.journal:
            missing.append("journal")
        if not p.doi and not p.url:
            missing.append("doi_or_url")
        return missing

    def _format_apa7(self, p: CitationInput) -> str:
        if p.authors:
            formatted = [_format_author_apa(a) for a in p.authors[:20]]
            if len(formatted) == 1:
                authors_str = formatted[0]
            elif len(formatted) == 2:
                authors_str = f"{formatted[0]}, & {formatted[1]}"
            else:
                authors_str = ", ".join(formatted[:-1]) + f", & {formatted[-1]}"
        else:
            authors_str = "[Author(s) unavailable]"

        year_str = f"({p.publication_year})" if p.publication_year else "(n.d.)"
        title_str = p.title or "[Title unavailable]"
        journal_str = f" *{p.journal}*." if p.journal else ""
        loc_str = f" https://doi.org/{p.doi}" if p.doi else (f" {p.url}" if p.url else "")
        return f"{authors_str} {year_str}. {title_str}.{journal_str}{loc_str}".strip()

    def _format_mla9(self, p: CitationInput) -> str:
        if not p.authors:
            authors_str = "[Author(s) unavailable]"
        elif len(p.authors) == 1:
            authors_str = _format_author_mla(p.authors[0], True)
        elif len(p.authors) == 2:
            authors_str = f"{_format_author_mla(p.authors[0], True)}, and {p.authors[1]}"
        else:
            authors_str = f"{_format_author_mla(p.authors[0], True)}, et al."

        title_str = f'"{p.title}."' if p.title else '"[Title unavailable]."'
        journal_str = f" *{p.journal}*," if p.journal else ""
        year_str = f" {p.publication_year}," if p.publication_year else ""
        loc_str = f" https://doi.org/{p.doi}." if p.doi else (f" {p.url}." if p.url else ".")
        return f"{authors_str}. {title_str}{journal_str}{year_str}{loc_str}".replace("..", ".").strip()

    def _format_ieee(self, p: CitationInput) -> str:
        if not p.authors:
            authors_str = "[Author(s) unavailable]"
        else:
            formatted = [_format_author_ieee(a) for a in p.authors[:6]]
            if len(p.authors) > 6:
                authors_str = ", ".join(formatted) + ", et al."
            elif len(formatted) == 1:
                authors_str = formatted[0]
            else:
                authors_str = ", ".join(formatted[:-1]) + f", and {formatted[-1]}"

        title_str = f'"{p.title},"' if p.title else '"[Title unavailable],"'
        journal_str = f" *{p.journal}*," if p.journal else ""
        year_str = f" {p.publication_year}." if p.publication_year else ""
        doi_str = f" doi: {p.doi}." if p.doi else (f" [Online]. Available: {p.url}" if p.url else "")
        return f"{authors_str}, {title_str}{journal_str}{year_str}{doi_str}".strip()

    def _format_chicago(self, p: CitationInput) -> str:
        if not p.authors:
            authors_str = "[Author(s) unavailable]"
        elif len(p.authors) == 1:
            authors_str = _format_author_mla(p.authors[0], True)
        else:
            authors_str = f"{_format_author_mla(p.authors[0], True)}, and {', '.join(p.authors[1:4])}"
            if len(p.authors) > 4:
                authors_str += ", et al."

        year_str = f" {p.publication_year}." if p.publication_year else " n.d."
        title_str = f' "{p.title}."' if p.title else ' "[Title unavailable]."'
        journal_str = f" *{p.journal}*" if p.journal else ""
        loc_str = f" https://doi.org/{p.doi}." if p.doi else (f" {p.url}." if p.url else ".")
        return f"{authors_str}.{year_str}{title_str}{journal_str}{loc_str}".replace("..", ".").strip()

    def generate(self, paper: CitationInput, styles: List[CitationStyle]) -> CitationResponse:
        missing = self._missing_fields(paper)
        is_complete = len(missing) == 0
        entries: List[CitationEntry] = []

        formatters = {
            CitationStyle.APA7: self._format_apa7,
            CitationStyle.MLA9: self._format_mla9,
            CitationStyle.IEEE: self._format_ieee,
            CitationStyle.CHICAGO: self._format_chicago,
        }

        for style in styles:
            fn = formatters[style]
            entries.append(
                CitationEntry(
                    style=style,
                    formatted=fn(paper),
                    is_complete=is_complete,
                    missing_fields=missing,
                )
            )

        return CitationResponse(citations=entries, missing_fields=missing)

    async def lookup_by_doi(self, doi: str) -> CitationInput | NormalizedPaper | None:
        return await self.crossref.get_paper(doi)

