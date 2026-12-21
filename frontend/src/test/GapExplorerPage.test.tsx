import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GapExplorerPage } from '../features/gap-explorer/GapExplorerPage';
import { ToastProvider } from '../context/ToastContext';
import * as apiModule from '../services/api';
import type {
  GapAnalysisResponse,
  GapEvidenceExcerpt,
  GapFinding,
  GapPaperRecord,
  GapProviderHealth,
  GapQuestion,
} from '../types';

const GAP_LABEL = 'Potential gap in the retrieved literature';

function makeEvidence(overrides: Partial<GapEvidenceExcerpt> = {}): GapEvidenceExcerpt {
  return {
    id: 'ev-1',
    paper_id: 'openalex:W1',
    paper_title: 'Evidence Grounding in Literature Reviews',
    doi: '10.1000/abc',
    provider: 'openalex',
    providers: ['openalex', 'crossref'],
    canonical_url: 'https://example.org/a',
    year: 2023,
    section: 'limitations',
    excerpt: 'The study is limited to English-language papers and datasets.',
    access_level: 'full_text',
    extracted_at: '2026-01-01T10:00:00+00:00',
    extraction_method: 'jats_xml_section_heading',
    truncated: false,
    ...overrides,
  };
}

function makeFinding(overrides: Partial<GapFinding> = {}): GapFinding {
  return {
    id: 'gap-1',
    title: 'Limited English-language evaluation',
    description:
      'Across 2 retrieved papers, the authors report evaluation limited to English-language corpora.',
    label: GAP_LABEL,
    kind: 'limitation',
    gap_type: 'contextual',
    gap_type_label: 'Contextual gap',
    gap_class: 'explicit',
    gap_class_label: 'Explicit Gap',
    gap_class_note:
      'The cited excerpt(s) explicitly state an author limitation or future-work need; observed only in the retrieved corpus.',
    origin: 'deterministic_evidence_analysis',
    ai_assisted: false,
    support_count: 2,
    evidence_strength: 'moderate',
    confidence_level: 'moderate',
    confidence_explanation:
      'Moderate confidence within the retrieved corpus: deterministic evidence analysis finding classed as Explicit Gap and Contextual gap, supported by 2 of 3 retrieved paper(s) and 2 excerpt(s) (1 full-text, 1 abstract-level); 0 contradictory excerpt(s) mapped in this corpus. Confidence reflects support within the retrieved corpus only and is not proof of a research gap or of global absence. AI/model confidence is not proof.',
    confidence_is_proof: false,
    terms: ['english-language', 'corpora'],
    paper_ids: ['openalex:W1', 'crossref:10.1000/def'],
    supporting_papers: [
      {
        paper_id: 'openalex:W1',
        paper_title: 'Evidence Grounding in Literature Reviews',
        doi: '10.1000/abc',
        providers: ['openalex', 'crossref'],
        canonical_url: 'https://example.org/a',
        year: 2023,
        evidence_ids: ['ev-1'],
        sections: ['limitations'],
        access_levels: ['full_text'],
        extraction_methods: ['jats_xml_section_heading'],
      },
      {
        paper_id: 'crossref:10.1000/def',
        paper_title: 'Open Corpus Evaluation',
        doi: '10.5555/def',
        providers: ['crossref'],
        canonical_url: 'https://example.org/b',
        year: 2024,
        evidence_ids: ['ev-2'],
        sections: ['abstract'],
        access_levels: ['abstract'],
        extraction_methods: ['abstract_limitation_cue_sentence'],
      },
    ],
    evidence: [
      makeEvidence(),
      makeEvidence({
        id: 'ev-2',
        paper_id: 'crossref:10.1000/def',
        paper_title: 'Open Corpus Evaluation',
        doi: '10.5555/def',
        provider: 'crossref',
        providers: ['crossref'],
        canonical_url: 'https://example.org/b',
        year: 2024,
        section: 'abstract',
        excerpt: 'A limitation of this study is that only English papers were included.',
        access_level: 'abstract',
        extraction_method: 'abstract_limitation_cue_sentence',
      }),
    ],
    contradictory_evidence: [],
    evidence_coverage: {
      scope: 'retrieved_corpus_only',
      corpus_size: 3,
      supporting_papers_count: 2,
      supporting_excerpts_count: 2,
      full_text_excerpts: 1,
      abstract_excerpts: 1,
      metadata_excerpts: 0,
      contradictory_evidence_count: 0,
      supporting_paper_ratio: 0.667,
      coverage_label: 'partial',
      note: 'Counts describe only the retrieved corpus and accessible excerpts for this analysis; they are not global evidence coverage or proof of absence.',
    },
    disclaimer:
      'Coverage, themes and gaps reflect only the retrieved corpus for this analysis, not the global literature. A potential gap is not proof that research is absent.',
    ...overrides,
  };
}

function makeQuestion(overrides: Partial<GapQuestion> = {}): GapQuestion {
  return {
    id: 'q-1',
    question: 'How can multilingual retrieval address the limited English-language evaluation?',
    label: 'Suggested research question (evidence-derived)',
    rationale: 'Grounded in the author-stated English-language corpus limitation.',
    origin: 'deterministic_evidence_analysis',
    ai_assisted: false,
    paper_ids: ['openalex:W1'],
    evidence: [makeEvidence()],
    disclaimer:
      'Suggestions for further investigation, not findings. Verify against the cited excerpts.',
    ...overrides,
  };
}

function makePaper(overrides: Partial<GapPaperRecord> = {}): GapPaperRecord {
  return {
    id: 'openalex:W1',
    title: 'Evidence Grounding in Literature Reviews',
    abstract: 'We investigate provenance-preserving extraction of research limitations.',
    authors: ['Ada Researcher', 'Ben Scholar'],
    publication_year: 2023,
    doi: '10.1000/abc',
    source: 'OpenAlex',
    journal: 'Journal of Evidence',
    citation_count: 12,
    url: 'https://example.org/a',
    pdf_url: 'https://example.org/a.pdf',
    is_open_access: true,
    topics: ['Evidence synthesis'],
    providers: ['openalex', 'crossref'],
    external_ids: {},
    first_provider: 'openalex',
    retrieved_at: '2026-01-01T10:00:00+00:00',
    abstract_available: true,
    full_text_attempted: true,
    full_text_status: 'retrieved',
    full_text_source: 'https://example.org/a.pdf',
    full_text_format: 'pdf',
    full_text_chars: 4200,
    full_text_error: null,
    analysis_level: 'full_text',
    evidence_count: 2,
    limitation_count: 2,
    future_work_count: 1,
    reference_count: 0,
    metadata: {},
    ...overrides,
  };
}

function makeAnalysis(overrides: Partial<GapAnalysisResponse> = {}): GapAnalysisResponse {
  const finding = makeFinding();
  const question = makeQuestion();
  const paper = makePaper();
  return {
    id: 'gap-analysis-1',
    userId: 'user-1',
    createdAt: '2026-01-01T10:00:00+00:00',
    updatedAt: '2026-01-01T10:00:05+00:00',
    request: {
      topic: 'evidence grounded literature analysis',
      research_question: 'How can provenance be preserved?',
      keywords: ['provenance', 'evidence'],
      domain: 'Research methodology',
      year_from: 2020,
      year_to: 2026,
      max_papers: 10,
      providers: ['openalex', 'crossref'],
      include_full_text: true,
      use_ai: false,
    },
    status: 'completed',
    gap_status: 'supported',
    evidence_status_message: '2 evidence-backed potential gaps supported by 3 excerpts.',
    overview:
      'Analysis of 3 retrieved papers. Coverage, themes and gaps reflect only the retrieved corpus for this analysis, not the global literature. A potential gap is not proof that research is absent.',
    corpus_note:
      'Coverage, themes and gaps reflect only the retrieved corpus for this analysis, not the global literature. A potential gap is not proof that research is absent.',
    progress: {
      stage: 'completed',
      percent: 100,
      message: 'Analysis complete',
      timeline: [
        { stage: 'retrieval', label: 'Retrieved papers', timestamp: '2026-01-01T10:00:01+00:00', percent: 35 },
        { stage: 'fulltext', label: 'Extracted evidence', timestamp: '2026-01-01T10:00:03+00:00', percent: 70 },
        { stage: 'completed', label: 'Analysis complete', timestamp: '2026-01-01T10:00:05+00:00', percent: 100 },
      ],
    },
    analysis_version: 1,
    retrieved_at: '2026-01-01T10:00:01+00:00',
    completed_at: '2026-01-01T10:00:05+00:00',
    providers_requested: ['openalex', 'crossref'],
    provider_statuses: [
      {
        id: 'openalex',
        name: 'OpenAlex',
        configured: true,
        state: 'available',
        state_label: 'Available',
        message: 'Public API reachable',
      },
      {
        id: 'crossref',
        name: 'Crossref',
        configured: true,
        state: 'available',
        state_label: 'Available',
        message: '2 results returned',
      },
    ],
    provider_errors: [],
    papers: [paper],
    themes: [
      {
        id: 'theme-1',
        label: 'Provenance',
        paper_count: 2,
        paper_ids: ['openalex:W1'],
        terms: ['provenance', 'extraction'],
        basis: 'Observed keywords in retrieved titles/abstracts',
      },
    ],
    coverage: {
      scope: 'observed_retrieved_corpus_only',
      note: 'Coverage reflects only the retrieved corpus for this analysis.',
      corpus_size: 3,
      papers_with_abstract: 2,
      papers_full_text_retrieved: 1,
      papers_abstract_only: 1,
      papers_metadata_only: 1,
      full_text_requested: true,
      full_text_attempted: 3,
      full_text_failed: 1,
      full_text_not_available: 1,
      full_text_too_large: 0,
      full_text_unsupported: 0,
      open_access_papers: 1,
      providers_requested: ['openalex', 'crossref'],
      providers_available: 2,
      providers_failed: 0,
      providers_not_configured: 0,
      years_min: 2022,
      years_max: 2024,
      evidence_total: 3,
      evidence_full_text: 2,
      evidence_abstract: 1,
      evidence_metadata: 0,
      limitation_excerpts: 2,
      future_work_excerpts: 1,
      papers_with_limitations_or_future_work: 2,
      gaps_supported: 1,
      ai_assisted_gaps: 0,
      questions_total: 1,
      ai_assisted_questions: 0,
    },
    coverage_analysis: {
      scope: 'observed_retrieved_corpus_only',
      note: 'Coverage facets are detected only from the retrieved corpus and are not proof that research is absent from the wider literature.',
      method_note: 'Deterministic phrase/cue detection over titles, abstracts, indexed topics and accessible full text.',
      corpus_size: 3,
      topics: [
        {
          id: 'cov-topic-1',
          label: 'Provenance',
          facet_type: 'topic',
          paper_count: 2,
          paper_ids: ['openalex:W1'],
          basis: 'indexed_topic',
          explanation: 'Detected in 2 of 3 retrieved paper(s).',
        },
      ],
      methods: [
        {
          id: 'cov-method-1',
          label: 'Machine learning & AI methods',
          facet_type: 'method',
          paper_count: 1,
          paper_ids: ['openalex:W1'],
          basis: 'title_abstract',
          explanation: 'Detected in 1 of 3 retrieved paper(s).',
        },
      ],
      datasets: [
        {
          id: 'cov-dataset-1',
          label: 'SQuAD',
          facet_type: 'dataset',
          paper_count: 1,
          paper_ids: ['openalex:W1'],
          basis: 'title_abstract',
          explanation: 'Detected in 1 of 3 retrieved paper(s).',
        },
      ],
      populations: [
        {
          id: 'cov-pop-1',
          label: 'Students & learners',
          facet_type: 'population',
          paper_count: 1,
          paper_ids: ['openalex:W1'],
          basis: 'title_abstract',
          explanation: 'Detected in 1 of 3 retrieved paper(s).',
        },
      ],
      publication_trends: [
        { year: 2023, paper_count: 1 },
        { year: 2024, paper_count: 1 },
      ],
      publication_trend_note:
        'Observed publication years span 2023-2024 across 2 dated paper(s); reflects only the retrieved corpus.',
      underrepresented_areas: [
        {
          id: 'cov-under-1',
          label: 'Method: Surveys & questionnaires',
          facet_type: 'underrepresented',
          paper_count: 0,
          paper_ids: [],
          basis: 'not_detected_in_retrieved_corpus',
          explanation:
            'No explicit cue for this method was detected across 3 retrieved paper(s); not evidence of absence.',
        },
      ],
    },
    evidence: [
      makeEvidence(),
      makeEvidence({
        id: 'ev-2',
        paper_id: 'crossref:10.1000/def',
        paper_title: 'Open Corpus Evaluation',
        doi: '10.5555/def',
        provider: 'crossref',
        providers: ['crossref'],
        canonical_url: 'https://example.org/b',
        year: 2024,
        section: 'abstract',
        excerpt: 'A limitation of this study is that only English papers were included.',
        access_level: 'abstract',
        extraction_method: 'abstract_limitation_cue_sentence',
      }),
      makeEvidence({
        id: 'ev-3',
        paper_id: 'crossref:10.1000/def',
        paper_title: 'Open Corpus Evaluation',
        doi: '10.5555/def',
        provider: 'crossref',
        providers: ['crossref'],
        canonical_url: 'https://example.org/b',
        year: 2024,
        section: 'future_scope',
        excerpt: 'Future research should test multilingual retrieval.',
        access_level: 'full_text',
        extraction_method: 'jats_xml_section_heading',
      }),
    ],
    limitations: [makeEvidence()],
    future_work: [
      makeEvidence({
        id: 'ev-3',
        paper_id: 'crossref:10.1000/def',
        paper_title: 'Open Corpus Evaluation',
        doi: '10.5555/def',
        provider: 'crossref',
        providers: ['crossref'],
        canonical_url: 'https://example.org/b',
        year: 2024,
        section: 'future_scope',
        excerpt: 'Future research should test multilingual retrieval.',
        access_level: 'full_text',
        extraction_method: 'jats_xml_section_heading',
      }),
    ],
    gaps: [finding],
    questions: [question],
    ai_theme_interpretations: [],
    ai_future_work_interpretations: [],
    ai: {
      requested: false,
      checked: false,
      available: null,
      used: false,
      model: '',
      status: 'not_requested',
      details: '',
      error: null,
      suggestion_count: 0,
      question_count: 0,
      theme_interpretation_count: 0,
      future_work_interpretation_count: 0,
      rejected_claims: [],
    },
    saved_note_ids: [],
    created_report_ids: [],
    refresh_count: 0,
    ...overrides,
  };
}

const healthFixture: GapProviderHealth = {
  checked_at: '2026-01-01T09:59:00+00:00',
  probed: false,
  providers: [
    {
      id: 'openalex',
      name: 'OpenAlex',
      configured: true,
      state: 'available',
      state_label: 'Available',
      message: 'Public API reachable',
    },
    {
      id: 'semantic_scholar',
      name: 'Semantic Scholar',
      configured: true,
      state: 'rate_limited',
      state_label: 'Rate limited',
      message: 'HTTP 429 from the provider; retry later',
    },
    {
      id: 'crossref',
      name: 'Crossref',
      configured: true,
      state: 'available',
      state_label: 'Available',
      message: 'Public REST API',
    },
    {
      id: 'core',
      name: 'CORE',
      configured: false,
      state: 'not_configured',
      state_label: 'Not configured',
      message: 'Optional CORE_API_KEY is not configured',
    },
    {
      id: 'doaj',
      name: 'DOAJ',
      configured: true,
      state: 'available',
      state_label: 'Available',
      message: 'Public DOAJ API v4 (no API key required)',
    },
  ],
  ai: {
    available: true,
    model: 'qwen2.5:1.5b',
    details: 'Local Ollama model ready',
  },
  states: {
    available: 'Available',
    rate_limited: 'Rate limited',
    not_configured: 'Not configured',
  },
  note: 'Provider health is indicative only.',
};

function renderPage() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <GapExplorerPage />
      </ToastProvider>
    </MemoryRouter>
  );
}

type GetImpl = (
  url: string,
  config?: unknown
) => Promise<{ data: unknown } | undefined>;
type PostImpl = (url: string, data?: unknown) => Promise<{ data: unknown }>;

function mockGets(overrides: { health?: GapProviderHealth; analyses?: unknown[]; get?: GetImpl } = {}) {
  const getSpy = vi.spyOn(apiModule.api, 'get').mockImplementation((async (url: string, config?: unknown) => {
    if (overrides.get) {
      const custom = await overrides.get(url, config);
      if (custom) return custom;
    }
    if (url === '/gap-explorer/providers/health') {
      const health = overrides.health || healthFixture;
      if (config && typeof config === 'object' && (config as { params?: { probe?: boolean } }).params?.probe && health) {
        return { data: { ...health, probed: true } };
      }
      return { data: health };
    }
    if (url === '/gap-explorer/analyses') {
      return { data: overrides.analyses || [] };
    }
    throw new Error(`Unexpected GET ${url}`);
  }) as never);
  return getSpy;
}

describe('GapExplorerPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the form, provider health states, and initial empty state', async () => {
    mockGets();
    renderPage();

    expect(screen.getByRole('heading', { name: 'Research Gap Explorer' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Research Topic/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Research Question/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Keywords/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Domain/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Year From/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Year To/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Paper Limit/i)).toBeInTheDocument();

    expect(await screen.findAllByText('Semantic Scholar')).not.toHaveLength(0);
    expect(await screen.findAllByText('Rate limited')).not.toHaveLength(0);
    expect((await screen.findAllByText('DOAJ')).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Not configured').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Local Ollama model ready/)).toBeInTheDocument();

    expect(screen.getByText('Explore evidence-backed research gaps')).toBeInTheDocument();
    expect(
      screen.getByText(/Potential gap in the retrieved literature/)
    ).toBeInTheDocument();
  });

  it('submits a research gap analysis request and renders the full evidence-backed result', async () => {
    const user = userEvent.setup();
    const analysis = makeAnalysis();
    mockGets();
    const postSpy = vi.spyOn(apiModule.api, 'post').mockImplementation((async (url: string) => {
      if (url === '/gap-explorer/analyses') return { data: analysis };
      throw new Error(`Unexpected POST ${url}`);
    }) as PostImpl as never);

    renderPage();
    await screen.findByText(/Last checked:/);

    await user.type(screen.getByLabelText(/Research Topic/i), 'evidence grounded literature analysis');
    await user.type(screen.getByLabelText(/Research Question/i), 'How can provenance be preserved?');
    await user.type(screen.getByLabelText(/Keywords/i), 'provenance, evidence');
    await user.type(screen.getByLabelText(/Domain/i), 'Research methodology');
    await user.type(screen.getByLabelText(/Year From/i), '2020');
    await user.type(screen.getByLabelText(/Year To/i), '2026');
    await user.clear(screen.getByLabelText(/Paper Limit/i));
    await user.type(screen.getByLabelText(/Paper Limit/i), '10');
    await user.click(
      screen.getByRole('checkbox', { name: /Use optional local AI/i })
    );

    await user.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));

    expect(await screen.findByText('Analysis completed')).toBeInTheDocument();
    expect(postSpy).toHaveBeenCalledWith(
      '/gap-explorer/analyses',
      expect.objectContaining({
        topic: 'evidence grounded literature analysis',
        research_question: 'How can provenance be preserved?',
        keywords: ['provenance', 'evidence'],
        domain: 'Research methodology',
        year_from: 2020,
        year_to: 2026,
        max_papers: 10,
        include_full_text: true,
        use_ai: false,
      })
    );
    const sentPayload = postSpy.mock.calls[0][1] as Record<string, unknown>;
    expect(Array.isArray(sentPayload.providers)).toBe(true);
    expect(sentPayload.providers).toContain('openalex');
    expect(sentPayload.providers).toContain('doaj');

    // Overview, coverage, themes, gaps, questions.
    expect(screen.getByText(/Analysis of 3 retrieved papers/)).toBeInTheDocument();
    expect(screen.getAllByText(/Observed corpus coverage/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Provenance').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(GAP_LABEL).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Limited English-language evaluation')).toBeInTheDocument();
    expect(screen.getByText('Suggested research question (evidence-derived)')).toBeInTheDocument();
    expect(
      screen.getByText(/How can multilingual retrieval address the limited English-language evaluation\?/)
    ).toBeInTheDocument();
    expect(screen.getByText('Analysis progress (100%)')).toBeInTheDocument();
    expect(screen.getByText(/publication years 2022–2024/)).toBeInTheDocument();
    expect(screen.getByText(/full-text attempts 3/)).toBeInTheDocument();

    // Evidence is tabbed into author limitations, future work, all evidence, papers.
    await user.click(screen.getByRole('tab', { name: /Future Work \(1\)/i }));
    expect(screen.getByText(/Future research should test multilingual retrieval\./)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Retrieved Papers \(1\)/i }));
    expect(screen.getAllByText('Full text analysed').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Full text status: retrieved \(pdf\)/)).toBeInTheDocument();
  });

  it('shows loading progress while an analysis request is pending', async () => {
    const user = userEvent.setup();
    mockGets();
    let resolvePost: ((value: { data: unknown }) => void) | undefined;
    vi.spyOn(apiModule.api, 'post').mockImplementation((() =>
      new Promise((resolve) => {
        resolvePost = resolve;
      })) as never);

    renderPage();
    await screen.findByText(/Last checked:/);
    await user.type(screen.getByLabelText(/Research Topic/i), 'pending analysis topic');
    await user.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));

    expect(
      await screen.findByText(/Retrieving papers, extracting verbatim evidence/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Analyzing retrieved literature/i })).toBeDisabled();

    resolvePost?.({ data: makeAnalysis() });
    expect(await screen.findByText('Analysis completed')).toBeInTheDocument();
  });

  it('opens the evidence inspector with full provenance and no inferred page numbers', async () => {
    const user = userEvent.setup();
    mockGets();
    vi.spyOn(apiModule.api, 'post').mockResolvedValue({ data: makeAnalysis() } as never);

    renderPage();
    await screen.findByText(/Last checked:/);
    await user.type(screen.getByLabelText(/Research Topic/i), 'evidence grounded analysis');
    await user.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));

    await screen.findByText('Analysis completed');
    const inspectButtons = screen.getAllByRole('button', { name: /Inspect evidence \(2\)/i });
    await user.click(inspectButtons[0]);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/Evidence for: Limited English-language evaluation/)).toBeInTheDocument();
    expect(
      within(dialog).getByText(/The study is limited to English-language papers and datasets\./)
    ).toBeInTheDocument();
    expect(within(dialog).getAllByText('Full text').length).toBeGreaterThanOrEqual(1);
    expect(within(dialog).getAllByText('Limitations').length).toBeGreaterThanOrEqual(1);
    expect(within(dialog).getByText(/jats xml section heading/)).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: /DOI: 10\.1000\/abc/i })).toHaveAttribute(
      'href',
      'https://doi.org/10.1000/abc'
    );
    expect(within(dialog).getAllByRole('link', { name: /Canonical source/i })[0]).toHaveAttribute(
      'href',
      'https://example.org/a'
    );
    expect(within(dialog).getByText(/openalex \(\+1 merged\)/)).toBeInTheDocument();
    expect(within(dialog).queryByText(/Page \d/i)).not.toBeInTheDocument();
    expect(within(dialog).getByText(/Page numbers are not inferred/i)).toBeInTheDocument();
  });

  it('shows a PDF page number only when the excerpt matched that page exactly', async () => {
    const user = userEvent.setup();
    mockGets();
    const analysis = makeAnalysis({
      gaps: [
        makeFinding({
          evidence: [makeEvidence({ page_number: 2 })],
          support_count: 1,
        }),
      ],
    });
    vi.spyOn(apiModule.api, 'post').mockResolvedValue({ data: analysis } as never);

    renderPage();
    await screen.findByText(/Last checked:/);
    await user.type(screen.getByLabelText(/Research Topic/i), 'pdf page provenance');
    await user.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));
    await screen.findByText('Analysis completed');

    await user.click(screen.getAllByRole('button', { name: /Inspect evidence \(1\)/i })[0]);
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText('Page 2 (exact PDF page text match)')
    ).toBeInTheDocument();
    expect(within(dialog).queryByText(/Not available/)).not.toBeInTheDocument();
    expect(within(dialog).getByText(/Page numbers are not inferred/i)).toBeInTheDocument();
  });

  it('saves supported findings to Notes and creates a report from supported findings', async () => {
    const user = userEvent.setup();
    mockGets();
    const postSpy = vi.spyOn(apiModule.api, 'post').mockImplementation((async (url: string, data?: unknown) => {
      if (url === '/gap-explorer/analyses') return { data: makeAnalysis() };
      if (url === '/gap-explorer/analyses/gap-analysis-1/save-notes') {
        expect(data).toEqual({ include_questions: true });
        return {
          data: {
            analysis_id: 'gap-analysis-1',
            saved_finding_ids: ['gap-1'],
            saved_question_count: 1,
            note: {
              id: 'note-1',
              userId: 'user-1',
              title: 'Gap Explorer: evidence grounded literature analysis',
              content: 'Potential gap in the retrieved literature',
              tags: ['gap-explorer'],
              project_id: null,
              paper_id: null,
              createdAt: '2026-01-01T10:00:00+00:00',
              updatedAt: '2026-01-01T10:00:00+00:00',
            },
          },
        };
      }
      if (url === '/gap-explorer/analyses/gap-analysis-1/create-report') {
        expect(data).toEqual({ include_questions: true });
        return {
          data: {
            analysis_id: 'gap-analysis-1',
            supported_finding_ids: ['gap-1'],
            cited_paper_ids: ['openalex:W1', 'crossref:10.1000/def'],
            report: {
              id: 'report-1',
              userId: 'user-1',
              title: 'Research Gap Report: evidence grounded literature analysis',
              project_id: null,
              paper_ids: ['openalex:W1'],
              selected_sections: ['gaps'],
              sections: [{ key: 'gaps', title: 'Potential Gaps', content: GAP_LABEL, is_ai_draft: false }],
              references: ['Ada Researcher (2023). Evidence Grounding in Literature Reviews.'],
              createdAt: '2026-01-01T10:00:00+00:00',
              updatedAt: '2026-01-01T10:00:00+00:00',
            },
          },
        };
      }
      throw new Error(`Unexpected POST ${url}`);
    }) as PostImpl as never);

    renderPage();
    await screen.findByText(/Last checked:/);
    await user.type(screen.getByLabelText(/Research Topic/i), 'evidence grounded analysis');
    await user.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));
    await screen.findByText('Analysis completed');

    await user.click(screen.getByRole('button', { name: /Save Findings to Notes/i }));
    expect(
      await screen.findByText('Saved 1 supported finding(s) to Notes')
    ).toBeInTheDocument();
    expect(await screen.findByText('1 note(s) saved')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Create Report/i }));
    expect(
      await screen.findByText(
        'Created report: Research Gap Report: evidence grounded literature analysis'
      )
    ).toBeInTheDocument();
    expect(await screen.findByText('1 report(s) created')).toBeInTheDocument();

    expect(postSpy).toHaveBeenCalledWith(
      '/gap-explorer/analyses/gap-analysis-1/save-notes',
      { include_questions: true }
    );
    expect(postSpy).toHaveBeenCalledWith(
      '/gap-explorer/analyses/gap-analysis-1/create-report',
      { include_questions: true }
    );
  });

  it('refreshes an existing analysis and updates the analysis version', async () => {
    const user = userEvent.setup();
    mockGets();
    vi.spyOn(apiModule.api, 'post').mockImplementation((async (url: string) => {
      if (url === '/gap-explorer/analyses') return { data: makeAnalysis() };
      if (url === '/gap-explorer/analyses/gap-analysis-1/refresh') {
        return {
          data: makeAnalysis({
            analysis_version: 2,
            refresh_count: 1,
            saved_note_ids: ['note-1'],
            created_report_ids: ['report-1'],
          }),
        };
      }
      throw new Error(`Unexpected POST ${url}`);
    }) as PostImpl as never);

    renderPage();
    await screen.findByText(/Last checked:/);
    await user.type(screen.getByLabelText(/Research Topic/i), 'refreshable topic');
    await user.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));
    await screen.findByText('Analysis completed');

    await user.click(screen.getByRole('button', { name: /Refresh Analysis/i }));
    expect(await screen.findByText('Analysis v2')).toBeInTheDocument();
    expect(screen.getByText('Refreshed 1x')).toBeInTheDocument();
    expect(await screen.findByText('Analysis refreshed (version 2)')).toBeInTheDocument();
    expect(screen.getByText('1 note(s) saved')).toBeInTheDocument();
    expect(screen.getByText('1 report(s) created')).toBeInTheDocument();
  });

  it('shows an AI-unavailable state while retaining deterministic gap findings', async () => {
    const user = userEvent.setup();
    mockGets();
    vi.spyOn(apiModule.api, 'post').mockResolvedValue({
      data: makeAnalysis({
        ai: {
          requested: true,
          checked: true,
          available: false,
          used: false,
          model: 'qwen2.5:1.5b',
          status: 'unavailable',
          details: 'Ollama is not running on localhost.',
          error: null,
          suggestion_count: 0,
          question_count: 0,
          theme_interpretation_count: 0,
          future_work_interpretation_count: 0,
          rejected_claims: [],
        },
      }),
    } as never);

    renderPage();
    await screen.findByText(/Last checked:/);
    await user.type(screen.getByLabelText(/Research Topic/i), 'ai unavailable topic');
    await user.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));

    expect(
      await screen.findByText(
        'Local AI unavailable — deterministic evidence analysis is still shown'
      )
    ).toBeInTheDocument();
    expect(screen.getByText(/Ollama is not running on localhost\./)).toBeInTheDocument();
    expect(screen.getByText('Limited English-language evaluation')).toBeInTheDocument();
    expect(screen.getAllByText(GAP_LABEL).length).toBeGreaterThanOrEqual(1);
  });

  it('shows invalid AI output as rejected and AI-assisted suggestions as labeled suggestions', async () => {
    const user = userEvent.setup();
    mockGets();
    const aiFinding = makeFinding({
      id: 'gap-ai',
      ai_assisted: true,
      origin: 'ai_assisted_suggestion',
      label: `${GAP_LABEL} (AI-assisted synthesis; verify against cited evidence)`,
    });
    vi.spyOn(apiModule.api, 'post').mockResolvedValue({
      data: makeAnalysis({
        ai: {
          requested: true,
          checked: true,
          available: true,
          used: true,
          model: 'qwen2.5:1.5b',
          status: 'used',
          details: 'AI returned 2 candidate suggestions; 1 rejected.',
          error: null,
          suggestion_count: 1,
          question_count: 0,
          theme_interpretation_count: 0,
          future_work_interpretation_count: 0,
          rejected_claims: [{ claim: 'Quantum claim', reason: 'unsupported_or_absent_citation' }],
        },
        gaps: [makeFinding(), aiFinding],
      }),
    } as never);

    renderPage();
    await screen.findByText(/Last checked:/);
    await user.type(screen.getByLabelText(/Research Topic/i), 'ai suggestion topic');
    await user.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));

    expect(
      await screen.findByText('Local AI suggestions were validated against cited evidence')
    ).toBeInTheDocument();
    expect(screen.getByText(/1 AI claim\(s\) were rejected/)).toBeInTheDocument();
    expect(screen.getByText('AI-assisted synthesis')).toBeInTheDocument();
    expect(
      screen.getByText(`${GAP_LABEL} (AI-assisted synthesis; verify against cited evidence)`)
    ).toBeInTheDocument();
  });

  it('renders validated AI theme and future-work interpretations with grounding', async () => {
    const user = userEvent.setup();
    mockGets();
    const futureEvidence = makeEvidence({
      id: 'ev-ai-fw',
      excerpt: 'Future research should test multilingual retrieval.',
      section: 'future_scope',
      extraction_method: 'jats_xml_section_heading',
    });
    vi.spyOn(apiModule.api, 'post').mockResolvedValue({
      data: makeAnalysis({
        ai_theme_interpretations: [
          {
            id: 'theme-ai-1',
            theme_id: 'theme-1',
            theme_label: 'Provenance',
            interpretation:
              'Provenance extraction appears as a recurring theme across the retrieved papers.',
            paper_ids: ['openalex:W1'],
            matched_terms: ['provenance', 'extraction'],
            origin: 'ai_assisted_interpretation',
            ai_assisted: true,
            disclaimer:
              'AI-assisted interpretation of an observed theme in the retrieved corpus only; verify against the cited papers. It is not a finding, not proof of a gap, and not evidence of global absence.',
          },
        ],
        ai_future_work_interpretations: [
          {
            id: 'future-ai-1',
            interpretation:
              'Authors suggest evaluating multilingual retrieval in future research.',
            paper_ids: ['crossref:10.1000/def'],
            matched_terms: ['multilingual', 'retrieval'],
            evidence: [futureEvidence],
            origin: 'ai_assisted_interpretation',
            ai_assisted: true,
            disclaimer:
              'AI-assisted interpretation of author-stated future-work excerpts in the retrieved corpus only; verify against the cited excerpts. It is not an author claim, finding, or proof of global absence.',
          },
        ],
        ai: {
          requested: true,
          checked: true,
          available: true,
          used: true,
          model: 'test-local-model',
          status: 'used',
          details: 'AI output was validated against cited evidence.',
          error: null,
          suggestion_count: 0,
          question_count: 0,
          theme_interpretation_count: 1,
          future_work_interpretation_count: 1,
          rejected_claims: [],
        },
      }),
    } as never);

    renderPage();
    await screen.findByText(/Last checked:/);
    await user.type(screen.getByLabelText(/Research Topic/i), 'ai interpretations topic');
    await user.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));

    expect(
      await screen.findByText(/AI-assisted theme interpretations \(verify against cited papers\)/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Provenance extraction appears as a recurring theme across the retrieved papers.'
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(/1 theme interpretation\(s\) and 1 future-work interpretation\(s\) retained/)
    ).toBeInTheDocument();
    expect(screen.getByText(/papers: openalex:W1/i)).toBeInTheDocument();
    expect(screen.getByText(/Matched terms: provenance, extraction/)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Future Work \(1\)/i }));
    expect(
      await screen.findByText(
        /AI-assisted future-work interpretations \(verify against cited excerpts\)/
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText('Authors suggest evaluating multilingual retrieval in future research.')
    ).toBeInTheDocument();
    expect(screen.getAllByText(/crossref:10\.1000\/def/).length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText(/Future research should test multilingual retrieval\./).length
    ).toBeGreaterThanOrEqual(2);
  });

  it('handles insufficient evidence by showing no gaps and disabling save/report actions', async () => {
    const user = userEvent.setup();
    mockGets();
    vi.spyOn(apiModule.api, 'post').mockResolvedValue({
      data: makeAnalysis({
        gap_status: 'insufficient_evidence',
        evidence_status_message:
          'Insufficient explicit evidence: no explicit author-stated limitations or future-work statements were found in the retrieved abstracts/full texts of 1 paper(s).',
        gaps: [],
        questions: [],
        evidence: [],
        limitations: [],
        future_work: [],
        ai: {
          requested: true,
          checked: true,
          available: true,
          used: false,
          model: 'qwen2.5:1.5b',
          status: 'skipped_no_evidence',
          details: 'No explicit evidence excerpts were found.',
          error: null,
          suggestion_count: 0,
          question_count: 0,
          theme_interpretation_count: 0,
          future_work_interpretation_count: 0,
          rejected_claims: [],
        },
      }),
    } as never);

    renderPage();
    await screen.findByText(/Last checked:/);
    await user.type(screen.getByLabelText(/Research Topic/i), 'insufficient evidence topic');
    await user.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));

    expect(
      (
        await screen.findAllByText(
          /Insufficient explicit evidence: no explicit author-stated limitations/i
        )
      ).length
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Save Findings to Notes').closest('button')).toBeDisabled();
    expect(screen.getByText('Create Report').closest('button')).toBeDisabled();
    expect(
      screen.getByText('No evidence-backed research questions were suggested for the retrieved corpus.')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Local AI synthesis skipped — no supporting excerpts were found')
    ).toBeInTheDocument();
  });

  it('shows partial results and failed/no-result states clearly', async () => {
    const user = userEvent.setup();
    mockGets();
    let mode: 'partial' | 'no_results' | 'failed' = 'partial';
    vi.spyOn(apiModule.api, 'post').mockImplementation((async () => {
      if (mode === 'partial') {
        return {
          data: makeAnalysis({
            status: 'partial',
            provider_errors: [
              { provider: 'semantic_scholar', message: 'Provider rate limit reached (HTTP 429).' },
              { provider: 'crossref', message: 'Provider temporarily unavailable (HTTP 503).' },
            ],
          }),
        };
      }
      if (mode === 'no_results') {
        return {
          data: makeAnalysis({
            status: 'no_results',
            gap_status: 'insufficient_evidence',
            evidence_status_message: 'No papers were retrieved for this query.',
            overview: 'No papers matched this query in the selected providers.',
            papers: [],
            themes: [],
            gaps: [],
            questions: [],
            evidence: [],
            limitations: [],
            future_work: [],
            provider_errors: [],
          }),
        };
      }
      return {
        data: makeAnalysis({
          status: 'failed',
          gap_status: 'insufficient_evidence',
          evidence_status_message: 'No papers were retrieved from the selected providers.',
          overview: 'All selected providers failed or were unavailable.',
          papers: [],
          themes: [],
          gaps: [],
          questions: [],
          evidence: [],
          limitations: [],
          future_work: [],
          provider_statuses: [
            {
              id: 'openalex',
              name: 'OpenAlex',
              configured: true,
              state: 'rate_limited',
              state_label: 'Rate limited',
              message: 'HTTP 429',
            },
          ],
        }),
      };
    }) as never);

    renderPage();
    await screen.findByText(/Last checked:/);
    await user.type(screen.getByLabelText(/Research Topic/i), 'resilient gap study');
    await user.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));

    expect(await screen.findByText('Partial results')).toBeInTheDocument();
    expect(screen.getByText(/semantic_scholar \(Provider rate limit reached/)).toBeInTheDocument();
    expect(screen.getByText('Limited English-language evaluation')).toBeInTheDocument();

    mode = 'no_results';
    await user.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));
    expect(await screen.findByText('No results')).toBeInTheDocument();
    expect((await screen.findAllByText(/No papers matched this query/)).length).toBeGreaterThan(0);
    expect(screen.getByText('Save Findings to Notes').closest('button')).toBeDisabled();

    mode = 'failed';
    await user.clear(screen.getByLabelText(/Research Topic/i));
    await user.type(screen.getByLabelText(/Research Topic/i), 'failing providers query');
    await user.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));
    expect(await screen.findByText('Retrieval failed')).toBeInTheDocument();
    expect(screen.getByText(/All selected providers failed or were unavailable/)).toBeInTheDocument();
  });

  it('shows an error state with retry when the analysis request fails', async () => {
    const user = userEvent.setup();
    mockGets();
    let attempts = 0;
    vi.spyOn(apiModule.api, 'post').mockImplementation((async () => {
      attempts += 1;
      if (attempts === 1) throw new Error('Backend unavailable');
      return { data: makeAnalysis() };
    }) as never);

    renderPage();
    await screen.findByText(/Last checked:/);
    await user.type(screen.getByLabelText(/Research Topic/i), 'retryable topic');
    await user.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));

    expect(await screen.findByText('Backend unavailable')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Try Again/i }));
    expect(await screen.findByText('Analysis completed')).toBeInTheDocument();
    expect(attempts).toBe(2);
  });

  it('renders corpus-scoped coverage analysis with facets, trends and disclaimers', async () => {
    const user = userEvent.setup();
    mockGets();
    vi.spyOn(apiModule.api, 'post').mockResolvedValue({ data: makeAnalysis() } as never);

    renderPage();
    await screen.findByText(/Last checked:/);
    await user.type(screen.getByLabelText(/Research Topic/i), 'coverage facets query');
    await user.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));

    expect(await screen.findByText('Coverage Analysis in the Retrieved Corpus')).toBeInTheDocument();
    expect(screen.getByText('Research topics')).toBeInTheDocument();
    expect(screen.getByText('Methods detected')).toBeInTheDocument();
    expect(screen.getByText('Datasets explicitly named')).toBeInTheDocument();
    expect(screen.getByText('Populations detected')).toBeInTheDocument();
    expect(screen.getByText('Machine learning & AI methods')).toBeInTheDocument();
    expect(screen.getByText('SQuAD')).toBeInTheDocument();
    expect(screen.getByText('Students & learners')).toBeInTheDocument();
    expect(screen.getByText('2023: 1 paper(s)')).toBeInTheDocument();
    expect(screen.getByText(/Observed publication years span 2023-2024/)).toBeInTheDocument();
    expect(screen.getByText('Method: Surveys & questionnaires')).toBeInTheDocument();
    expect(screen.getAllByText(/not proof that research is absent/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Supporting papers:/).length).toBeGreaterThan(0);
  });

  it('displays gap class, type, evidence coverage, confidence and contradictory evidence', async () => {
    const user = userEvent.setup();
    mockGets();
    const analysis = makeAnalysis({
      gaps: [
        makeFinding({
          gap_class: 'inferred',
          gap_class_label: 'Inferred Gap',
          gap_class_note:
            'Synthesised across at least two retrieved papers or excerpts; the inferred gap is not necessarily stated by any single author.',
          gap_type: 'methodological',
          gap_type_label: 'Methodological gap',
          ai_assisted: true,
          confidence_explanation:
            'Moderate confidence within the retrieved corpus: AI-assisted synthesis finding classed as Inferred Gap and Methodological gap, supported by 2 of 3 retrieved paper(s) and 2 excerpt(s) (1 full-text, 1 abstract-level); 1 contradictory excerpt(s) mapped in this corpus. Confidence reflects support within the retrieved corpus only and is not proof of a research gap or of global absence. AI/model confidence is not proof.',
          contradictory_evidence: [
            {
              evidence: makeEvidence({
                id: 'ev-contra',
                paper_id: 'crossref:10.1000/ghi',
                paper_title: 'Contradicting Paper',
                doi: '10.1000/ghi',
                provider: 'crossref',
                providers: ['crossref'],
                canonical_url: 'https://example.org/ghi',
                year: 2025,
                section: 'results',
                excerpt: 'In contrast, the multilingual evaluation includes twelve languages.',
                access_level: 'abstract',
                extraction_method: 'abstract_cue_sentence',
              }),
              reason: 'contrastive_cue',
              matched_terms: ['evaluation', 'multilingual'],
              note: 'Lexically detected contrast only; inspect the cited excerpt and paper before treating it as disconfirming evidence.',
            },
          ],
          evidence_coverage: {
            scope: 'retrieved_corpus_only',
            corpus_size: 3,
            supporting_papers_count: 2,
            supporting_excerpts_count: 2,
            full_text_excerpts: 1,
            abstract_excerpts: 1,
            metadata_excerpts: 0,
            contradictory_evidence_count: 1,
            supporting_paper_ratio: 0.667,
            coverage_label: 'partial',
            note: 'Counts describe only the retrieved corpus and accessible excerpts for this analysis; they are not global evidence coverage or proof of absence.',
          },
        }),
      ],
    });
    vi.spyOn(apiModule.api, 'post').mockResolvedValue({ data: analysis } as never);

    renderPage();
    await screen.findByText(/Last checked:/);
    await user.type(screen.getByLabelText(/Research Topic/i), 'classified gap query');
    await user.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));

    expect(await screen.findByText('Inferred Gap')).toBeInTheDocument();
    expect(screen.getByText('Methodological gap')).toBeInTheDocument();
    expect(screen.getByText(/Gap class basis:/)).toBeInTheDocument();
    expect(screen.getByText(/Evidence coverage:/)).toBeInTheDocument();
    expect(screen.getAllByText(/2 of 3 retrieved paper\(s\)/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Confidence explanation \(not proof\):/)).toBeInTheDocument();
    expect(screen.getAllByTestId('supporting-paper').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Contradictory evidence mapped (1)')).toBeInTheDocument();
    expect(screen.getByText(/Contrast cue: contrastive cue/)).toBeInTheDocument();
    expect(
      screen.getByText(/In contrast, the multilingual evaluation includes twelve languages\./)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Contradicting Paper/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByTestId('contradictory-evidence').length).toBe(1);

    await user.click(screen.getByRole('button', { name: /Inspect evidence \(3\)/i }));
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText(/In contrast, the multilingual evaluation includes twelve languages\./)
    ).toBeInTheDocument();
  });

  it('loads saved analyses from history and runs a live provider probe', async () => {
    const user = userEvent.setup();
    const getSpy = mockGets({
      analyses: [
        {
          id: 'gap-analysis-1',
          topic: 'evidence grounded literature analysis',
          research_question: 'How can provenance be preserved?',
          status: 'completed',
          gap_status: 'supported',
          papers_count: 3,
          gaps_count: 1,
          questions_count: 1,
          evidence_count: 3,
          analysis_version: 1,
          retrieved_at: '2026-01-01T10:00:01+00:00',
          createdAt: '2026-01-01T10:00:00+00:00',
          updatedAt: '2026-01-01T10:00:05+00:00',
          ai_status: 'not_requested',
        },
      ],
      get: async (url: string) => {
        if (url === '/gap-explorer/analyses/gap-analysis-1') {
          return { data: makeAnalysis() };
        }
        return undefined;
      },
    });

    renderPage();
    expect(await screen.findByText('Saved Analyses')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /evidence grounded literature analysis/ }));
    expect(await screen.findByText('Analysis completed')).toBeInTheDocument();
    expect(screen.getByLabelText(/Research Topic/i)).toHaveValue('evidence grounded literature analysis');

    await user.click(screen.getByRole('button', { name: /Check live provider status/i }));
    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith('/gap-explorer/providers/health', {
        params: { probe: true },
      });
    });
  });
});
