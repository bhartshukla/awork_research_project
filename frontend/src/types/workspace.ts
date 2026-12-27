import type {
  ContradictionFinding,
  CrossPaperSummary,
  GapAICrossPaperInterpretation,
  GapAIFutureWorkInterpretation,
  GapAIStatus,
  GapAIThemeInterpretation,
  GapCoverage,
  GapCoverageAnalysis,
  GapEvidenceExcerpt,
  GapFinding,
  GapPaperRecord,
  GapQuestion,
  GapTheme,
  GapValidation,
  PaperComparison,
  RejectedContradiction,
  ResearchStage,
  ValidatedGap,
} from './index';

export type ProjectStatus =
  | 'Planning'
  | 'Literature Review'
  | 'Research in Progress'
  | 'Analysis'
  | 'Completed'
  | 'Archived';

export interface ResearchProject {
  id: string;
  userId?: string;
  title: string;
  description: string;
  research_domain: string;
  objectives: string[];
  research_questions: string[];
  keywords: string[];
  status: ProjectStatus;
  progress: number;
  research_objective?: string;
  academic_discipline?: string;
  year_from?: number | null;
  year_to?: number | null;
  research_stage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectPayload {
  title: string;
  description?: string;
  research_domain?: string;
  objectives?: string[];
  research_questions?: string[];
  keywords?: string[];
  status?: ProjectStatus;
  progress?: number;
  research_objective?: string;
  academic_discipline?: string;
  year_from?: number | null;
  year_to?: number | null;
  research_stage?: string;
}

export interface SavedPaperBase {
  title: string;
  abstract?: string | null;
  authors: string[];
  publication_year?: number | null;
  doi?: string | null;
  source: string;
  journal?: string | null;
  citation_count?: number | null;
  url?: string | null;
  pdf_url?: string | null;
  is_open_access?: boolean | null;
  topics?: string[];
  project_ids: string[];
  tags: string[];
  notes: string;
  is_read?: boolean;
  is_important?: boolean;
}

export interface SavedPaper extends SavedPaperBase {
  id: string;
  userId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavedPaperPayload {
  title: string;
  abstract?: string | null;
  authors?: string[];
  publication_year?: number | null;
  doi?: string | null;
  source?: string;
  journal?: string | null;
  citation_count?: number | null;
  url?: string | null;
  pdf_url?: string | null;
  is_open_access?: boolean | null;
  topics?: string[];
  project_ids?: string[];
  tags?: string[];
  notes?: string;
  is_read?: boolean;
  is_important?: boolean;
}

export interface ResearchNote {
  id: string;
  userId?: string;
  title: string;
  content: string;
  tags: string[];
  project_id?: string | null;
  paper_id?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReportSection {
  key: string;
  title: string;
  content: string;
  is_ai_draft: boolean;
}

export interface ResearchReportRecord {
  id: string;
  userId?: string;
  title: string;
  project_id?: string | null;
  paper_ids: string[];
  selected_sections: string[];
  sections: ReportSection[];
  references: string[];
  createdAt: string;
  updatedAt: string;
}

export interface GapAnalysisProgress {
  stage: string;
  percent: number;
  message: string;
  timeline?: {
    stage: string;
    label: string;
    timestamp: string;
    percent: number;
  }[];
}

export interface GapAnalysisSummary {
  id: string;
  topic: string;
  research_question?: string | null;
  status: string;
  gap_status: string;
  papers_count: number;
  gaps_count: number;
  questions_count: number;
  evidence_count: number;
  analysis_version: number;
  retrieved_at?: string | null;
  createdAt: string;
  updatedAt: string;
  ai_status: string;
}

export interface GapAnalysisRecord {
  id: string;
  userId?: string;
  createdAt: string;
  updatedAt: string;
  request: GapAnalysisRequestPayload;
  status: string;
  gap_status: string;
  evidence_status_message: string;
  overview: string;
  corpus_note: string;
  progress: GapAnalysisProgress;
  analysis_version: number;
  retrieved_at?: string | null;
  completed_at?: string | null;
  providers_requested: string[];
  provider_statuses: ProviderStatus[];
  provider_errors: ProviderError[];
  papers: GapPaperRecord[];
  themes: GapTheme[];
  coverage: GapCoverage;
  coverage_analysis: GapCoverageAnalysis;
  evidence: GapEvidenceExcerpt[];
  limitations: GapEvidenceExcerpt[];
  future_work: GapEvidenceExcerpt[];
  gaps: GapFinding[];
  questions: GapQuestion[];
  paper_comparisons?: PaperComparison[];
  contradictions?: ContradictionFinding[];
  rejected_contradiction_candidates?: RejectedContradiction[];
  gap_validations?: GapValidation[];
  validated_gaps?: ValidatedGap[];
  cross_paper_summary?: CrossPaperSummary;
  cross_paper_note?: string;
  cross_paper_method_note?: string;
  ai_theme_interpretations: GapAIThemeInterpretation[];
  ai_future_work_interpretations: GapAIFutureWorkInterpretation[];
  ai_cross_paper_interpretations?: GapAICrossPaperInterpretation[];
  ai: GapAIStatus;
  saved_note_ids: string[];
  created_report_ids: string[];
  refresh_count: number;
}

export interface ProviderStatus {
  id: string;
  name: string;
  state: string;
  state_label: string;
  result_count?: number | null;
  error?: string | null;
}

export interface ProviderError {
  provider: string;
  message: string;
}

export interface GapAnalysisRequestPayload {
  topic: string;
  research_question?: string | null;
  keywords?: string[];
  domain?: string | null;
  year_from?: number | null;
  year_to?: number | null;
  max_papers?: number;
  providers?: string[] | null;
  include_full_text?: boolean;
  use_ai?: boolean;
  project_id?: string | null;
}

export interface ProviderHealth {
  checked_at: string;
  probed: boolean;
  providers: {
    id: string;
    name: string;
    description?: string;
    configured: boolean;
    state: string;
    state_label: string;
    message: string;
    requires_api_key?: boolean;
    supports_full_text?: boolean;
  }[];
  ai: {
    available: boolean;
    model: string;
    details: string;
  };
  states: Record<string, string>;
  note: string;
}

export interface ActivityRecord {
  id: string;
  userId?: string;
  type: string;
  title: string;
  entityId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AIStatus {
  available: boolean;
  model: string;
  endpoint?: string;
  details: string;
}

export interface AIResponse {
  available: boolean;
  model: string;
  content: string;
  source_distinction?: string;
  error?: string | null;
}

export interface WorkspaceExport {
  projects: ResearchProject[];
  papers: SavedPaper[];
  notes: ResearchNote[];
  reports: ResearchReportRecord[];
  analyses: GapAnalysisRecord[];
  gap_analyses: GapAnalysisRecord[];
  project_workspaces: ProjectWorkspaceResponse[];
  activity: ActivityRecord[];
}

export interface MethodologyPlan {
  approach: string;
  design: string;
  variables: string;
  population: string;
  sampling: string;
  data_collection: string;
  analysis: string;
  feasibility_notes: string;
}

export interface DatasetCandidate {
  id: string;
  title: string;
  source: string;
  url: string;
  description: string;
  availability: string;
  access_requirements: string;
  license: string;
  population: string;
  variables: string;
  suitability: string;
  status: string;
  notes: string;
  origin: string;
  created_at: string;
}

export interface WorkspaceTask {
  id: string;
  title: string;
  description: string;
  stage: string;
  priority: 'low' | 'medium' | 'high' | string;
  status: 'todo' | 'in_progress' | 'done' | string;
  due_date: string | null;
  notes: string;
  depends_on?: string[];
  milestone_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMilestone {
  id: string;
  title: string;
  due_date: string | null;
  status: 'open' | 'done' | string;
  description: string;
  created_at: string;
}

export interface DecisionRecord {
  id: string;
  recommendation: string;
  evidence: string[];
  reasoning: string;
  alternatives: string;
  benefits: string;
  limitations: string;
  confidence_explanation: string;
  unverified: string;
  suggested_next_action: string;
  status: 'saved' | 'accepted' | 'rejected' | 'suggested' | string;
  source: 'ai_copilot' | 'user' | 'gap_analysis' | string;
  related_gap_id?: string | null;
  related_question_id?: string | null;
  created_at: string;
}

export interface SelectedQuestion {
  id: string;
  question: string;
  rationale: string;
  gap_id?: string | null;
  gap_title: string;
  reason_for_selection: string;
  evidence_ids: string[];
  paper_ids: string[];
  ai_assisted: boolean;
  created_at: string;
}

export interface CopilotMessage {
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface CopilotThread {
  id: string;
  title: string;
  mode: string;
  messages: CopilotMessage[];
  created_at: string;
  updated_at: string;
}

export interface ProjectWorkspaceData {
  methodology: MethodologyPlan;
  datasets: DatasetCandidate[];
  tasks: WorkspaceTask[];
  milestones: WorkspaceMilestone[];
  decisions: DecisionRecord[];
  selected_questions: SelectedQuestion[];
  copilot_threads: CopilotThread[];
}

export interface ProjectWorkspaceResponse extends ProjectWorkspaceData {
  id: string;
  project_id: string;
  userId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SearchPaperResult {
  id: string;
  title: string;
  abstract?: string | null;
  authors: string[];
  publication_year?: number | null;
  doi?: string | null;
  source: string;
  journal?: string | null;
  citation_count?: number | null;
  url?: string | null;
  pdf_url?: string | null;
  is_open_access?: boolean | null;
  topics: string[];
  providers?: string[];
}

export interface SearchResponse {
  query: string;
  total: number;
  page: number;
  page_size: number;
  providers_queried: string[];
  provider_errors: { provider: string; message: string }[];
  results: SearchPaperResult[];
  has_more: boolean;
  ranking_method?: string;
  unrelated_results_filtered?: number;
}

export interface CitationResponse {
  citations: {
    style: string;
    formatted: string;
    is_complete?: boolean;
    missing_fields?: string[];
  }[];
  warnings?: string[];
  missing_fields?: string[];
}

export interface GapAnalysisStatusResponse {
  id: string;
  status: string;
  gap_status: string;
  progress: GapAnalysisProgress;
  stage: string;
  percent: number;
  message: string;
  papers_count: number;
  evidence_count: number;
  gaps_count: number;
  questions_count: number;
  ai?: unknown;
  evidence_status_message?: string;
}

export interface ResearchStageOption {
  key: string;
  label: string;
}

export type { GapCoverage, ResearchStage };
export type {
  QuestionVariable,
  QuestionContext,
  QuestionEvaluation,
  ResearchQuestion,
  QuestionBuilderRequest,
  QuestionBuilderResponse,
  QuestionRefinementRequest,
  QuestionRefinementResponse,
  SavedQuestionCreate,
  SavedQuestionResponse,
  QuestionSaveResponse,
  QuestionRefinementAction,
  MethodologyRecommendation,
  StudyDesign,
  SamplingStrategy,
  DataCollectionMethod,
  DataAnalysisMethod,
  EthicsChecklistItem,
  StudyProtocol,
  MethodologyResponse,
  SampleSizeRequest,
  SampleSizeResponse,
  MethodologyRequest,
} from './index';
