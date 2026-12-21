"""Central registry for all academic metadata and full-text-link providers."""

from typing import Dict

from app.integrations.academic.arxiv import ArxivProvider
from app.integrations.academic.base import AcademicProvider
from app.integrations.academic.core import CoreProvider
from app.integrations.academic.crossref import CrossrefProvider
from app.integrations.academic.doaj import DoajProvider
from app.integrations.academic.europe_pmc import EuropePMCProvider
from app.integrations.academic.openalex import OpenAlexProvider
from app.integrations.academic.pubmed import PubMedProvider
from app.integrations.academic.semantic_scholar import SemanticScholarProvider

# Order is intentional: it keeps legacy discovery providers first and is used
# for deterministic round-robin merging in the Research Gap Explorer.
ACADEMIC_PROVIDER_CLASSES = [
    OpenAlexProvider,
    SemanticScholarProvider,
    CrossrefProvider,
    ArxivProvider,
    EuropePMCProvider,
    PubMedProvider,
    CoreProvider,
    DoajProvider,
]


def build_academic_providers() -> Dict[str, AcademicProvider]:
    return {cls.name: cls() for cls in ACADEMIC_PROVIDER_CLASSES}


def academic_provider_ids() -> list[str]:
    return [cls.name for cls in ACADEMIC_PROVIDER_CLASSES]
