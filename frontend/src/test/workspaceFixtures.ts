import type {
  GapAnalysisRecord,
  ProjectWorkspaceData,
  ResearchProject,
  SavedPaper,
  WorkspaceTask,
} from '../types/workspace';
import {
  CROSS_PAPER_METHOD_NOTE,
  CROSS_PAPER_NOTE,
  makeAiCrossPaperInterpretation,
  makeComparisonField,
  makeContradiction,
  makeCrossPaperSummary,
  makeEvidence,
  makeGap,
  makeGapValidation,
  makePaper,
  makePaperComparison,
  makeQuestion,
  makeRejectedContradiction,
  makeResult,
  makeValidatedGap,
  makeValidationCriterion,
} from './fixtures';

export function makeProject(overrides: Partial<ResearchProject> = {}): ResearchProject {
  return {
    id: 'proj-1',
    title: 'Evidence access and gap verification',
    description: 'Scope notes for the study.',
    research_domain: 'Education Technology',
    academic_discipline: 'Information Science',
    research_objective: 'Evaluate how full-text access affects evidence-grounded gap analysis.',
    objectives: ['Map author-reported limitations'],
    research_questions: ['How does full-text access affect reported limitations?'],
    keywords: ['evidence', 'gap verification'],
    status: 'Research in Progress',
    progress: 25,
    research_stage: 'Literature discovery',
    year_from: 2018,
    year_to: 2026,
    createdAt: '2026-01-01T09:00:00Z',
    updatedAt: '2026-01-04T12:00:00Z',
    ...overrides,
  };
}

export function makeSavedPaper(overrides: Partial<SavedPaper> = {}): SavedPaper {
  return {
    id: 'paper-1',
    title: 'Full-text access and reported limitations',
    abstract: 'An abstract about full-text access.',
    authors: ['Ada Researcher'],
    publication_year: 2023,
    doi: '10.1000/abc',
    source: 'openalex',
    journal: 'Journal of Evidence',
    citation_count: 7,
    url: 'https://example.org/paper',
    pdf_url: null,
    is_open_access: true,
    topics: ['Evidence synthesis'],
    project_ids: ['proj-1'],
    tags: ['limitations'],
    notes: '',
    is_read: true,
    is_important: false,
    createdAt: '2026-01-02T09:00:00Z',
    updatedAt: '2026-01-02T09:00:00Z',
    ...overrides,
  };
}

export function makeWorkspace(
  overrides: Partial<ProjectWorkspaceData> = {}
): ProjectWorkspaceData {
  return {
    methodology: {
      approach: '',
      design: '',
      variables: '',
      population: '',
      sampling: '',
      data_collection: '',
      analysis: '',
      feasibility_notes: '',
    },
    datasets: [],
    tasks: [],
    milestones: [],
    decisions: [],
    selected_questions: [],
    copilot_threads: [],
    ...overrides,
  };
}

export function makeTask(overrides: Partial<WorkspaceTask> = {}): WorkspaceTask {
  return {
    id: 'task-1',
    title: 'Screen saved papers for limitations',
    description: '',
    stage: 'Literature review',
    priority: 'medium',
    status: 'todo',
    due_date: null,
    notes: '',
    depends_on: [],
    milestone_id: null,
    created_at: '2026-01-03T09:00:00Z',
    updated_at: '2026-01-03T09:00:00Z',
    ...overrides,
  };
}

export function makeLinkedAnalysis(
  overrides: Partial<GapAnalysisRecord> = {},
  projectId = 'proj-1'
): GapAnalysisRecord {
  const base = makeResult({
    id: 'analysis-1',
    createdAt: '2026-01-03T10:00:00Z',
    updatedAt: '2026-01-03T10:00:05Z',
    request: {
      topic: 'Evidence access and gaps',
      research_question: 'How does full-text access affect reported limitations?',
      keywords: ['evidence', 'limitations'],
      domain: 'Education Technology',
      year_from: 2018,
      year_to: 2026,
      max_papers: 10,
      providers: null,
      include_full_text: true,
      project_id: projectId,
    } as GapAnalysisRecord['request'],
  }) as unknown as GapAnalysisRecord;
  return {
    ...base,
    analysis_version: 1,
    ...overrides,
  };
}

/**
 * Builds an analysis whose gap carries one full-text excerpt, one abstract-only
 * truncated excerpt needing verification, contrary evidence and one question.
 */
export function makeEvidenceIntegrityAnalysis(
  projectId = 'proj-1'
): GapAnalysisRecord {
  const truncated = makeEvidence({
    id: 'ev-truncated',
    paper_title: 'Abstract-only study of writing support',
    excerpt: 'The evaluation was limited to one institution and could not be completed…',
    access_level: 'abstract',
    truncated: true,
    year: 2021,
  });
  const contrary = makeEvidence({
    id: 'ev-contrary',
    paper_title: 'Contrary multi-site trial',
    excerpt: 'A multi-site trial reported no such limitation across 12 institutions.',
    access_level: 'full_text',
    truncated: false,
    year: 2024,
  });
  const fullText = makeEvidence({
    id: 'ev-fulltext',
    paper_title: 'Full-text access and reported limitations',
    excerpt: 'The study is limited to English-language open-access papers.',
    access_level: 'full_text',
    truncated: false,
    year: 2023,
  });
  const gap = makeGap({
    id: 'gap-1',
    evidence: [fullText, truncated],
    contradictory_evidence: [
      {
        evidence: contrary,
        reason: 'The multi-site trial documents the practice this gap treats as unstudied.',
        matched_terms: ['multi-site'],
        note: 'Contrary author-reported statement.',
      },
    ],
  });
  const question = makeQuestion({
    id: 'q-1',
    question:
      'How does full-text access affect the reporting of study limitations in open-access education technology reviews?',
    gap_id: gap.id,
    gap_title: gap.title,
    evidence: [fullText],
  });
  const base = makeLinkedAnalysis({}, projectId);
  return {
    ...base,
    evidence: [fullText],
    limitations: [fullText],
    gaps: [gap],
    questions: [question],
  };
}

/**
 * Builds an analysis with structured comparisons (including a metadata-only
 * record), a potential contradiction, a wording-only rejection, a validated
 * gap with linked question and a validated AI cross-paper interpretation.
 */
export function makeCrossPaperAnalysis(
  projectId = 'proj-1'
): GapAnalysisRecord {
  const base = makeEvidenceIntegrityAnalysis(projectId);
  const primaryGap = makeGap({
    id: 'gap-1',
    evidence: [makeEvidence()],
    contradictory_evidence: [],
  });
  const secondPaper = makePaper({
    id: 'openalex:W2',
    title: 'Abstract-only Screening Trial',
    abstract: 'A screening trial reporting no improvement in limitation reporting.',
    publication_year: 2024,
    doi: '10.1000/xyz',
    url: 'https://example.org/paper-2',
    pdf_url: null,
    analysis_level: 'abstract',
    abstract_available: true,
    full_text_attempted: false,
    full_text_status: 'not_retrieved',
    evidence_count: 1,
  });
  const metadataPaper = makePaper({
    id: 'metadata:CP4',
    title: 'Metadata-only record with no abstract',
    abstract: null,
    publication_year: null,
    doi: null,
    url: null,
    pdf_url: null,
    analysis_level: 'metadata',
    abstract_available: false,
    full_text_attempted: false,
    full_text_status: 'not_attempted',
    full_text_source: null,
    full_text_format: null,
    full_text_chars: 0,
    evidence_count: 0,
  });
  const comparisonA = makePaperComparison();
  const comparisonB = makePaperComparison({
    paper_id: secondPaper.id,
    title: secondPaper.title,
    year: secondPaper.publication_year,
    authors: secondPaper.authors,
    doi: secondPaper.doi,
    journal: secondPaper.journal,
    source: secondPaper.source,
    providers: secondPaper.providers,
    canonical_url: secondPaper.url,
    access_level: secondPaper.analysis_level,
    objectives: makeComparisonField({
      key: 'objectives',
      label: 'Objectives',
      value: 'Assess whether full-text access changes reported limitations.',
      status: 'reported',
      basis: 'title_abstract',
      evidence: [
        makeEvidence({
          id: 'ev-w2',
          paper_id: secondPaper.id,
          paper_title: secondPaper.title,
          year: 2024,
          excerpt: 'We assess whether full-text access changes reported limitations.',
        }),
      ],
    }),
    datasets_samples: makeComparisonField({
      key: 'datasets_samples',
      label: 'Datasets / samples',
      value: 'Unknown',
    }),
    future_directions: makeComparisonField({
      key: 'future_directions',
      label: 'Author-reported future direction',
      value: 'Unknown',
    }),
    unknown_fields: ['datasets_samples', 'future_directions'],
  });
  const comparisonC = makePaperComparison({
    paper_id: metadataPaper.id,
    title: metadataPaper.title,
    year: null,
    authors: metadataPaper.authors,
    doi: null,
    journal: null,
    source: metadataPaper.source,
    providers: metadataPaper.providers,
    canonical_url: null,
    access_level: metadataPaper.analysis_level,
    evidence_excerpt_count: 0,
    objectives: makeComparisonField({ key: 'objectives', label: 'Objectives' }),
    research_questions: makeComparisonField({
      key: 'research_questions',
      label: 'Research questions',
    }),
    methodology: makeComparisonField({ key: 'methodology', label: 'Methodology' }),
    datasets_samples: makeComparisonField({
      key: 'datasets_samples',
      label: 'Datasets / samples',
    }),
    context_geography: makeComparisonField({
      key: 'context_geography',
      label: 'Context / geography',
    }),
    findings_conclusions: makeComparisonField({
      key: 'findings_conclusions',
      label: 'Findings / conclusions',
    }),
    author_limitations: makeComparisonField({
      key: 'author_limitations',
      label: 'Author-reported limitation',
    }),
    future_directions: makeComparisonField({
      key: 'future_directions',
      label: 'Author-reported future direction',
    }),
    unknown_fields: [
      'objectives',
      'research_questions',
      'methodology',
      'datasets_samples',
      'context_geography',
      'findings_conclusions',
      'author_limitations',
      'future_directions',
    ],
  });
  const contradiction = makeContradiction();
  const validation = makeGapValidation({
    gap_id: primaryGap.id,
    gap_title: primaryGap.title,
  });
  const validatedGap = makeValidatedGap({
    gap_id: primaryGap.id,
    title: primaryGap.title,
    explanation: primaryGap.description,
    supporting_excerpts: primaryGap.evidence,
    supporting_papers: primaryGap.supporting_papers ?? [],
    linked_question_ids: [base.questions[0].id],
    linked_questions: [base.questions[0]],
    validation,
  });
  const weakValidation = makeGapValidation({
    gap_id: 'gap-2',
    gap_title: 'Author-reported limitation: Single-journal sample',
    validated: false,
    validation_status: 'weak_evidence',
    evidence_strength: 'limited',
    independent_paper_count: 1,
    supporting_excerpt_count: 1,
    full_text_excerpt_count: 1,
    abstract_excerpt_count: 0,
    corpus_support_ratio: 0.33,
    traceability: 'strong',
    evidence_strength_explanation:
      'Limited evidence strength within the retrieved corpus: only 1 independent paper supports this candidate, so cross-paper validation is insufficient. This is not proof of global absence.',
    criteria: [
      makeValidationCriterion({
        key: 'independent_papers',
        label: 'Independent supporting papers >= 2',
        passed: false,
        detail: '1 independent paper supplies 1 excerpt.',
      }),
      makeValidationCriterion({
        key: 'corpus_support',
        label: 'Corpus support ratio',
        passed: false,
        detail: '1 of 3 retrieved papers supports this candidate (ratio 0.33).',
      }),
    ],
    conclusion:
      'Not validated across the retrieved corpus: only 1 independent paper supports this candidate, so it remains weak evidence rather than a validated gap.',
  });
  return {
    ...base,
    papers: [base.papers[0], secondPaper, metadataPaper],
    gaps: [primaryGap],
    questions: base.questions,
    paper_comparisons: [comparisonA, comparisonB, comparisonC],
    contradictions: [contradiction],
    rejected_contradiction_candidates: [makeRejectedContradiction()],
    gap_validations: [validation, weakValidation],
    validated_gaps: [validatedGap],
    cross_paper_summary: makeCrossPaperSummary({
      papers_compared: 3,
      contradiction_count: 1,
      rejected_wording_only_count: 1,
      gap_validation_count: 2,
      validated_gap_count: 1,
      gaps_with_contradictions: 0,
    }),
    cross_paper_note: CROSS_PAPER_NOTE,
    cross_paper_method_note: CROSS_PAPER_METHOD_NOTE,
    ai_cross_paper_interpretations: [makeAiCrossPaperInterpretation()],
    ai: {
      ...base.ai,
      requested: true,
      checked: true,
      available: true,
      used: true,
      model: 'local-test-model',
      status: 'used',
      details: 'Optional local AI interpretation validated against the cited findings.',
      cross_paper_interpretation_count: 1,
    },
  };
}
