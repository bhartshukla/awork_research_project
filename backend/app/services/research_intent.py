"""Extract transparent search cues from arbitrary user-entered topics."""
from __future__ import annotations

import re

from app.schemas.literature import ResearchFacet, ResearchInput

_PHRASE = r"[^,;:?!()]{2,75}?"
INTENT_FRAMING = {"performance", "efficiency", "evaluating", "evaluation", "lightweight", "models", "model", "ai"}
_END = r"(?=\s+(?:using|with|from|during|between|in|among|across|for|under)\b|[,;:?!()]|$)"
_CUES = (
    ("population", re.compile(rf"\b(?:among|patients with|students with|workers with)\s+({_PHRASE}){_END}", re.I)),
    ("setting", re.compile(rf"\b(?:across|within|under)\s+({_PHRASE}){_END}", re.I)),
    ("setting", re.compile(rf"\b(?:in|near)\s+([A-Z][^,;:?!()]{{1,64}}?){_END}")),
    ("method", re.compile(rf"\b(?:using|via|by means of)\s+({_PHRASE}){_END}", re.I)),
    ("data", re.compile(rf"\b(?:datasets?|data|records) (?:on|of|from)\s+({_PHRASE}){_END}", re.I)),
    ("period", re.compile(r"\b(?:since|before|after|during|between|from)\s+((?:19|20)\d{2}(?:\s*(?:and|to|[-–])\s*(?:19|20)\d{2})?)\b", re.I)),
)
_OBJECTIVE = re.compile(
    r"\b(?:effect of|impact of|associated with|relationship between|predict(?:ing|ion)?|"
    r"evaluat(?:e|ing|ion)|compar(?:e|ing|ison)|diagnos(?:is|tic)|estimati(?:on|ng)|"
    r"prevalence|risk|mechanisms?|cost.effectiveness|how (?:does|do|can)|why (?:does|do))\b", re.I,
)


def research_facets(research_input: ResearchInput, subject_terms: list[str]) -> tuple[list[ResearchFacet], list[str]]:
    topic = research_input.topic.strip()
    facets = [
        ResearchFacet(role=role, text=text.strip()[:100], origin="user_context")
        for role, text in (("discipline", research_input.domain), ("objective", research_input.objective),
                           ("setting", research_input.context))
        if text.strip()
    ]
    for role, pattern in _CUES:
        match = pattern.search(topic)
        if match:
            facets.append(ResearchFacet(role=role, text=match.group(1).strip().rstrip("."), origin="topic"))
    if not research_input.objective.strip() and (objective := _OBJECTIVE.search(topic)):
        facets.append(ResearchFacet(role="objective", text=objective.group().casefold(), origin="inferred"))
    if subject_terms:
        facets.insert(0, ResearchFacet(role="subject", text=" · ".join(subject_terms[:6]), origin="inferred"))
    notes: list[str] = []
    if not research_input.domain.strip() and re.fullmatch(r"[\w-]{2,24}", topic):
        notes.append("This short topic may have several meanings. Search keeps the original wording. Add a field or objective if the results mix meanings.")
    if re.search(r"\s(?:or|ou|oder)\s", topic, re.I):
        notes.append("The topic includes alternatives. Read the source to check which interpretation a study investigates.")
    return facets, notes
