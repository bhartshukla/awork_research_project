import axios from 'axios';
import type {
  AIResponse,
  AIStatus,
  ActivityRecord,
  CitationResponse,
  DatasetCandidate,
  DecisionRecord,
  GapAnalysisRecord,
  GapAnalysisRequestPayload,
  GapAnalysisSummary,
  MethodologyRequest,
  MethodologyResponse,
  ProjectPayload,
  SampleSizeRequest,
  SampleSizeResponse,
  ProjectWorkspaceData,
  ProjectWorkspaceResponse,
  ProviderHealth,
  QuestionBuilderRequest,
  QuestionBuilderResponse,
  QuestionEvaluation,
  QuestionRefinementRequest,
  QuestionRefinementResponse,
  QuestionSaveResponse,
  ResearchNote,
  ResearchProject,
  ResearchReportRecord,
  ResearchQuestion,
  SavedPaper,
  SavedPaperPayload,
  SavedQuestionCreate,
  SavedQuestionResponse,
  SearchResponse,
  SelectedQuestion,
  WorkspaceExport,
  WorkspaceMilestone,
  WorkspaceTask,
} from '../types/workspace';
import { workspaceAuthHeader } from './workspaceIdentity';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export const workspaceHttp = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
});

workspaceHttp.interceptors.request.use((config) => {
  config.headers = config.headers ?? {};
  config.headers.Authorization = workspaceAuthHeader();
  return config;
});

export function workspaceErrorMessage(
  error: unknown,
  fallback = 'The workspace service could not complete this request.'
): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { error?: { message?: string } | string; detail?: unknown; message?: string }
      | undefined;
    if (typeof data?.error === 'string' && data.error) return data.error;
    if (data?.error && typeof data.error === 'object' && data.error.message) {
      return data.error.message;
    }
    if (typeof data?.detail === 'string' && data.detail) return data.detail;
    if (Array.isArray(data?.detail)) {
      const messages = data.detail
        .map((item) =>
          item && typeof item === 'object' && 'msg' in item
            ? String((item as { msg?: unknown }).msg ?? '')
            : ''
        )
        .filter(Boolean);
      if (messages.length > 0) return messages.join('; ');
    }
    if (!error.response) {
      return 'Unable to reach the workspace service. Check that the backend is running and try again.';
    }
    if (error.response.status === 401 || error.response.status === 403) {
      if (error.response.status === 403) {
        return 'This record belongs to another workspace identity and cannot be accessed.';
      }
      return 'This workspace session is not authorized. In production, configure authentication; in local development, run the backend in non-production mode.';
    }
    if (error.response.status === 429) {
      return 'Too many requests right now. Please wait briefly and try again.';
    }
    return error.message || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

const enc = encodeURIComponent;

export const workspaceApi = {
  async getMe() {
    return (await workspaceHttp.get('/auth/me')).data as {
      uid: string;
      email?: string;
      name?: string;
      is_dev_user: boolean;
    };
  },

  async listProjects(): Promise<ResearchProject[]> {
    return (await workspaceHttp.get('/projects')).data;
  },
  async getProject(projectId: string): Promise<ResearchProject> {
    return (await workspaceHttp.get(`/projects/${enc(projectId)}`)).data;
  },
  async createProject(payload: ProjectPayload): Promise<ResearchProject> {
    return (await workspaceHttp.post('/projects', payload)).data;
  },
  async updateProject(
    projectId: string,
    payload: Partial<ProjectPayload>
  ): Promise<ResearchProject> {
    return (await workspaceHttp.patch(`/projects/${enc(projectId)}`, payload)).data;
  },
  async deleteProject(projectId: string): Promise<void> {
    await workspaceHttp.delete(`/projects/${enc(projectId)}`);
  },

  async getProjectWorkspace(projectId: string): Promise<ProjectWorkspaceResponse> {
    return (await workspaceHttp.get(`/projects/${enc(projectId)}/workspace`)).data;
  },
  async saveProjectWorkspace(
    projectId: string,
    data: ProjectWorkspaceData
  ): Promise<ProjectWorkspaceResponse> {
    return (await workspaceHttp.put(`/projects/${enc(projectId)}/workspace`, data)).data;
  },

  async listPapers(): Promise<SavedPaper[]> {
    return (await workspaceHttp.get('/papers')).data;
  },
  async savePaper(payload: SavedPaperPayload): Promise<SavedPaper> {
    return (await workspaceHttp.post('/papers', payload)).data;
  },
  async updatePaper(
    paperId: string,
    payload: Partial<SavedPaperPayload>
  ): Promise<SavedPaper> {
    return (await workspaceHttp.patch(`/papers/${enc(paperId)}`, payload)).data;
  },
  async deletePaper(paperId: string): Promise<void> {
    await workspaceHttp.delete(`/papers/${enc(paperId)}`);
  },

  async listNotes(): Promise<ResearchNote[]> {
    return (await workspaceHttp.get('/notes')).data;
  },
  async createNote(payload: Partial<ResearchNote>): Promise<ResearchNote> {
    return (await workspaceHttp.post('/notes', payload)).data;
  },
  async updateNote(
    noteId: string,
    payload: Partial<ResearchNote>
  ): Promise<ResearchNote> {
    return (await workspaceHttp.patch(`/notes/${enc(noteId)}`, payload)).data;
  },
  async deleteNote(noteId: string): Promise<void> {
    await workspaceHttp.delete(`/notes/${enc(noteId)}`);
  },

  async listReports(): Promise<ResearchReportRecord[]> {
    return (await workspaceHttp.get('/reports')).data;
  },
  async createReport(payload: Partial<ResearchReportRecord>): Promise<ResearchReportRecord> {
    return (await workspaceHttp.post('/reports', payload)).data;
  },
  async updateReport(
    reportId: string,
    payload: Partial<ResearchReportRecord>
  ): Promise<ResearchReportRecord> {
    return (await workspaceHttp.patch(`/reports/${enc(reportId)}`, payload)).data;
  },
  async deleteReport(reportId: string): Promise<void> {
    await workspaceHttp.delete(`/reports/${enc(reportId)}`);
  },

  async listGapAnalyses(): Promise<GapAnalysisSummary[]> {
    return (await workspaceHttp.get('/gap-explorer/analyses')).data;
  },
  async getGapAnalysis(analysisId: string): Promise<GapAnalysisRecord> {
    return (await workspaceHttp.get(`/gap-explorer/analyses/${enc(analysisId)}`)).data;
  },
  async startGapAnalysis(payload: GapAnalysisRequestPayload): Promise<GapAnalysisRecord> {
    return (
      await workspaceHttp.post('/gap-explorer/analyses', payload, { timeout: 150000 })
    ).data;
  },
  async refreshGapAnalysis(analysisId: string): Promise<GapAnalysisRecord> {
    return (
      await workspaceHttp.post(`/gap-explorer/analyses/${enc(analysisId)}/refresh`, undefined, {
        timeout: 150000,
      })
    ).data;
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
    return (
      await workspaceHttp.post(`/gap-explorer/analyses/${enc(analysisId)}/save-notes`, payload)
    ).data as { analysis_id: string; note: ResearchNote; saved_finding_ids: string[] };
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
    return (
      await workspaceHttp.post(
        `/gap-explorer/analyses/${enc(analysisId)}/create-report`,
        payload
      )
    ).data as { analysis_id: string; report: ResearchReportRecord; supported_finding_ids: string[] };
  },
  async providerHealth(probe = false): Promise<ProviderHealth> {
    return (
      await workspaceHttp.get('/gap-explorer/providers/health', { params: { probe } })
    ).data;
  },

  async listProviders(): Promise<
    { id: string; name: string; description?: string; configured?: boolean; state?: string }[]
  > {
    return (await workspaceHttp.get('/research/providers')).data.providers ?? [];
  },
  async searchPapers(params: {
    q: string;
    providers?: string;
    year_from?: number;
    year_to?: number;
    author?: string;
    topic?: string;
    open_access?: boolean;
    sort?: 'relevance' | 'year_desc' | 'citations_desc';
    page?: number;
    page_size?: number;
  }): Promise<SearchResponse> {
    return (await workspaceHttp.get('/research/search', { params })).data;
  },

  async aiStatus(): Promise<AIStatus> {
    return (await workspaceHttp.get('/ai/status')).data;
  },
  async aiChat(payload: {
    messages: { role: 'user' | 'assistant' | 'system'; content: string }[];
    context_text?: string | null;
    paper_title?: string | null;
    task_type?: string;
  }): Promise<AIResponse> {
    return (await workspaceHttp.post('/ai/chat', payload)).data;
  },
  async aiGenerateQuestions(payload: {
    topic: string;
    context?: string | null;
    count?: number;
  }): Promise<AIResponse> {
    return (await workspaceHttp.post('/ai/generate-research-questions', payload)).data;
  },
  async aiLiteratureReview(payload: {
    topic: string;
    papers: {
      id?: string;
      title: string;
      authors?: string[];
      publication_year?: number | null;
      abstract?: string | null;
    }[];
  }): Promise<AIResponse> {
    return (await workspaceHttp.post('/ai/literature-review', payload)).data;
  },

  async listActivity(): Promise<ActivityRecord[]> {
    return (await workspaceHttp.get('/activity')).data;
  },
  async exportWorkspace(): Promise<WorkspaceExport> {
    return (await workspaceHttp.get('/workspace/export')).data;
  },
  async resetWorkspace(): Promise<void> {
    await workspaceHttp.delete('/workspace/reset');
  },

  async generateCitations(payload: {
    paper: {
      title?: string;
      authors?: string[];
      publication_year?: number | null;
      journal?: string | null;
      doi?: string | null;
      url?: string | null;
    };
    styles?: string[];
  }): Promise<CitationResponse> {
    return (await workspaceHttp.post('/citations/generate', payload)).data;
  },
  async lookupDoi(doi: string) {
    return (
      await workspaceHttp.post('/citations/lookup', { doi })
    ).data as {
      id: string;
      title: string;
      abstract?: string | null;
      authors: string[];
      publication_year?: number | null;
      doi?: string | null;
      source: string;
      journal?: string | null;
      url?: string | null;
    };
  },

  async saveGeneratedPlanItems(
    projectId: string,
    current: ProjectWorkspaceData,
    additions: { tasks?: WorkspaceTask[]; milestones?: WorkspaceMilestone[] }
  ): Promise<ProjectWorkspaceResponse> {
    return workspaceApi.saveProjectWorkspace(projectId, {
      ...current,
      tasks: [...current.tasks, ...(additions.tasks ?? [])],
      milestones: [...current.milestones, ...(additions.milestones ?? [])],
    });
  },

  async addDataset(
    projectId: string,
    current: ProjectWorkspaceData,
    dataset: DatasetCandidate
  ): Promise<ProjectWorkspaceResponse> {
    return workspaceApi.saveProjectWorkspace(projectId, {
      ...current,
      datasets: [...current.datasets, dataset],
    });
  },

  async addDecision(
    projectId: string,
    current: ProjectWorkspaceData,
    decision: DecisionRecord
  ): Promise<ProjectWorkspaceResponse> {
    return workspaceApi.saveProjectWorkspace(projectId, {
      ...current,
      decisions: [...current.decisions, decision],
    });
  },

  async addSelectedQuestion(
    projectId: string,
    current: ProjectWorkspaceData,
    question: SelectedQuestion
  ): Promise<ProjectWorkspaceResponse> {
    return workspaceApi.saveProjectWorkspace(projectId, {
      ...current,
      selected_questions: [...current.selected_questions, question],
    });
  },

  async buildQuestions(payload: QuestionBuilderRequest): Promise<QuestionBuilderResponse> {
    return (await workspaceHttp.post('/question-builder/questions', payload)).data;
  },
  async evaluateQuestion(
    question: ResearchQuestion
  ): Promise<QuestionEvaluation> {
    return (await workspaceHttp.post('/question-builder/evaluate', question)).data;
  },
  async refineQuestion(
    payload: QuestionRefinementRequest,
    aiAvailable = false
  ): Promise<QuestionRefinementResponse> {
    return (
      await workspaceHttp.post(
        '/question-builder/refine',
        payload,
        { params: { ai_available: aiAvailable } }
      )
    ).data;
  },
  async listSavedQuestions(): Promise<SavedQuestionResponse[]> {
    return (await workspaceHttp.get('/question-builder/saved')).data.questions ?? [];
  },
  async saveQuestion(payload: SavedQuestionCreate): Promise<QuestionSaveResponse> {
    return (await workspaceHttp.post('/question-builder/saved', payload)).data;
  },
  async updateQuestion(
    questionId: string,
    payload: SavedQuestionCreate
  ): Promise<QuestionSaveResponse> {
    return (await workspaceHttp.patch(`/question-builder/saved/${enc(questionId)}`, payload))
      .data;
  },
  async deleteQuestion(questionId: string): Promise<void> {
    await workspaceHttp.delete(`/question-builder/saved/${enc(questionId)}`);
  },

  async recommendMethodology(payload: MethodologyRequest): Promise<MethodologyResponse> {
    return (await workspaceHttp.post('/methodology/recommend', payload)).data;
  },
  async computeSampleSize(payload: SampleSizeRequest): Promise<SampleSizeResponse> {
    return (await workspaceHttp.post('/methodology/sample-size', payload)).data;
  },
  async listProtocols(): Promise<any[]> {
    return (await workspaceHttp.get('/methodology/protocols')).data;
  },
  async saveProtocol(payload: any): Promise<{ id: string; saved: boolean; message: string }> {
    return (await workspaceHttp.post('/methodology/protocols', payload)).data;
  },
  async updateProtocol(protocolId: string, payload: any): Promise<{ id: string; saved: boolean; message: string }> {
    return (await workspaceHttp.patch(`/methodology/protocols/${enc(protocolId)}`, payload)).data;
  },
  async deleteProtocol(protocolId: string): Promise<void> {
    await workspaceHttp.delete(`/methodology/protocols/${enc(protocolId)}`);
  },
};

export const EMPTY_METHODOLOGY = {
  approach: '',
  design: '',
  variables: '',
  population: '',
  sampling: '',
  data_collection: '',
  analysis: '',
  feasibility_notes: '',
};

export function emptyWorkspaceData(): ProjectWorkspaceData {
  return {
    methodology: { ...EMPTY_METHODOLOGY },
    datasets: [],
    tasks: [],
    milestones: [],
    decisions: [],
    selected_questions: [],
    copilot_threads: [],
  };
}

export function normalizeWorkspace(
  response: Partial<ProjectWorkspaceResponse> | null | undefined
): ProjectWorkspaceData {
  return {
    methodology: { ...EMPTY_METHODOLOGY, ...(response?.methodology ?? {}) },
    datasets: response?.datasets ?? [],
    tasks: (response?.tasks ?? []).map((task) => ({
      ...task,
      depends_on: task.depends_on ?? [],
    })),
    milestones: response?.milestones ?? [],
    decisions: response?.decisions ?? [],
    selected_questions: response?.selected_questions ?? [],
    copilot_threads: response?.copilot_threads ?? [],
  };
}
