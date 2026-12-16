import re
import tempfile
from pathlib import Path
from typing import Any, Dict, List, Optional
import fitz  # PyMuPDF
from sklearn.feature_extraction.text import TfidfVectorizer
from app.core.exceptions import BadRequestException
from app.schemas.analysis import PaperAnalysisResult


SECTION_PATTERNS = {
    "abstract": r"(?im)^\s*(?:abstract)\s*[:\-]?\s*$",
    "introduction": r"(?im)^\s*(?:\d+\.?\s*)?(?:introduction|background)\s*$",
    "problem": r"(?im)^\s*(?:\d+\.?\s*)?(?:problem\s+statement|research\s+problem|motivation)\s*$",
    "objectives": r"(?im)^\s*(?:\d+\.?\s*)?(?:objectives?|aims?|research\s+objectives?)\s*$",
    "questions": r"(?im)^\s*(?:\d+\.?\s*)?(?:research\s+questions?)\s*$",
    "methodology": r"(?im)^\s*(?:\d+\.?\s*)?(?:methodology|methods?|materials\s+and\s+methods|proposed\s+(?:method|approach|system))\s*$",
    "dataset": r"(?im)^\s*(?:\d+\.?\s*)?(?:datasets?|experimental\s+setup|experiments?|tools\s+and\s+datasets?)\s*$",
    "findings": r"(?im)^\s*(?:\d+\.?\s*)?(?:results?|findings|results\s+and\s+discussion|evaluation)\s*$",
    "limitations": r"(?im)^\s*(?:\d+\.?\s*)?(?:limitations?|threats\s+to\s+validity)\s*$",
    "future_scope": r"(?im)^\s*(?:\d+\.?\s*)?(?:future\s+(?:work|scope|directions?)|conclusion(?:\s+and\s+future\s+work)?)\s*$",
    "references": r"(?im)^\s*(?:references|bibliography)\s*$",
}


class PDFService:
    """Local PDF validation, text extraction, and NLP-assisted structural analysis."""

    def extract_from_bytes(
        self, content: bytes, filename: str, max_bytes: int
    ) -> Dict[str, Any]:
        if not filename.lower().endswith(".pdf"):
            raise BadRequestException("Only .pdf files are supported")
        if len(content) == 0:
            raise BadRequestException("Uploaded PDF file is empty")
        if len(content) > max_bytes:
            raise BadRequestException(
                f"PDF exceeds maximum allowed size of {max_bytes // (1024 * 1024)} MB"
            )
        if not content.startswith(b"%PDF"):
            raise BadRequestException("Invalid PDF file signature")

        tmp_path: Optional[Path] = None
        try:
            with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
                tmp.write(content)
                tmp_path = Path(tmp.name)

            doc = fitz.open(str(tmp_path))
            try:
                if doc.page_count == 0:
                    raise BadRequestException("PDF has zero pages")

                pages: List[Dict[str, Any]] = []
                full_text_parts: List[str] = []
                for idx in range(doc.page_count):
                    page = doc.load_page(idx)
                    text = page.get_text("text").strip()
                    pages.append({"page": idx + 1, "text": text})
                    if text:
                        full_text_parts.append(text)

                full_text = "\n\n".join(full_text_parts).strip()
                if not full_text:
                    raise BadRequestException(
                        "No extractable text found in PDF (it may be a scanned image PDF)"
                    )

                meta = doc.metadata or {}
                return {
                    "filename": filename,
                    "page_count": doc.page_count,
                    "metadata": {
                        "title": meta.get("title") or Path(filename).stem,
                        "author": meta.get("author") or None,
                        "subject": meta.get("subject") or None,
                        "creator": meta.get("creator") or None,
                    },
                    "text": full_text,
                    "pages": pages,
                }
            finally:
                doc.close()
        except BadRequestException:
            raise
        except Exception as exc:
            raise BadRequestException(f"Unable to read PDF: {exc}")
        finally:
            if tmp_path and tmp_path.exists():
                try:
                    tmp_path.unlink()
                except OSError:
                    pass

    def extract_keywords_tfidf(self, text: str, top_n: int = 10) -> List[str]:
        sentences = [s.strip() for s in re.split(r"[.\n]+", text) if len(s.strip()) > 30]
        if not sentences:
            return []
        try:
            vectorizer = TfidfVectorizer(
                stop_words="english",
                ngram_range=(1, 2),
                max_features=200,
            )
            matrix = vectorizer.fit_transform(sentences[:150])
            scores = matrix.sum(axis=0).A1
            terms = vectorizer.get_feature_names_out()
            ranked = sorted(zip(terms, scores), key=lambda x: x[1], reverse=True)
            return [term for term, _ in ranked[:top_n]]
        except Exception:
            return []

    def _split_sections(self, text: str) -> Dict[str, str]:
        lines = text.splitlines()
        matches: List[tuple[int, str]] = []
        for idx, line in enumerate(lines):
            for key, pattern in SECTION_PATTERNS.items():
                if re.match(pattern, line.strip()):
                    matches.append((idx, key))
                    break

        sections: Dict[str, str] = {}
        for i, (line_idx, key) in enumerate(matches):
            end_idx = matches[i + 1][0] if i + 1 < len(matches) else len(lines)
            body = "\n".join(lines[line_idx + 1 : end_idx]).strip()
            if body and key not in sections:
                sections[key] = body[:4000]
        return sections

    def _bullet_extract(self, text: Optional[str], limit: int = 5) -> List[str]:
        if not text:
            return []
        sentences = [
            s.strip()
            for s in re.split(r"(?<=[.!?])\s+", re.sub(r"\s+", " ", text))
            if len(s.strip()) > 25
        ]
        return sentences[:limit]

    def analyze_text(self, title: str, text: str, abstract: Optional[str] = None) -> PaperAnalysisResult:
        sections = self._split_sections(text)
        keywords = self.extract_keywords_tfidf(text, top_n=10)

        resolved_abstract = abstract or sections.get("abstract")
        if not resolved_abstract:
            resolved_abstract = text[:900].strip() if text else None

        unavailable: List[str] = []
        problem = sections.get("problem") or sections.get("introduction")
        if not problem:
            unavailable.append("research_problem")

        objectives = self._bullet_extract(sections.get("objectives"))
        if not objectives:
            unavailable.append("research_objectives")

        questions = self._bullet_extract(sections.get("questions"))
        if not questions:
            unavailable.append("research_questions")

        methodology = sections.get("methodology")
        if not methodology:
            unavailable.append("methodology")

        dataset = sections.get("dataset")
        if not dataset:
            unavailable.append("dataset_and_tools")

        findings = self._bullet_extract(sections.get("findings"))
        if not findings:
            unavailable.append("main_findings")

        limitations = self._bullet_extract(sections.get("limitations"))
        if not limitations:
            unavailable.append("limitations")

        future_scope = self._bullet_extract(sections.get("future_scope"))
        if not future_scope:
            unavailable.append("future_scope")

        refs_raw = sections.get("references", "")
        references = [r.strip() for r in refs_raw.splitlines() if len(r.strip()) > 15][:25]
        if not references:
            unavailable.append("references")

        overview = (resolved_abstract or text[:600]).strip() if (resolved_abstract or text) else None

        return PaperAnalysisResult(
            title=title or "Untitled Paper",
            abstract=resolved_abstract,
            overview=overview,
            research_problem=problem[:1500] if problem else None,
            research_objectives=objectives,
            research_questions=questions,
            methodology=methodology[:1500] if methodology else None,
            dataset_and_tools=dataset[:1500] if dataset else None,
            main_findings=findings,
            limitations=limitations,
            future_scope=future_scope,
            keywords=keywords,
            references=references,
            unavailable_sections=unavailable,
            extraction_method="heuristic+tfidf",
        )

