import type {
  GapAnalysisRecord,
  ProjectWorkspaceData,
  ResearchProject,
  SavedPaper,
  WorkspaceTask,
} from '../types/workspace';
import { makeEvidence, makeGap, makeQuestion, makeResult } from './fixtures';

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
