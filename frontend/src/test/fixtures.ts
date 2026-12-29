import type {
  ComparisonField,
  ContradictionFinding,
  CrossPaperSummary,
  GapAICrossPaperInterpretation,
  GapCoverage,
  GapCoverageAnalysis,
  GapEvidenceExcerpt,
  GapFinding,
  GapPaperRecord,
  GapProviderHealth,
  GapProviderStatus,
  GapQuestion,
  GapValidation,
  PaperComparison,
  PublicResearchAnalysis,
  RejectedContradiction,
  ValidatedGap,
  ValidationCriterion,
} from '../types';

export const CROSS_PAPER_NOTE =
  'Cross-paper comparison, contradiction signals and gap validation reflect only the retrieved corpus and accessible excerpts. Fields not reported are marked Unknown and are not evidence of absence.';

export const CROSS_PAPER_METHOD_NOTE =
  'Deterministic sentence-cue extraction and lexical stance comparison over retrieved metadata and accessible full text. Wording-only differences are rejected as contradictions.';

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

export function makeComparisonField(
  overrides: Partial<ComparisonField> = {}
): ComparisonField {
  return {
    key: 'objectives',
    label: 'Objectives',
    value: 'Unknown',
    status: 'unknown',
    basis: 'not_reported',
    evidence: [],
    note:
      'Not reported in the retrieved metadata or accessible full text; recorded as Unknown and not treated as evidence of absence.',
    ...overrides,
  };
}

export function makePaperComparison(
  overrides: Partial<PaperComparison> = {}
): PaperComparison {
  const paper = makePaper();
  return {
    paper_id: paper.id,
    title: paper.title,
    year: paper.publication_year,
    authors: paper.authors,
    doi: paper.doi,
    journal: paper.journal,
    source: paper.source,
    providers: paper.providers,
    canonical_url: paper.url,
    access_level: paper.analysis_level,
    evidence_excerpt_count: 1,
    objectives: makeComparisonField({
      value: 'Evaluate provenance-preserving extraction of research limitations.',
      status: 'reported',
      basis: 'title_abstract',
      evidence: [makeEvidence()],
      note: 'Observed in the retrieved abstract.',
    }),
    research_questions: makeComparisonField({
      key: 'research_questions',
      label: 'Research questions',
      value: 'How can evidence grounding support research gap analysis?',
      status: 'reported',
      basis: 'title_abstract',
      evidence: [makeEvidence()],
      note: 'Observed in the retrieved abstract.',
    }),
    methodology: makeComparisonField({
      key: 'methodology',
      label: 'Methodology',
      value: 'Systematic literature review and lexical sentence analysis.',
      status: 'reported',
      basis: 'full_text',
      evidence: [makeEvidence()],
      note: 'Observed in accessible full text.',
    }),
    datasets_samples: makeComparisonField({
      key: 'datasets_samples',
      label: 'Datasets / samples',
    }),
    context_geography: makeComparisonField({
      key: 'context_geography',
      label: 'Context / geography',
      value: 'Higher education literature reviews.',
      status: 'reported',
      basis: 'title_abstract',
      evidence: [makeEvidence()],
      note: 'Observed in the retrieved abstract.',
    }),
    findings_conclusions: makeComparisonField({
      key: 'findings_conclusions',
      label: 'Findings / conclusions',
      value: 'Provenance-preserving extraction improves traceability of reported limitations.',
      status: 'reported',
      basis: 'full_text',
      evidence: [makeEvidence()],
      note: 'Observed in accessible full text.',
    }),
    author_limitations: makeComparisonField({
      key: 'author_limitations',
      label: 'Author-reported limitation',
      value: 'The study is limited to English-language open-access papers.',
      status: 'reported',
      basis: 'full_text',
      evidence: [makeEvidence()],
      note: 'Author-reported limitation excerpt.',
    }),
    future_directions: makeComparisonField({
      key: 'future_directions',
      label: 'Author-reported future direction',
      value: 'Unknown',
    }),
    unknown_fields: ['datasets_samples', 'future_directions'],
    note: CROSS_PAPER_NOTE,
    ...overrides,
  };
}

export function makeRejectedContradiction(
  overrides: Partial<RejectedContradiction> = {}
): RejectedContradiction {
  return {
    paper_ids: ['openalex:W1', 'openalex:W2'],
    reason: 'wording_only_same_stance',
    detail:
      'Both excerpts take the same stance using different wording, so this pair is not treated as a contradiction.',
    excerpt_a: 'The study is limited to English-language papers.',
    excerpt_b: 'Only English-language papers were evaluated.',
    ...overrides,
  };
}

export function makeContradiction(
  overrides: Partial<ContradictionFinding> = {}
): ContradictionFinding {
  const supporting = makeEvidence({
    id: 'ev-contradiction-a',
    paper_id: 'openalex:W1',
    paper_title: 'Evidence Grounding in Literature Reviews',
    excerpt: 'Full-text access improved the reporting of study limitations.',
  });
  const opposing = makeEvidence({
    id: 'ev-contradiction-b',
    paper_id: 'openalex:W2',
    paper_title: 'Abstract-only Screening Trial',
    year: 2024,
    excerpt: 'Full-text access did not improve the reporting of study limitations.',
  });
  return {
    id: 'contradiction-1',
    claim: 'Whether full-text access improves reporting of study limitations',
    summary:
      'One retrieved paper reports improvement while another reports no improvement on the shared focus.',
    finding_a: supporting.excerpt,
    finding_b: opposing.excerpt,
    involved_papers: [
      {
        paper_id: supporting.paper_id,
        paper_title: supporting.paper_title,
        doi: supporting.doi,
        providers: supporting.providers,
        canonical_url: supporting.canonical_url,
        year: supporting.year,
        evidence_ids: [supporting.id],
        sections: [supporting.section],
        access_levels: [supporting.access_level],
        extraction_methods: [supporting.extraction_method],
      },
      {
        paper_id: opposing.paper_id,
        paper_title: opposing.paper_title,
        doi: opposing.doi,
        providers: opposing.providers,
        canonical_url: opposing.canonical_url,
        year: 2024,
        evidence_ids: [opposing.id],
        sections: [opposing.section],
        access_levels: [opposing.access_level],
        extraction_methods: [opposing.extraction_method],
      },
    ],
    supporting_excerpts: [supporting],
    opposing_excerpts: [opposing],
    paper_ids: ['openalex:W1', 'openalex:W2'],
    matched_terms: ['full-text', 'access', 'reporting', 'limitations'],
    methodological_differences: [
      'One paper used a controlled trial while the other used a literature review.',
    ],
    contextual_differences: ['Different publication years (2023 vs 2024).'],
    explanation:
      'The opposing findings may reflect methodological and temporal differences; inspect both excerpts before relying on the contradiction.',
    confidence: 'limited',
    confidence_explanation:
      'Based on one opposing excerpt from each of two retrieved papers; confidence is not proof.',
    evidence_coverage: {
      scope: 'retrieved_corpus',
      corpus_size: 3,
      supporting_papers_count: 2,
      supporting_excerpts_count: 2,
      full_text_excerpts: 1,
      abstract_excerpts: 1,
      metadata_excerpts: 0,
      contradictory_evidence_count: 1,
      supporting_paper_ratio: 0.667,
      coverage_label: 'limited',
      note: 'Coverage describes only the retrieved corpus.',
    },
    status: 'potential_contradiction',
    disclaimer:
      'Potential contradiction detected within the retrieved corpus only; it is not proof of global disagreement.',
    ...overrides,
  };
}

export function makeValidationCriterion(
  overrides: Partial<ValidationCriterion> = {}
): ValidationCriterion {
  return {
    key: 'independent_papers',
    label: 'Independent supporting papers >= 2',
    passed: true,
    detail: '3 independent papers supply 3 excerpts.',
    ...overrides,
  };
}

export function makeGapValidation(
  overrides: Partial<GapValidation> = {}
): GapValidation {
  const gap = makeGap();
  const criteria: ValidationCriterion[] = [
    makeValidationCriterion(),
    makeValidationCriterion({
      key: 'evidence_traceability',
      label: 'Evidence quality and traceability',
      detail: 'Traceability strong with full-text and abstract excerpts.',
    }),
    makeValidationCriterion({
      key: 'repeated_signal',
      label: 'Repeated limitation or future-work signal',
      detail: '3 independent papers report the clustered concern.',
    }),
    makeValidationCriterion({
      key: 'contradiction_screen',
      label: 'No mapped contradictory evidence',
      detail: 'No contradiction finding or mapped contradictory excerpt is linked.',
    }),
    makeValidationCriterion({
      key: 'year_coverage',
      label: 'Publication-year coverage',
      detail: 'Reported years: 2021, 2022, 2024 (span 2021-2024).',
    }),
    makeValidationCriterion({
      key: 'method_context_diversity',
      label: 'Observed methodological or contextual diversity',
      detail: 'Observed methods: survey, interview; observed contexts: higher education, secondary school.',
    }),
    makeValidationCriterion({
      key: 'corpus_support',
      label: 'Corpus support ratio',
      detail: '3 of 4 retrieved papers support this candidate (ratio 0.75).',
    }),
  ];
  return {
    gap_id: gap.id,
    gap_title: gap.title,
    gap_kind: 'limitation',
    label: 'Potential gap in the retrieved literature',
    validated: true,
    validation_status: 'validated_in_corpus',
    evidence_strength: 'moderate',
    evidence_strength_explanation:
      'Moderate evidence strength within the retrieved corpus: 3 independent papers, traceable excerpts, years 2021-2024 and no linked contradictory evidence. This is corpus-scoped validation, not proof of global absence.',
    independent_paper_count: 3,
    supporting_excerpt_count: 3,
    full_text_excerpt_count: 2,
    abstract_excerpt_count: 1,
    metadata_excerpt_count: 0,
    repeated_limitation: true,
    contradictory_evidence_count: 0,
    contradiction_finding_count: 0,
    contradictory_paper_count: 0,
    year_span: '2021-2024',
    distinct_years: [2021, 2022, 2024],
    methods_observed: ['survey', 'interview'],
    contexts_observed: ['higher education', 'secondary school'],
    datasets_observed: ['open-access corpus'],
    corpus_support_ratio: 0.75,
    traceability: 'strong',
    criteria,
    conclusion:
      'Validated as a potential gap in the retrieved literature under all corpus-scoped criteria; it is not proof that the topic is absent globally.',
    note: 'Validation uses corpus-scoped criteria only; missing fields remain Unknown.',
    disclaimer:
      'Potential gap in the retrieved literature validated against corpus-scoped evidence criteria; it is not proof that research is absent globally.',
    ...overrides,
  };
}

export function makeValidatedGap(
  overrides: Partial<ValidatedGap> = {}
): ValidatedGap {
  const gap = makeGap();
  const question = makeQuestion({
    gap_id: gap.id,
    gap_title: gap.title,
    why_it_matters:
      'Addresses the cited limitation without claiming the gap exists across all literature.',
  });
  return {
    id: 'validated-gap-1',
    gap_id: gap.id,
    title: gap.title,
    label: 'Potential gap in the retrieved literature',
    ai_label: null,
    explanation: gap.description,
    supporting_papers: gap.supporting_papers ?? [],
    supporting_excerpts: gap.evidence,
    contradictions: [],
    contradictory_evidence: [],
    methodological_context:
      'Observed methods: survey, interview. Observed contexts: higher education, secondary school. Observed datasets/samples: open-access corpus. Reported years: 2021, 2022, 2024. Facets not detected remain Unknown.',
    methods_observed: ['survey', 'interview'],
    contexts_observed: ['higher education', 'secondary school'],
    datasets_observed: ['open-access corpus'],
    evidence_strength: 'moderate',
    evidence_strength_explanation:
      'Moderate evidence strength within the retrieved corpus: 3 independent papers, traceable excerpts and no linked contradictory evidence. This is not proof of global absence.',
    research_opportunity:
      'Test whether the author-reported limitation persists under additional methods, contexts, datasets and publication years; verify against a broader literature search.',
    linked_question_ids: [question.id],
    linked_questions: [question],
    why_it_matters:
      'This candidate is supported within the retrieved corpus by 3 independent papers with no linked contradictory evidence; it does not show that the topic is absent globally.',
    validation: makeGapValidation(),
    ai_assisted: false,
    disclaimer:
      'Potential gap in the retrieved literature validated against corpus-scoped evidence criteria; it is not proof that research is absent globally.',
    ...overrides,
  };
}

export function makeCrossPaperSummary(
  overrides: Partial<CrossPaperSummary> = {}
): CrossPaperSummary {
  return {
    scope: 'observed_retrieved_corpus_only',
    papers_compared: 0,
    contradiction_count: 0,
    rejected_wording_only_count: 0,
    gap_validation_count: 0,
    validated_gap_count: 0,
    gaps_with_contradictions: 0,
    note: CROSS_PAPER_NOTE,
    method_note: CROSS_PAPER_METHOD_NOTE,
    ...overrides,
  };
}

export function makeAiCrossPaperInterpretation(
  overrides: Partial<GapAICrossPaperInterpretation> = {}
): GapAICrossPaperInterpretation {
  return {
    id: 'ai-cross-1',
    target_type: 'contradiction',
    target_id: 'contradiction-1',
    interpretation:
      'The two papers may disagree because they used different research designs; verify both cited excerpts before relying on this interpretation.',
    paper_ids: ['openalex:W1', 'openalex:W2'],
    matched_terms: ['full-text', 'access', 'limitations'],
    origin: 'ai_assisted_interpretation',
    ai_assisted: true,
    disclaimer:
      'AI-assisted interpretation of cross-paper evidence in the retrieved corpus only; it is not a finding or evidence of a global gap or contradiction.',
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
    paper_comparisons: [],
    contradictions: [],
    rejected_contradiction_candidates: [],
    gap_validations: [],
    validated_gaps: [],
    cross_paper_summary: makeCrossPaperSummary(),
    cross_paper_note: CROSS_PAPER_NOTE,
    cross_paper_method_note: CROSS_PAPER_METHOD_NOTE,
    ai_theme_interpretations: [],
    ai_future_work_interpretations: [],
    ai_cross_paper_interpretations: [],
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
      cross_paper_interpretation_count: 0,
      rejected_claims: [],
    },
    ...overrides,
  };
}
