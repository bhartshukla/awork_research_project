export const SESSION_SCHEMA_VERSION = 2 as const;
export const CORPUS_VERSION = '2.0' as const;

export type SessionStatus =
  | 'draft'
  | 'ready_for_retrieval'
  | 'retrieving'
  | 'completed'
  | 'partial'
  | 'failed'
  | 'cancelled';

export type AccessLevel =
  | 'metadata'
  | 'abstract'
  | 'open_full_text'
  | 'user_document'
  | 'partial';

export type EvidenceValidationStatus =
  | 'retrieved'
  | 'source_linked'
  | 'reviewed'
  | 'rejected'
  | 'unknown';

export type ProviderId =
  | 'openalex'
  | 'crossref'
  | 'semantic_scholar'
  | 'arxiv'
  | 'pubmed'
  | 'europe_pmc'
  | 'unpaywall';

export type ProviderRole = 'search' | 'doi_enrichment';

export type ProviderRunStatus =
  | 'ok'
  | 'partial'
  | 'error'
  | 'timeout'
  | 'rate_limited'
  | 'cancelled'
  | 'skipped'
  | 'not_configured';

export type ProviderHealth = 'healthy' | 'degraded' | 'rate_limited' | 'unknown';

export type OpenAccessStatus = 'open_access' | 'closed' | 'unknown';

export type RelevanceCategory =
  | 'highly_relevant'
  | 'relevant'
  | 'partially_relevant'
  | 'weakly_relevant';

export interface ResearchInput {
  topic: string;
  domain: string;
  objective: string;
  keywords: string;
  context: string;
}

export interface SearchState {
  query: string;
  filters: Record<string, string | number | boolean | null>;
  providersSearched: string[];
  providerWarnings: string[];
  retrievedAt: string | null;
}

/**
 * Lightweight paper projection kept on `session.papers` for compatibility with
 * the Phase 1 workspace and downstream module scaffolding. The full research
 * corpus in `session.corpus` is the source of truth.
 */
export interface RetrievedPaper {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  venue: string | null;
  doi: string | null;
  abstract: string | null;
  sourceUrl: string | null;
  providers: string[];
  accessLevel: AccessLevel;
  openAccess: boolean | null;
}

// --- Phase 2 normalized literature corpus (mirrors backend camelCase JSON) ---

export interface GeneratedQuery {
  id: string;
  text: string;
  source: string;
  reason: string;
}

export interface ConceptTerm {
  term: string;
  weight: number;
  source: string;
}

export interface QueryPlan {
  originalTopic: string;
  normalizedInput: ResearchInput;
  keywords: string[];
  concepts: ConceptTerm[];
  synonyms: Record<string, string[]>;
  queries: GeneratedQuery[];
  facets?: { role: string; text: string; origin: string }[];
  interpretationNotes?: string[];
  generatedAt: string;
}

export interface Author {
  name: string;
  orcid: string | null;
  affiliations: string[];
}

export interface OpenAccessClaim {
  provider: ProviderId;
  status: OpenAccessStatus;
  evidence: string;
  url: string | null;
  license: string | null;
}

export interface AccessInfo {
  recordExists: boolean;
  abstractAvailable: boolean;
  landingPageUrl: string | null;
  pdfUrl: string | null;
  verifiedOpenAccess: boolean | null;
  openAccessStatus: OpenAccessStatus;
  openAccessClaims: OpenAccessClaim[];
  license: string | null;
  fullTextRetrieved: boolean;
  fullTextNote: string;
  accessLevel: AccessLevel;
}

export interface ProviderRecord {
  provider: ProviderId;
  providerId: string | null;
  recordUrl: string | null;
  title: string | null;
  authors: string[];
  year: number | null;
  publicationDate: string | null;
  venue: string | null;
  publisher: string | null;
  publicationType: string | null;
  doi: string | null;
  pmid: string | null;
  pmcid: string | null;
  arxivId: string | null;
  openalexId: string | null;
  semanticScholarId: string | null;
  abstract: string | null;
  abstractAvailable: boolean;
  keywords: string[];
  concepts: string[];
  isPreprint: boolean;
  landingPageUrl: string | null;
  pdfUrl: string | null;
  openAccess: boolean | null;
  openAccessStatus: OpenAccessStatus;
  openAccessEvidence: string | null;
  license: string | null;
  citedByCount: number | null;
  referenceCount: number | null;
  volume: string | null;
  issue: string | null;
  pages: string | null;
  authorDetails: Author[];
  retrievedAt: string;
  query: string | null;
}

export interface MetadataConflictValue {
  provider: string;
  value: string;
}

export interface MetadataConflict {
  field: string;
  values: MetadataConflictValue[];
}

export interface PaperMetrics {
  citedByCount: number | null;
  referenceCount: number | null;
  note: string;
}

export interface DedupInfo {
  merged: boolean;
  methods: string[];
  confidence: 'high' | 'medium' | null;
  mergedProviderCount: number;
  mergedRecordCount: number;
  identifiersMatched: string[];
}

export interface RetrievalQueryHit {
  provider: ProviderId;
  query: string;
}

export interface RelevanceBreakdown {
  titleCoverage: number;
  abstractCoverage: number;
  keywordCoverage: number;
  conceptCoverage: number;
  venueCoverage: number;
}

export interface RelevanceAssessment {
  score: number;
  category: RelevanceCategory;
  label: string;
  topicMatch?: boolean;
  missingTopicTerms?: string[];
  evidenceLevel?: 'identifier' | 'direct_text' | 'context_only' | 'insufficient';
  matchedConcepts: string[];
  matchedKeywords: string[];
  matchedFields: string[];
  matchedTerms: string[];
  retrievalQueries: string[];
  breakdown: RelevanceBreakdown;
  explanation: string;
  note: string;
}

export interface ProcessingInfo {
  normalizedAt: string;
  deduplicatedAt: string;
  rankedAt: string;
  corpusVersion: string;
}

export interface PaperRelationship {
  kind: 'publication_version' | 'possible_publication_version' | 'possible_shared_study';
  confidence: 'provider_asserted' | 'candidate';
  relatedPaperId: string | null;
  relatedDoi: string | null;
  sources: { provider: ProviderId; providerId: string | null; sourceUrl: string; signal: string }[];
}

export interface CorpusPaper {
  id: string;
  title: string;
  authors: Author[];
  year: number | null;
  publicationDate: string | null;
  venue: string | null;
  publisher: string | null;
  publicationType: string | null;
  volume: string | null;
  issue: string | null;
  pages: string | null;
  doi: string | null;
  pmid: string | null;
  pmcid: string | null;
  arxivId: string | null;
  openalexId: string | null;
  semanticScholarId: string | null;
  abstract: string | null;
  keywords: string[];
  concepts: string[];
  isPreprint: boolean;
  providers: ProviderId[];
  providerRecords: ProviderRecord[];
  metadataConflicts: MetadataConflict[];
  access: AccessInfo;
  metrics: PaperMetrics;
  relevance: RelevanceAssessment;
  retrievalQueries: RetrievalQueryHit[];
  dedup: DedupInfo;
  processing: ProcessingInfo;
  relationships?: PaperRelationship[];
}

export interface ProviderStatus {
  provider: ProviderId;
  label: string;
  role: ProviderRole;
  status: ProviderRunStatus;
  message: string;
  requestCount: number;
  resultCount: number;
  attempts: number;
  queriesExecuted: string[];
  rateLimited: boolean;
  retryAfterSeconds: number | null;
  errorCode?: string;
  startedAt: string | null;
  finishedAt: string | null;
  durationMs: number | null;
}

export interface ProviderInfo {
  id: ProviderId;
  name: string;
  role: ProviderRole;
  capabilities: string[];
  configured: boolean;
  configRequirements: string[];
  rateLimitNote: string;
  docsUrl: string;
  health: ProviderHealth;
  lastCheckedAt: string | null;
  lastStatus: ProviderRunStatus | null;
  lastMessage: string | null;
  lastDurationMs: number | null;
  lastResultCount: number | null;
}

export interface ProvidersStatusResponse {
  requestId: string;
  corpusVersion: string;
  providers: ProviderInfo[];
  generatedAt: string;
}

export interface DedupSummary {
  inputRecords: number;
  uniquePapers: number;
  duplicatesMerged: number;
  conflictsDetected: number;
  byMethod: Record<string, number>;
  byConfidence: Record<string, number>;
}

export interface ResearchCorpus {
  corpusVersion: string;
  corpusId: string;
  createdAt: string;
  updatedAt: string;
  input: ResearchInput;
  queryPlan: QueryPlan;
  papers: CorpusPaper[];
  providerStatuses: ProviderStatus[];
  dedupSummary: DedupSummary;
  warnings: string[];
  partial: boolean;
  totalPapers: number;
  fullTextRetrieved: boolean;
}

export interface LiteratureSearchResponse {
  requestId: string;
  corpus: ResearchCorpus;
  providerStatuses: ProviderStatus[];
  queryPlan: QueryPlan;
  partial: boolean;
  warnings: string[];
  generatedAt: string;
}

export interface PaperDetailResponse {
  requestId: string;
  paper: CorpusPaper;
  resolvedFrom: ProviderId[];
  warnings: string[];
}

export interface ApiErrorDetail {
  code: string;
  message: string;
  requestId: string | null;
  details?: Array<{ field?: string; message?: string }> | null;
}

export interface ApiErrorResponse {
  error: ApiErrorDetail;
}

export interface OpenText {
  pmcid: string;
  sourceUrl: string;
  licenseUrl: string;
  retrievedAt?: string;
  sections: { title: string; text: string }[];
}

export interface EvidenceRecord {
  id: string;
  paperId: string;
  publicationFamilyId?: string;
  provider: string | null;
  providerRecordId?: string;
  retrievedAt?: string;
  doi: string | null;
  sourceUrl: string | null;
  licenseUrl?: string;
  section: string | null;
  excerpt: string | null;
  locator: string | null;
  accessLevel: AccessLevel;
  claimType: string;
  validationStatus: EvidenceValidationStatus;
}

export interface PaperIntelligenceRecord {
  paperId: string;
  fields: Record<string, string>;
  evidenceIds: string[];
}

export interface ResearchGapRecord {
  id: string;
  title: string;
  category: string;
  description: string;
  status: string;
  evidenceIds: string[];
  counterEvidenceIds?: string[];
  origin?: GapOrigin;
  topic?: string;
  dimensions?: Record<string, string>;
  proposedBy?: 'model' | 'deterministic';
  review?: GapReview;
  superseded?: boolean;
}

export type GapOrigin = 'author_limitation' | 'author_future' | 'corpus_pattern' | 'inferred_opportunity' | 'ai_question';
export type GapReviewState = 'under_review' | 'confirmed' | 'rejected';
export interface GapReview {
  state: GapReviewState;
  notes: string;
  updatedAt: string;
  evidenceKey: string;
  needsReview?: boolean;
}

export interface GapSearchCoverage {
  searchedAt: string;
  providers: ProviderStatus[];
  licensedChecks: number;
  licensedRetrieved: number;
  unavailable: boolean;
  warnings: string[];
}

export interface ComparisonReport {
  id: string;
  title: string;
  paperIds: string[];
  createdAt: string;
  summary: string;
  updatedAt?: string;
  view?: ComparisonView;
  evidenceSignature?: string;
}

export interface ComparisonView {
  group: string;
  showMissing: boolean;
  hiddenFields: string[];
}

export interface DatasetRecord {
  id: string;
  name: string;
  repository: string;
  sourceUrl: string | null;
  description: string | null;
  license: string | null;
  creators?: string[];
  publishedAt?: string | null;
  updatedAt?: string | null;
  formats?: string[];
  sizeBytes?: number | null;
  restrictions?: string | null;
  accessStatus?: 'open' | 'registration_required' | 'restricted' | 'embargoed' | 'unknown';
  downloadUrls?: string[];
  doi?: string | null;
  versionFamily?: string | null;
  citation?: string | null;
  subjects?: string[];
  matchedTerms?: string[];
  documentedTopicTerms?: string[];
  topicMatch?: boolean;
  documentedFields?: Record<string, string>;
  publisher?: string | null;
  missingTopicTerms?: string[];
}

export interface DatasetStatus {
  repository: string;
  status: string;
  message: string;
  count: number;
  hasMore: boolean;
  errorCode?: string | null;
  retryAfterSeconds?: number | null;
  durationMs?: number | null;
}

export interface DatasetSearchState {
  query: string;
  page: number;
  gapId?: string;
  topic?: string;
  resultIds?: string[];
  retrievedAt: string;
  statuses: DatasetStatus[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  sourceIds: string[];
}

export interface ResearchSession {
  schemaVersion: typeof SESSION_SCHEMA_VERSION;
  id: string;
  status: SessionStatus;
  statusMessage: string;
  input: ResearchInput;
  createdAt: string;
  updatedAt: string;
  analysisStartedAt: string | null;
  completedAt: string | null;
  search: SearchState;
  corpus: ResearchCorpus | null;
  papers: RetrievedPaper[];
  evidence: EvidenceRecord[];
  paperIntelligence: PaperIntelligenceRecord[];
  openTexts?: Record<string, OpenText>;
  gaps: ResearchGapRecord[];
  gapSearchCoverage?: GapSearchCoverage;
  comparisons: ComparisonReport[];
  activeComparisonId?: string;
  datasets: DatasetRecord[];
  datasetSearch?: DatasetSearchState;
  datasetShortlist?: string[];
  selectedPaperIds?: string[];
  savedGapIds?: string[];
  questionDraft?: string;
  methodologyDraft?: string;
  chat: ChatMessage[];
  notes: string;
}

export interface SessionHistorySummary {
  id: string;
  topic: string;
  status: SessionStatus;
  updatedAt: string;
  papersCount: number;
  gapsCount: number;
}
