import type {
  AccessInfo,
  CorpusPaper,
  DedupSummary,
  LiteratureSearchResponse,
  ProviderId,
  ProviderInfo,
  ProviderRecord,
  ProviderStatus,
  QueryPlan,
  RelevanceAssessment,
  RelevanceCategory,
  ResearchCorpus,
  ResearchInput,
} from '../../features/research/session/types';

export const FIXED_NOW = '2026-02-01T10:00:00.000Z';
export const PROVIDER_IDS: ProviderId[] = [
  'openalex',
  'crossref',
  'semantic_scholar',
  'arxiv',
  'pubmed',
  'europe_pmc',
  'unpaywall',
];

const PROVIDER_LABELS: Record<ProviderId, string> = {
  openalex: 'OpenAlex',
  crossref: 'Crossref',
  semantic_scholar: 'Semantic Scholar',
  arxiv: 'arXiv',
  pubmed: 'PubMed',
  europe_pmc: 'Europe PMC',
  unpaywall: 'Unpaywall',
};

const CATEGORY_LABELS: Record<RelevanceCategory, string> = {
  highly_relevant: 'Highly Relevant',
  relevant: 'Relevant',
  partially_relevant: 'Partially Relevant',
  weakly_relevant: 'Weakly Relevant',
};

export const DEFAULT_INPUT: ResearchInput = {
  topic: 'Artificial intelligence in healthcare',
  domain: 'India',
  objective: '',
  keywords: 'diagnosis',
  context: '',
};

export function makeRelevance(
  score: number,
  category: RelevanceCategory,
  overrides: Partial<RelevanceAssessment> = {}
): RelevanceAssessment {
  return {
    score,
    category,
    label: CATEGORY_LABELS[category],
    matchedConcepts: ['artificial intelligence', 'healthcare'],
    matchedKeywords: ['diagnosis'],
    matchedFields: ['title', 'abstract'],
    matchedTerms: ['artificial', 'intelligence', 'healthcare'],
    retrievalQueries: ['Artificial intelligence in healthcare'],
    breakdown: {
      titleCoverage: 0.85,
      abstractCoverage: 0.6,
      keywordCoverage: 0.5,
      conceptCoverage: 0.8,
      venueCoverage: 0.25,
    },
    explanation: `Title and abstract cover the core topic concepts (${category.replace(
      /_/g,
      ' '
    )}).`,
    note: 'Citations and publication recency are not used in relevance scoring.',
    ...overrides,
  };
}

export function makeAccess(overrides: Partial<AccessInfo> = {}): AccessInfo {
  const verified =
    overrides.verifiedOpenAccess === undefined
      ? null
      : overrides.verifiedOpenAccess;
  const status =
    overrides.openAccessStatus ??
    (verified === true ? 'open_access' : verified === false ? 'closed' : 'unknown');
  return {
    recordExists: true,
    abstractAvailable: true,
    landingPageUrl: 'https://example.org/landing/paper',
    pdfUrl: null,
    verifiedOpenAccess: verified,
    openAccessStatus: status,
    openAccessClaims: [],
    license: null,
    fullTextRetrieved: false,
    fullTextNote:
      'Full text was not retrieved in this phase. Metadata and, where present, an abstract were read only.',
    accessLevel: 'abstract',
    ...overrides,
  };
}

export function makeProviderRecord(
  provider: ProviderId,
  overrides: Partial<ProviderRecord> = {}
): ProviderRecord {
  return {
    provider,
    providerId: `${provider}-record-1`,
    recordUrl: `https://example.org/${provider}/record-1`,
    title: 'Record title as reported by provider',
    authors: ['Asha Rao'],
    year: 2024,
    publicationDate: '2024-05-01',
    venue: 'Journal of AI in Medicine',
    publisher: 'Example Press',
    publicationType: 'journal-article',
    doi: '10.1000/aihealth',
    pmid: null,
    pmcid: null,
    arxivId: null,
    openalexId: null,
    semanticScholarId: null,
    abstract: 'Provider abstract snapshot.',
    abstractAvailable: true,
    keywords: ['artificial intelligence'],
    concepts: ['Artificial intelligence'],
    isPreprint: false,
    landingPageUrl: 'https://example.org/landing/paper',
    pdfUrl: null,
    openAccess: null,
    openAccessStatus: 'unknown',
    openAccessEvidence: null,
    license: null,
    citedByCount: 120,
    referenceCount: 40,
    volume: '12',
    issue: '3',
    pages: '101-120',
    authorDetails: [{ name: 'Asha Rao', orcid: null, affiliations: [] }],
    retrievedAt: FIXED_NOW,
    query: 'Artificial intelligence in healthcare',
    ...overrides,
  };
}

export function makeCorpusPaper(
  index: number,
  overrides: Partial<CorpusPaper> = {}
): CorpusPaper {
  const base: CorpusPaper = {
    id: `paper_sample${String(index).padStart(4, '0')}`,
    title: `Sample paper ${index}`,
    authors: [
      { name: 'Asha Rao', orcid: '0000-0002-1825-0097', affiliations: ['Example Institute'] },
      { name: 'Vikram Mehta', orcid: null, affiliations: [] },
    ],
    year: 2024,
    publicationDate: '2024-05-01',
    venue: 'Journal of AI in Medicine',
    publisher: 'Example Press',
    publicationType: 'journal-article',
    volume: '12',
    issue: '3',
    pages: '101-120',
    doi: `10.1000/sample-${index}`,
    pmid: null,
    pmcid: null,
    arxivId: null,
    openalexId: `W${index}`,
    semanticScholarId: null,
    abstract:
      'This sample abstract describes artificial intelligence in healthcare and diagnosis.',
    keywords: ['artificial intelligence', 'healthcare'],
    concepts: ['Artificial intelligence', 'Healthcare'],
    isPreprint: false,
    providers: ['openalex', 'crossref'],
    providerRecords: [
      makeProviderRecord('openalex', { doi: `10.1000/sample-${index}` }),
      makeProviderRecord('crossref', { doi: `10.1000/sample-${index}` }),
    ],
    metadataConflicts: [],
    access: makeAccess(),
    metrics: {
      citedByCount: 10,
      referenceCount: 2,
      note: 'Metrics are provider-reported metadata and are not used for relevance ranking.',
    },
    relevance: makeRelevance(50, 'partially_relevant'),
    retrievalQueries: [
      { provider: 'openalex', query: 'Artificial intelligence in healthcare' },
    ],
    dedup: {
      merged: true,
      methods: ['exact_doi'],
      confidence: 'high',
      mergedProviderCount: 2,
      mergedRecordCount: 2,
      identifiersMatched: ['doi'],
    },
    processing: {
      normalizedAt: FIXED_NOW,
      deduplicatedAt: FIXED_NOW,
      rankedAt: FIXED_NOW,
      corpusVersion: '2.0',
    },
  };
  return { ...base, ...overrides };
}

export function makeSamplePapers(): CorpusPaper[] {
  const p1 = makeCorpusPaper(1, {
    id: 'paper_aihealthindia01',
    title: 'Artificial intelligence in healthcare: evidence from India',
    authors: [
      { name: 'Asha Rao', orcid: '0000-0002-1825-0097', affiliations: ['Example Institute'] },
      { name: 'Vikram Mehta', orcid: null, affiliations: [] },
      { name: 'Neha Iyer', orcid: null, affiliations: [] },
      { name: 'Rahul Das', orcid: null, affiliations: [] },
    ],
    year: 2024,
    doi: '10.1000/aihealth',
    abstract:
      'We evaluate artificial intelligence in healthcare diagnosis across Indian primary care settings. Diagnostic accuracy improved substantially in the study population.',
    keywords: ['artificial intelligence', 'healthcare', 'diagnosis', 'India'],
    concepts: ['Artificial intelligence', 'Healthcare', 'India'],
    providers: ['openalex', 'crossref', 'pubmed', 'europe_pmc', 'unpaywall'],
    providerRecords: [
      makeProviderRecord('openalex', {
        title: 'Artificial intelligence in healthcare: evidence from India',
        doi: '10.1000/aihealth',
        openAccessStatus: 'open_access',
        openAccess: true,
        openAccessEvidence: 'OpenAlex open_access.is_oa=true',
        pdfUrl: 'https://example.org/oa/ai-india.pdf',
      }),
      makeProviderRecord('crossref', {
        title: 'Artificial intelligence in healthcare: evidence from India',
        year: 2023,
        venue: 'Journal of AI Medicine (print)',
        doi: '10.1000/aihealth',
      }),
      makeProviderRecord('pubmed', {
        title: 'Artificial intelligence in healthcare: evidence from India',
        doi: '10.1000/aihealth',
        pmid: '39000001',
        pmcid: 'PMC9000001',
        openAccessStatus: 'closed',
        openAccess: false,
        openAccessEvidence: 'Europe PMC isOpenAccess=N',
      }),
    ],
    metadataConflicts: [
      {
        field: 'year',
        values: [
          { provider: 'openalex', value: '2024' },
          { provider: 'crossref', value: '2023' },
        ],
      },
      {
        field: 'venue',
        values: [
          { provider: 'openalex', value: 'Journal of AI in Medicine' },
          { provider: 'crossref', value: 'Journal of AI Medicine (print)' },
        ],
      },
    ],
    access: makeAccess({
      abstractAvailable: true,
      landingPageUrl: 'https://example.org/landing/ai-india',
      pdfUrl: 'https://example.org/oa/ai-india.pdf',
      verifiedOpenAccess: true,
      openAccessStatus: 'open_access',
      openAccessClaims: [
        {
          provider: 'openalex',
          status: 'open_access',
          evidence: 'OpenAlex open_access.is_oa=true',
          url: 'https://example.org/oa/ai-india.pdf',
          license: 'cc-by',
        },
        {
          provider: 'pubmed',
          status: 'closed',
          evidence: 'Europe PMC isOpenAccess=N',
          url: null,
          license: null,
        },
      ],
      license: 'cc-by',
    }),
    metrics: {
      citedByCount: 120,
      referenceCount: 40,
      note: 'Metrics are provider-reported metadata and are not used for relevance ranking.',
    },
    relevance: makeRelevance(92.5, 'highly_relevant', {
      matchedConcepts: ['artificial intelligence', 'healthcare', 'india'],
      matchedKeywords: ['diagnosis', 'india'],
      matchedFields: ['title', 'abstract', 'keywords'],
      explanation:
        'Title matches core topic concepts (artificial intelligence, healthcare) and domain (india); abstract covers diagnosis.',
    }),
    retrievalQueries: [
      { provider: 'openalex', query: 'Artificial intelligence in healthcare India' },
      { provider: 'pubmed', query: 'artificial intelligence healthcare diagnosis' },
    ],
    dedup: {
      merged: true,
      methods: ['exact_doi'],
      confidence: 'high',
      mergedProviderCount: 5,
      mergedRecordCount: 6,
      identifiersMatched: ['doi', 'pmid'],
    },
  });

  const p2 = makeCorpusPaper(2, {
    id: 'paper_tbdiagnosis002',
    title: 'Machine learning for tuberculosis diagnosis in Indian primary care',
    year: 2023,
    doi: '10.1000/tbdiagnosis',
    pmid: '38000002',
    abstract:
      'Machine learning models were tested for tuberculosis diagnosis in Indian primary care clinics.',
    providers: ['openalex', 'crossref', 'pubmed'],
    providerRecords: [
      makeProviderRecord('openalex', { doi: '10.1000/tbdiagnosis' }),
      makeProviderRecord('crossref', { doi: '10.1000/tbdiagnosis' }),
      makeProviderRecord('pubmed', { doi: '10.1000/tbdiagnosis', pmid: '38000002' }),
    ],
    access: makeAccess({
      landingPageUrl: 'https://example.org/landing/tb',
      pdfUrl: 'https://example.org/oa/tb.pdf',
      verifiedOpenAccess: null,
      openAccessStatus: 'unknown',
    }),
    metrics: {
      citedByCount: 45,
      referenceCount: 20,
      note: 'Metrics are provider-reported metadata and are not used for relevance ranking.',
    },
    relevance: makeRelevance(78, 'relevant', {
      explanation: 'Title and abstract partially match machine learning and healthcare concepts.',
    }),
    dedup: {
      merged: true,
      methods: ['exact_doi'],
      confidence: 'high',
      mergedProviderCount: 3,
      mergedRecordCount: 3,
      identifiersMatched: ['doi'],
    },
  });

  const p3 = makeCorpusPaper(3, {
    id: 'paper_radiology003',
    title: 'Deep learning in radiology: a scoping review',
    year: 2022,
    doi: '10.1000/radiology',
    abstract: 'A scoping review of deep learning applications in radiology imaging.',
    providers: ['openalex', 'semantic_scholar'],
    providerRecords: [
      makeProviderRecord('openalex', { doi: '10.1000/radiology' }),
      makeProviderRecord('semantic_scholar', { doi: '10.1000/radiology' }),
    ],
    access: makeAccess({
      landingPageUrl: 'https://example.org/landing/radiology',
      verifiedOpenAccess: false,
      openAccessStatus: 'closed',
      openAccessClaims: [
        {
          provider: 'openalex',
          status: 'closed',
          evidence: 'OpenAlex open_access.is_oa=false',
          url: null,
          license: null,
        },
      ],
    }),
    metrics: {
      citedByCount: 300,
      referenceCount: 88,
      note: 'Metrics are provider-reported metadata and are not used for relevance ranking.',
    },
    relevance: makeRelevance(72, 'relevant', {
      explanation: 'Abstract matches healthcare imaging and machine learning concepts.',
    }),
  });

  const p4 = makeCorpusPaper(4, {
    id: 'paper_governance004',
    title: 'AI governance frameworks for health systems',
    year: 2021,
    doi: null,
    abstract: null,
    keywords: ['governance', 'health systems'],
    concepts: ['Governance'],
    providers: ['crossref'],
    providerRecords: [
      makeProviderRecord('crossref', {
        doi: null,
        abstract: null,
        abstractAvailable: false,
      }),
    ],
    access: makeAccess({
      abstractAvailable: false,
      landingPageUrl: null,
      pdfUrl: null,
      verifiedOpenAccess: null,
      openAccessStatus: 'unknown',
      accessLevel: 'metadata',
    }),
    metrics: {
      citedByCount: null,
      referenceCount: null,
      note: 'Metrics are provider-reported metadata and are not used for relevance ranking.',
    },
    relevance: makeRelevance(55, 'partially_relevant', {
      explanation: 'Title matches AI and health systems but the abstract is unavailable.',
      breakdown: {
        titleCoverage: 0.5,
        abstractCoverage: 0,
        keywordCoverage: 0,
        conceptCoverage: 0.4,
        venueCoverage: 0,
      },
    }),
    dedup: {
      merged: false,
      methods: [],
      confidence: null,
      mergedProviderCount: 1,
      mergedRecordCount: 1,
      identifiersMatched: [],
    },
  });

  const p5 = makeCorpusPaper(5, {
    id: 'paper_xai005',
    title: 'Explainable AI in clinical decision support',
    year: 2025,
    doi: '10.1000/xai',
    abstract:
      'Explainable artificial intelligence methods for clinical decision support in hospitals.',
    providers: ['openalex', 'crossref', 'semantic_scholar', 'unpaywall'],
    providerRecords: [
      makeProviderRecord('openalex', { doi: '10.1000/xai' }),
      makeProviderRecord('crossref', { doi: '10.1000/xai' }),
      makeProviderRecord('semantic_scholar', { doi: '10.1000/xai' }),
      makeProviderRecord('unpaywall', {
        doi: '10.1000/xai',
        openAccessStatus: 'open_access',
        openAccess: true,
        openAccessEvidence: 'Unpaywall is_oa=true',
      }),
    ],
    access: makeAccess({
      landingPageUrl: 'https://example.org/landing/xai',
      verifiedOpenAccess: true,
      openAccessStatus: 'open_access',
    }),
    metrics: {
      citedByCount: 12,
      referenceCount: 5,
      note: 'Metrics are provider-reported metadata and are not used for relevance ranking.',
    },
    relevance: makeRelevance(88, 'highly_relevant', {
      explanation: 'Title matches AI and clinical decision support concepts.',
    }),
  });

  const p6 = makeCorpusPaper(6, {
    id: 'paper_rural006',
    title: 'Digital health adoption in rural India',
    year: 2020,
    doi: '10.1000/rural',
    abstract: 'Digital health adoption patterns in rural India.',
    providers: ['openalex', 'europe_pmc'],
    access: makeAccess({
      landingPageUrl: 'https://example.org/landing/rural',
      verifiedOpenAccess: true,
      openAccessStatus: 'open_access',
    }),
    metrics: {
      citedByCount: 60,
      referenceCount: 30,
      note: 'Metrics are provider-reported metadata and are not used for relevance ranking.',
    },
    relevance: makeRelevance(48, 'partially_relevant', {
      explanation: 'Abstract matches the India domain and healthcare context.',
    }),
  });

  const p7 = makeCorpusPaper(7, {
    id: 'paper_arxiv007',
    title: 'Artificial intelligence in healthcare: a preprint perspective',
    year: 2024,
    doi: null,
    arxivId: '2401.01234',
    isPreprint: true,
    publicationType: 'preprint',
    venue: 'arXiv',
    abstract: 'A preprint discussing artificial intelligence in healthcare.',
    providers: ['arxiv'],
    providerRecords: [
      makeProviderRecord('arxiv', {
        doi: null,
        arxivId: '2401.01234',
        isPreprint: true,
        venue: 'arXiv',
        publicationType: 'preprint',
        openAccessStatus: 'open_access',
        openAccess: true,
        openAccessEvidence: 'arXiv record is an open-access preprint',
        recordUrl: 'https://arxiv.org/abs/2401.01234',
        landingPageUrl: 'https://arxiv.org/abs/2401.01234',
      }),
    ],
    access: makeAccess({
      landingPageUrl: 'https://arxiv.org/abs/2401.01234',
      pdfUrl: 'https://arxiv.org/pdf/2401.01234',
      verifiedOpenAccess: true,
      openAccessStatus: 'open_access',
      openAccessClaims: [
        {
          provider: 'arxiv',
          status: 'open_access',
          evidence: 'arXiv record is an open-access preprint',
          url: 'https://arxiv.org/abs/2401.01234',
          license: null,
        },
      ],
    }),
    metrics: {
      citedByCount: null,
      referenceCount: null,
      note: 'Metrics are provider-reported metadata and are not used for relevance ranking.',
    },
    relevance: makeRelevance(30, 'weakly_relevant', {
      explanation: 'Only the title partially matches the topic; the record is a preprint.',
    }),
    dedup: {
      merged: false,
      methods: [],
      confidence: null,
      mergedProviderCount: 1,
      mergedRecordCount: 1,
      identifiersMatched: [],
    },
  });

  const p8 = makeCorpusPaper(8, {
    id: 'paper_pottery008',
    title: 'A history of pottery',
    year: 2001,
    doi: '10.1000/pottery',
    abstract: null,
    keywords: ['ceramics'],
    concepts: ['Ceramics'],
    providers: ['crossref'],
    providerRecords: [
      makeProviderRecord('crossref', {
        doi: '10.1000/pottery',
        abstract: null,
        abstractAvailable: false,
      }),
    ],
    access: makeAccess({
      abstractAvailable: false,
      landingPageUrl: null,
      verifiedOpenAccess: null,
      openAccessStatus: 'unknown',
      accessLevel: 'metadata',
    }),
    metrics: {
      citedByCount: 3,
      referenceCount: 10,
      note: 'Metrics are provider-reported metadata and are not used for relevance ranking.',
    },
    relevance: makeRelevance(8, 'weakly_relevant', {
      explanation: 'No topic concepts were found in the title, abstract or keywords.',
      matchedConcepts: [],
      matchedKeywords: [],
      matchedFields: [],
      matchedTerms: [],
    }),
    dedup: {
      merged: false,
      methods: [],
      confidence: null,
      mergedProviderCount: 1,
      mergedRecordCount: 1,
      identifiersMatched: [],
    },
  });

  return [p1, p2, p3, p4, p5, p6, p7, p8];
}

export function makeProviderStatuses(
  overrides: Partial<Record<ProviderId, Partial<ProviderStatus>>> = {}
): ProviderStatus[] {
  const defaults: Record<ProviderId, Partial<ProviderStatus>> = {
    openalex: { resultCount: 12, requestCount: 2, attempts: 2, queriesExecuted: ['Artificial intelligence in healthcare India'] },
    crossref: { resultCount: 10, requestCount: 1, attempts: 1, queriesExecuted: ['Artificial intelligence in healthcare'] },
    semantic_scholar: { resultCount: 6, requestCount: 1, attempts: 1, queriesExecuted: ['Artificial intelligence in healthcare'] },
    arxiv: { resultCount: 1, requestCount: 1, attempts: 1, queriesExecuted: ['artificial intelligence healthcare'] },
    pubmed: { resultCount: 8, requestCount: 2, attempts: 2, queriesExecuted: ['artificial intelligence healthcare diagnosis'] },
    europe_pmc: { resultCount: 8, requestCount: 2, attempts: 2, queriesExecuted: ['artificial intelligence healthcare diagnosis'] },
    unpaywall: { role: 'doi_enrichment', resultCount: 4, requestCount: 4, attempts: 4, queriesExecuted: [] },
  };
  return PROVIDER_IDS.map((provider) => {
    const role = defaults[provider].role ?? 'search';
    return {
      provider,
      label: PROVIDER_LABELS[provider],
      role,
      status: 'ok',
      message:
        role === 'doi_enrichment'
          ? 'Enriched open-access status for 4 unique DOIs.'
          : 'Retrieved normalized records.',
      requestCount: 1,
      resultCount: 0,
      attempts: 1,
      queriesExecuted: [],
      rateLimited: false,
      retryAfterSeconds: null,
      startedAt: FIXED_NOW,
      finishedAt: FIXED_NOW,
      durationMs: 420,
      ...defaults[provider],
      ...overrides[provider],
    } as ProviderStatus;
  });
}

export function makeQueryPlan(input: ResearchInput = DEFAULT_INPUT): QueryPlan {
  return {
    originalTopic: input.topic,
    normalizedInput: input,
    keywords: ['artificial intelligence', 'healthcare'],
    concepts: [
      { term: 'artificial intelligence', weight: 5, source: 'topic' },
      { term: 'healthcare', weight: 4, source: 'topic' },
      { term: 'india', weight: 3, source: 'domain' },
    ],
    synonyms: {},
    queries: [
      {
        id: 'q1',
        text: input.topic,
        source: 'topic',
        reason: 'Original topic preserved verbatim.',
      },
      {
        id: 'q2',
        text: 'artificial intelligence healthcare India',
        source: 'combined',
        reason: 'Combined core concepts with the research domain.',
      },
      {
        id: 'q3',
        text: 'artificial intelligence healthcare diagnosis',
        source: 'keywords',
        reason: 'Added user-specified keywords.',
      },
    ],
    generatedAt: FIXED_NOW,
  };
}

export function makeDedupSummary(papersCount = 8): DedupSummary {
  return {
    inputRecords: papersCount + 8,
    uniquePapers: papersCount,
    duplicatesMerged: 8,
    conflictsDetected: 2,
    byMethod: { exact_doi: 6, title_year_author: 2 },
    byConfidence: { high: 6, medium: 2 },
  };
}

export function makeCorpus(overrides: Partial<ResearchCorpus> = {}): ResearchCorpus {
  const papers = overrides.papers ?? makeSamplePapers();
  const input = overrides.input ?? DEFAULT_INPUT;
  return {
    corpusVersion: '2.0',
    corpusId: 'corpus_test_1234567890abcdef',
    createdAt: FIXED_NOW,
    updatedAt: FIXED_NOW,
    input,
    queryPlan: makeQueryPlan(input),
    papers,
    providerStatuses: makeProviderStatuses(),
    dedupSummary: makeDedupSummary(papers.length),
    warnings: [],
    partial: false,
    totalPapers: papers.length,
    fullTextRetrieved: false,
    ...overrides,
  };
}

export function makeSearchResponse(
  overrides: Partial<ResearchCorpus> = {}
): LiteratureSearchResponse {
  const corpus = makeCorpus(overrides);
  return {
    requestId: 'req-test-fixture-1',
    corpus,
    providerStatuses: corpus.providerStatuses,
    queryPlan: corpus.queryPlan,
    partial: corpus.partial,
    warnings: corpus.warnings,
    generatedAt: FIXED_NOW,
  };
}

export function makeProviderInfos(): ProviderInfo[] {
  return PROVIDER_IDS.map((id) => ({
    id,
    name: PROVIDER_LABELS[id],
    role: id === 'unpaywall' ? 'doi_enrichment' : 'search',
    capabilities:
      id === 'unpaywall' ? ['doi_enrichment'] : ['search', 'doi_lookup'],
    configured: true,
    configRequirements: [],
    rateLimitNote: 'Polite pool / documented rate limits apply.',
    docsUrl: `https://example.org/docs/${id}`,
    health: 'unknown' as const,
    lastCheckedAt: null,
    lastStatus: null,
    lastMessage: null,
    lastDurationMs: null,
    lastResultCount: null,
  }));
}

export function jsonResponse(
  body: unknown,
  init: { status?: number; headers?: Record<string, string> } = {}
): Response {
  const status = init.status ?? 200;
  const headers = new Headers({
    'content-type': 'application/json',
    'x-request-id': 'req-test-fixture-1',
    ...init.headers,
  });
  return {
    ok: status >= 200 && status < 300,
    status,
    headers,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

export function apiErrorResponse(
  status: number,
  code: string,
  message: string,
  details?: Array<{ field?: string; message?: string }>
): Response {
  return jsonResponse(
    {
      error: {
        code,
        message,
        requestId: 'req-test-error-1',
        details: details ?? null,
      },
    },
    { status, headers: { 'x-request-id': 'req-test-error-1' } }
  );
}
