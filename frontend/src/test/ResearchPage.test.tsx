import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ResearchPage } from '../features/research/ResearchPage';
import * as api from '../services/api';
import { loadResearchSession, saveResearchSession } from '../features/research/researchSession';
import type {
  PublicResearchJobStart,
  PublicResearchJobStatus,
} from '../types';
import {
  makeCoverage,
  makeCoverageAnalysis,
  makePaper,
  makeProviderHealth,
  makeResult,
} from './fixtures';

vi.mock('../services/api', () => ({
  getResearchProviders: vi.fn(),
  startResearchAnalysis: vi.fn(),
  getResearchAnalysis: vi.fn(),
  exportResearchAnalysis: vi.fn(),
  extractApiError: (error: unknown, fallback = 'An unexpected error occurred') => {
    if (error instanceof Error && error.message) return error.message;
    if (
      error &&
      typeof error === 'object' &&
      'message' in error &&
      typeof (error as { message?: unknown }).message === 'string'
    ) {
      return (error as { message: string }).message;
    }
    return fallback;
  },
  isApiNotFound: (error: unknown) =>
    Boolean(
      error &&
        typeof error === 'object' &&
        (error as { status?: number }).status === 404
    ),
}));

const mockedProviders = vi.mocked(api.getResearchProviders);
const mockedStart = vi.mocked(api.startResearchAnalysis);
const mockedStatus = vi.mocked(api.getResearchAnalysis);
const mockedExport = vi.mocked(api.exportResearchAnalysis);

function makeJobStart(overrides: Partial<PublicResearchJobStart> = {}): PublicResearchJobStart {
  return {
    analysis_id: 'analysis-12345678',
    session_token: 'secret-token',
    status: 'running',
    stages: [],
    poll_interval_ms: 1000,
    ...overrides,
  };
}

function makeJobStatus(
  overrides: Partial<PublicResearchJobStatus> = {}
): PublicResearchJobStatus {
  return {
    analysis_id: 'analysis-12345678',
    status: 'completed',
    stages: [
      { key: 'retrieval_started', label: 'Querying selected academic sources' },
      { key: 'completed', label: 'Analysis complete' },
    ],
    result: makeResult(),
    error: null,
    expires_in_seconds: 1700,
    ...overrides,
  };
}

function renderResearch(entry = '/research') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/" element={<div data-testid="landing-probe">Landing</div>} />
        <Route path="/research" element={<ResearchPage />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedProviders.mockResolvedValue(makeProviderHealth());
  mockedStart.mockResolvedValue(makeJobStart());
  mockedStatus.mockResolvedValue(makeJobStatus());
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    writable: true,
    value: vi.fn(() => 'blob:report'),
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    writable: true,
    value: vi.fn(),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('public ResearchPage', () => {
  it('auto-starts from a homepage topic and renders the complete evidence report', async () => {
    renderResearch('/research?topic=Evidence-backed%20research%20gap%20discovery&autostart=1');

    const report = await screen.findByTestId('research-report');

    expect(mockedStart).toHaveBeenCalledTimes(1);
    const payload = mockedStart.mock.calls[0][0];
    expect(payload.topic).toBe('Evidence-backed research gap discovery');
    expect(payload.use_ai).toBe(false);
    expect(payload).not.toHaveProperty('user_id');
    expect(payload).not.toHaveProperty('project_id');

    await waitFor(() =>
      expect(mockedStatus).toHaveBeenCalledWith('analysis-12345678', 'secret-token')
    );
    const stored = loadResearchSession();
    expect(stored?.analysisId).toBe('analysis-12345678');
    expect(stored?.sessionToken).toBe('secret-token');

    for (const heading of [
      'Research topic overview and corpus coverage',
      'Retrieved papers',
      'Recurring themes observed in the retrieved corpus',
      'Author-reported limitations (verbatim excerpts)',
      'Author-reported future research directions',
      'Evidence-backed potential gaps in the retrieved literature',
      'Suggested research questions linked to evidence',
      'Evidence trail with verbatim excerpts',
      'References from the retrieved corpus',
      'Export this research intelligence report',
    ]) {
      expect(screen.getByRole('heading', { level: 2, name: heading })).toBeInTheDocument();
    }

    // Partial provider failure and real corpus coverage are shown.
    expect(screen.getAllByText('Partial results').length).toBeGreaterThan(0);
    expect(
      screen.getByText(/Crossref was rate limited \(HTTP 429\)\./)
    ).toBeInTheDocument();
    expect(screen.getByTestId('report-provider-statuses')).toHaveTextContent('Rate limited');
    expect(screen.getByText('Unique retrieved papers')).toBeInTheDocument();

    // Potential gap is clearly labelled and expands to supporting evidence.
    expect(screen.getAllByText('Potential gap in the retrieved literature').length).toBeGreaterThan(0);
    const gapArticle = screen.getAllByTestId('gap-finding')[0];
    const toggle = within(gapArticle).getByRole('button', {
      name: /Inspect evidence and details/i,
    });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(gapArticle).toHaveTextContent('not proof');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(within(gapArticle).getAllByTestId('evidence-excerpt').length).toBeGreaterThan(0);
    expect(within(gapArticle).getAllByTestId('evidence-excerpt')[0]).toHaveTextContent(
      'The study is limited to English-language open-access papers.'
    );

    // References come from retrieved metadata only.
    const references = screen.getAllByTestId('reference-item');
    expect(references).toHaveLength(1);
    expect(references[0]).toHaveTextContent('Evidence Grounding in Literature Reviews');
    expect(references[0]).toHaveTextContent('Ada Researcher');
    expect(within(references[0]).getByRole('link', { name: /DOI/i })).toHaveAttribute(
      'href',
      'https://doi.org/10.1000/abc'
    );

    // Export controls are present.
    expect(screen.getByRole('button', { name: 'Download Markdown' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download JSON' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Print / Save as PDF' })).toBeInTheDocument();

    expect(report).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/welcome back|guest workspace|dashboard/i);
  });

  it('shows real backend stages while an analysis is running without fake percentages', async () => {
    let resolvePoll: (value: PublicResearchJobStatus) => void = () => undefined;
    mockedStatus.mockReturnValue(
      new Promise<PublicResearchJobStatus>((resolve) => {
        resolvePoll = resolve;
      })
    );

    renderResearch('/research?topic=Evidence-backed%20research%20gap%20discovery&autostart=1');

    expect(
      await screen.findByText('Research intelligence analysis in progress')
    ).toBeInTheDocument();
    await waitFor(() => expect(mockedStatus).toHaveBeenCalledTimes(1));

    await act(async () => {
      resolvePoll(
        makeJobStatus({
          status: 'running',
          result: null,
          stages: [
            { key: 'retrieval_started', label: 'Querying selected academic sources' },
            { key: 'evidence_extracted', label: 'Extracting verbatim evidence excerpts' },
          ],
        })
      );
    });

    const stages = await screen.findByTestId('progress-stages');
    expect(stages).toHaveTextContent('Querying selected academic sources');
    expect(stages).toHaveTextContent('Extracting verbatim evidence excerpts');
    expect(stages).not.toHaveTextContent('%');
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.queryByTestId('research-report')).not.toBeInTheDocument();
  });

  it('reattaches to a tab-scoped session after reload without starting a new analysis', async () => {
    saveResearchSession({
      analysisId: 'analysis-12345678',
      sessionToken: 'secret-token',
      topic: 'Evidence-backed research gap discovery',
      startedAt: '2026-01-02T10:00:00Z',
    });

    renderResearch('/research');

    expect(await screen.findByTestId('research-report')).toBeInTheDocument();
    expect(mockedStart).not.toHaveBeenCalled();
    expect(mockedStatus).toHaveBeenCalledWith('analysis-12345678', 'secret-token');
    expect(screen.getByLabelText('Research topic')).toHaveValue(
      'Evidence-backed research gap discovery'
    );
  });

  it('clears an expired temporary session and explains what happened', async () => {
    saveResearchSession({
      analysisId: 'expired-analysis',
      sessionToken: 'expired-token',
      topic: 'Old topic',
      startedAt: '2026-01-02T09:00:00Z',
    });
    mockedStatus.mockRejectedValue({ status: 404, message: 'Analysis session' });

    renderResearch('/research');

    expect(
      await screen.findByText(/temporary research session has expired or is no longer available/i)
    ).toBeInTheDocument();
    expect(loadResearchSession()).toBeNull();
    expect(screen.queryByTestId('research-report')).not.toBeInTheDocument();
    expect(mockedStart).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Research topic')).toHaveValue('Old topic');
  });

  it('validates the form before starting and runs a manually submitted analysis', async () => {
    renderResearch('/research');
    await waitFor(() => expect(mockedProviders).toHaveBeenCalled());

    fireEvent.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a research topic of at least 3 characters.'
    );
    expect(mockedStart).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Research topic'), {
      target: { value: 'Evidence-backed research gap discovery' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));

    expect(await screen.findByTestId('research-report')).toBeInTheDocument();
    expect(mockedStart).toHaveBeenCalledTimes(1);
    expect(mockedStart.mock.calls[0][0].topic).toBe('Evidence-backed research gap discovery');
  });

  it('shows a safe start error and lets the visitor retry', async () => {
    mockedStart.mockRejectedValueOnce(
      new Error('Too many requests. Please wait briefly and try again.')
    );

    renderResearch('/research?topic=Evidence-backed%20research%20gap%20discovery&autostart=1');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many requests. Please wait briefly and try again.'
    );
    expect(screen.queryByTestId('research-report')).not.toBeInTheDocument();
    expect(loadResearchSession()).toBeNull();
    expect(mockedStart).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Analyze Research Gaps/i }));
    expect(await screen.findByTestId('research-report')).toBeInTheDocument();
    expect(mockedStart).toHaveBeenCalledTimes(2);
  });

  it('reports a failed analysis with the stages reached and supports retry', async () => {
    mockedStatus.mockResolvedValueOnce(
      makeJobStatus({
        status: 'failed',
        result: null,
        error: 'The research analysis could not be completed. Please try again.',
        stages: [
          { key: 'retrieval_started', label: 'Querying selected academic sources' },
          { key: 'failed', label: 'Analysis failed before completion' },
        ],
      })
    );

    renderResearch('/research?topic=Evidence-backed%20research%20gap%20discovery&autostart=1');

    expect(
      await screen.findByText('The research analysis could not be completed. Please try again.')
    ).toBeInTheDocument();
    expect(screen.getByText(/Steps reported before failure:/)).toBeInTheDocument();
    expect(screen.queryByTestId('research-report')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    expect(await screen.findByTestId('research-report')).toBeInTheDocument();
    expect(mockedStart).toHaveBeenCalledTimes(2);
  });

  it('downloads Markdown and JSON exports with the session token and prints for PDF', async () => {
    renderResearch('/research?topic=Evidence-backed%20research%20gap%20discovery&autostart=1');
    await screen.findByTestId('research-report');

    mockedExport.mockResolvedValue(new Blob(['# Report'], { type: 'text/markdown' }));
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => undefined);

    fireEvent.click(screen.getByRole('button', { name: 'Download Markdown' }));
    await waitFor(() =>
      expect(mockedExport).toHaveBeenCalledWith(
        'analysis-12345678',
        'secret-token',
        'markdown'
      )
    );
    await waitFor(() => expect(clickSpy).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: 'Download JSON' }));
    await waitFor(() =>
      expect(mockedExport).toHaveBeenCalledWith('analysis-12345678', 'secret-token', 'json')
    );
    await waitFor(() => expect(clickSpy).toHaveBeenCalledTimes(2));
    expect(URL.createObjectURL).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole('button', { name: 'Print / Save as PDF' }));
    expect(printSpy).toHaveBeenCalledTimes(1);
  });

  it('shows an export error instead of silently failing', async () => {
    renderResearch('/research?topic=Evidence-backed%20research%20gap%20discovery&autostart=1');
    await screen.findByTestId('research-report');

    mockedExport.mockRejectedValue(new Error('The analysis is not ready for export.'));
    fireEvent.click(screen.getByRole('button', { name: 'Download Markdown' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The analysis is not ready for export.'
    );
  });

  it('shows honest empty states when the retrieved corpus yields no evidence-backed gaps', async () => {
    const empty = makeResult({
      status: 'completed',
      gap_status: 'insufficient_evidence',
      evidence_status_message:
        'Insufficient explicit evidence was available in the retrieved corpus.',
      overview: 'One metadata-only paper was retrieved; no excerpts were extracted.',
      papers: [
        makePaper({
          analysis_level: 'metadata',
          full_text_status: 'not_available',
          abstract: null,
          abstract_available: false,
          evidence_count: 0,
          limitation_count: 0,
          future_work_count: 0,
        }),
      ],
      themes: [],
      evidence: [],
      limitations: [],
      future_work: [],
      gaps: [],
      questions: [],
      provider_errors: [],
      coverage: makeCoverage({
        corpus_size: 1,
        papers_with_abstract: 0,
        papers_full_text_retrieved: 0,
        papers_abstract_only: 0,
        papers_metadata_only: 1,
        open_access_papers: 0,
        evidence_total: 0,
        evidence_full_text: 0,
        evidence_abstract: 0,
        evidence_metadata: 0,
        limitation_excerpts: 0,
        future_work_excerpts: 0,
        papers_with_limitations_or_future_work: 0,
        gaps_supported: 0,
        questions_total: 0,
      }),
      coverage_analysis: makeCoverageAnalysis({
        topics: [],
        publication_trends: [],
        corpus_size: 1,
      }),
    });
    mockedStatus.mockResolvedValue(makeJobStatus({ result: empty }));

    renderResearch('/research?topic=Metadata%20only%20topic&autostart=1');
    await screen.findByTestId('research-report');

    expect(
      screen.getByText(/No evidence-backed potential gaps were generated for this retrieved corpus/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/No evidence-linked research questions were generated/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/No evidence excerpts were extracted from the retrieved corpus/i)
    ).toBeInTheDocument();
    expect(screen.queryByTestId('gap-finding')).not.toBeInTheDocument();
    expect(screen.queryAllByTestId('evidence-excerpt')).toHaveLength(0);
    expect(screen.queryByTestId('research-question')).not.toBeInTheDocument();
    expect(screen.getByText('Metadata only')).toBeInTheDocument();
    expect(screen.getByText(/Optional local AI synthesis was not requested/i)).toBeInTheDocument();
  });

  it('shows unavailable-provider warning while keeping status usable', async () => {
    mockedProviders.mockRejectedValue(new Error('Could not load provider status.'));
    renderResearch('/research');

    expect(
      await screen.findByText(/Provider status could not be loaded/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Analyze Research Gaps/i })).toBeEnabled();
  });
});
