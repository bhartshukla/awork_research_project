// Public Research Intelligence types. No user, profile or workspace models.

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
  configured: boolean;
  state: GapProviderState;
  state_label: string;
  message: string;
  requires_api_key?: boolean;
  supports_full_text?: boolean;
  last_checked?: string | null;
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

export interface ResearchRequest {
  topic: string;
  research_question?: string | null;
  keywords?: string[];
  domain?: string | null;
  year_from?: number | null;
  year_to?: number | null;
  max_papers?: number;
  providers?: string[] | null;
  include_full_text?: boolean;
}

export interface ResearchStage {
  key: string;
  label: string;
}

export interface PublicResearchJobStart {
  analysis_id: string;
  session_token: string;
  status: string;
  stages: ResearchStage[];
  poll_interval_ms: number;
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
  original_excerpt?: string | null;
  verbatim?: boolean;
  normalization?: string | null;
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
}

export interface GapTheme {
  id: string;
  label: string;
  paper_count: number;
  paper_ids: string[];
  terms: string[];
  basis: string;
  explanation?: string;
  share?: number;
  recurring?: boolean;
}

export interface GapAIThemeInterpretation {
  id: string;
  theme_id: string;
  theme_label: string;
  interpretation: string;
  paper_ids: string[];
  matched_terms: string[];
  ai_assisted: boolean;
  disclaimer: string;
}

export interface GapAIFutureWorkInterpretation {
  id: string;
  interpretation: string;
  paper_ids: string[];
  matched_terms: string[];
  evidence: GapEvidenceExcerpt[];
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
  ai_label?: string | null;
  kind: string;
  gap_type?: string;
  gap_type_label?: string;
  gap_class?: string;
  gap_class_label?: string;
  gap_class_note?: string;
  origin: string;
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
  why_it_matters?: string;
  origin: string;
  ai_assisted: boolean;
  gap_id?: string;
  gap_title?: string;
  research_direction?: string;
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
  status: string;
  details: string;
  error: string | null;
  suggestion_count: number;
  question_count: number;
  theme_interpretation_count: number;
  future_work_interpretation_count: number;
  rejected_claims: GapAIRejectedClaim[];
}

export interface PublicResearchAnalysis {
  id: string;
  createdAt: string;
  updatedAt: string;
  request: ResearchRequest;
  status: 'completed' | 'partial' | 'no_results' | 'failed' | string;
  gap_status: 'supported' | 'insufficient_evidence' | string;
  evidence_status_message: string;
  overview: string;
  corpus_note: string;
  retrieved_at: string | null;
  completed_at: string | null;
  providers_requested: string[];
  provider_statuses: GapProviderStatus[];
  provider_errors: { provider: string; message: string }[];
  papers: GapPaperRecord[];
  themes: GapTheme[];
  coverage: GapCoverage;
  coverage_analysis: GapCoverageAnalysis;
  evidence: GapEvidenceExcerpt[];
  limitations: GapEvidenceExcerpt[];
  future_work: GapEvidenceExcerpt[];
  gaps: GapFinding[];
  questions: GapQuestion[];
  ai_theme_interpretations: GapAIThemeInterpretation[];
  ai_future_work_interpretations: GapAIFutureWorkInterpretation[];
  ai: GapAIStatus;
}

export interface PublicResearchJobStatus {
  analysis_id: string;
  status: 'running' | 'completed' | 'failed' | string;
  stages: ResearchStage[];
  result: PublicResearchAnalysis | null;
  error: string | null;
  expires_in_seconds: number;
}

export type ExportFormat = 'markdown' | 'json';
