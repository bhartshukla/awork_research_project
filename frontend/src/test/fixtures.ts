import type {
  GapCoverage,
  GapCoverageAnalysis,
  GapEvidenceExcerpt,
  GapFinding,
  GapPaperRecord,
  GapProviderHealth,
  GapProviderStatus,
  GapQuestion,
  PublicResearchAnalysis,
} from '../types';

export const EVIDENCE_NOTE =
  'Findings describe only the retrieved corpus and are not proof that research is absent from the wider literature.';

export function makeEvidence(
  overrides: Partial<GapEvidenceExcerpt> = {}
): GapEvidenceExcerpt {
  return {
    id: 'ev-1',
    paper_id: 'openalex:W1',
    paper_title: 'Evidence Grounding in Literature Reviews',
    doi: '10.1000/abc',
    provider: 'openalex',
    providers: ['openalex'],
    canonical_url: 'https://example.org/paper',
    year: 2023,
    section: 'limitations',
    excerpt: 'The study is limited to English-language open-access papers.',
    access_level: 'full_text',
    extracted_at: '2026-01-02T10:00:20Z',
    extraction_method: 'section_phrase_match',
    page_number: null,
    truncated: false,
    ...overrides,
  };
}

export function makePaper(overrides: Partial<GapPaperRecord> = {}): GapPaperRecord {
  return {
    id: 'openalex:W1',
    title: 'Evidence Grounding in Literature Reviews',
    abstract: 'We investigate provenance-preserving extraction of research limitations.',
    authors: ['Ada Researcher', 'Ben Scholar'],
    publication_year: 2023,
    doi: '10.1000/abc',
    source: 'OpenAlex',
    journal: 'Journal of Evidence',
    citation_count: 7,
    url: 'https://example.org/paper',
    pdf_url: 'https://example.org/paper.pdf',
    is_open_access: true,
    topics: ['Evidence synthesis'],
    providers: ['openalex'],
    external_ids: { openalex: 'W1' },
    first_provider: 'openalex',
    retrieved_at: '2026-01-02T10:00:05Z',
    abstract_available: true,
    full_text_attempted: true,
    full_text_status: 'retrieved',
    full_text_source: 'https://example.org/fulltext.xml',
    full_text_format: 'jats_xml',
    full_text_chars: 180,
    full_text_error: null,
    analysis_level: 'full_text',
    evidence_count: 1,
    limitation_count: 1,
    future_work_count: 0,
    reference_count: 0,
    ...overrides,
  };
}

export function makeGap(overrides: Partial<GapFinding> = {}): GapFinding {
  return {
    id: 'gap-1',
    title: 'Evidence scope limited to English-language publications',
    description:
      'Author-reported limitation notes that the study is limited to English-language open-access papers, suggesting a scope worth testing across other languages.',
    label: 'Potential gap in the retrieved literature',
    kind: 'limitation',
    gap_type: 'empirical',
    gap_type_label: 'Empirical gap',
    gap_class: 'explicit',
    gap_class_label: 'Explicit gap',
    gap_class_note: 'Derived from explicit author-reported limitation excerpts.',
    origin: 'deterministic',
    ai_assisted: false,
    support_count: 1,
    evidence_strength: 'limited',
    confidence_level: 'low',
    confidence_explanation:
      'Based on 1 excerpt from 1 of 1 retrieved paper(s). Confidence is not proof.',
    confidence_is_proof: false,
    terms: ['limitation', 'language'],
    paper_ids: ['openalex:W1'],
    supporting_papers: [
      {
        paper_id: 'openalex:W1',
        paper_title: 'Evidence Grounding in Literature Reviews',
        doi: '10.1000/abc',
        providers: ['openalex'],
        canonical_url: 'https://example.org/paper',
        year: 2023,
        evidence_ids: ['ev-1'],
        sections: ['limitations'],
        access_levels: ['full_text'],
        extraction_methods: ['section_phrase_match'],
      },
    ],
    evidence: [makeEvidence()],
    contradictory_evidence: [],
    evidence_coverage: {
      scope: 'retrieved_corpus',
      corpus_size: 1,
      supporting_papers_count: 1,
      supporting_excerpts_count: 1,
      full_text_excerpts: 1,
      abstract_excerpts: 0,
      metadata_excerpts: 0,
      contradictory_evidence_count: 0,
      supporting_paper_ratio: 1,
      coverage_label: 'limited',
      note: 'Coverage describes only the retrieved corpus.',
    },
    disclaimer: EVIDENCE_NOTE,
    ...overrides,
  };
}

export function makeQuestion(overrides: Partial<GapQuestion> = {}): GapQuestion {
  return {
    id: 'q-1',
    question:
      'How do evidence-grounding methods perform across non-English open-access corpora?',
    label: 'Suggested research question',
    rationale:
      'Derived from an explicit author-reported limitation about English-language-only scope.',
    origin: 'deterministic',
    ai_assisted: false,
    paper_ids: ['openalex:W1'],
    evidence: [makeEvidence()],
    disclaimer: EVIDENCE_NOTE,
    ...overrides,
  };
}

export function makeCoverage(overrides: Partial<GapCoverage> = {}): GapCoverage {
  return {
    scope: 'retrieved_corpus',
    note: 'Coverage describes only the retrieved corpus.',
    corpus_size: 1,
    papers_with_abstract: 1,
    papers_full_text_retrieved: 1,
    papers_abstract_only: 0,
    papers_metadata_only: 0,
    full_text_requested: true,
    full_text_attempted: 1,
    full_text_failed: 0,
    full_text_not_available: 0,
    full_text_too_large: 0,
    full_text_unsupported: 0,
    open_access_papers: 1,
    providers_requested: ['openalex', 'crossref'],
    providers_available: 1,
    providers_failed: 1,
    providers_not_configured: 0,
    years_min: 2023,
    years_max: 2023,
    evidence_total: 1,
    evidence_full_text: 1,
    evidence_abstract: 0,
    evidence_metadata: 0,
    limitation_excerpts: 1,
    future_work_excerpts: 0,
    papers_with_limitations_or_future_work: 1,
    gaps_supported: 1,
    ai_assisted_gaps: 0,
    questions_total: 1,
    ai_assisted_questions: 0,
    ...overrides,
  };
}

export function makeCoverageAnalysis(
  overrides: Partial<GapCoverageAnalysis> = {}
): GapCoverageAnalysis {
  return {
    scope: 'retrieved_corpus',
    note: 'Facets describe only the retrieved corpus.',
    method_note:
      'Facets are detected with deterministic term rules; this is not a systematic classification.',
    corpus_size: 1,
    topics: [
      {
        id: 'facet-topic-1',
        label: 'Evidence synthesis',
        facet_type: 'topic',
        paper_count: 1,
        paper_ids: ['openalex:W1'],
        basis: 'Retrieved paper topic metadata.',
        explanation: 'Topic labels attached to retrieved records.',
      },
    ],
    methods: [],
    datasets: [],
    populations: [],
    publication_trends: [{ year: 2023, paper_count: 1 }],
    publication_trend_note: 'Counts reflect retrieved records only.',
    underrepresented_areas: [],
    ...overrides,
  };
}

export function makeProviderHealth(): GapProviderHealth {
  return {
    checked_at: '2026-01-02T10:00:00Z',
    probed: false,
    states: { available: 'Available', rate_limited: 'Rate limited' },
    note: 'Status reflects configured academic providers. No live probe was run.',
    ai: { available: false, model: '', details: 'Local AI is not running.' },
    providers: [
      {
        id: 'openalex',
        name: 'OpenAlex',
        description: 'Scholarly works metadata.',
        configured: true,
        state: 'available',
        state_label: 'Available',
        message: 'Ready to query.',
        requires_api_key: false,
        supports_full_text: true,
      },
      {
        id: 'crossref',
        name: 'Crossref',
        description: 'DOI registry metadata.',
        configured: true,
        state: 'rate_limited',
        state_label: 'Rate limited',
        message: 'Temporarily rate limited (HTTP 429).',
        requires_api_key: false,
        supports_full_text: false,
      },
      {
        id: 'unpaywall',
        name: 'Unpaywall',
        description: 'Open-access location enrichment.',
        configured: false,
        state: 'not_configured',
        state_label: 'Not configured',
        message: 'Optional contact email not configured.',
        requires_api_key: false,
        supports_full_text: true,
      },
    ],
  };
}

export function makeReportProviderStatuses(): GapProviderStatus[] {
  return [
    {
      id: 'openalex',
      name: 'OpenAlex',
      description: 'Scholarly works metadata.',
      configured: true,
      state: 'available',
      state_label: 'Available',
      message: 'Returned 1 paper(s).',
    },
    {
      id: 'crossref',
      name: 'Crossref',
      description: 'DOI registry metadata.',
      configured: true,
      state: 'rate_limited',
      state_label: 'Rate limited',
      message: 'Rate limited by provider (HTTP 429); no records returned.',
    },
  ];
}

export function makeResult(
  overrides: Partial<PublicResearchAnalysis> = {}
): PublicResearchAnalysis {
  return {
    id: 'analysis-12345678',
    createdAt: '2026-01-02T10:00:00Z',
    updatedAt: '2026-01-02T10:00:04Z',
    request: {
      topic: 'Evidence-backed research gap discovery',
      research_question: 'How can research gaps be identified from retrieved literature?',
      keywords: ['evidence synthesis', 'provenance'],
      domain: 'Research Methods',
      year_from: 2015,
      year_to: 2026,
      max_papers: 12,
      providers: null,
      include_full_text: true,
    },
    status: 'partial',
    gap_status: 'supported',
    evidence_status_message:
      'Potential gaps were derived from 1 retrieved paper(s) with supporting excerpts. One source was unavailable.',
    overview:
      'One unique paper was retrieved and analysed at full-text level; one additional source was unavailable. One evidence-backed potential gap candidate was generated from explicit author-reported limitations.',
    corpus_note: EVIDENCE_NOTE,
    retrieved_at: '2026-01-02T10:00:05Z',
    completed_at: '2026-01-02T10:00:04Z',
    providers_requested: ['openalex', 'crossref'],
    provider_statuses: makeReportProviderStatuses(),
    provider_errors: [
      { provider: 'crossref', message: 'Crossref was rate limited (HTTP 429).' },
    ],
    papers: [makePaper()],
    themes: [
      {
        id: 'theme-1',
        label: 'Evidence synthesis',
        paper_count: 1,
        paper_ids: ['openalex:W1'],
        terms: ['evidence', 'synthesis'],
        basis: 'Recurring terms in the retrieved metadata.',
        explanation: 'Observed in 1 of 1 retrieved paper(s) via topic metadata; this is not a claim about the wider literature.',
        share: 1,
        recurring: false,
      },
    ],
    coverage: makeCoverage(),
    coverage_analysis: makeCoverageAnalysis(),
    evidence: [makeEvidence()],
    limitations: [makeEvidence()],
    future_work: [],
    gaps: [makeGap()],
    questions: [makeQuestion()],
    ai_theme_interpretations: [],
    ai_future_work_interpretations: [],
    ai: {
      requested: false,
      checked: false,
      available: null,
      used: false,
      model: '',
      status: 'not_requested',
      details: 'Optional local AI synthesis was not requested.',
      error: null,
      suggestion_count: 0,
      question_count: 0,
      theme_interpretation_count: 0,
      future_work_interpretation_count: 0,
      rejected_claims: [],
    },
    ...overrides,
  };
}
