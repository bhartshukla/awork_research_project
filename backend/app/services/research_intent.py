"""Extract transparent search cues from arbitrary user-entered topics."""
from __future__ import annotations

import re

from app.schemas.literature import ResearchFacet, ResearchInput

_PHRASE = r"[^,;:?!()]{2,120}?"
INTENT_FRAMING = {"performance", "efficiency", "evaluating", "evaluation", "lightweight", "models", "model", "ai"}
_NEXT_SCOPE = r"using|from|since|before|after|during|between|in|among|across|for|under|within|near|excluding|except"
_END = rf"(?=\s+(?:(?:and|or)\s+)?(?:with|{_NEXT_SCOPE})\b|[,;:?!()]|$)"
# Keep a qualification such as “nurses with eczema” inside the population.
_POPULATION_END = rf"(?=\s+(?:(?:and|or)\s+)?(?:{_NEXT_SCOPE})\b|[,;:?!()]|$)"
_PLACE = r"(?:[Tt]he\s+)?(?:(?i:northern|southern|eastern|western|central|coastal|greater|upper|lower)\s+)?[A-Z]"
_CUES = (
    ("population", re.compile(rf"\bamong\s+({_PHRASE}){_POPULATION_END}", re.I)),
    ("population", re.compile(rf"\b((?:patients|students|workers)\s+with\s+{_PHRASE}){_POPULATION_END}", re.I)),
    ("setting", re.compile(rf"\b(?:across|within|under)\s+({_PHRASE}){_END}", re.I)),
    ("setting", re.compile(rf"\b(?:in|near)\s+({_PLACE}[^,;:?!()]{{1,118}}?){_END}")),
    ("method", re.compile(rf"\b(?:using|via|by means of)\s+({_PHRASE}){_END}", re.I)),
    ("data", re.compile(rf"\b(?:datasets?|data|records) (?:on|of|from)\s+({_PHRASE}){_END}", re.I)),
    ("period", re.compile(r"\b((?:since|before|after|during|between|from)\s+(?:19|20)\d{2}(?:\s*(?:and|to|[-–])\s*(?:19|20)\d{2})?)\b", re.I)),
    ("exclusion", re.compile(rf"\b(?:excluding|except(?: for)?)\s+({_PHRASE}){_END}", re.I)),
)
_EFFECT = (
    re.compile(rf"\b(?:effects?|impact|influence)\s+of\s+({_PHRASE})\s+on\s+({_PHRASE}){_END}", re.I),
    re.compile(rf"^\s*(?:how\s+)?(?:do|does|did|can)\s+({_PHRASE})\s+(?:affect|influence|alter|change)\s+({_PHRASE}){_END}", re.I),
)
_COMPARISON = re.compile(
    rf"\bcompar(?:e|ing)\s+({_PHRASE})\s+(?:with|to|against|versus|vs\.?)\s+({_PHRASE}){_END}", re.I,
)
_OBJECTIVE = re.compile(
    r"\b(?:effect of|impact of|associated with|relationship between|predict(?:ing|ion)?|"
    r"evaluat(?:e|ing|ion)|compar(?:e|ing|ison)|diagnos(?:is|tic)|estimati(?:on|ng)|"
    r"prevalence|risk|mechanisms?|cost.effectiveness|how (?:does|do|can)|why (?:does|do))\b", re.I,
)


def research_facets(research_input: ResearchInput, subject_terms: list[str]) -> tuple[list[ResearchFacet], list[str]]:
    topic = research_input.topic.strip()
    facets = [
        ResearchFacet(role=role, text=text.strip(), origin="user_context")
        for role, text in (("discipline", research_input.domain), ("objective", research_input.objective),
                           ("context", research_input.context))
        if text.strip()
    ]
    seen = {(facet.role, facet.text.casefold()) for facet in facets}
    for role, pattern in _CUES:
        for match in pattern.finditer(topic):
            text = match.group(1).strip().rstrip(".")
            key = (role, text.casefold())
            if key not in seen and text:
                facets.append(ResearchFacet(role=role, text=text, origin="topic"))
                seen.add(key)

    effect = next((match for pattern in _EFFECT if (match := pattern.search(topic))), None)
    comparison = _COMPARISON.search(topic)
    if effect:
        facets.extend(ResearchFacet(role=role, text=text.strip().rstrip("."), origin="topic")
                      for role, text in zip(("exposure", "outcome"), effect.groups()))
    if comparison:
        facets.append(ResearchFacet(role="comparator", text=comparison.group(2).strip().rstrip("."), origin="topic"))
    if not research_input.objective.strip() and (objective := _OBJECTIVE.search(topic)):
        facets.append(ResearchFacet(role="objective", text=objective.group(), origin="topic"))
    subject = comparison or effect
    if subject:
        facets.insert(0, ResearchFacet(role="subject", text=subject.group(1).strip(), origin="topic"))
    elif subject_terms:
        facets.insert(0, ResearchFacet(role="subject", text=" · ".join(subject_terms[:6]), origin="inferred"))
    notes: list[str] = []
    if not research_input.domain.strip() and re.fullmatch(r"[\w-]{2,24}", topic):
        notes.append("This short topic may have several meanings. Search keeps the original wording. Add a field or objective if the results mix meanings.")
    if re.search(r"\s(?:or|ou|oder)\s", topic, re.I):
        notes.append("The topic includes alternatives. Read the source to check which interpretation a study investigates.")
    return facets, notes
