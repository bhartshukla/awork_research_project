import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LandingPage } from '../features/landing/LandingPage';
import {
  FAQ_ITEMS,
  GAP_EXPLORER_STAGES,
  NAV_LINKS,
  RESEARCH_CHALLENGES,
  WORKFLOW_STAGES,
} from '../features/landing/content';

function renderLanding() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <LandingPage />
    </MemoryRouter>
  );
}

describe('AWORK.RE landing page', () => {
  it('presents the research intelligence positioning, hero CTAs, and labelled illustrative topic preview', () => {
    renderLanding();

    expect(screen.getByText('ACADEMIC RESEARCH INTELLIGENCE PLATFORM')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: "Don't just find research. Discover what research is missing.",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'AWORK.RE helps you explore academic literature, understand existing studies, identify potential research gaps and develop evidence-backed research questions.'
      )
    ).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Explore Research Intelligence' })).toHaveAttribute(
      'href',
      '#research-intelligence'
    );

    const workspaceLinks = screen.getAllByRole('link', { name: /Open Workspace/i });
    expect(workspaceLinks.length).toBeGreaterThanOrEqual(2);
    workspaceLinks.forEach((link) => expect(link).toHaveAttribute('href', '/dashboard'));

    const topicInput = screen.getByLabelText('Research topic');
    expect(topicInput).toHaveAttribute(
      'placeholder',
      'Enter a research topic, e.g. AI in early mental health detection...'
    );
    expect(topicInput).toHaveAttribute('readonly');
    expect(screen.getByText('Illustrative preview')).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Explore Research Gaps' })).toHaveAttribute(
      'href',
      '/gap-explorer'
    );
    ['Literature overview', 'Research themes', 'Reported limitations', 'Potential research gaps', 'Evidence references'].forEach(
      (label) => {
        expect(screen.getByText(label)).toBeInTheDocument();
      }
    );
    expect(
      screen.getByText(/no real papers, counts, findings, or citations are shown/i)
    ).toBeInTheDocument();
  });

  it('exposes the research-intelligence navigation labels and only guest workspace entry points', () => {
    const { container } = renderLanding();
    const primaryNav = screen.getByRole('navigation', { name: 'Main navigation' });

    expect(NAV_LINKS).toHaveLength(5);
    NAV_LINKS.forEach((item) => {
      expect(within(primaryNav).getByRole('link', { name: item.label })).toHaveAttribute(
        'href',
        item.href
      );
    });
    expect(within(primaryNav).queryByRole('link', { name: /sign in|log in|login/i })).not.toBeInTheDocument();

    const hrefs = Array.from(container.querySelectorAll<HTMLAnchorElement>('a[href]')).map(
      (link) => link.getAttribute('href') ?? ''
    );
    expect(hrefs.some((href) => /login|signup|sign-up|register/i.test(href))).toBe(false);

    const allowedRoutes = new Set([
      '/',
      '/dashboard',
      '/projects',
      '/discover',
      '/library',
      '/pdf-workspace',
      '/analysis',
      '/compare',
      '/ai-assistant',
      '/citations',
      '/notes',
      '/gap-explorer',
      '/reports',
      '/profile',
      '/settings',
    ]);
    const unexpectedRoutes = hrefs.filter(
      (href) => href.startsWith('/') && !allowedRoutes.has(href)
    );
    expect(unexpectedRoutes).toEqual([]);
  });

  it('resolves every in-page anchor to an existing section', () => {
    const { container } = renderLanding();
    const fragmentLinks = Array.from(container.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'));

    expect(fragmentLinks.length).toBeGreaterThan(5);
    fragmentLinks.forEach((link) => {
      const targetId = link.getAttribute('href')?.slice(1) ?? '';
      expect(targetId.length).toBeGreaterThan(0);
      expect(container.querySelector(`#${targetId}`)).not.toBeNull();
    });
  });

  it('explains the research problem and positions Research Gap Explorer as the flagship capability', () => {
    renderLanding();

    const problemSection = screen.getByRole('region', {
      name: 'Finding papers is easy. Knowing what to research is harder.',
    });
    expect(problemSection).toBeInTheDocument();
    RESEARCH_CHALLENGES.forEach((challenge) => {
      expect(
        within(problemSection).getByRole('heading', { level: 3, name: challenge.title })
      ).toBeInTheDocument();
      expect(within(problemSection).getByText(challenge.description)).toBeInTheDocument();
    });
    expect(
      within(problemSection).getByText(
        'AWORK.RE connects literature discovery with evidence-based research direction.'
      )
    ).toBeInTheDocument();

    const flagship = screen.getByRole('region', {
      name: 'Discover the opportunities hidden in existing research.',
    });
    expect(
      within(flagship).getByText(
        'Move from a broad research topic to a structured understanding of the existing literature and its potential unanswered questions.'
      )
    ).toBeInTheDocument();
    expect(
      within(flagship).getByRole('link', { name: 'Explore Research Gap Intelligence' })
    ).toHaveAttribute('href', '/gap-explorer');

    expect(GAP_EXPLORER_STAGES).toHaveLength(5);
    const stageList = within(flagship).getByRole('list', {
      name: 'Research Gap Explorer stages',
    });
    GAP_EXPLORER_STAGES.forEach((stage) => {
      expect(within(stageList).getByText(stage.step)).toBeInTheDocument();
      expect(within(stageList).getByRole('heading', { level: 3, name: stage.title })).toBeInTheDocument();
      stage.points.forEach((point) => {
        expect(within(stageList).getByText(point)).toBeInTheDocument();
      });
    });

    expect(screen.getAllByText('Potential gap in the retrieved literature.').length).toBeGreaterThanOrEqual(1);
    expect(
      within(flagship).getByText(
        'Absence from retrieved results is never treated as proof that a topic is globally unexplored.'
      )
    ).toBeInTheDocument();
    expect(
      within(flagship).getByText(
        'Author-reported limitations and system-generated observations are kept clearly separate.'
      )
    ).toBeInTheDocument();
    expect(
      within(flagship).getByText(/AI confidence is never presented as scientific proof/)
    ).toBeInTheDocument();
  });

  it('presents the four-stage workflow with Analyze highlighted', () => {
    renderLanding();

    const workflowSection = screen.getByRole('region', {
      name: 'From a research topic to a research direction.',
    });
    expect(WORKFLOW_STAGES).toHaveLength(4);
    WORKFLOW_STAGES.forEach((stage) => {
      expect(within(workflowSection).getByText(stage.step)).toBeInTheDocument();
      expect(
        within(workflowSection).getByRole('heading', { level: 3, name: stage.title })
      ).toBeInTheDocument();
      expect(within(workflowSection).getByText(stage.description)).toBeInTheDocument();
    });
    expect(within(workflowSection).getAllByText('Core intelligence stage')).toHaveLength(1);
  });

  // Legacy sections below remain until the next redesign milestone replaces them.
  it('shows three illustrative product previews with route links', () => {
    renderLanding();

    expect(screen.getByRole('heading', { name: 'A closer look at the workspace.' })).toBeInTheDocument();
    expect(screen.getAllByRole('img')).toHaveLength(3);
    expect(screen.getAllByText('Illustrative UI preview')).toHaveLength(3);

    expect(screen.getByRole('link', { name: 'Open Discovery' })).toHaveAttribute('href', '/discover');
    expect(screen.getByRole('link', { name: 'Open Paper Library' })).toHaveAttribute(
      'href',
      '/library'
    );
    expect(screen.getByRole('link', { name: 'Open Research Reports' })).toHaveAttribute(
      'href',
      '/reports'
    );
  });

  it('states academic sources, AI boundaries, audiences, guest privacy, and the final CTA', () => {
    renderLanding();

    expect(screen.getByRole('heading', { name: 'Built around academic sources.' })).toBeInTheDocument();
    ['OpenAlex', 'Semantic Scholar', 'Crossref', 'arXiv', 'Unpaywall'].forEach((provider) => {
      expect(screen.getByRole('heading', { level: 3, name: provider })).toBeInTheDocument();
    });
    expect(screen.getAllByText('No source. No unsupported factual claim.').length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole('heading', { name: 'AI assistance with clear boundaries.' })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Evidence Mode' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'General Mode' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'AI availability' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'For people working on research.' })).toBeInTheDocument();
    ['Students', 'Postgraduate researchers', 'PhD scholars', 'Academic and independent researchers'].forEach(
      (audience) => {
        expect(screen.getByRole('heading', { level: 3, name: audience })).toBeInTheDocument();
      }
    );
    expect(
      screen.getByRole('heading', { name: 'Start exploring without creating an account.' })
    ).toBeInTheDocument();
    expect(screen.getByText(/does not purge backend development-store records/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Start organizing your research.' })).toBeInTheDocument();
    expect(screen.getByText('No mandatory registration to begin.')).toBeInTheDocument();
  });

  it('reduces the FAQ to eight questions and behaves as an accessible single-open accordion', async () => {
    const user = userEvent.setup();
    renderLanding();

    expect(FAQ_ITEMS).toHaveLength(8);
    expect(screen.getAllByRole('button', { expanded: false }).length).toBeGreaterThanOrEqual(7);
    expect(document.querySelectorAll('#faq h3 > button[aria-controls]')).toHaveLength(8);

    const firstQuestion = screen.getByRole('button', { name: 'What is AWORK.RE?' });
    const secondQuestion = screen.getByRole('button', { name: 'Who can use it?' });

    expect(firstQuestion).toHaveAttribute('aria-expanded', 'true');
    expect(secondQuestion).toHaveAttribute('aria-expanded', 'false');

    const firstAnswerId = firstQuestion.getAttribute('aria-controls');
    expect(firstAnswerId).toBeTruthy();
    const firstAnswer = document.getElementById(firstAnswerId as string);
    expect(firstAnswer).toBeVisible();
    expect(firstAnswer).toHaveAttribute('role', 'region');

    await user.click(secondQuestion);
    expect(firstQuestion).toHaveAttribute('aria-expanded', 'false');
    expect(secondQuestion).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(firstAnswerId as string)).not.toBeVisible();

    await user.click(secondQuestion);
    expect(secondQuestion).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('region', { name: /Who can use it/ })).not.toBeInTheDocument();
  });

  it('opens and closes the mobile navigation with Escape and restores focus', async () => {
    const user = userEvent.setup();
    renderLanding();

    const trigger = screen.getByRole('button', { name: 'Open navigation' });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Site navigation' });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close navigation' })).toHaveFocus();
    NAV_LINKS.forEach((item) => {
      expect(within(dialog).getByRole('link', { name: item.label })).toHaveAttribute('href', item.href);
    });

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Site navigation' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
