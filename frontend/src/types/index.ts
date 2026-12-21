export type ProjectStatus =
  | 'Planning'
  | 'Literature Review'
  | 'Research in Progress'
  | 'Analysis'
  | 'Completed'
  | 'Archived';

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  createdAt: string;
  researchInterests: string[];
  preferredDomains: string[];
  isDevUser: boolean;
}

export interface ResearchProject {
  id: string;
  userId: string;
  title: string;
  description: string;
  research_domain: string;
  objectives: string[];
  research_questions: string[];
  keywords: string[];
  status: ProjectStatus;
  progress: number;
  createdAt: string;
  updatedAt: string;
}

export interface NormalizedPaper {
  id: string;
  title: string;
  abstract: string | null;
  authors: string[];
  publication_year: number | null;
  doi: string | null;
  source: string;
  journal: string | null;
  citation_count: number | null;
  url: string | null;
  pdf_url: string | null;
  is_open_access: boolean | null;
  topics: string[];
  // Additive fields returned by the backend provider layer (optional for
  // backwards compatibility with existing saved/imported paper objects).
  providers?: string[];
  external_ids?: Record<string, string>;
  full_text_urls?: string[];
  references?: string[];
  metadata?: Record<string, unknown>;
}

export interface SavedPaper extends NormalizedPaper {
  userId: string;
  project_ids: string[];
  tags: string[];
  notes: string;
  is_read: boolean;
  is_important: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SearchResponse {
  query: string;
  total: number;
  page: number;
  page_size: number;
  providers_queried: string[];
  provider_errors: { provider: string; message: string }[];
  results: NormalizedPaper[];
  has_more?: boolean;
}

export interface PaperAnalysis {
  id: string;
  userId: string;
  paper_id: string | null;
  project_id: string | null;
  title: string;
  abstract: string | null;
  overview: string | null;
  research_problem: string | null;
  research_objectives: string[];
  research_questions: string[];
  methodology: string | null;
  dataset_and_tools: string | null;
  main_findings: string[];
  limitations: string[];
  future_scope: string[];
  keywords: string[];
  references: string[];
  unavailable_sections: string[];
  extraction_method: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResearchNote {
  id: string;
  userId: string;
  title: string;
  content: string;
  tags: string[];
  project_id: string | null;
  paper_id: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReportSection {
  key: string;
  title: string;
  content: string;
  is_ai_draft: boolean;
}

export interface ResearchReport {
  id: string;
  userId: string;
  title: string;
  project_id: string | null;
  paper_ids: string[];
  selected_sections: string[];
  sections: ReportSection[];
  references: string[];
  createdAt: string;
  updatedAt: string;
}

export type CitationStyle = 'APA7' | 'MLA9' | 'IEEE' | 'CHICAGO';

export interface CitationEntry {
  style: CitationStyle;
  formatted: string;
  is_complete: boolean;
  missing_fields: string[];
}

export interface AIResponse {
  available: boolean;
  model: string;
  content: string;
  source_distinction: string;
  error: string | null;
}

export interface ActivityItem {
  id: string;
  type: string;
  title: string;
  entityId: string;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Phase 6A: Research Gap Explorer
// ---------------------------------------------------------------------------

export type GapProviderState =
  | 'available'
  | 'rate_limited'
  | 'temporarily_unavailable'
  | 'not_configured'
  | 'no_results'
  | 'partial_results'
  | 'request_failed'
  | 'not_checked'
  | string;

export interface GapProviderStatus {
  id: string;
  name: string;
  description?: string;
  docs_url?: string;
  kind?: string;
  configured: boolean;
  state: GapProviderState;
  state_label: string;
  message: string;
  requires_api_key?: boolean;
  api_key_env?: string | null;
  supports_full_text?: boolean;
  full_text_note?: string;
  last_checked?: string | null;
  latency_ms?: number | null;
  result_count?: number | null;
}

export interface GapProviderHealth {
  checked_at: string;
  probed: boolean;
  providers: GapProviderStatus[];
  ai: {
    available: boolean;
    model: string;
    details: string;
  };
  states: Record<string, string>;
  note: string;
}

export interface GapAnalysisRequest {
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

export interface GapEvidenceExcerpt {
  id: string;
  paper_id: string;
  paper_title: string;
  doi: string | null;
  provider: string;
  providers: string[];
  canonical_url: string | null;
  year: number | null;
  section: string;
  excerpt: string;
  access_level: 'full_text' | 'abstract' | 'metadata' | string;
  extracted_at: string;
  extraction_method: string;
  page_number?: number | null;
  truncated: boolean;
}

export interface GapPaperRecord {
  id: string;
  title: string;
  abstract: string | null;
  authors: string[];
  publication_year: number | null;
  doi: string | null;
  source: string;
  journal: string | null;
  citation_count: number | null;
  url: string | null;
  pdf_url: string | null;
  is_open_access: boolean | null;
  topics: string[];
  providers: string[];
  external_ids: Record<string, string>;
  first_provider: string;
  retrieved_at: string;
  abstract_available: boolean;
  full_text_attempted: boolean;
  full_text_status: string;
  full_text_source: string | null;
  full_text_format: string | null;
  full_text_chars: number;
  full_text_error: string | null;
  analysis_level: 'full_text' | 'abstract' | 'metadata' | string;
  evidence_count: number;
  limitation_count: number;
  future_work_count: number;
  reference_count: number;
  metadata?: Record<string, unknown>;
}

export interface GapTheme {
  id: string;
  label: string;
  paper_count: number;
  paper_ids: string[];
  terms: string[];
  basis: string;
}

export interface GapAIThemeInterpretation {
  id: string;
  theme_id: string;
  theme_label: string;
  interpretation: string;
  paper_ids: string[];
  matched_terms: string[];
  origin: string;
  ai_assisted: boolean;
  disclaimer: string;
}

export interface GapAIFutureWorkInterpretation {
  id: string;
  interpretation: string;
  paper_ids: string[];
  matched_terms: string[];
  evidence: GapEvidenceExcerpt[];
  origin: string;
  ai_assisted: boolean;
  disclaimer: string;
}

export interface GapCoverage {
  scope: string;
  note: string;
  corpus_size: number;
  papers_with_abstract: number;
  papers_full_text_retrieved: number;
  papers_abstract_only: number;
  papers_metadata_only: number;
  full_text_requested: boolean;
  full_text_attempted: number;
  full_text_failed: number;
  full_text_not_available: number;
  full_text_too_large: number;
  full_text_unsupported: number;
  open_access_papers: number;
  providers_requested: string[];
  providers_available: number;
  providers_failed: number;
  providers_not_configured: number;
  years_min: number | null;
  years_max: number | null;
  evidence_total: number;
  evidence_full_text: number;
  evidence_abstract: number;
  evidence_metadata: number;
  limitation_excerpts: number;
  future_work_excerpts: number;
  papers_with_limitations_or_future_work: number;
  gaps_supported: number;
  ai_assisted_gaps: number;
  questions_total: number;
  ai_assisted_questions: number;
}

export interface GapCoverageFacet {
  id: string;
  label: string;
  facet_type: string;
  paper_count: number;
  paper_ids: string[];
  basis: string;
  explanation: string;
}

export interface GapYearTrend {
  year: number;
  paper_count: number;
}

export interface GapCoverageAnalysis {
  scope: string;
  note: string;
  method_note: string;
  corpus_size: number;
  topics: GapCoverageFacet[];
  methods: GapCoverageFacet[];
  datasets: GapCoverageFacet[];
  populations: GapCoverageFacet[];
  publication_trends: GapYearTrend[];
  publication_trend_note: string;
  underrepresented_areas: GapCoverageFacet[];
}

export interface GapSupportingPaper {
  paper_id: string;
  paper_title: string;
  doi: string | null;
  providers: string[];
  canonical_url: string | null;
  year: number | null;
  evidence_ids: string[];
  sections: string[];
  access_levels: string[];
  extraction_methods: string[];
}

export interface GapContradictoryEvidence {
  evidence: GapEvidenceExcerpt;
  reason: string;
  matched_terms: string[];
  note: string;
}

export interface GapFindingEvidenceCoverage {
  scope: string;
  corpus_size: number;
  supporting_papers_count: number;
  supporting_excerpts_count: number;
  full_text_excerpts: number;
  abstract_excerpts: number;
  metadata_excerpts: number;
  contradictory_evidence_count: number;
  supporting_paper_ratio: number;
  coverage_label: string;
  note: string;
}

export interface GapFinding {
  id: string;
  title: string;
  description: string;
  label: string;
  kind: 'limitation' | 'future_work' | 'mixed' | 'ai_synthesis' | string;
  gap_type?: string;
  gap_type_label?: string;
  gap_class?: 'explicit' | 'inferred' | 'unverified_candidate' | string;
  gap_class_label?: string;
  gap_class_note?: string;
  origin: 'deterministic_evidence_analysis' | 'ai_assisted_suggestion' | string;
  ai_assisted: boolean;
  support_count: number;
  evidence_strength: string;
  confidence_level?: string;
  confidence_explanation?: string;
  confidence_is_proof?: boolean;
  terms: string[];
  paper_ids: string[];
  supporting_papers?: GapSupportingPaper[];
  evidence: GapEvidenceExcerpt[];
  contradictory_evidence?: GapContradictoryEvidence[];
  evidence_coverage?: GapFindingEvidenceCoverage;
  disclaimer: string;
}

export interface GapQuestion {
  id: string;
  question: string;
  label: string;
  rationale: string;
  origin: string;
  ai_assisted: boolean;
  paper_ids: string[];
  evidence: GapEvidenceExcerpt[];
  disclaimer: string;
}

export interface GapAIRejectedClaim {
  claim: string;
  reason: string;
}

export interface GapAIStatus {
  requested: boolean;
  checked: boolean;
  available: boolean | null;
  used: boolean;
  model: string;
  status:
    | 'not_requested'
    | 'unavailable'
    | 'skipped_no_evidence'
    | 'used'
    | 'no_valid_suggestions'
    | 'invalid_response'
    | 'request_failed'
    | string;
  details: string;
  error: string | null;
  suggestion_count: number;
  question_count: number;
  theme_interpretation_count: number;
  future_work_interpretation_count: number;
  rejected_claims: GapAIRejectedClaim[];
}

export interface GapTimelineStep {
  stage: string;
  label: string;
  timestamp: string;
  percent: number;
}

export interface GapProgress {
  stage: string;
  percent: number;
  message: string;
  timeline: GapTimelineStep[];
}

export interface GapAnalysisResponse {
  id: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  request: GapAnalysisRequest;
  status: 'completed' | 'partial' | 'no_results' | 'failed' | 'running' | string;
  gap_status: 'supported' | 'insufficient_evidence' | string;
  evidence_status_message: string;
  overview: string;
  corpus_note: string;
  progress: GapProgress;
  analysis_version: number;
  retrieved_at: string | null;
  completed_at: string | null;
  providers_requested: string[];
  provider_statuses: GapProviderStatus[];
  provider_errors: { provider: string; message: string }[];
  papers: GapPaperRecord[];
  themes: GapTheme[];
  coverage: GapCoverage;
  coverage_analysis?: GapCoverageAnalysis;
  evidence: GapEvidenceExcerpt[];
  limitations: GapEvidenceExcerpt[];
  future_work: GapEvidenceExcerpt[];
  gaps: GapFinding[];
  questions: GapQuestion[];
  ai_theme_interpretations: GapAIThemeInterpretation[];
  ai_future_work_interpretations: GapAIFutureWorkInterpretation[];
  ai: GapAIStatus;
  saved_note_ids: string[];
  created_report_ids: string[];
  refresh_count: number;
}

export interface GapAnalysisSummary {
  id: string;
  topic: string;
  research_question: string | null;
  status: string;
  gap_status: string;
  papers_count: number;
  gaps_count: number;
  questions_count: number;
  evidence_count: number;
  analysis_version: number;
  retrieved_at: string | null;
  createdAt: string;
  updatedAt: string;
  ai_status: string;
}

export interface GapAnalysisStatus {
  id: string;
  status: string;
  gap_status: string;
  progress: GapProgress;
  stage: string;
  percent: number;
  message: string;
  analysis_version: number;
  retrieved_at: string | null;
  completed_at: string | null;
  updated_at: string;
  papers_count: number;
  evidence_count: number;
  gaps_count: number;
  questions_count: number;
  providers_requested: string[];
  provider_statuses: GapProviderStatus[];
  provider_errors: { provider: string; message: string }[];
  ai: GapAIStatus;
  evidence_status_message: string;
}

export interface GapSupportingEvidence {
  analysis_id: string;
  topic: string;
  retrieved_at: string | null;
  coverage: GapCoverage;
  coverage_analysis?: GapCoverageAnalysis;
  evidence: GapEvidenceExcerpt[];
  limitations: GapEvidenceExcerpt[];
  future_work: GapEvidenceExcerpt[];
  papers: GapPaperRecord[];
  disclaimer: string;
}

export interface SaveGapFindingsPayload {
  finding_ids?: string[];
  include_questions?: boolean;
  title?: string;
  project_id?: string | null;
}

export interface CreateGapReportPayload {
  finding_ids?: string[];
  include_questions?: boolean;
  title?: string;
  project_id?: string | null;
}

export interface SaveFindingsResponse {
  analysis_id: string;
  note: ResearchNote;
  saved_finding_ids: string[];
  saved_question_count: number;
}

export interface CreateReportResponse {
  analysis_id: string;
  report: ResearchReport;
  cited_paper_ids: string[];
  supported_finding_ids: string[];
}

