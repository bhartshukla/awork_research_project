import type {
  AIResponse,
  AIStatus,
  ActivityRecord,
  CitationResponse,
  GapAnalysisRecord,
  GapAnalysisRequestPayload,
  GapAnalysisSummary,
  ProjectPayload,
  ProjectWorkspaceData,
  ProjectWorkspaceResponse,
  ProviderHealth,
  ResearchNote,
  ResearchProject,
  ResearchReportRecord,
  SavedPaper,
  SavedPaperPayload,
  SearchResponse,
  WorkspaceExport,
} from '../types/workspace';

export interface MockAiChatPayload {
  messages: { role: string; content: string }[];
  context_text?: string | null;
  paper_title?: string | null;
  task_type?: string;
}

export interface MockAiReviewPayload {
  topic: string;
  papers: { id?: string; title: string }[];
}

export interface MockSearchPayload {
  q: string;
  providers?: string | null;
  year_from?: number | null;
  year_to?: number | null;
  author?: string | null;
  open_access?: boolean | null;
  sort?: string | null;
  page?: number | null;
  page_size?: number | null;
}

export interface MockBackendState {
  projects: ResearchProject[];
  papers: SavedPaper[];
  notes: ResearchNote[];
  reports: ResearchReportRecord[];
  gapAnalyses: Record<string, GapAnalysisRecord>;
  workspaces: Record<string, ProjectWorkspaceData>;
  activities: ActivityRecord[];
  aiStatus: AIStatus;
  aiChatHandler: (payload: MockAiChatPayload) => Promise<AIResponse>;
  aiReviewHandler: (payload: MockAiReviewPayload) => Promise<AIResponse>;
  searchResponse: SearchResponse;
  providers: {
    id: string;
    name: string;
    description?: string;
    configured?: boolean;
    state?: string;
    state_label?: string;
  }[];
  failSaveWorkspace: boolean;
  failUpdateProject: boolean;
  failListProjects: boolean;
  failListPapers: boolean;
  calls: string[];
  savedWorkspaces: { projectId: string; data: ProjectWorkspaceData }[];
  lastSearchPayload: MockSearchPayload | null;
  gapAnalysisResult: GapAnalysisRecord | null;
  gapActionError: string | null;
  lastGapPayload: GapAnalysisRequestPayload | null;
  citationResponse: CitationResponse | null;
}

function now(): string {
  return new Date().toISOString();
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function emptyWorkspace(): ProjectWorkspaceData {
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
  };
}

function createState(): MockBackendState {
  return {
    projects: [],
    papers: [],
    notes: [],
    reports: [],
    gapAnalyses: {},
    workspaces: {},
    activities: [],
    aiStatus: {
      available: false,
      model: '',
      details: 'Local AI is off by default.',
    },
    aiChatHandler: async () => ({
      available: false,
      model: '',
      content: '',
      error: 'Local AI is unavailable.',
    }),
    aiReviewHandler: async () => ({
      available: false,
      model: '',
      content: '',
      error: 'Local AI is unavailable.',
    }),
    searchResponse: {
      query: '',
      total: 0,
      page: 1,
      page_size: 10,
      providers_queried: [],
      provider_errors: [],
      results: [],
      has_more: false,
    },
    providers: [],
    failSaveWorkspace: false,
    failUpdateProject: false,
    failListProjects: false,
    failListPapers: false,
    calls: [],
    savedWorkspaces: [],
    lastSearchPayload: null,
    gapAnalysisResult: null,
    gapActionError: null,
    lastGapPayload: null,
    citationResponse: null,
  };
}

export const mockBackend: MockBackendState = createState();

export function resetMockBackend(): void {
  Object.assign(mockBackend, createState());
}

function workspaceResponse(
  projectId: string,
  data: ProjectWorkspaceData
): ProjectWorkspaceResponse {
  return {
    ...clone(data),
    id: `ws-${projectId}`,
    project_id: projectId,
    userId: 'mock-user',
    createdAt: '2026-01-02T10:00:00Z',
    updatedAt: now(),
  };
}

function summaryOf(analysis: GapAnalysisRecord): GapAnalysisSummary {
  return {
    id: analysis.id,
    topic: analysis.request?.topic ?? '',
    research_question: analysis.request?.research_question ?? null,
    status: analysis.status,
    gap_status: analysis.gap_status,
    papers_count: analysis.papers?.length ?? 0,
    gaps_count: analysis.gaps?.length ?? 0,
    questions_count: analysis.questions?.length ?? 0,
    evidence_count: analysis.evidence?.length ?? 0,
    analysis_version: analysis.analysis_version ?? 1,
    retrieved_at: analysis.retrieved_at ?? null,
    createdAt: analysis.createdAt,
    updatedAt: analysis.updatedAt,
    ai_status: analysis.ai?.status ?? 'not_requested',
  };
}

function requireProject(projectId: string): ResearchProject {
  const project = mockBackend.projects.find((item) => item.id === projectId);
  if (!project) throw new Error('Research project not found.');
  return project;
}

export const workspaceApiMock = {
  async getMe() {
    return { uid: 'mock-user', email: 'guest@awork.local', name: 'Guest Researcher', is_dev_user: true };
  },

  async listProjects(): Promise<ResearchProject[]> {
    mockBackend.calls.push('listProjects');
    if (mockBackend.failListProjects) {
      throw new Error('The workspace service is unavailable.');
    }
    return clone(mockBackend.projects);
  },
  async getProject(projectId: string): Promise<ResearchProject> {
    return clone(requireProject(projectId));
  },
  async createProject(payload: ProjectPayload): Promise<ResearchProject> {
    mockBackend.calls.push('createProject');
    const created: ResearchProject = {
      id: `proj-${mockBackend.projects.length + 1}-${Math.random().toString(36).slice(2, 6)}`,
      title: payload.title,
      description: payload.description ?? '',
      research_domain: payload.research_domain ?? '',
      objectives: payload.objectives ?? [],
      research_questions: payload.research_questions ?? [],
      keywords: payload.keywords ?? [],
      status: payload.status ?? 'Planning',
      progress: payload.progress ?? 0,
      research_objective: payload.research_objective ?? '',
      academic_discipline: payload.academic_discipline ?? '',
      year_from: payload.year_from ?? null,
      year_to: payload.year_to ?? null,
      research_stage: payload.research_stage ?? 'Topic selection',
      createdAt: now(),
      updatedAt: now(),
    };
    mockBackend.projects = [created, ...mockBackend.projects];
    return clone(created);
  },
  async updateProject(
    projectId: string,
    payload: Partial<ProjectPayload>
  ): Promise<ResearchProject> {
    mockBackend.calls.push(`updateProject:${projectId}`);
    if (mockBackend.failUpdateProject) throw new Error('Project update failed on the server.');
    const existing = requireProject(projectId);
    const updated: ResearchProject = { ...existing, ...payload, updatedAt: now() };
    mockBackend.projects = mockBackend.projects.map((project) =>
      project.id === projectId ? updated : project
    );
    return clone(updated);
  },
  async deleteProject(projectId: string): Promise<void> {
    mockBackend.calls.push(`deleteProject:${projectId}`);
    requireProject(projectId);
    mockBackend.projects = mockBackend.projects.filter((project) => project.id !== projectId);
    const nextWorkspaces = { ...mockBackend.workspaces };
    delete nextWorkspaces[projectId];
    mockBackend.workspaces = nextWorkspaces;
    mockBackend.papers = mockBackend.papers.map((paper) =>
      paper.project_ids.includes(projectId)
        ? { ...paper, project_ids: paper.project_ids.filter((id) => id !== projectId) }
        : paper
    );
  },

  async getProjectWorkspace(projectId: string): Promise<ProjectWorkspaceResponse> {
    const data = mockBackend.workspaces[projectId] ?? emptyWorkspace();
    return workspaceResponse(projectId, data);
  },
  async saveProjectWorkspace(
    projectId: string,
    data: ProjectWorkspaceData
  ): Promise<ProjectWorkspaceResponse> {
    mockBackend.calls.push(`saveProjectWorkspace:${projectId}`);
    if (mockBackend.failSaveWorkspace) throw new Error('Workspace save failed on the server.');
    requireProject(projectId);
    mockBackend.workspaces = { ...mockBackend.workspaces, [projectId]: clone(data) };
    mockBackend.savedWorkspaces.push({ projectId, data: clone(data) });
    return workspaceResponse(projectId, data);
  },

  async listPapers(): Promise<SavedPaper[]> {
    mockBackend.calls.push('listPapers');
    if (mockBackend.failListPapers) {
      throw new Error('Saved papers endpoint failed.');
    }
    return clone(mockBackend.papers);
  },
  async savePaper(payload: SavedPaperPayload): Promise<SavedPaper> {
    mockBackend.calls.push('savePaper');
    const created: SavedPaper = {
      id: `paper-${mockBackend.papers.length + 1}-${Math.random().toString(36).slice(2, 6)}`,
      title: payload.title,
      abstract: payload.abstract ?? null,
      authors: payload.authors ?? [],
      publication_year: payload.publication_year ?? null,
      doi: payload.doi ?? null,
      source: payload.source ?? 'manual',
      journal: payload.journal ?? null,
      citation_count: payload.citation_count ?? null,
      url: payload.url ?? null,
      pdf_url: payload.pdf_url ?? null,
      is_open_access: payload.is_open_access ?? null,
      topics: payload.topics ?? [],
      project_ids: payload.project_ids ?? [],
      tags: payload.tags ?? [],
      notes: payload.notes ?? '',
      is_read: payload.is_read ?? false,
      is_important: payload.is_important ?? false,
      createdAt: now(),
      updatedAt: now(),
    };
    mockBackend.papers = [created, ...mockBackend.papers];
    return clone(created);
  },
  async updatePaper(
    paperId: string,
    payload: Partial<SavedPaperPayload>
  ): Promise<SavedPaper> {
    mockBackend.calls.push(`updatePaper:${paperId}`);
    const existing = mockBackend.papers.find((paper) => paper.id === paperId);
    if (!existing) throw new Error('Paper not found.');
    const updated: SavedPaper = { ...existing, ...payload, updatedAt: now() };
    mockBackend.papers = mockBackend.papers.map((paper) =>
      paper.id === paperId ? updated : paper
    );
    return clone(updated);
  },
  async deletePaper(paperId: string): Promise<void> {
    mockBackend.papers = mockBackend.papers.filter((paper) => paper.id !== paperId);
  },

  async listNotes(): Promise<ResearchNote[]> {
    mockBackend.calls.push('listNotes');
    return clone(mockBackend.notes);
  },
  async createNote(payload: Partial<ResearchNote>): Promise<ResearchNote> {
    const created: ResearchNote = {
      id: `note-${mockBackend.notes.length + 1}`,
      title: payload.title ?? '',
      content: payload.content ?? '',
      tags: payload.tags ?? [],
      project_id: payload.project_id ?? null,
      paper_id: payload.paper_id ?? null,
      createdAt: now(),
      updatedAt: now(),
    };
    mockBackend.notes = [created, ...mockBackend.notes];
    return clone(created);
  },
  async updateNote(noteId: string, payload: Partial<ResearchNote>): Promise<ResearchNote> {
    const existing = mockBackend.notes.find((note) => note.id === noteId);
    if (!existing) throw new Error('Note not found.');
    const updated = { ...existing, ...payload, updatedAt: now() };
    mockBackend.notes = mockBackend.notes.map((note) => (note.id === noteId ? updated : note));
    return clone(updated);
  },
  async deleteNote(noteId: string): Promise<void> {
    mockBackend.notes = mockBackend.notes.filter((note) => note.id !== noteId);
  },

  async listReports(): Promise<ResearchReportRecord[]> {
    mockBackend.calls.push('listReports');
    return clone(mockBackend.reports);
  },
  async createReport(payload: Partial<ResearchReportRecord>): Promise<ResearchReportRecord> {
    const created: ResearchReportRecord = {
      id: `report-${mockBackend.reports.length + 1}`,
      title: payload.title ?? 'Untitled report',
      project_id: payload.project_id ?? null,
      paper_ids: payload.paper_ids ?? [],
      selected_sections: payload.selected_sections ?? [],
      sections: payload.sections ?? [],
      references: payload.references ?? [],
      createdAt: now(),
      updatedAt: now(),
    };
    mockBackend.reports = [created, ...mockBackend.reports];
    return clone(created);
  },
  async updateReport(
    reportId: string,
    payload: Partial<ResearchReportRecord>
  ): Promise<ResearchReportRecord> {
    const existing = mockBackend.reports.find((report) => report.id === reportId);
    if (!existing) throw new Error('Report not found.');
    const updated = { ...existing, ...payload, updatedAt: now() };
    mockBackend.reports = mockBackend.reports.map((report) =>
      report.id === reportId ? updated : report
    );
    return clone(updated);
  },
  async deleteReport(reportId: string): Promise<void> {
    mockBackend.reports = mockBackend.reports.filter((report) => report.id !== reportId);
  },

  async listGapAnalyses(): Promise<GapAnalysisSummary[]> {
    mockBackend.calls.push('listGapAnalyses');
    return Object.values(mockBackend.gapAnalyses).map(summaryOf);
  },
  async getGapAnalysis(analysisId: string): Promise<GapAnalysisRecord> {
    const record = mockBackend.gapAnalyses[analysisId];
    if (!record) throw new Error('Gap analysis not found.');
    return clone(record);
  },
  async startGapAnalysis(payload: GapAnalysisRequestPayload): Promise<GapAnalysisRecord> {
    mockBackend.calls.push(`startGapAnalysis:${payload.topic}`);
    mockBackend.lastGapPayload = clone(payload);
    if (mockBackend.gapActionError) throw new Error(mockBackend.gapActionError);
    if (!mockBackend.gapAnalysisResult) {
      throw new Error('Gap analysis is not available in this mocked test.');
    }
    const fixture = mockBackend.gapAnalysisResult;
    const record: GapAnalysisRecord = clone({
      ...fixture,
      request: {
        ...fixture.request,
        topic: payload.topic,
        research_question: payload.research_question ?? null,
        keywords: payload.keywords ?? [],
        domain: payload.domain ?? null,
        year_from: payload.year_from ?? null,
        year_to: payload.year_to ?? null,
        max_papers: payload.max_papers ?? fixture.request.max_papers,
        providers: payload.providers ?? null,
        include_full_text: payload.include_full_text ?? true,
        project_id: payload.project_id ?? null,
      },
    });
    mockBackend.gapAnalyses = { ...mockBackend.gapAnalyses, [record.id]: record };
    return clone(record);
  },
  async refreshGapAnalysis(analysisId: string): Promise<GapAnalysisRecord> {
    mockBackend.calls.push(`refreshGapAnalysis:${analysisId}`);
    if (mockBackend.gapActionError) throw new Error(mockBackend.gapActionError);
    const fixture =
      mockBackend.gapAnalyses[analysisId] ?? mockBackend.gapAnalysisResult;
    if (!fixture) {
      throw new Error('Gap analysis refresh is not available in this mocked test.');
    }
    const refreshed: GapAnalysisRecord = clone({
      ...fixture,
      refresh_count: (fixture.refresh_count ?? 0) + 1,
      updatedAt: now(),
    });
    mockBackend.gapAnalyses = { ...mockBackend.gapAnalyses, [analysisId]: refreshed };
    return clone(refreshed);
  },
  async saveGapFindings(
    analysisId: string,
    payload: {
      finding_ids?: string[];
      include_questions?: boolean;
      title?: string;
      project_id?: string | null;
    }
  ) {
    mockBackend.calls.push(`saveGapFindings:${analysisId}`);
    const record = mockBackend.gapAnalyses[analysisId];
    if (!record) throw new Error('Gap analysis not found.');
    if (mockBackend.gapActionError) throw new Error(mockBackend.gapActionError);
    const note: ResearchNote = {
      id: `note-${mockBackend.notes.length + 1}`,
      title: payload.title ?? 'Gap analysis findings',
      content: (record.gaps ?? []).map((gap) => `${gap.title}: ${gap.description}`).join('\n\n'),
      tags: ['gap-analysis'],
      project_id: payload.project_id ?? null,
      paper_id: null,
      createdAt: now(),
      updatedAt: now(),
    };
    mockBackend.notes = [note, ...mockBackend.notes];
    return {
      analysis_id: analysisId,
      note: clone(note),
      saved_finding_ids: clone(payload.finding_ids ?? []),
    };
  },
  async createReportFromGap(
    analysisId: string,
    payload: {
      finding_ids?: string[];
      include_questions?: boolean;
      title?: string;
      project_id?: string | null;
    }
  ) {
    mockBackend.calls.push(`createReportFromGap:${analysisId}`);
    const record = mockBackend.gapAnalyses[analysisId];
    if (!record) throw new Error('Gap analysis not found.');
    if (mockBackend.gapActionError) throw new Error(mockBackend.gapActionError);
    const report: ResearchReportRecord = {
      id: `report-${mockBackend.reports.length + 1}`,
      title: payload.title ?? 'Gap analysis report',
      project_id: payload.project_id ?? null,
      paper_ids: (record.papers ?? []).map((paper) => paper.id),
      selected_sections: [],
      sections: [],
      references: [],
      createdAt: now(),
      updatedAt: now(),
    };
    mockBackend.reports = [report, ...mockBackend.reports];
    return {
      analysis_id: analysisId,
      report: clone(report),
      supported_finding_ids: clone(payload.finding_ids ?? []),
    };
  },
  async providerHealth(): Promise<ProviderHealth> {
    return {
      checked_at: now(),
      probed: false,
      providers: [],
      ai: { available: mockBackend.aiStatus.available, model: mockBackend.aiStatus.model, details: '' },
      states: {},
      note: 'Providers are not probed in this mocked test.',
    };
  },

  async listProviders() {
    return clone(mockBackend.providers);
  },
  async searchPapers(payload: MockSearchPayload): Promise<SearchResponse> {
    mockBackend.calls.push('searchPapers');
    mockBackend.lastSearchPayload = clone(payload);
    return clone(mockBackend.searchResponse);
  },

  async aiStatus(): Promise<AIStatus> {
    mockBackend.calls.push('aiStatus');
    return clone(mockBackend.aiStatus);
  },
  async aiChat(payload: MockAiChatPayload): Promise<AIResponse> {
    mockBackend.calls.push(`aiChat:${payload.task_type ?? 'general'}`);
    return mockBackend.aiChatHandler(payload);
  },
  async aiGenerateQuestions(): Promise<AIResponse> {
    mockBackend.calls.push('aiGenerateQuestions');
    return { available: false, model: '', content: '', error: 'Local AI is unavailable.' };
  },
  async aiLiteratureReview(payload: MockAiReviewPayload): Promise<AIResponse> {
    mockBackend.calls.push('aiLiteratureReview');
    return mockBackend.aiReviewHandler(payload);
  },

  async listActivity(): Promise<ActivityRecord[]> {
    mockBackend.calls.push('listActivity');
    return clone(mockBackend.activities);
  },
  async exportWorkspace(): Promise<WorkspaceExport> {
    mockBackend.calls.push('exportWorkspace');
    const analyses = Object.values(mockBackend.gapAnalyses);
    const workspaces = Object.entries(mockBackend.workspaces).map(([projectId, data]) =>
      workspaceResponse(projectId, data)
    );
    return clone({
      projects: mockBackend.projects,
      papers: mockBackend.papers,
      notes: mockBackend.notes,
      reports: mockBackend.reports,
      analyses,
      gap_analyses: analyses,
      project_workspaces: workspaces,
      activity: mockBackend.activities,
    });
  },
  async resetWorkspace(): Promise<void> {
    mockBackend.calls.push('resetWorkspace');
    mockBackend.projects = [];
    mockBackend.papers = [];
    mockBackend.notes = [];
    mockBackend.reports = [];
    mockBackend.gapAnalyses = {};
    mockBackend.workspaces = {};
    mockBackend.activities = [];
  },

  async generateCitations(): Promise<CitationResponse> {
    mockBackend.calls.push('generateCitations');
    return clone(
      mockBackend.citationResponse ?? {
        citations: [],
        warnings: ['Citation generation is not configured in this test.'],
      }
    );
  },
  async lookupDoi() {
    throw new Error('DOI lookup is not available in this mocked test.');
  },
};

export interface MockSeedOptions {
  projects?: ResearchProject[];
  papers?: SavedPaper[];
  notes?: ResearchNote[];
  reports?: ResearchReportRecord[];
  analyses?: GapAnalysisRecord[];
  workspaces?: Record<string, ProjectWorkspaceData>;
  activities?: ActivityRecord[];
  aiAvailable?: boolean;
  aiChatHandler?: MockBackendState['aiChatHandler'];
  aiReviewHandler?: MockBackendState['aiReviewHandler'];
  providers?: MockBackendState['providers'];
  searchResponse?: SearchResponse;
  gapAnalysisResult?: GapAnalysisRecord | null;
  gapActionError?: string | null;
  citationResponse?: CitationResponse | null;
}

export function seedMockBackend(options: MockSeedOptions = {}): void {
  resetMockBackend();
  mockBackend.projects = options.projects ?? [];
  mockBackend.papers = options.papers ?? [];
  mockBackend.notes = options.notes ?? [];
  mockBackend.reports = options.reports ?? [];
  mockBackend.gapAnalyses = Object.fromEntries(
    (options.analyses ?? []).map((analysis) => [analysis.id, analysis])
  );
  mockBackend.workspaces = options.workspaces ?? {};
  mockBackend.activities = options.activities ?? [];
  mockBackend.providers = options.providers ?? [];
  if (options.searchResponse) mockBackend.searchResponse = options.searchResponse;
  mockBackend.aiStatus = options.aiAvailable
    ? { available: true, model: 'local-test-model', details: 'Local AI is available in tests.' }
    : { available: false, model: '', details: 'Local AI is off by default.' };
  if (options.aiChatHandler) mockBackend.aiChatHandler = options.aiChatHandler;
  if (options.aiReviewHandler) mockBackend.aiReviewHandler = options.aiReviewHandler;
  mockBackend.gapAnalysisResult = options.gapAnalysisResult ?? null;
  mockBackend.gapActionError = options.gapActionError ?? null;
  mockBackend.citationResponse = options.citationResponse ?? null;
}
