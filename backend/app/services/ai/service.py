from typing import Dict, List
from app.core.exceptions import ServiceUnavailableException
from app.integrations.ai.ollama import OllamaProvider
from app.schemas.ai import (
    AIAnalyzePaperRequest,
    AIChatRequest,
    AIComparePapersRequest,
    AILiteratureReviewRequest,
    AIResearchQuestionsRequest,
    AIResponse,
    AISummarizeRequest,
)


SYSTEM_RESEARCH_GUARDRAIL = (
    "You are AWORK.RE, an academic research assistant. "
    "Follow strict academic integrity rules:\n"
    "1. Never invent citations, DOIs, authors, datasets, or experimental results.\n"
    "2. Clearly separate: (a) Information directly supported by provided sources, "
    "(b) AI-generated interpretation, and (c) Unsupported or unavailable information.\n"
    "3. If information is missing from the provided context, explicitly state that it is unavailable."
)


class AIService:
    """Research-oriented AI workflows powered by Ollama."""

    def __init__(self) -> None:
        self.provider = OllamaProvider()

    async def status(self) -> Dict[str, object]:
        available, details = await self.provider.check_status()
        return {
            "available": available,
            "model": self.provider.model,
            "endpoint": self.provider.base_url,
            "details": details,
        }

    async def _run_messages(self, messages: List[Dict[str, str]]) -> AIResponse:
        try:
            content = await self.provider.chat(messages)
            return AIResponse(
                available=True,
                model=self.provider.model,
                content=content,
            )
        except ServiceUnavailableException as exc:
            return AIResponse(
                available=False,
                model=self.provider.model,
                content="",
                error=exc.message,
            )

    async def chat(self, req: AIChatRequest) -> AIResponse:
        messages: List[Dict[str, str]] = [
            {"role": "system", "content": SYSTEM_RESEARCH_GUARDRAIL}
        ]
        if req.context_text:
            header = f"Attached paper ({req.paper_title or 'Untitled'}):\n"
            messages.append(
                {"role": "system", "content": header + req.context_text[:8000]}
            )
        for m in req.messages[-8:]:
            messages.append({"role": m.role, "content": m.content})
        return await self._run_messages(messages)

    async def summarize(self, req: AISummarizeRequest) -> AIResponse:
        prompt = (
            f"Summarize the following academic paper '{req.title or 'Untitled'}'.\n"
            "Structure your response into:\n"
            "- **Source-Supported Summary**\n"
            "- **Key Contributions & Findings**\n"
            "- **AI Interpretation & Context**\n"
            "- **Unavailable / Unverified Details**\n\n"
            f"Paper Excerpt:\n{req.text[:8000]}"
        )
        return await self._run_messages([
            {"role": "system", "content": SYSTEM_RESEARCH_GUARDRAIL},
            {"role": "user", "content": prompt},
        ])

    async def analyze_paper(self, req: AIAnalyzePaperRequest) -> AIResponse:
        prompt = (
            f"Analyze the academic paper '{req.title or 'Untitled'}' and extract:\n"
            "1. Research Problem\n2. Research Objectives\n3. Methodology\n"
            "4. Datasets & Tools\n5. Main Findings\n6. Limitations\n7. Future Scope\n"
            "If any item is not present in the excerpt, mark it as 'Not specified in provided excerpt'.\n\n"
            f"Abstract: {req.abstract or 'N/A'}\n\nText Excerpt:\n{req.text[:8000]}"
        )
        return await self._run_messages([
            {"role": "system", "content": SYSTEM_RESEARCH_GUARDRAIL},
            {"role": "user", "content": prompt},
        ])

    async def compare_papers(self, req: AIComparePapersRequest) -> AIResponse:
        paper_blocks = []
        for idx, p in enumerate(req.papers, start=1):
            paper_blocks.append(
                f"Paper {idx}: {p.title} ({p.publication_year or 'n.d.'})\n"
                f"Authors: {', '.join(p.authors) if p.authors else 'Unknown'}\n"
                f"Abstract: {p.abstract or 'N/A'}\n"
                f"Methodology: {p.methodology or 'N/A'}\n"
                f"Dataset: {p.dataset or 'N/A'}\n"
                f"Findings: {p.findings or 'N/A'}\n"
                f"Limitations: {p.limitations or 'N/A'}"
            )
        prompt = (
            "Compare the following academic papers strictly using the provided metadata and excerpts. "
            "Highlight similarities, differences, and explicitly state where methods or datasets are incompatible for direct comparison.\n\n"
            + "\n\n---\n\n".join(paper_blocks)
        )
        return await self._run_messages([
            {"role": "system", "content": SYSTEM_RESEARCH_GUARDRAIL},
            {"role": "user", "content": prompt},
        ])

    async def generate_research_questions(self, req: AIResearchQuestionsRequest) -> AIResponse:
        prompt = (
            f"Generate {req.count} focused, rigorous academic research questions for the topic: '{req.topic}'.\n"
            "For each question, note the rationale and what empirical or theoretical evidence would be required.\n"
            f"Additional context: {req.context or 'None provided.'}"
        )
        return await self._run_messages([
            {"role": "system", "content": SYSTEM_RESEARCH_GUARDRAIL},
            {"role": "user", "content": prompt},
        ])

    async def literature_review(self, req: AILiteratureReviewRequest) -> AIResponse:
        sources = "\n".join(
            f"- {p.title} ({p.publication_year or 'n.d.'}) by {', '.join(p.authors[:3]) or 'Unknown'}: {p.abstract or 'No abstract'}"
            for p in req.papers
        )
        prompt = (
            f"Create a structured literature review outline on '{req.topic}' synthesizing ONLY the following sources. "
            "Cite each source by title and year, and flag gaps where additional papers are needed.\n\n"
            f"Sources:\n{sources[:8000]}"
        )
        return await self._run_messages([
            {"role": "system", "content": SYSTEM_RESEARCH_GUARDRAIL},
            {"role": "user", "content": prompt},
        ])

