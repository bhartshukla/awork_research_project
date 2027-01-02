import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import {
  apiErrorResponse,
  FIXED_NOW,
  jsonResponse,
  makeProviderInfos,
  makeSearchResponse,
} from './fixtures/literature';
import {
  getActiveSessionId,
  savePreferences,
  setActiveSessionId,
} from '../features/research/session/localStorage';
import { createSessionFromInput } from '../features/research/session/sessionFactory';
import { applyLiteratureResponse } from '../features/research/session/corpusSession';
import { workspacePath } from '../features/research/workspacePath';
import {
  getAllStoredSessions,
  getStoredSession,
  putStoredSession,
} from '../features/research/session/sessionDb';

let failNextDatasetRequest = false;
let failNextFigshareDetails = false;
const fetchMock = vi.fn(async (input: RequestInfo | URL, options?: RequestInit) => {
  const url = typeof input === 'string' ? input : input.toString();
  if (url.includes('/api/v1/providers/status')) {
    return jsonResponse({
      requestId: 'req-status',
      corpusVersion: '2.0',
      providers: makeProviderInfos(),
      generatedAt: FIXED_NOW,
    });
  }
  if (url.includes('/api/v1/literature/search')) {
    const body = options?.body ? JSON.parse(String(options.body)) : {};
    if (body.topic === 'Slow literature search') {
      return new Promise<Response>((_, reject) => {
        options?.signal?.addEventListener('abort', () => reject(options.signal?.reason), { once: true });
      });
    }
    if (body.evidenceFocus === 'gaps') {
      const result = makeSearchResponse();
      if (body.topic === 'Urban tree shade and pedestrian heat') {
        const papers = result.corpus.papers.slice(0, 2).map((paper, index) => {
          const abstract = index ? 'We did not measure pedestrian air temperature alongside satellite surface temperature.' :
            'Future work should compare pedestrian air temperature with satellite surface temperature on shaded streets.';
          return { ...paper, abstract, relevance: { ...paper.relevance, topicMatch: true },
            providerRecords: [{ ...paper.providerRecords[0], abstract, landingPageUrl: `https://example.org/study-${index}` }] };
        });
        return jsonResponse({ ...result, corpus: { ...result.corpus, papers, totalPapers: papers.length } });
      }
      const original = result.corpus.papers[0];
      const abstract = 'Evidence remains scarce regarding validation across small rural clinics.';
      return jsonResponse({ ...result, corpus: { ...result.corpus, totalPapers: 1, papers: [{ ...original,
        abstract, relevance: { ...original.relevance, topicMatch: true },
        providerRecords: [{ ...original.providerRecords[0], abstract }],
      }] } });
    }
    return jsonResponse(makeSearchResponse());
  }
  if (url.includes('/api/v1/assistant/study-questions')) {
    const { citations } = JSON.parse(String(options?.body));
    return jsonResponse({ status: 'suggested', questions: [{
      question: 'Can satellite surface temperature predict pedestrian air temperature on shaded streets?',
      citationIds: citations.slice(0, 2).map(({ id }: { id: string }) => id),
    }] });
  }
  if (url.endsWith('/api/v1/datasets/figshare/81')) {
    if (failNextFigshareDetails) {
      failNextFigshareDetails = false;
      return apiErrorResponse(502, 'upstream_unavailable', 'Figshare details are temporarily unavailable.');
    }
    return jsonResponse({ id: 'Figshare:81', name: 'Figshare crop yield', repository: 'Figshare',
      sourceUrl: 'https://figshare.com/articles/dataset/Crop_yield/81', license: 'CC BY 4.0', formats: ['csv'] });
  }
  if (url.includes('/api/v1/datasets/search')) {
    if (failNextDatasetRequest) {
      failNextDatasetRequest = false;
      return apiErrorResponse(503, 'catalog_unavailable', 'Dataset catalogs are temporarily unavailable.');
    }
    const { topic } = JSON.parse(String(options?.body));
    if (topic === 'Figshare crop yield') {
      return jsonResponse({ query: topic, page: 1, retrievedAt: FIXED_NOW,
        statuses: [{ repository: 'Figshare', status: 'ok', count: 1, hasMore: false }],
        datasets: [{ id: 'Figshare:81', name: topic, repository: 'Figshare', topicMatch: true,
          sourceUrl: 'https://figshare.com/articles/dataset/Crop_yield/81' }] });
    }
    if (topic === 'Slow dataset catalog') {
      return new Promise<Response>((_, reject) => {
        options?.signal?.addEventListener('abort', () => reject(options.signal?.reason), { once: true });
      });
    }
    return jsonResponse({
      query: topic, page: 1, retrievedAt: FIXED_NOW,
      statuses: [{ repository: 'Zenodo', status: topic === 'Blocked catalog' ? 'rate_limited' : topic === 'Partial catalog' ? 'partial' : 'ok',
        message: topic === 'Blocked catalog' ? 'The provider rate-limited this request.' : '',
        count: topic === 'Blocked catalog' ? 0 : 1, hasMore: false }],
      datasets: topic === 'Blocked catalog' ? [] : [{ id: topic, name: `${topic} dataset`, repository: 'Zenodo',
        sourceUrl: 'https://zenodo.org/records/123', topicMatch: true }],
    });
  }
  return apiErrorResponse(404, 'not_found', 'Not found');
});

beforeEach(() => {
  failNextDatasetRequest = false;
  failNextFigshareDetails = false;
  fetchMock.mockClear();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function searchCallCount(): number {
  return fetchMock.mock.calls.filter(([input]) =>
    String(input).includes('/api/v1/literature/search')
  ).length;
}

function renderApp(initialEntries: string[] = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <App />
    </MemoryRouter>
  );
}

function seedSession(topic: string, updatedAt: string, withChat = false) {
  const session = createSessionFromInput({ topic }, updatedAt);
  if (withChat) {
    session.chat = [
      {
        id: 'message_1',
        role: 'user',
        content: 'Explain the most important research gap.',
        createdAt: updatedAt,
        sourceIds: [],
      },
    ];
  }
  return session;
}

describe('landing page and public navigation', () => {
  it('shows an expandable landing-page FAQ with a link to the contact form', async () => {
    const user = userEvent.setup();
    renderApp();
    const faq = within(screen.getByRole('region', { name: 'Questions, answered.' }));
    expect(faq.getByText('What can I do with Awork.Re?').closest('details')).toHaveAttribute('open');
    const question = faq.getByText('Where do the papers and datasets come from?');
    expect(question.closest('details')).not.toHaveAttribute('open');
    await user.click(question);
    expect(question.closest('details')).toHaveAttribute('open');
    expect(faq.getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '/#contact');
    expect(within(screen.getByRole('navigation', { name: 'Primary' })).queryByText(/FAQ|Frequently asked/i)).toBeNull();
  });

  it('passes automated accessibility checks on the landing page and chatbot steps', async () => {
    const user = userEvent.setup();
    const { container } = renderApp();
    const canvas = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const options: axe.RunOptions = {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      // JSDOM has no rendered color surface. Contrast is checked in the browser.
      rules: { 'color-contrast': { enabled: false } },
    };
    const check = async (root: HTMLElement) => {
      const report = await axe.run(root, options);
      expect(report.violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
    };
    try {
      await check(container);
      await user.click(screen.getByRole('button', { name: 'Open research assistant' }));
      const dialog = screen.getByRole('dialog', { name: 'Research assistant' });
      await check(dialog);
      const wizard = within(dialog);
      await user.type(wizard.getByRole('textbox', { name: 'Research topic' }), 'Urban heat');
      await user.click(wizard.getByRole('button', { name: 'Continue' }));
      await check(dialog);
    } finally {
      canvas.mockRestore();
    }
  }, 15000);

  it('opens the floating assistant and restores focus when dismissed by Escape', async () => {
    const user = userEvent.setup();
    renderApp();
    const open = screen.getByRole('button', { name: 'Open research assistant' });
    await user.click(open);
    const panel = screen.getByRole('dialog', { name: 'Research assistant' });
    expect(within(panel).getByRole('link', { name: 'Start research' })).toBeVisible();
    await user.keyboard('{Escape}');
    expect(panel).not.toBeVisible();
    expect(open).toHaveFocus();
  });

  it('searches for gaps and datasets from the landing assistant and opens the matching workspace', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: 'Open research assistant' }));
    const panel = within(screen.getByRole('dialog', { name: 'Research assistant' }));
    await user.type(panel.getByRole('textbox', { name: 'Research topic' }), 'Clinical validation in rural clinics');
    expect(panel.queryByRole('checkbox')).not.toBeInTheDocument();
    await user.click(panel.getByRole('button', { name: 'Continue' }));
    expect(panel.getByRole('group', { name: 'What would you like to explore about your topic?' })).toBeVisible();
    expect(panel.getByRole('button', { name: 'Search' })).toBeDisabled();
    await user.click(panel.getByRole('checkbox', { name: 'Research gaps' }));
    await user.click(panel.getByRole('checkbox', { name: 'Datasets' }));
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Open research assistant' }));
    expect(panel.getByRole('checkbox', { name: 'Research gaps' })).toBeChecked();
    await user.click(panel.getByRole('button', { name: 'Search' }));
    expect(await panel.findByText(/Evidence remains scarce/)).toBeInTheDocument();
    expect(panel.getByRole('link', { name: 'Read supporting study' })).toHaveAttribute('href', expect.stringMatching(/^https?:/));
    expect(panel.getByRole('link', { name: 'Clinical validation in rural clinics dataset' })).toBeVisible();
    await user.click(panel.getByRole('button', { name: 'See more research gaps' }));
    expect(await screen.findByRole('list', { name: 'Research gap results' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Clinical validation in rural clinics');
    expect(searchCallCount()).toBe(1);
  });

  it('finds and replaces dataset results independently of literature search', async () => {
    const user = userEvent.setup();
    renderApp(['/research/datasets']);
    await user.type(screen.getByRole('textbox', { name: 'Research topic' }), 'School sleep');
    await user.click(screen.getByRole('button', { name: 'Find datasets' }));
    expect(await screen.findByRole('link', { name: 'School sleep dataset' })).toBeVisible();
    const topic = screen.getByRole('textbox', { name: 'Dataset topic' });
    await user.clear(topic);
    await user.type(topic, 'Film reviews');
    await user.click(screen.getByRole('button', { name: 'Search datasets' }));
    expect(await screen.findByRole('link', { name: 'Film reviews dataset' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'School sleep dataset' })).not.toBeInTheDocument();
    expect(searchCallCount()).toBe(0);
  });

  it('retains partial catalog results and shows why a subsequent search failed', async () => {
    const user = userEvent.setup();
    renderApp(['/research/datasets']);
    await user.type(screen.getByRole('textbox', { name: 'Research topic' }), 'Partial catalog');
    await user.click(screen.getByRole('button', { name: 'Find datasets' }));
    expect(await screen.findByRole('link', { name: 'Partial catalog dataset' })).toBeVisible();
    const topic = screen.getByRole('textbox', { name: 'Dataset topic' });
    await user.clear(topic);
    await user.type(topic, 'Blocked catalog');
    await user.click(screen.getByRole('button', { name: 'Search datasets' }));
    await user.click(await screen.findByText('See why the latest search failed'));
    expect(screen.getByText(/Zenodo · rate limited/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Partial catalog dataset' })).toBeVisible();
  });

  it('loads Figshare details on demand and retries an unavailable detail without removing the result', async () => {
    failNextFigshareDetails = true;
    const user = userEvent.setup();
    renderApp(['/research/datasets']);
    await user.type(screen.getByRole('textbox', { name: 'Research topic' }), 'Figshare crop yield');
    await user.click(screen.getByRole('button', { name: 'Find datasets' }));
    expect(await screen.findByRole('link', { name: 'Figshare crop yield' })).toBeVisible();
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/datasets/figshare/'))).toBe(false);
    await user.click(screen.getByText('See more', { exact: true }));
    expect(await screen.findByText('Figshare details are temporarily unavailable.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Figshare crop yield' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('CC BY 4.0')).toBeVisible();
  });

  it('retries only the failed exploration and preserves successful results', async () => {
    failNextDatasetRequest = true;
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: 'Open research assistant' }));
    const panel = within(screen.getByRole('dialog', { name: 'Research assistant' }));
    await user.type(panel.getByRole('textbox', { name: 'Research topic' }), 'Crop yield prediction');
    await user.click(panel.getByRole('button', { name: 'Continue' }));
    await user.click(panel.getByRole('checkbox', { name: 'Research papers' }));
    await user.click(panel.getByRole('checkbox', { name: 'Datasets' }));
    await user.click(panel.getByRole('button', { name: 'Search' }));
    expect(await panel.findByRole('button', { name: 'See more papers' })).toBeVisible();
    await user.click(panel.getByRole('button', { name: 'Retry' }));
    expect(await panel.findByRole('button', { name: 'See more datasets' })).toBeVisible();
    expect(panel.queryByRole('alert')).not.toBeInTheDocument();
    expect(panel.getByRole('button', { name: 'See more papers' })).toBeVisible();
    expect(searchCallCount()).toBe(1);
  });

  it('cancels a pending search and makes the same options available again', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: 'Open research assistant' }));
    const panel = within(screen.getByRole('dialog', { name: 'Research assistant' }));
    await user.type(panel.getByRole('textbox', { name: 'Research topic' }), 'Slow literature search');
    await user.click(panel.getByRole('button', { name: 'Continue' }));
    await user.click(panel.getByRole('checkbox', { name: 'Research papers' }));
    await user.click(panel.getByRole('button', { name: 'Search' }));
    await user.click(panel.getByRole('button', { name: 'Cancel' }));
    expect(await panel.findByText('Search cancelled.')).toBeVisible();
    expect(panel.getByRole('checkbox', { name: 'Research papers' })).toBeChecked();
    expect(panel.getByRole('button', { name: 'Search' })).toBeEnabled();
  });

  it('shows completed papers before a slow dataset search and keeps them after cancellation', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: 'Open research assistant' }));
    const panel = within(screen.getByRole('dialog', { name: 'Research assistant' }));
    await user.type(panel.getByRole('textbox', { name: 'Research topic' }), 'Slow dataset catalog');
    await user.click(panel.getByRole('button', { name: 'Continue' }));
    await user.click(panel.getByRole('checkbox', { name: 'Research papers' }));
    await user.click(panel.getByRole('checkbox', { name: 'Datasets' }));
    await user.click(panel.getByRole('button', { name: 'Search' }));
    const papers = await panel.findByRole('button', { name: 'See more papers' });
    expect(papers).toBeDisabled();
    await user.click(panel.getByRole('button', { name: 'Cancel' }));
    expect(papers).toBeEnabled();
    expect(panel.queryByRole('button', { name: 'See more datasets' })).toBeNull();
  });

  it('renders the required headline, primary navigation and topic entry', () => {
    renderApp(['/']);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Find the right research.*See what.s missing/i);
    const primaryNav = screen.getByRole('navigation', { name: 'Primary' });
    expect(within(primaryNav).getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Home', 'About us', 'Contact', 'Find Research Gaps', 'Find Datasets',
    ]);
    expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Start Research' })).toHaveAttribute('href', '/research/new');
    expect(screen.getByRole('button', { name: 'Start Research Analysis' })).toBeInTheDocument();
    expect(screen.getByLabelText('Research topic')).toBeInTheDocument();
  });

  it('prefills the research topic from the landing hero input', async () => {
    const user = userEvent.setup();
    renderApp(['/']);

    await user.type(
      screen.getByLabelText('Research topic'),
      'Explainable AI in medical diagnosis'
    );
    await user.click(screen.getByRole('link', { name: 'Search options' }));

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Define your research topic',
      })
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Research topic/)).toHaveValue(
      'Explainable AI in medical diagnosis'
    );
  });
});

it('starts the homepage search directly and keeps the previous analysis in history', async () => {
  const user = userEvent.setup();
  const previous = seedSession('Urban tree canopy', '2026-01-10T09:00:00.000Z');
  await putStoredSession(previous);
  setActiveSessionId(previous.id);

  renderApp(['/']);
  const submit = screen.getByRole('button', { name: 'Start Research Analysis' });
  await waitFor(() => expect(submit).toBeEnabled());
  await user.type(screen.getByLabelText('Research topic'), 'Urban trees and heat exposure');
  await user.click(submit);
  expect(screen.queryByRole('dialog', { name: 'New analysis?' })).not.toBeInTheDocument();
  expect(await screen.findByRole('heading', { level: 1, name: 'Urban trees and heat exposure' })).toBeInTheDocument();
  await waitFor(() => expect(searchCallCount()).toBe(1));
  expect((await getStoredSession(previous.id))?.input.topic).toBe(previous.input.topic);
});

describe('topic intake and workspace workflow', () => {
  it('submits an exact topic once when the form is triggered twice before rendering', async () => {
    renderApp(['/research/new']);
    const submit = screen.getByRole('button', { name: 'Start Research Analysis' });
    await waitFor(() => expect(submit).toBeEnabled());
    const topic = '  Urban trees and\n pedestrian heat  ';
    fireEvent.change(screen.getByLabelText('Research topic'), { target: { value: topic } });
    const form = submit.closest('form')!;
    act(() => {
      fireEvent.submit(form);
      fireEvent.submit(form);
    });
    await screen.findByRole('heading', { name: 'Papers to start with' });
    expect(searchCallCount()).toBe(1);
    const request = fetchMock.mock.calls.find(([input]) => String(input).includes('/literature/search'));
    expect(JSON.parse(String(request?.[1]?.body)).topic).toBe(topic);
    expect(await getAllStoredSessions()).toMatchObject([{ input: { topic } }]);
    expect(await getAllStoredSessions()).toHaveLength(1);
  });

  it('restores the session and the selected module on back and forward without new retrieval', async () => {
    const first = seedSession('River habitat restoration', FIXED_NOW);
    const second = seedSession('Coastal flood mitigation', FIXED_NOW);
    await putStoredSession(first);
    await putStoredSession(second);
    setActiveSessionId(second.id);
    const user = userEvent.setup();

    function BrowserHistory() {
      const navigate = useNavigate();
      return <>
        <button onClick={() => navigate(-1)}>Browser back</button>
        <button onClick={() => navigate(1)}>Browser forward</button>
      </>;
    }

    render(<MemoryRouter initialEntries={[workspacePath(first.id, { view: 'compare' }), workspacePath(second.id, { view: 'datasets' })]}>
      <BrowserHistory /><App />
    </MemoryRouter>);
    await screen.findByRole('heading', { level: 1, name: second.input.topic });
    expect(screen.getByRole('link', { name: 'Datasets', current: 'page' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Browser back' }));
    await screen.findByRole('heading', { level: 1, name: first.input.topic });
    expect(screen.getByRole('link', { name: 'Compare', current: 'page' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Browser forward' }));
    await screen.findByRole('heading', { level: 1, name: second.input.topic });
    expect(searchCallCount()).toBe(0);
  });

  it('offers recovery when a saved workspace URL cannot be restored', async () => {
    const existing = seedSession('Existing research', FIXED_NOW);
    await putStoredSession(existing);
    setActiveSessionId(existing.id);
    renderApp([workspacePath('missing_session', { view: 'papers' })]);
    expect(await screen.findByRole('heading', { name: 'Research session unavailable' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse saved research' })).toHaveAttribute('href', '/discover');
    expect(getActiveSessionId()).toBe(existing.id);
    expect(searchCallCount()).toBe(0);
  });

  it('saves, reopens, edits and removes a comparison while preserving corpus selections', async () => {
    const user = userEvent.setup();
    const source = makeSearchResponse();
    const selected = source.corpus.papers.slice(0, 2);
    const session = { ...applyLiteratureResponse(seedSession('Corpus comparison', FIXED_NOW), source, FIXED_NOW),
      selectedPaperIds: selected.map(paper => paper.id) };
    await putStoredSession(session);
    setActiveSessionId(session.id);
    const initial = renderApp([workspacePath(session.id, { view: 'compare' })]);

    expect(await screen.findByRole('region', { name: 'Comparison matrix' })).toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Comparison dimension' }), 'methods');
    await user.click(screen.getByRole('button', { name: 'Save comparison report' }));
    await waitFor(async () => expect((await getStoredSession(session.id))?.comparisons).toHaveLength(1));
    const firstReport = (await getStoredSession(session.id))!.comparisons[0];
    expect(firstReport.view?.group).toBe('methods');
    expect(firstReport.evidenceSignature).toBeTruthy();
    expect(firstReport.summary).toContain('Source URL');
    const navigation = screen.getByRole('navigation', { name: 'Research workspace' });
    await user.click(within(navigation).getByRole('link', { name: 'Papers' }));
    await user.click(within(navigation).getByRole('link', { name: 'Compare' }));
    expect(screen.getByRole('combobox', { name: 'Comparison dimension' })).toHaveValue('methods');
    await user.click(screen.getByRole('button', { name: 'Remove ' + selected[0].title }));
    expect(await screen.findByText('Select at least two papers to compare.')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Open comparison' }));
    await waitFor(async () => expect((await getStoredSession(session.id))?.selectedPaperIds).toEqual(firstReport.paperIds));

    initial.unmount();
    renderApp([workspacePath(session.id, { view: 'compare' })]);
    expect(await screen.findByRole('region', { name: 'Comparison matrix' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Comparison dimension' })).toHaveValue('methods');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Comparison dimension' }), 'findings');
    await user.click(screen.getByRole('button', { name: 'Update saved comparison' }));
    await waitFor(async () => {
      const reports = (await getStoredSession(session.id))?.comparisons;
      expect(reports).toHaveLength(1);
      expect(reports?.[0]).toMatchObject({ id: firstReport.id, view: { group: 'findings' } });
    });
    await user.click(screen.getByRole('button', { name: 'Remove saved comparison' }));
    await user.click(screen.getByRole('button', { name: 'Confirm removal' }));
    await waitFor(async () => expect((await getStoredSession(session.id))?.comparisons).toEqual([]));
    expect((await getStoredSession(session.id))?.selectedPaperIds).toEqual(firstReport.paperIds);
    expect(searchCallCount()).toBe(0);
  });

  it('saves a cited study question after reviewing a newly loaded corpus', async () => {
    const user = userEvent.setup();
    const session = seedSession('Urban tree shade and pedestrian heat', FIXED_NOW);
    await putStoredSession(session);
    setActiveSessionId(session.id);
    renderApp(['/research/workspace?view=gaps']);

    await user.click(await screen.findByRole('button', { name: 'Analyze sources' }));
    const result = await screen.findByRole('list', { name: 'Research gap results' });
    const question = (await within(result).findByText('AI-suggested study question')).closest('li')!;
    const links = within(question).getAllByRole('link').map((link) => link.getAttribute('href'));
    expect(new Set(links.filter((href) => href?.startsWith('https://'))).size).toBe(2);
    const savedGap = (await getStoredSession(session.id))?.gaps.find(({ id }) => id.startsWith('model-question:'));
    expect(savedGap).toBeDefined();
    await user.click(within(question).getByText('See more evidence'));
    await user.click(within(question).getByRole('link', { name: 'Find data for this gap' }));
    expect(await screen.findByRole('combobox', { name: 'Gap to investigate' })).toHaveValue(savedGap?.id);
  });

  it('confirms a traced gap, saves notes, rejects it and reopens the review', async () => {
    const user = userEvent.setup();
    const session = seedSession('Clinical validation in rural clinics', FIXED_NOW);
    await putStoredSession(session);
    setActiveSessionId(session.id);
    renderApp(['/research/workspace?view=gaps']);

    await user.click(await screen.findByRole('button', { name: 'Analyze sources' }));
    const list = await screen.findByRole('list', { name: 'Research gap results' });
    const row = within(list).getByText('Author-reported future direction or uncertainty', { exact: false }).closest('li')!;
    await user.click(within(row).getByText('See more evidence'));
    expect(within(row).getAllByRole('link').some(link => link.getAttribute('href')?.startsWith('https://'))).toBe(true);
    await user.type(within(row).getByRole('textbox', { name: 'Reviewer notes or rejection reason' }), 'Check the clinic coverage.');
    await user.click(within(row).getByRole('button', { name: 'Confirm within this corpus' }));
    expect(await within(row).findByText('Confirmed within this reviewed corpus')).toBeVisible();
    await waitFor(async () => {
      const saved = (await getStoredSession(session.id))?.gaps.find(gap => gap.review?.state === 'confirmed');
      expect(saved?.review?.notes).toBe('Check the clinic coverage.');
    });
    await user.click(within(row).getByRole('button', { name: 'Reject gap' }));
    await waitFor(() => expect(screen.queryByRole('list', { name: 'Research gap results' })).not.toBeInTheDocument());
    expect(screen.getByRole('checkbox', { name: 'Show rejected' })).toHaveFocus();
    await user.click(screen.getByRole('checkbox', { name: 'Show rejected' }));
    const rejected = await screen.findByRole('list', { name: 'Research gap results' });
    expect(within(rejected).getByText('Rejected by reviewer')).toBeVisible();
    if (!within(rejected).getByText('See more evidence').closest('details')?.open) {
      await user.click(within(rejected).getByText('See more evidence'));
    }
    await user.click(within(rejected).getByRole('button', { name: 'Reopen review' }));
    expect(await within(rejected).findByText(/Reviewer decision · under review/)).toBeVisible();
    const record = (await getStoredSession(session.id))?.gaps.find(gap => gap.review?.state === 'under_review');
    expect(record?.review?.notes).toBe('Check the clinic coverage.');
  });

  it('allows canceling the homepage search before history-off deletion', async () => {
    const user = userEvent.setup();
    savePreferences({ keepSessionHistory: false, assistantCollapsed: true });
    const previous = seedSession('Urban tree canopy', '2026-01-10T09:00:00.000Z');
    await putStoredSession(previous);
    setActiveSessionId(previous.id);

    renderApp(['/']);
    const submit = screen.getByRole('button', { name: 'Start Research Analysis' });
    await waitFor(() => expect(submit).toBeEnabled());
    const topic = screen.getByRole('textbox', { name: 'Research topic' });
    await user.type(topic, 'A different topic');
    await user.click(submit);

    const dialog = screen.getByRole('dialog', { name: 'New analysis?' });
    expect(dialog).toHaveTextContent('Starting will remove your current results.');
    await user.click(within(dialog).getByRole('button', { name: 'Close confirmation' }));

    expect(dialog).not.toBeInTheDocument();
    expect(submit).toHaveFocus();
    expect(topic).toHaveValue('A different topic');
    expect(getActiveSessionId()).toBe(previous.id);
    expect(searchCallCount()).toBe(0);
  });

  it('validates the required topic without creating a session', async () => {
    const user = userEvent.setup();
    renderApp(['/research/new']);

    const submit = screen.getByRole('button', { name: 'Start Research Analysis' });
    await waitFor(() => expect(submit).toBeEnabled());
    await user.click(submit);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Enter a research topic to continue.'
    );
    expect(getActiveSessionId()).toBeNull();
    expect(await getAllStoredSessions()).toEqual([]);
  });

  it('creates a session, opens the ordered workspace and restores it after refresh without rerunning', async () => {
    const user = userEvent.setup();
    const firstRender = renderApp(['/research/new']);

    const submit = screen.getByRole('button', { name: 'Start Research Analysis' });
    await waitFor(() => expect(submit).toBeEnabled());

    const topic = 'Impact of artificial intelligence on Indian healthcare';
    await user.type(screen.getByLabelText(/Research topic/), topic);
    await user.click(screen.getByText('See more search options'));
    await user.type(screen.getByLabelText(/Research domain/), 'Health informatics');
    await user.click(submit);

    expect(
      await screen.findByRole('heading', { level: 1, name: topic })
    ).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Papers to start with' })).toBeInTheDocument();
    const navigation = screen.getByRole('navigation', { name: 'Research workspace' });
    await user.click(within(navigation).getByRole('link', { name: 'Compare' }));
    expect(screen.getByRole('region', { name: 'Comparison matrix' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Papers to start with' })).not.toBeInTheDocument();
    await user.click(within(navigation).getByRole('link', { name: 'Research gaps' }));
    expect(screen.getByRole('heading', { name: 'Research gaps', level: 2 })).toBeInTheDocument();
    expect(searchCallCount()).toBe(1);

    const activeId = getActiveSessionId();
    expect(activeId).toMatch(/^session_/);
    const savedBeforeRefresh = await getStoredSession(activeId as string);
    expect(savedBeforeRefresh?.schemaVersion).toBe(2);
    expect(savedBeforeRefresh?.status).toBe('completed');
    expect(savedBeforeRefresh?.input.domain).toBe('Health informatics');
    expect(savedBeforeRefresh?.corpus?.totalPapers).toBe(8);
    expect(savedBeforeRefresh?.papers).toHaveLength(8);
    expect(savedBeforeRefresh?.corpus?.fullTextRetrieved).toBe(false);
    const searchCallsBeforeRefresh = searchCallCount();
    expect(searchCallsBeforeRefresh).toBe(1);

    firstRender.unmount();

    renderApp(['/research/workspace']);
    expect(
      await screen.findByRole('heading', { level: 1, name: topic })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Papers to start with' })).toBeInTheDocument();
    // Refreshing restores the corpus from IndexedDB without rerunning retrieval.
    expect(searchCallCount()).toBe(searchCallsBeforeRefresh);

    const savedAfterRefresh = await getStoredSession(activeId as string);
    expect(savedAfterRefresh?.updatedAt).toBe(savedBeforeRefresh?.updatedAt);
    expect(savedAfterRefresh?.status).toBe('completed');
    expect(savedAfterRefresh?.corpus?.corpusId).toBe(
      savedBeforeRefresh?.corpus?.corpusId
    );
  });

  it('requires confirmation for New Analysis, clears chat context and keeps history when enabled', async () => {
    const user = userEvent.setup();
    const previous = seedSession(
      'Cybersecurity challenges in large language models',
      '2026-01-10T09:00:00.000Z',
      true
    );
    await putStoredSession(previous);
    setActiveSessionId(previous.id);

    renderApp(['/research/workspace']);

    expect(
      await screen.findByRole('heading', { level: 1, name: previous.input.topic })
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'New analysis' }));

    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { name: 'Start a new analysis?' })
    ).toBeInTheDocument();
    expect(dialog).toHaveTextContent('remain in saved research');

    await user.click(
      within(dialog).getByRole('button', { name: 'Start new analysis' })
    );

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Define your research topic',
      })
    ).toBeInTheDocument();

    const newActiveId = getActiveSessionId();
    expect(newActiveId).toMatch(/^session_/);
    expect(newActiveId).not.toBe(previous.id);

    const newActive = await getStoredSession(newActiveId as string);
    expect(newActive?.status).toBe('draft');
    expect(newActive?.input.topic).toBe('');
    expect(newActive?.papers).toEqual([]);
    expect(newActive?.gaps).toEqual([]);
    expect(newActive?.chat).toEqual([]);

    expect(await getAllStoredSessions()).toHaveLength(2);
    expect((await getStoredSession(previous.id))?.input.topic).toBe(previous.input.topic);

    const primaryNav = screen.getByRole('navigation', { name: 'Footer' });
    await user.click(
      within(primaryNav).getByRole('link', { name: 'Discover Research' })
    );
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Saved research',
      })
    ).toBeInTheDocument();
    expect(screen.getByText(previous.input.topic)).toBeInTheDocument();
  });

  it('removes the previous session when New Analysis is confirmed with history disabled', async () => {
    const user = userEvent.setup();
    savePreferences({ keepSessionHistory: false, assistantCollapsed: true });
    const previous = seedSession(
      'Climate change and agricultural productivity in India',
      '2026-01-11T09:00:00.000Z',
      true
    );
    await putStoredSession(previous);
    setActiveSessionId(previous.id);

    renderApp(['/research/workspace']);

    expect(
      await screen.findByRole('heading', { level: 1, name: previous.input.topic })
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'New analysis' }));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('will remove these results from this browser');

    await user.click(
      within(dialog).getByRole('button', { name: 'Start new analysis' })
    );

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Define your research topic',
      })
    ).toBeInTheDocument();

    expect(await getStoredSession(previous.id)).toBeNull();
    const sessions = await getAllStoredSessions();
    expect(sessions).toHaveLength(1);
    expect(sessions[0].status).toBe('draft');
    expect(sessions[0].id).toBe(getActiveSessionId());
  });
});

describe('saved sessions and explicit local data clearing', () => {
  it('deletes all local sessions only after confirmation', async () => {
    const user = userEvent.setup();
    const active = seedSession('Active topic', '2026-01-12T09:00:00.000Z');
    const saved = seedSession('Earlier topic', '2026-01-09T09:00:00.000Z');
    await putStoredSession(saved);
    await putStoredSession(active);
    setActiveSessionId(active.id);

    renderApp(['/discover']);

    expect(await screen.findByText('Active topic')).toBeInTheDocument();
    expect(screen.getByText('Earlier topic')).toBeInTheDocument();

    await user.click(screen.getByText('See more storage options'));
    await user.click(screen.getByRole('button', { name: 'Clear all local data' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('Delete all local research data?');

    await user.click(
      within(dialog).getByRole('button', { name: 'Delete all local data' })
    );

    await waitFor(async () => {
      expect(await getAllStoredSessions()).toEqual([]);
    });
    expect(getActiveSessionId()).toBeNull();
    expect(
      await screen.findByText('No research sessions are saved in this browser yet.')
    ).toBeInTheDocument();
  });
});

it('includes the supplied brand and audiences on the landing page', () => {
  renderApp(['/']);
  const brand = document.querySelector('a[aria-label="AWORK.RE home"] img');
  expect(brand).toHaveAttribute('src', '/logo.png');
  expect(screen.getByRole('heading', { name: 'Research is more than finding papers.' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Undergraduate students' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Graduate students' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'PhD students' })).toBeInTheDocument();
  expect(screen.queryByText('For you', { exact: true })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Try the Crop yield prediction example for undergraduate students' }))
    .toHaveAttribute('href', '/research/new?topic=Crop%20yield%20prediction');
});

it('exposes the five scholarly sources once without scrolling controls', () => {
  renderApp(['/']);
  const section = within(screen.getByRole('region', { name: 'Scholarly sources' }));
  expect(section.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
    'OpenAlex', 'Crossref', 'PubMed', 'arXiv', 'Europe PMC',
  ]);
  expect(section.queryByRole('button')).not.toBeInTheDocument();
});

it('submits the contact form and reports receipt only after the API accepts it', async () => {
  const user = userEvent.setup();
  const send = vi.fn(async () => jsonResponse({ status: 'received', receipt: 'test-receipt' }, { status: 201 }));
  vi.stubGlobal('fetch', send);
  renderApp(['/contact']);
  await user.type(screen.getByLabelText('Name'), 'Test Student');
  await user.type(screen.getByLabelText('Email'), 'student@example.org');
  await user.type(screen.getByLabelText('Message'), 'Could you explain how paper comparisons work?');
  await user.click(screen.getByRole('button', { name: 'Send message' }));
  expect(await screen.findByRole('status')).toHaveTextContent('Your message was received.');
  expect(send).toHaveBeenCalledWith('/api/v1/contact', expect.objectContaining({
    method: 'POST', body: expect.stringContaining('student@example.org'),
  }));
});

it('preserves contact fields when sending fails and retries the same message', async () => {
  const user = userEvent.setup();
  const send = vi.fn().mockResolvedValueOnce(apiErrorResponse(503, 'unavailable', 'Contact is temporarily unavailable.'))
    .mockResolvedValueOnce(jsonResponse({ status: 'received' }, { status: 201 }))
    .mockResolvedValueOnce(jsonResponse({ status: 'received', receipt: 'test-receipt' }, { status: 201 }));
  vi.stubGlobal('fetch', send);
  renderApp(['/contact']);
  await user.type(screen.getByLabelText('Name'), 'Test Student');
  await user.type(screen.getByLabelText('Email'), 'student@example.org');
  await user.type(screen.getByLabelText('Message'), 'Please explain how datasets are screened.');
  await user.click(screen.getByRole('button', { name: 'Send message' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Contact is temporarily unavailable.');
  expect(screen.getByLabelText('Message')).toHaveValue('Please explain how datasets are screened.');
  await user.click(screen.getByRole('button', { name: 'Retry sending' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('could not confirm receipt');
  expect(screen.getByLabelText('Message')).toHaveValue('Please explain how datasets are screened.');
  await user.click(screen.getByRole('button', { name: 'Retry sending' }));
  expect(await screen.findByRole('status')).toHaveTextContent('Your message was received.');
  expect(send.mock.calls.map((call) => call[1].body)).toEqual(Array(3).fill(send.mock.calls[0][1].body));
});
