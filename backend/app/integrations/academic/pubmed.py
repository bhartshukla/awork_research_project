import re
import xml.etree.ElementTree as ET
from typing import Any, Dict, List, Optional

from app.core.config import get_settings
from app.integrations.academic.base import (
    AcademicProvider,
    ProviderRequestError,
    ProviderStates,
    SearchFilters,
    normalize_doi,
)
from app.schemas.paper import NormalizedPaper


def _node_text(node: Optional[ET.Element]) -> str:
    if node is None:
        return ""
    return re.sub(r"\s+", " ", "".join(node.itertext())).strip()


class PubMedProvider(AcademicProvider):
    name = "pubmed"
    display_name = "PubMed"
    description = "Biomedical and life-science citations via NCBI E-utilities, with PMC links where available"
    docs_url = "https://www.ncbi.nlm.nih.gov/home/develop/api/"
    api_key_env = "NCBI_API_KEY"
    supports_full_text = True
    full_text_note = (
        "PMIDs with a PMCID may expose full text through the Europe PMC/PMC OA "
        "endpoints; other records are abstract/metadata level only."
    )
    base_url = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils"
    min_request_interval = 0.34

    def _common_params(self) -> Dict[str, str]:
        settings = get_settings()
        params: Dict[str, str] = {"tool": "AWORK.RE"}
        if settings.NCBI_API_KEY:
            params["api_key"] = settings.NCBI_API_KEY
        email = settings.NCBI_EMAIL or settings.UNPAYWALL_EMAIL
        if email:
            params["email"] = email
        return params

    def _parse_article(self, article: ET.Element) -> NormalizedPaper:
        citation = article.find("MedlineCitation")
        if citation is None:
            raise ValueError("Missing MedlineCitation")
        pmid = _node_text(citation.find("PMID"))
        art = citation.find("Article")
        if art is None:
            raise ValueError("Missing Article")

        title = _node_text(art.find("ArticleTitle")) or "Untitled Work"
        abstract_parts: List[str] = []
        for node in art.findall("Abstract/AbstractText"):
            text = _node_text(node)
            if not text:
                continue
            label = node.attrib.get("Label")
            abstract_parts.append(f"{label}: {text}" if label else text)
        abstract = " ".join(abstract_parts).strip() or None

        authors: List[str] = []
        for author in art.findall("AuthorList/Author"):
            collective = _node_text(author.find("CollectiveName"))
            if collective:
                authors.append(collective)
                continue
            last = _node_text(author.find("LastName"))
            first = _node_text(author.find("ForeName")) or _node_text(author.find("Initials"))
            full = f"{first} {last}".strip()
            if full:
                authors.append(full)

        journal = _node_text(art.find("Journal/Title")) or None
        year: Optional[int] = None
        pub_date = art.find("Journal/JournalIssue/PubDate")
        if pub_date is not None:
            year_text = _node_text(pub_date.find("Year"))
            if year_text[:4].isdigit():
                year = int(year_text[:4])
            else:
                medline_date = _node_text(pub_date.find("MedlineDate"))
                match = re.search(r"\b(18|19|20)\d{2}\b", medline_date)
                if match:
                    year = int(match.group(0))

        doi: Optional[str] = None
        for eid in art.findall("ELocationID"):
            if eid.attrib.get("EIdType") == "doi":
                doi = normalize_doi(_node_text(eid))
                if doi:
                    break
        pubmed_data = article.find("PubmedData")
        pmcid: Optional[str] = None
        if pubmed_data is not None:
            for aid in pubmed_data.findall("ArticleIdList/ArticleId"):
                id_type = aid.attrib.get("IdType")
                value = _node_text(aid)
                if id_type == "doi" and not doi:
                    doi = normalize_doi(value)
                elif id_type == "pmc" and value:
                    pmcid = value

        references: List[str] = []
        if pubmed_data is not None:
            for ref in pubmed_data.findall("ReferenceList/Reference")[:50]:
                ref_doi = None
                for aid in ref.findall("ArticleIdList/ArticleId"):
                    if aid.attrib.get("IdType") == "doi":
                        ref_doi = normalize_doi(_node_text(aid))
                if ref_doi:
                    references.append(ref_doi)
                else:
                    ref_title = _node_text(ref.find("ArticleTitle"))
                    citation_text = _node_text(ref.find("Citation"))
                    if ref_title or citation_text:
                        references.append((ref_title or citation_text)[:300])

        topics: List[str] = []
        for mesh in citation.findall("MeshHeadingList/MeshHeading/DescriptorName"):
            term = _node_text(mesh)
            if term and term not in topics:
                topics.append(term)
            if len(topics) >= 8:
                break

        external_ids: Dict[str, str] = {}
        if pmid:
            external_ids["pmid"] = pmid
        if pmcid:
            external_ids["pmcid"] = pmcid
        if doi:
            external_ids["doi"] = doi

        full_text_urls: List[str] = []
        pdf_url: Optional[str] = None
        if pmcid:
            xml_url = f"https://www.ebi.ac.uk/europepmc/webservices/rest/{pmcid}/fullTextXML"
            pdf_url = f"https://europepmc.org/articles/{pmcid}?pdf=render"
            full_text_urls = [xml_url, pdf_url]

        pubmed_url = f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/" if pmid else None
        canonical_url = f"https://doi.org/{doi}" if doi else pubmed_url

        publication_types = [
            _node_text(node) for node in art.findall("PublicationTypeList/PublicationType")
            if _node_text(node)
        ]

        return NormalizedPaper(
            id=f"pubmed:{pmid}",
            title=title,
            abstract=abstract,
            authors=authors,
            publication_year=year,
            doi=doi,
            source="PubMed",
            journal=journal,
            citation_count=None,
            url=canonical_url or pubmed_url,
            pdf_url=pdf_url,
            is_open_access=bool(pmcid),
            topics=topics,
            external_ids=external_ids,
            full_text_urls=full_text_urls,
            references=references,
            providers=["pubmed"],
            metadata={
                "publication_types": publication_types,
                "pubmed_url": pubmed_url,
            },
        )

    async def _esearch(self, params: Dict[str, Any]) -> Dict[str, Any]:
        merged = {**self._common_params(), **params}
        data = await self._get_json(f"{self.base_url}/esearch.fcgi", params=merged)
        return data.get("esearchresult") or {}

    async def _efetch(self, pmids: List[str]) -> List[NormalizedPaper]:
        merged = {
            **self._common_params(),
            "db": "pubmed",
            "id": ",".join(pmids),
            "retmode": "xml",
        }
        response = await self._request("GET", f"{self.base_url}/efetch.fcgi", params=merged)
        try:
            root = ET.fromstring(response.text)
        except ET.ParseError as exc:
            raise ProviderRequestError(
                ProviderStates.REQUEST_FAILED, "PubMed returned invalid XML."
            ) from exc
        papers: List[NormalizedPaper] = []
        for article in root.findall("PubmedArticle"):
            try:
                papers.append(self._parse_article(article))
            except Exception:
                continue
        return papers

    async def _search(self, query: str, filters: SearchFilters) -> List[NormalizedPaper]:
        retstart = max(0, (filters.page - 1) * filters.page_size)
        params: Dict[str, Any] = {
            "db": "pubmed",
            "term": query,
            "retmode": "json",
            "retstart": retstart,
            "retmax": min(filters.page_size, 25),
        }
        if filters.sort == "year_desc":
            params["sort"] = "pub_date"
        if filters.year_from or filters.year_to:
            params["datetype"] = "pdat"
            if filters.year_from:
                params["mindate"] = f"{filters.year_from}/01/01"
            if filters.year_to:
                params["maxdate"] = f"{filters.year_to}/12/31"
        result = await self._esearch(params)
        id_list = [str(i) for i in (result.get("idlist") or []) if str(i).strip()]
        if not id_list:
            return []
        papers = await self._efetch(id_list)
        if filters.sort == "year_desc":
            papers.sort(key=lambda p: p.publication_year or 0, reverse=True)
        return papers

    async def _get_paper(self, identifier: str) -> Optional[NormalizedPaper]:
        clean = identifier.replace("pubmed:", "").strip()
        if not clean:
            return None
        if clean.isdigit():
            papers = await self._efetch([clean])
            return papers[0] if papers else None
        doi = normalize_doi(clean)
        if not doi:
            return None
        result = await self._esearch(
            {"db": "pubmed", "term": f"{doi}[doi]", "retmode": "json", "retmax": 1}
        )
        id_list = [str(i) for i in (result.get("idlist") or [])]
        if not id_list:
            return None
        papers = await self._efetch(id_list[:1])
        return papers[0] if papers else None
