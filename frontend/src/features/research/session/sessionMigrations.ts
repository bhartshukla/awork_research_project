import {
  CORPUS_VERSION,
  SESSION_SCHEMA_VERSION,
  type AccessInfo,
  type AccessLevel,
  type Author,
  type ChatMessage,
  type ComparisonReport,
  type ConceptTerm,
  type CorpusPaper,
  type DatasetRecord,
  type DatasetSearchState,
  type DedupInfo,
  type DedupSummary,
  type EvidenceRecord,
  type GeneratedQuery,
  type GapSearchCoverage,
  type MetadataConflict,
  type OpenAccessClaim,
  type OpenText,
  type OpenAccessStatus,
  type PaperIntelligenceRecord,
  type PaperMetrics,
  type PaperRelationship,
  type ProcessingInfo,
  type ProviderId,
  type ProviderInfo,
  type ProviderRecord,
  type ProviderRole,
  type ProviderRunStatus,
  type ProviderStatus,
  type QueryPlan,
  type RelevanceAssessment,
  type RelevanceBreakdown,
  type RelevanceCategory,
  type ResearchCorpus,
  type ResearchGapRecord,
  type ResearchInput,
  type ResearchSession,
  type RetrievalQueryHit,
  type RetrievedPaper,
  type SearchState,
  type SessionStatus,
} from './types';

const SESSION_STATUSES: SessionStatus[] = [
  'draft',
  'ready_for_retrieval',
  'retrieving',
  'completed',
  'partial',
  'failed',
  'cancelled',
];

const PROVIDER_IDS: ProviderId[] = [
  'openalex',
  'crossref',
  'semantic_scholar',
  'arxiv',
  'pubmed',
  'europe_pmc',
  'unpaywall',
];

const PROVIDER_RUN_STATUSES: ProviderRunStatus[] = [
  'ok',
  'partial',
  'error',
  'timeout',
  'rate_limited',
  'cancelled',
  'skipped',
  'not_configured',
];

const RELEVANCE_CATEGORIES: RelevanceCategory[] = [
  'highly_relevant',
  'relevant',
  'partially_relevant',
  'weakly_relevant',
];

const CATEGORY_LABELS: Record<RelevanceCategory, string> = {
  highly_relevant: 'Highly Relevant',
  relevant: 'Relevant',
  partially_relevant: 'Partially Relevant',
  weakly_relevant: 'Weakly Relevant',
};

const DEFAULT_FULL_TEXT_NOTE =
  'Full text was not retrieved in this phase. Metadata and, where present, an abstract were read only; open-access status is reported only when a provider explicitly asserts it.';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function nullableText(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function booleanOrNull(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

function providerId(value: unknown): ProviderId | null {
  return typeof value === 'string' && (PROVIDER_IDS as string[]).includes(value)
    ? (value as ProviderId)
    : null;
}

function readInput(value: unknown): ResearchInput {
  if (!isRecord(value)) {
    return { topic: '', domain: '', objective: '', keywords: '', context: '' };
  }
  return {
    topic: text(value.topic),
    domain: text(value.domain),
    objective: text(value.objective),
    keywords: text(value.keywords),
    context: text(value.context),
  };
}

function readSearchState(value: unknown): SearchState {
  const record = isRecord(value) ? value : {};
  const rawFilters = isRecord(record.filters) ? record.filters : {};
  const filters: SearchState['filters'] = {};
  for (const [key, item] of Object.entries(rawFilters)) {
    if (
      typeof item === 'string' ||
      typeof item === 'number' ||
      typeof item === 'boolean' ||
      item === null
    ) {
      filters[key] = item;
    }
  }
  return {
    query: text(record.query),
    filters,
    providersSearched: stringArray(record.providersSearched),
    providerWarnings: stringArray(record.providerWarnings),
    retrievedAt: nullableText(record.retrievedAt),
  };
}

function readPapers(value: unknown): RetrievedPaper[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).flatMap((item) => {
    if (typeof item.id !== 'string' || typeof item.title !== 'string') return [];
    return [
      {
        id: item.id,
        title: item.title,
        authors: stringArray(item.authors),
        year: typeof item.year === 'number' ? item.year : null,
        venue: nullableText(item.venue),
        doi: nullableText(item.doi),
        abstract: nullableText(item.abstract),
        sourceUrl: nullableText(item.sourceUrl),
        providers: stringArray(item.providers),
        accessLevel:
          item.accessLevel === 'abstract' ||
          item.accessLevel === 'open_full_text' ||
          item.accessLevel === 'user_document' ||
          item.accessLevel === 'partial'
            ? item.accessLevel
            : 'metadata',
        openAccess: typeof item.openAccess === 'boolean' ? item.openAccess : null,
      },
    ];
  });
}

// --- Phase 2 corpus validators ---------------------------------------------

function readAuthor(value: unknown): Author | null {
  if (!isRecord(value) || typeof value.name !== 'string' || !value.name.trim()) {
    return null;
  }
  return {
    name: value.name,
    orcid: nullableText(value.orcid),
    affiliations: stringArray(value.affiliations),
  };
}

function readAuthorList(value: unknown): Author[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const author = readAuthor(item);
    return author ? [author] : [];
  });
}

function readOpenAccessStatus(value: unknown): OpenAccessStatus {
  return value === 'open_access' || value === 'closed' ? value : 'unknown';
}

function readAccessLevel(value: unknown): AccessLevel {
  return value === 'abstract' ? 'abstract' : 'metadata';
}

function readOpenAccessClaim(value: unknown): OpenAccessClaim | null {
  if (!isRecord(value)) return null;
  const provider = providerId(value.provider);
  const status = readOpenAccessStatus(value.status);
  if (!provider || status === 'unknown' || typeof value.evidence !== 'string') {
    return null;
  }
  return {
    provider,
    status,
    evidence: value.evidence,
    url: nullableText(value.url),
    license: nullableText(value.license),
  };
}

function readAccess(value: unknown, abstractAvailable: boolean): AccessInfo {
  const record = isRecord(value) ? value : {};
  const claims = Array.isArray(record.openAccessClaims)
    ? record.openAccessClaims.flatMap((item) => {
        const claim = readOpenAccessClaim(item);
        return claim ? [claim] : [];
      })
    : [];
  const statusFromClaims: OpenAccessStatus = claims.some(
    (claim) => claim.status === 'open_access'
  )
    ? 'open_access'
    : claims.some((claim) => claim.status === 'closed')
      ? 'closed'
      : 'unknown';
  const status = readOpenAccessStatus(record.openAccessStatus);
  const verified = booleanOrNull(record.verifiedOpenAccess);
  return {
    recordExists: record.recordExists !== false,
    abstractAvailable:
      typeof record.abstractAvailable === 'boolean'
        ? record.abstractAvailable
        : abstractAvailable,
    landingPageUrl: nullableText(record.landingPageUrl),
    pdfUrl: nullableText(record.pdfUrl),
    // Never trust a stored "verified" flag without a provider claim behind it.
    verifiedOpenAccess:
      verified !== null && claims.length > 0
        ? verified
        : statusFromClaims === 'open_access'
          ? true
          : statusFromClaims === 'closed'
            ? false
            : null,
    openAccessStatus: status !== 'unknown' ? status : statusFromClaims,
    openAccessClaims: claims,
    license: nullableText(record.license),
    // Phase 2 never retrieves full text; this is always normalized to false.
    fullTextRetrieved: false,
    fullTextNote: text(record.fullTextNote, DEFAULT_FULL_TEXT_NOTE),
    accessLevel: readAccessLevel(record.accessLevel),
  };
}

function readProviderRecord(value: unknown): ProviderRecord | null {
  if (!isRecord(value)) return null;
  const provider = providerId(value.provider);
  if (!provider) return null;
  const abstract = nullableText(value.abstract);
  return {
    provider,
    providerId: nullableText(value.providerId),
    recordUrl: nullableText(value.recordUrl),
    title: nullableText(value.title),
    authors: stringArray(value.authors),
    year: numberOrNull(value.year),
    publicationDate: nullableText(value.publicationDate),
    venue: nullableText(value.venue),
    publisher: nullableText(value.publisher),
    publicationType: nullableText(value.publicationType),
    doi: nullableText(value.doi),
    pmid: nullableText(value.pmid),
    pmcid: nullableText(value.pmcid),
    arxivId: nullableText(value.arxivId),
    openalexId: nullableText(value.openalexId),
    semanticScholarId: nullableText(value.semanticScholarId),
    abstract,
    abstractAvailable: typeof value.abstractAvailable === 'boolean' ? value.abstractAvailable : Boolean(abstract),
    keywords: stringArray(value.keywords),
    concepts: stringArray(value.concepts),
    isPreprint: value.isPreprint === true,
    landingPageUrl: nullableText(value.landingPageUrl),
    pdfUrl: nullableText(value.pdfUrl),
    openAccess: booleanOrNull(value.openAccess),
    openAccessStatus: readOpenAccessStatus(value.openAccessStatus),
    openAccessEvidence: nullableText(value.openAccessEvidence),
    license: nullableText(value.license),
    citedByCount: numberOrNull(value.citedByCount),
    referenceCount: numberOrNull(value.referenceCount),
    volume: nullableText(value.volume),
    issue: nullableText(value.issue),
    pages: nullableText(value.pages),
    authorDetails: readAuthorList(value.authorDetails),
    retrievedAt: text(value.retrievedAt, new Date(0).toISOString()),
    query: nullableText(value.query),
  };
}

function readMetadataConflicts(value: unknown): MetadataConflict[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).flatMap((item) => {
    if (typeof item.field !== 'string' || !Array.isArray(item.values)) return [];
    const values = item.values.filter(isRecord).flatMap((entry) => {
      if (typeof entry.provider !== 'string' || typeof entry.value !== 'string') {
        return [];
      }
      return [{ provider: entry.provider, value: entry.value }];
    });
    return values.length > 0 ? [{ field: item.field, values }] : [];
  });
}

function readMetrics(value: unknown): PaperMetrics {
  const record = isRecord(value) ? value : {};
  return {
    citedByCount: numberOrNull(record.citedByCount),
    referenceCount: numberOrNull(record.referenceCount),
    note: text(
      record.note,
      'Metrics are provider-reported metadata and are not used for relevance ranking.'
    ),
  };
}

function readDedupInfo(value: unknown): DedupInfo {
  const record = isRecord(value) ? value : {};
  const confidence =
    record.confidence === 'high' || record.confidence === 'medium'
      ? record.confidence
      : null;
  return {
    merged: record.merged === true,
    methods: stringArray(record.methods),
    confidence,
    mergedProviderCount:
      numberOrNull(record.mergedProviderCount) ?? 1,
    mergedRecordCount: numberOrNull(record.mergedRecordCount) ?? 1,
    identifiersMatched: stringArray(record.identifiersMatched),
  };
}

function readRetrievalQueries(value: unknown): RetrievalQueryHit[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).flatMap((item) => {
    const provider = providerId(item.provider);
    if (!provider || typeof item.query !== 'string') return [];
    return [{ provider, query: item.query }];
  });
}

function readBreakdown(value: unknown): RelevanceBreakdown {
  const record = isRecord(value) ? value : {};
  const readCoverage = (item: unknown): number => {
    const number = numberOrNull(item);
    return number === null ? 0 : Math.min(1, Math.max(0, number));
  };
  return {
    titleCoverage: readCoverage(record.titleCoverage),
    abstractCoverage: readCoverage(record.abstractCoverage),
    keywordCoverage: readCoverage(record.keywordCoverage),
    conceptCoverage: readCoverage(record.conceptCoverage),
    venueCoverage: readCoverage(record.venueCoverage),
  };
}

function readRelevance(value: unknown): RelevanceAssessment {
  const record = isRecord(value) ? value : {};
  const rawScore = numberOrNull(record.score);
  const score = rawScore === null ? 0 : Math.min(100, Math.max(0, rawScore));
  const category =
    typeof record.category === 'string' &&
    (RELEVANCE_CATEGORIES as string[]).includes(record.category)
      ? (record.category as RelevanceCategory)
      : 'weakly_relevant';
  return {
    score,
    category,
    label: text(record.label, CATEGORY_LABELS[category]),
    topicMatch: typeof record.topicMatch === 'boolean' ? record.topicMatch : undefined,
    missingTopicTerms: Array.isArray(record.missingTopicTerms) ? stringArray(record.missingTopicTerms) : undefined,
    evidenceLevel: record.evidenceLevel === 'identifier' || record.evidenceLevel === 'direct_text' ||
      record.evidenceLevel === 'context_only' || record.evidenceLevel === 'insufficient' ? record.evidenceLevel : undefined,
    matchedConcepts: stringArray(record.matchedConcepts),
    matchedKeywords: stringArray(record.matchedKeywords),
    matchedFields: stringArray(record.matchedFields),
    matchedTerms: stringArray(record.matchedTerms),
    retrievalQueries: stringArray(record.retrievalQueries),
    breakdown: readBreakdown(record.breakdown),
    explanation: text(record.explanation, 'No relevance explanation was stored.'),
    note: text(
      record.note,
      'Citations and publication recency are not used in relevance scoring.'
    ),
  };
}

function readProcessing(value: unknown, fallbackTime: string): ProcessingInfo {
  const record = isRecord(value) ? value : {};
  return {
    normalizedAt: text(record.normalizedAt, fallbackTime),
    deduplicatedAt: text(record.deduplicatedAt, fallbackTime),
    rankedAt: text(record.rankedAt, fallbackTime),
    corpusVersion: text(record.corpusVersion, CORPUS_VERSION),
  };
}

function readRelationships(value: unknown): PaperRelationship[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.filter(isRecord).flatMap((item): PaperRelationship[] => {
    const { kind, confidence } = item;
    if (kind !== 'publication_version' && kind !== 'possible_publication_version' && kind !== 'possible_shared_study') return [];
    if (confidence !== 'provider_asserted' && confidence !== 'candidate') return [];
    if (!Array.isArray(item.sources)) return [];
    const sources = item.sources.filter(isRecord).flatMap((source) => {
      const provider = providerId(source.provider);
      const { sourceUrl, signal } = source;
      if (!provider || typeof signal !== 'string' || typeof sourceUrl !== 'string' || !/^https?:\/\//i.test(sourceUrl)) return [];
      return [{ provider, signal, sourceUrl, providerId: nullableText(source.providerId) }];
    });
    const relatedPaperId = nullableText(item.relatedPaperId);
    const relatedDoi = nullableText(item.relatedDoi);
    if (!sources.length || (!relatedPaperId && !relatedDoi)) return [];
    return [{ kind, confidence, relatedPaperId, relatedDoi, sources }];
  });
}

function readCorpusPaper(value: unknown, fallbackTime: string): CorpusPaper | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.title !== 'string') {
    return null;
  }
  const abstract = nullableText(value.abstract);
  const providers = Array.isArray(value.providers)
    ? value.providers.flatMap((item) => {
        const id = providerId(item);
        return id ? [id] : [];
      })
    : [];
  return {
    id: value.id,
    title: value.title,
    authors: readAuthorList(value.authors),
    year: numberOrNull(value.year),
    publicationDate: nullableText(value.publicationDate),
    venue: nullableText(value.venue),
    publisher: nullableText(value.publisher),
    publicationType: nullableText(value.publicationType),
    volume: nullableText(value.volume),
    issue: nullableText(value.issue),
    pages: nullableText(value.pages),
    doi: nullableText(value.doi),
    pmid: nullableText(value.pmid),
    pmcid: nullableText(value.pmcid),
    arxivId: nullableText(value.arxivId),
    openalexId: nullableText(value.openalexId),
    semanticScholarId: nullableText(value.semanticScholarId),
    abstract,
    keywords: stringArray(value.keywords),
    concepts: stringArray(value.concepts),
    isPreprint: value.isPreprint === true,
    providers,
    providerRecords: Array.isArray(value.providerRecords)
      ? value.providerRecords.flatMap((item) => {
          const record = readProviderRecord(item);
          return record ? [record] : [];
        })
      : [],
    metadataConflicts: readMetadataConflicts(value.metadataConflicts),
    access: readAccess(value.access, Boolean(abstract)),
    metrics: readMetrics(value.metrics),
    relevance: readRelevance(value.relevance),
    retrievalQueries: readRetrievalQueries(value.retrievalQueries),
    dedup: readDedupInfo(value.dedup),
    processing: readProcessing(value.processing, fallbackTime),
    relationships: readRelationships(value.relationships),
  };
}

function readGeneratedQuery(value: unknown): GeneratedQuery | null {
  if (!isRecord(value) || typeof value.text !== 'string' || !value.text.trim()) {
    return null;
  }
  return {
    id: text(value.id, 'q1'),
    text: value.text,
    source: text(value.source, 'topic'),
    reason: text(value.reason),
  };
}

function readConceptTerm(value: unknown): ConceptTerm | null {
  if (!isRecord(value) || typeof value.term !== 'string') return null;
  const weight = numberOrNull(value.weight);
  return {
    term: value.term,
    weight: weight === null ? 1 : Math.min(5, Math.max(1, Math.round(weight))),
    source: text(value.source, 'topic'),
  };
}

export function readQueryPlan(value: unknown, input: ResearchInput): QueryPlan {
  const record = isRecord(value) ? value : {};
  const synonyms: Record<string, string[]> = {};
  if (isRecord(record.synonyms)) {
    for (const [key, entry] of Object.entries(record.synonyms)) {
      synonyms[key] = stringArray(entry);
    }
  }
  const generatedAt = text(record.generatedAt, new Date(0).toISOString());
  return {
    originalTopic: text(record.originalTopic, input.topic),
    normalizedInput: readInput(record.normalizedInput ?? input),
    keywords: stringArray(record.keywords),
    concepts: Array.isArray(record.concepts)
      ? record.concepts.flatMap((item) => {
          const concept = readConceptTerm(item);
          return concept ? [concept] : [];
        })
      : [],
    synonyms,
    facets: Array.isArray(record.facets) ? record.facets.filter(isRecord).flatMap((facet) =>
      typeof facet.role === 'string' && typeof facet.text === 'string' && typeof facet.origin === 'string'
        ? [{ role: facet.role, text: facet.text, origin: facet.origin }] : []) : undefined,
    interpretationNotes: stringArray(record.interpretationNotes),
    queries: Array.isArray(record.queries)
      ? record.queries.flatMap((item) => {
          const query = readGeneratedQuery(item);
          return query ? [query] : [];
        })
      : [],
    generatedAt,
  };
}

export function readProviderStatus(value: unknown): ProviderStatus | null {
  if (!isRecord(value)) return null;
  const provider = providerId(value.provider);
  if (!provider) return null;
  const status =
    typeof value.status === 'string' &&
    (PROVIDER_RUN_STATUSES as string[]).includes(value.status)
      ? (value.status as ProviderRunStatus)
      : 'error';
  const role: ProviderRole =
    value.role === 'doi_enrichment' ? 'doi_enrichment' : 'search';
  return {
    provider,
    label: text(value.label, provider),
    role,
    status,
    message: text(value.message),
    requestCount: numberOrNull(value.requestCount) ?? 0,
    resultCount: numberOrNull(value.resultCount) ?? 0,
    attempts: numberOrNull(value.attempts) ?? 0,
    queriesExecuted: stringArray(value.queriesExecuted),
    rateLimited: value.rateLimited === true,
    retryAfterSeconds: numberOrNull(value.retryAfterSeconds),
    errorCode: typeof value.errorCode === 'string' ? value.errorCode : undefined,
    startedAt: nullableText(value.startedAt),
    finishedAt: nullableText(value.finishedAt),
    durationMs: numberOrNull(value.durationMs),
  };
}

function readDedupSummary(value: unknown): DedupSummary {
  const record = isRecord(value) ? value : {};
  const readCountMap = (raw: unknown): Record<string, number> => {
    const result: Record<string, number> = {};
    if (!isRecord(raw)) return result;
    for (const [key, entry] of Object.entries(raw)) {
      const count = numberOrNull(entry);
      if (count !== null) result[key] = count;
    }
    return result;
  };
  return {
    inputRecords: numberOrNull(record.inputRecords) ?? 0,
    uniquePapers: numberOrNull(record.uniquePapers) ?? 0,
    duplicatesMerged: numberOrNull(record.duplicatesMerged) ?? 0,
    conflictsDetected: numberOrNull(record.conflictsDetected) ?? 0,
    byMethod: readCountMap(record.byMethod),
    byConfidence: readCountMap(record.byConfidence),
  };
}

export function readCorpus(value: unknown, fallbackInput: ResearchInput): ResearchCorpus | null {
  if (!isRecord(value)) return null;
  if (typeof value.corpusId !== 'string' || !value.corpusId.trim()) return null;
  const fallbackTime = new Date(0).toISOString();
  const papers = Array.isArray(value.papers)
    ? value.papers.flatMap((item) => {
        const paper = readCorpusPaper(item, fallbackTime);
        return paper ? [paper] : [];
      })
    : [];
  const input = isRecord(value.input) ? readInput(value.input) : fallbackInput;
  const providerStatuses = Array.isArray(value.providerStatuses)
    ? value.providerStatuses.flatMap((item) => {
        const status = readProviderStatus(item);
        return status ? [status] : [];
      })
    : [];
  return {
    corpusVersion: text(value.corpusVersion, CORPUS_VERSION),
    corpusId: value.corpusId,
    createdAt: text(value.createdAt, fallbackTime),
    updatedAt: text(value.updatedAt, fallbackTime),
    input,
    queryPlan: readQueryPlan(value.queryPlan, input),
    papers,
    providerStatuses,
    dedupSummary: readDedupSummary(value.dedupSummary),
    warnings: stringArray(value.warnings),
    partial: value.partial === true,
    totalPapers: papers.length,
    // Phase 2 never stores retrieved full text.
    fullTextRetrieved: false,
  };
}

export function projectCorpusPapers(corpus: ResearchCorpus): RetrievedPaper[] {
  return corpus.papers.map((paper) => ({
    id: paper.id,
    title: paper.title,
    authors: paper.authors.map((author) => author.name),
    year: paper.year,
    venue: paper.venue,
    doi: paper.doi,
    abstract: paper.abstract,
    sourceUrl: paper.access.landingPageUrl ?? paper.access.pdfUrl ?? null,
    providers: paper.providers,
    accessLevel: paper.access.accessLevel,
    openAccess: paper.access.verifiedOpenAccess,
  }));
}

export function readProviderInfo(value: unknown): ProviderInfo | null {
  if (!isRecord(value)) return null;
  const id = providerId(value.id);
  if (!id) return null;
  const health =
    value.health === 'healthy' ||
    value.health === 'degraded' ||
    value.health === 'rate_limited'
      ? value.health
      : 'unknown';
  const lastStatus =
    typeof value.lastStatus === 'string' &&
    (PROVIDER_RUN_STATUSES as string[]).includes(value.lastStatus)
      ? (value.lastStatus as ProviderRunStatus)
      : null;
  return {
    id,
    name: text(value.name, id),
    role: value.role === 'doi_enrichment' ? 'doi_enrichment' : 'search',
    capabilities: stringArray(value.capabilities),
    configured: value.configured === true,
    configRequirements: stringArray(value.configRequirements),
    rateLimitNote: text(value.rateLimitNote),
    docsUrl: text(value.docsUrl),
    health,
    lastCheckedAt: nullableText(value.lastCheckedAt),
    lastStatus,
    lastMessage: nullableText(value.lastMessage),
    lastDurationMs: numberOrNull(value.lastDurationMs),
    lastResultCount: numberOrNull(value.lastResultCount),
  };
}

function readEvidence(value: unknown): EvidenceRecord[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).flatMap((item) => {
    if (typeof item.id !== 'string' || typeof item.paperId !== 'string') return [];
    const validationStatus =
      item.validationStatus === 'source_linked' ||
      item.validationStatus === 'reviewed' ||
      item.validationStatus === 'rejected' ||
      item.validationStatus === 'unknown'
        ? item.validationStatus
        : 'retrieved';
    const accessLevel =
      item.accessLevel === 'abstract' ||
      item.accessLevel === 'open_full_text' ||
      item.accessLevel === 'user_document' ||
      item.accessLevel === 'partial'
        ? item.accessLevel
        : 'metadata';
    return [
      {
        id: item.id,
        paperId: item.paperId,
        publicationFamilyId: typeof item.publicationFamilyId === 'string' ? item.publicationFamilyId : undefined,
        provider: nullableText(item.provider),
        providerRecordId: typeof item.providerRecordId === 'string' ? item.providerRecordId : undefined,
        retrievedAt: typeof item.retrievedAt === 'string' ? item.retrievedAt : undefined,
        doi: nullableText(item.doi),
        sourceUrl: nullableText(item.sourceUrl),
        section: nullableText(item.section),
        licenseUrl: typeof item.licenseUrl === 'string' ? item.licenseUrl : undefined,
        excerpt: nullableText(item.excerpt),
        locator: nullableText(item.locator),
        accessLevel,
        claimType: text(item.claimType, 'unknown'),
        validationStatus,
      },
    ];
  });
}

function readPaperIntelligence(value: unknown): PaperIntelligenceRecord[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).flatMap((item) => {
    if (typeof item.paperId !== 'string') return [];
    const fields: Record<string, string> = {};
    if (isRecord(item.fields)) {
      for (const [key, fieldValue] of Object.entries(item.fields)) {
        if (typeof fieldValue === 'string') fields[key] = fieldValue;
      }
    }
    return [{ paperId: item.paperId, fields, evidenceIds: stringArray(item.evidenceIds) }];
  });
}

function readGaps(value: unknown): ResearchGapRecord[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).flatMap((item) => {
    if (typeof item.id !== 'string' || typeof item.title !== 'string') return [];
    const { origin, review, proposedBy } = item;
    const state = isRecord(review) ? review.state : undefined;
    return [
      {
        id: item.id,
        title: item.title,
        category: text(item.category, 'unknown'),
        description: text(item.description),
        status: text(item.status, 'unknown'),
        evidenceIds: stringArray(item.evidenceIds),
        counterEvidenceIds: Array.isArray(item.counterEvidenceIds) ? stringArray(item.counterEvidenceIds) : undefined,
        origin: origin === 'author_limitation' || origin === 'author_future' || origin === 'corpus_pattern' ||
          origin === 'inferred_opportunity' || origin === 'ai_question' ? origin : undefined,
        topic: typeof item.topic === 'string' ? item.topic : undefined,
        dimensions: isRecord(item.dimensions) ? Object.fromEntries(Object.entries(item.dimensions)
          .flatMap(([key, val]) => typeof val === 'string' ? [[key, val]] : [])) : undefined,
        proposedBy: proposedBy === 'model' || proposedBy === 'deterministic' ? proposedBy : undefined,
        superseded: item.superseded === true || undefined,
        review: isRecord(review) && (state === 'confirmed' || state === 'under_review' || state === 'rejected')
          ? { state, notes: text(review.notes).slice(0, 2000), updatedAt: text(review.updatedAt),
            evidenceKey: text(review.evidenceKey), needsReview: typeof review.needsReview === 'boolean' ? review.needsReview : undefined }
          : undefined,
      },
    ];
  });
}

function readGapCoverage(value: unknown): GapSearchCoverage | undefined {
  if (!isRecord(value) || typeof value.searchedAt !== 'string') return undefined;
  const providers = Array.isArray(value.providers) ? value.providers.flatMap(item => readProviderStatus(item) ?? []) : [];
  return {
    searchedAt: value.searchedAt, providers,
    licensedChecks: numberOrNull(value.licensedChecks) ?? 0,
    licensedRetrieved: numberOrNull(value.licensedRetrieved) ?? 0,
    unavailable: value.unavailable === true, warnings: stringArray(value.warnings),
  };
}

function readComparisons(value: unknown): ComparisonReport[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).flatMap((item) => {
    if (typeof item.id !== 'string') return [];
    return [
      {
        id: item.id,
        title: text(item.title, 'Comparison report'),
        paperIds: stringArray(item.paperIds),
        createdAt: text(item.createdAt, new Date(0).toISOString()),
        summary: text(item.summary),
        ...(typeof item.updatedAt === 'string' ? { updatedAt: item.updatedAt } : {}),
        ...(typeof item.evidenceSignature === 'string' ? { evidenceSignature: item.evidenceSignature } : {}),
        ...(isRecord(item.view) ? { view: {
          group: text(item.view.group),
          showMissing: item.view.showMissing === true,
          hiddenFields: stringArray(item.view.hiddenFields),
        } } : {}),
      },
    ];
  });
}

export function readDatasets(value: unknown): DatasetRecord[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).flatMap((item) => {
    if (typeof item.id !== 'string' || typeof item.name !== 'string') return [];
    return [
      {
        id: item.id,
        name: item.name,
        repository: text(item.repository, 'unknown'),
        sourceUrl: nullableText(item.sourceUrl),
        description: nullableText(item.description),
        license: nullableText(item.license),
        creators: stringArray(item.creators),
        publishedAt: nullableText(item.publishedAt),
        updatedAt: nullableText(item.updatedAt),
        formats: stringArray(item.formats),
        sizeBytes: numberOrNull(item.sizeBytes),
        restrictions: nullableText(item.restrictions),
        accessStatus: item.accessStatus === 'open' || item.accessStatus === 'registration_required' ||
          item.accessStatus === 'restricted' || item.accessStatus === 'embargoed' ? item.accessStatus : 'unknown',
        downloadUrls: stringArray(item.downloadUrls),
        doi: nullableText(item.doi),
        versionFamily: nullableText(item.versionFamily),
        citation: nullableText(item.citation),
        subjects: stringArray(item.subjects),
        matchedTerms: stringArray(item.matchedTerms),
        documentedTopicTerms: stringArray(item.documentedTopicTerms),
        topicMatch: typeof item.topicMatch === 'boolean' ? item.topicMatch : undefined,
        documentedFields: isRecord(item.documentedFields) ? Object.fromEntries(
          Object.entries(item.documentedFields).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
        ) : undefined,
        publisher: nullableText(item.publisher),
        missingTopicTerms: Array.isArray(item.missingTopicTerms) ? stringArray(item.missingTopicTerms) : undefined,
      },
    ];
  });
}

export function readDatasetSearch(value: unknown): DatasetSearchState | undefined {
  if (!isRecord(value) || typeof value.query !== 'string' || !Array.isArray(value.statuses)
    || typeof value.retrievedAt !== 'string' || typeof value.page !== 'number'
    || !Number.isInteger(value.page) || value.page < 1 || value.page > 5) return undefined;
  return {
    query: value.query,
    page: value.page,
    gapId: typeof value.gapId === 'string' ? value.gapId : undefined,
    topic: typeof value.topic === 'string' ? value.topic : undefined,
    resultIds: Array.isArray(value.resultIds) ? value.resultIds.filter((id): id is string => typeof id === 'string') : undefined,
    retrievedAt: value.retrievedAt,
    statuses: value.statuses.filter(isRecord).map((status) => ({
      repository: text(status.repository),
      status: text(status.status),
      message: text(status.message),
      count: numberOrNull(status.count) ?? 0,
      hasMore: status.hasMore === true,
      errorCode: typeof status.errorCode === 'string' ? status.errorCode : undefined,
      retryAfterSeconds: numberOrNull(status.retryAfterSeconds) ?? undefined,
      durationMs: numberOrNull(status.durationMs) ?? undefined,
    })),
  };
}

export function readOpenText(value: unknown): OpenText | undefined {
  if (!isRecord(value) || typeof value.pmcid !== 'string' || !/^PMC[1-9][0-9]{0,10}$/.test(value.pmcid)
    || typeof value.sourceUrl !== 'string' || ![
      `https://europepmc.org/articles/${value.pmcid}`, `https://pmc.ncbi.nlm.nih.gov/articles/${value.pmcid}/`,
    ].includes(value.sourceUrl)
    || typeof value.licenseUrl !== 'string'
    || !/^https:\/\/creativecommons\.org\/(?:licenses\/by\/(?:2\.0|2\.5|3\.0|4\.0)|publicdomain\/zero\/1\.0)\/?$/.test(value.licenseUrl)
    || !Array.isArray(value.sections)) return undefined;
  const sections = value.sections.slice(0, 20).flatMap((section) =>
    isRecord(section) && typeof section.title === 'string' && typeof section.text === 'string'
      ? [{ title: section.title.slice(0, 150), text: section.text.slice(0, 4000) }] : []
  );
  return sections.length ? { pmcid: value.pmcid, sourceUrl: value.sourceUrl, licenseUrl: value.licenseUrl, sections,
    ...(typeof value.retrievedAt === 'string' ? { retrievedAt: value.retrievedAt } : {}) } : undefined;
}

function readChat(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).flatMap((item) => {
    if (
      typeof item.id !== 'string' ||
      (item.role !== 'user' && item.role !== 'assistant') ||
      typeof item.content !== 'string'
    ) {
      return [];
    }
    return [
      {
        id: item.id,
        role: item.role,
        content: item.content,
        createdAt: text(item.createdAt, new Date(0).toISOString()),
        sourceIds: stringArray(item.sourceIds),
      },
    ];
  });
}

/**
 * Normalizes persisted session records and performs the v1 -> v2 corpus
 * migration. V1 sessions have no shared corpus, so they migrate with
 * `corpus: null` and their legacy `papers` projection is preserved untouched.
 * Newer, unknown versions are ignored rather than partially interpreted.
 */
export function migrateSession(raw: unknown): ResearchSession | null {
  if (!isRecord(raw)) return null;
  const version =
    typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 1;
  if (version > SESSION_SCHEMA_VERSION) return null;
  if (version < 1) return null;

  if (typeof raw.id !== 'string' || typeof raw.createdAt !== 'string') {
    return null;
  }
  const updatedAt =
    typeof raw.updatedAt === 'string' ? raw.updatedAt : raw.createdAt;
  const status =
    typeof raw.status === 'string' &&
    (SESSION_STATUSES as string[]).includes(raw.status)
      ? (raw.status as SessionStatus)
      : 'draft';
  const input = readInput(raw.input);
  const corpus = version >= 2 ? readCorpus(raw.corpus, input) : null;
  const legacyPapers = readPapers(raw.papers);
  const papers = corpus ? projectCorpusPapers(corpus) : legacyPapers;

  return {
    schemaVersion: SESSION_SCHEMA_VERSION,
    id: raw.id,
    status,
    statusMessage: text(raw.statusMessage),
    input,
    createdAt: raw.createdAt,
    updatedAt,
    analysisStartedAt: nullableText(raw.analysisStartedAt),
    completedAt: nullableText(raw.completedAt),
    search: readSearchState(raw.search),
    corpus,
    papers,
    evidence: readEvidence(raw.evidence),
    paperIntelligence: readPaperIntelligence(raw.paperIntelligence),
    openTexts: isRecord(raw.openTexts) && corpus ? Object.fromEntries(corpus.papers.flatMap((paper) => {
      const document = readOpenText((raw.openTexts as Record<string, unknown>)[paper.id]);
      return document && document.pmcid === paper.pmcid ? [[paper.id, document]] : [];
    })) : undefined,
    gaps: readGaps(raw.gaps),
    gapSearchCoverage: readGapCoverage(raw.gapSearchCoverage),
    comparisons: readComparisons(raw.comparisons),
    activeComparisonId: typeof raw.activeComparisonId === 'string' ? raw.activeComparisonId : undefined,
    datasets: readDatasets(raw.datasets),
    datasetSearch: readDatasetSearch(raw.datasetSearch),
    selectedPaperIds: Array.isArray(raw.selectedPaperIds) ? stringArray(raw.selectedPaperIds) : undefined,
    datasetShortlist: Array.isArray(raw.datasetShortlist) ? stringArray(raw.datasetShortlist) : undefined,
    savedGapIds: Array.isArray(raw.savedGapIds) ? stringArray(raw.savedGapIds) : undefined,
    questionDraft: typeof raw.questionDraft === 'string' ? raw.questionDraft : undefined,
    methodologyDraft: typeof raw.methodologyDraft === 'string' ? raw.methodologyDraft : undefined,
    chat: readChat(raw.chat),
    notes: text(raw.notes),
  };
}
