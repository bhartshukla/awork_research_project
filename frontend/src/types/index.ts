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

export interface GapAICrossPaperInterpretation {
  id: string;
  target_type: 'contradiction' | 'validated_gap' | string;
  target_id: string;
  interpretation: string;
  paper_ids: string[];
  matched_terms: string[];
  origin?: string;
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
  cross_paper_interpretation_count?: number;
  rejected_claims: GapAIRejectedClaim[];
}

export interface ValidationCriterion {
  key: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface ComparisonField {
  key: string;
  label: string;
  value: string;
  status: 'reported' | 'unknown' | string;
  basis: string;
  evidence: GapEvidenceExcerpt[];
  note: string;
}

export interface PaperComparison {
  paper_id: string;
  title: string;
  year: number | null;
  authors: string[];
  doi: string | null;
  journal: string | null;
  source: string;
  providers: string[];
  canonical_url: string | null;
  access_level: string;
  evidence_excerpt_count: number;
  objectives: ComparisonField;
  research_questions: ComparisonField;
  methodology: ComparisonField;
  datasets_samples: ComparisonField;
  context_geography: ComparisonField;
  findings_conclusions: ComparisonField;
  author_limitations: ComparisonField;
  future_directions: ComparisonField;
  unknown_fields: string[];
  note: string;
}

export interface RejectedContradiction {
  paper_ids: string[];
  reason: string;
  detail: string;
  excerpt_a: string;
  excerpt_b: string;
}

export interface ContradictionFinding {
  id: string;
  claim: string;
  summary: string;
  finding_a: string;
  finding_b: string;
  involved_papers: GapSupportingPaper[];
  supporting_excerpts: GapEvidenceExcerpt[];
  opposing_excerpts: GapEvidenceExcerpt[];
  paper_ids: string[];
  matched_terms: string[];
  methodological_differences: string[];
  contextual_differences: string[];
  explanation: string;
  confidence: string;
  confidence_explanation: string;
  evidence_coverage?: GapFindingEvidenceCoverage;
  status: string;
  disclaimer: string;
}

export interface GapValidation {
  gap_id: string;
  gap_title: string;
  gap_kind: string;
  label: string;
  validated: boolean;
  validation_status:
    | 'validated_in_corpus'
    | 'weak_evidence'
    | 'contested'
    | 'insufficient'
    | string;
  evidence_strength: string;
  evidence_strength_explanation: string;
  independent_paper_count: number;
  supporting_excerpt_count: number;
  full_text_excerpt_count: number;
  abstract_excerpt_count: number;
  metadata_excerpt_count: number;
  repeated_limitation: boolean;
  contradictory_evidence_count: number;
  contradiction_finding_count: number;
  contradictory_paper_count: number;
  year_span: string;
  distinct_years: number[];
  methods_observed: string[];
  contexts_observed: string[];
  datasets_observed: string[];
  corpus_support_ratio: number;
  traceability: string;
  criteria: ValidationCriterion[];
  conclusion: string;
  note: string;
  disclaimer: string;
}

export interface ValidatedGap {
  id: string;
  gap_id: string;
  title: string;
  label: string;
  ai_label?: string | null;
  explanation: string;
  supporting_papers: GapSupportingPaper[];
  supporting_excerpts: GapEvidenceExcerpt[];
  contradictions: ContradictionFinding[];
  contradictory_evidence: GapContradictoryEvidence[];
  methodological_context: string;
  methods_observed: string[];
  contexts_observed: string[];
  datasets_observed: string[];
  evidence_strength: string;
  evidence_strength_explanation: string;
  research_opportunity: string;
  linked_question_ids: string[];
  linked_questions: GapQuestion[];
  why_it_matters: string;
  validation: GapValidation;
  ai_assisted: boolean;
  disclaimer: string;
}

export interface CrossPaperSummary {
  scope: string;
  papers_compared: number;
  contradiction_count: number;
  rejected_wording_only_count: number;
  gap_validation_count: number;
  validated_gap_count: number;
  gaps_with_contradictions: number;
  note: string;
  method_note: string;
}

export interface CrossPaperIntelligence {
  paper_comparisons: PaperComparison[];
  contradictions: ContradictionFinding[];
  rejected_contradiction_candidates: RejectedContradiction[];
  gap_validations: GapValidation[];
  validated_gaps: ValidatedGap[];
  summary: CrossPaperSummary;
  note: string;
  method_note: string;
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

export interface MethodologyRecommendation {
  id: string;
  name: string;
  fit: string;
  fit_explanation: string;
  what_it_can_answer: string[];
  what_it_cannot_answer: string[];
  evidence: string[];
  supporting_paper_ids: string[];
  missing_information: string[];
  assumptions: string[];
  feasibility: string;
  disclaimer: string;
}

export interface StudyDesign {
  id: string;
  name: string;
  purpose: string;
  alignment: string;
  procedure: string;
  strengths: string[];
  limitations: string[];
  evidence_refs: string[];
  appropriateness: string;
}

export interface SamplingStrategy {
  id: string;
  name: string;
  approach: string;
  probability: boolean;
  rationale: string;
  sample_size: number | null;
  sample_size_formula: string;
  sample_size_assumptions: string[];
  saturation_notes: string;
  evidence_refs: string[];
}

export interface DataCollectionMethod {
  id: string;
  name: string;
  data_required: string;
  instruments: string[];
  procedure: string;
  quality_considerations: string[];
  potential_biases: string[];
  evidence_refs: string[];
}

export interface DataAnalysisMethod {
  id: string;
  name: string;
  category: string;
  required_data: string;
  assumptions: string;
  limitations: string;
  suitability: string;
  evidence_refs: string[];
}

export interface EthicsChecklistItem {
  id: string;
  item: string;
  status: string;
  note: string;
}

export interface StudyProtocol {
  id: string;
  research_title: string;
  research_question: string;
  research_objectives: string[];
  methodology: string;
  study_design: string;
  population_setting: string;
  sampling_strategy: string;
  sample_size_rationale: string;
  data_collection: string;
  data_analysis: string;
  ethical_considerations: string[];
  quality_assurance: string[];
  limitations: string[];
  evidence_references: string[];
  ai_assisted: boolean;
  disclaimer: string;
}

export interface MethodologyResponse {
  question_id: string;
  question_text: string;
  methodologies: MethodologyRecommendation[];
  study_designs: StudyDesign[];
  sampling_strategies: SamplingStrategy[];
  data_collection_methods: DataCollectionMethod[];
  data_analysis_methods: DataAnalysisMethod[];
  ethics_checklist: EthicsChecklistItem[];
  protocol: StudyProtocol;
  note: string;
  disclaimer: string;
}

export interface SampleSizeRequest {
  study_type: string;
  effect_size?: number | null;
  alpha?: number | null;
  power?: number | null;
  population_size?: number | null;
  margin_of_error?: number | null;
  confidence_level?: number | null;
  saturation_target?: number | null;
}

export interface SampleSizeResponse {
  study_type: string;
  sample_size: number | null;
  formula: string;
  assumptions: string[];
  missing_inputs: string[];
  note: string;
  disclaimer: string;
}

export interface MethodologyRequest {
  question_id: string;
  question_text: string;
  gap_id?: string | null;
  gap_title?: string | null;
  gap_kind?: string;
  gap_terms?: string[];
  domain?: string;
  population?: string;
  variables?: string[];
  paper_ids?: string[];
  evidence_excerpts?: string[];
  researcher_constraints?: string | null;
}

export interface QuestionVariable {
  name: string;
  description: string;
  role: string;
  evidence: string[];
  source_paper_ids: string[];
  status: string;
}

export interface QuestionContext {
  domain: string;
  population: string;
  geography: string;
  methodology: string;
  datasets_samples: string;
  publication_years: number[];
  notes: string;
}

export interface QuestionEvaluation {
  question_id: string;
  clarity: string;
  specificity: string;
  researchability: string;
  scope: string;
  gap_alignment: string;
  evidence_coverage: string;
  feasibility_notes: string;
  score: number;
  passed: boolean;
  suggestions: string[];
  criteria: any[];
}

export interface ResearchQuestion {
  id: string;
  question: string;
  label: string;
  rationale: string;
  why_it_matters: string;
  gap_id: string;
  gap_title: string;
  origin: string;
  ai_assisted: boolean;
  ai_disclaimer_shown: boolean;
  paper_ids: string[];
  evidence: any[];
  variables: QuestionVariable[];
  context: QuestionContext;
  framework: string;
  research_direction: string;
  known_limitations: string[];
  unanswered_details: string[];
  evaluation: QuestionEvaluation | null;
  saved: boolean;
  saved_id: string | null;
  disclaimer: string;
}

export interface QuestionBuilderRequest {
  validated_gap_id: string;
  gap_title: string;
  gap_description: string;
  gap_kind: string;
  gap_terms: string[];
  supporting_papers: any[];
  supporting_excerpts: any[];
  comparisons?: any[];
  contradictions?: any[];
  max_questions?: number;
}

export interface QuestionBuilderResponse {
  gap_id: string;
  gap_title: string;
  gap_kind: string;
  questions: ResearchQuestion[];
  generated_count: number;
  note: string;
  disclaimer: string;
}

export interface QuestionRefinementRequest {
  question_id: string;
  current_question: string;
  gap_id: string;
  gap_title: string;
  refinement_type: string;
  context?: any;
}

export interface QuestionRefinementResponse {
  question_id: string;
  original_question: string;
  refined_question: string;
  refinement_type: string;
  rationale: string;
  gap_id: string;
  gap_title: string;
  paper_ids: string[];
  ai_assisted: boolean;
  ai_disclaimer_shown: boolean;
  disclaimer: string;
}

export interface SavedQuestionCreate {
  project_id: string | null;
  gap_id: string;
  gap_title: string;
  question: string;
  rationale: string;
  why_it_matters: string;
  origin: string;
  ai_assisted: boolean;
  paper_ids: string[];
  evidence_ids: string[];
  variables: QuestionVariable[];
  context: QuestionContext | null;
  framework: string;
  research_direction: string;
  known_limitations: string[];
  unanswered_details: string[];
  evaluation: QuestionEvaluation | null;
}

export interface SavedQuestionResponse extends SavedQuestionCreate {
  id: string;
  saved_at: string;
  updated_at: string;
}

export interface QuestionSaveResponse {
  id: string;
  saved: boolean;
  message: string;
}

export interface QuestionListResponse {
  questions: SavedQuestionResponse[];
}

export type QuestionRefinementAction =
  | 'improve'
  | 'make_specific'
  | 'narrow_scope'
  | 'alternative'
  | 'explain';

