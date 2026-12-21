"""Optional local Ollama synthesis for Gap Explorer.

The model is inspected for availability before use and its structured response
is validated against actual retrieved evidence in ``mining.validate_ai_suggestions``.
If anything fails, deterministic analysis is preserved unchanged.
"""

from __future__ import annotations

import json
from typing import Any, Dict, List, Optional, Tuple

from app.integrations.ai.ollama import OllamaProvider

GAP_AI_SYSTEM_PROMPT = (
    "You are AWORK.RE, an academic research assistant operating under strict evidence rules.\n"
    "1. Use ONLY the supplied retrieved papers, observed themes and verbatim evidence excerpts.\n"
    "2. Never invent papers, authors, citations, DOIs, findings, statistics or page numbers.\n"
    "3. Cite only paper_id values that appear in the supplied data.\n"
    "4. Do not claim that research is globally absent, that no prior research exists, that this is the first/only study, or that a gap is confirmed; describe potential gaps and interpretations observed only in the retrieved corpus.\n"
    "5. Return ONLY a valid JSON object with the exact keys theme_interpretations, future_work_interpretations, gap_suggestions and research_questions."
)


class GapAISynthesizer:
    """Thin adapter around the local Ollama provider with a structured prompt."""

    def __init__(self, provider: Optional[OllamaProvider] = None) -> None:
        self.provider = provider or OllamaProvider()
        self.model = self.provider.model

    async def check_status(self) -> Tuple[bool, str]:
        return await self.provider.check_status()

    async def generate(self, payload: Dict[str, Any]) -> str:
        data_json = json.dumps(payload, ensure_ascii=False)
        if len(data_json) > 11_000:
            data_json = data_json[:11_000] + "...[truncated]"
        user_prompt = (
            "Analyse the retrieved evidence below and propose a small number of potential "
            "research gaps and research questions, plus optional interpretations of the "
            "observed themes and author-stated future work, all strictly grounded in the "
            "supplied data and cited excerpts.\n\n"
            "Return JSON with this exact structure:\n"
            "{\n"
            '  "theme_interpretations": [\n'
            '    {"theme_id": "an id from observed_themes", "interpretation": "interpretation of the theme grounded in its cited papers", '
            '"paper_ids": ["paper ids from that theme"]}\n'
            "  ],\n"
            '  "future_work_interpretations": [\n'
            '    {"interpretation": "interpretation grounded only in author-stated future-work excerpts", '
            '"paper_ids": ["paper ids that supplied future_work_excerpts"]}\n'
            "  ],\n"
            '  "gap_suggestions": [\n'
            '    {"title": "short title", "rationale": "why this is suggested, grounded in excerpts", '
            '"paper_ids": ["paper id from data"], "kind": "limitation|future_work|mixed|ai_synthesis"}\n'
            "  ],\n"
            '  "research_questions": [\n'
            '    {"question": "question ending with ?", "rationale": "grounding in excerpts", '
            '"paper_ids": ["paper id from data"]}\n'
            "  ]\n"
            "}\n"
            "Rules: max 5 items per list; include at least 2 content words shared with the cited "
            "theme/papers/excerpts in every interpretation, title, rationale or question; never "
            "cite a paper_id that is not in the data or outside the cited theme; never claim "
            "global absence or confirmed novelty; return empty lists when evidence is "
            "insufficient; do not alter or invent author-stated excerpts.\n\n"
            f"RETRIEVED DATA:\n{data_json}"
        )
        messages: List[Dict[str, str]] = [
            {"role": "system", "content": GAP_AI_SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt},
        ]
        return await self.provider.chat(messages, num_ctx=2048)


__all__ = ["GapAISynthesizer", "GAP_AI_SYSTEM_PROMPT"]
