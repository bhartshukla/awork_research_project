import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LandingPage } from '../features/landing/LandingPage';
import { CAPABILITIES, FAQ_ITEMS, WORKFLOW_STEPS } from '../features/landing/content';

function renderLanding() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <LandingPage />
    </MemoryRouter>
  );
}

describe('AWORK.RE landing page', () => {
  it('presents the exact centered hero positioning, CTAs, and guest note', () => {
    renderLanding();

    expect(screen.getByText('ACADEMIC RESEARCH WORKSPACE')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Research, from discovery to a structured draft.',
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Find academic literature, understand research papers, organize projects, manage citations and prepare structured reports in one focused workspace.'
      )
    ).toBeInTheDocument();
    expect(screen.getByText('Start exploring without mandatory registration.')).toBeInTheDocument();

    const workspaceLinks = screen.getAllByRole('link', { name: /Open Workspace/i });
    expect(workspaceLinks.length).toBeGreaterThanOrEqual(4);
    workspaceLinks.forEach((link) => expect(link).toHaveAttribute('href', '/dashboard'));

    expect(screen.getByRole('link', { name: 'Explore Platform' })).toHaveAttribute(
      'href',
      '#platform'
    );
  });

  it('exposes the simplified navigation labels and only guest workspace entry points', () => {
    const { container } = renderLanding();
    const primaryNav = screen.getByRole('navigation', { name: 'Main navigation' });

    expect(within(primaryNav).getByRole('link', { name: 'Platform' })).toHaveAttribute(
      'href',
      '#platform'
    );
    expect(within(primaryNav).getByRole('link', { name: 'Product' })).toHaveAttribute(
      'href',
      '#product'
    );
    expect(within(primaryNav).getByRole('link', { name: 'Workflow' })).toHaveAttribute(
      'href',
      '#workflow'
    );
    expect(within(primaryNav).getByRole('link', { name: 'Sources' })).toHaveAttribute(
      'href',
      '#sources'
    );
    expect(within(primaryNav).getByRole('link', { name: 'FAQ' })).toHaveAttribute('href', '#faq');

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

  it('shows the four capabilities and the four-stage research workflow', () => {
    renderLanding();

    expect(screen.getByRole('heading', { name: 'One workspace for your research.' })).toBeInTheDocument();
    CAPABILITIES.forEach((capability) => {
      expect(screen.getByRole('heading', { level: 3, name: capability.title })).toBeInTheDocument();
      expect(screen.getByText(capability.description)).toBeInTheDocument();
    });

    expect(
      screen.getByRole('heading', { name: 'A connected way to work through research.' })
    ).toBeInTheDocument();
    expect(WORKFLOW_STEPS).toHaveLength(4);
    WORKFLOW_STEPS.forEach((stage) => {
      expect(screen.getByText(stage.label)).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 3, name: stage.title })).toBeInTheDocument();
    });
  });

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
    expect(
      screen.getByRole('heading', { level: 3, name: 'AI availability' })
    ).toBeInTheDocument();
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
    expect(
      document.querySelectorAll('#faq h3 > button[aria-controls]')
    ).toHaveLength(8);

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

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Site navigation' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
