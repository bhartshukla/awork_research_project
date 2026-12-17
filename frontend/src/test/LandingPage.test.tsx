import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LandingPage } from '../features/landing/LandingPage';
import { FEATURES } from '../features/landing/content';

function renderLanding() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <LandingPage />
    </MemoryRouter>
  );
}

describe('AWORK.RE landing page', () => {
  it('presents the exact hero positioning, CTAs, and guest note', () => {
    renderLanding();

    expect(
      screen.getByText('ACADEMIC RESEARCH & INTELLIGENCE WORKSPACE')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Your Research Journey, Organized in One Workspace.',
      })
    ).toBeInTheDocument();
    expect(screen.getByText('Start exploring without mandatory registration.')).toBeInTheDocument();

    const workspaceLinks = screen.getAllByRole('link', { name: /Open Workspace/i });
    expect(workspaceLinks.length).toBeGreaterThanOrEqual(4);
    workspaceLinks.forEach((link) => expect(link).toHaveAttribute('href', '/dashboard'));

    const exploreLink = screen.getByRole('link', { name: /Explore Features/i });
    expect(exploreLink).toHaveAttribute('href', '#features');
  });

  it('exposes the required navigation labels and only guest workspace entry points', () => {
    const { container } = renderLanding();
    const primaryNav = screen.getByRole('navigation', { name: 'Main navigation' });

    expect(within(primaryNav).getByRole('link', { name: 'Platform' })).toHaveAttribute(
      'href',
      '#platform'
    );
    expect(within(primaryNav).getByRole('link', { name: 'Features' })).toHaveAttribute(
      'href',
      '#features'
    );
    expect(within(primaryNav).getByRole('link', { name: 'Workflow' })).toHaveAttribute(
      'href',
      '#workflow'
    );
    expect(within(primaryNav).getByRole('link', { name: 'For Researchers' })).toHaveAttribute(
      'href',
      '#researchers'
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

  it('lists the verified feature categories, features, and plain status labels', () => {
    renderLanding();

    ['DISCOVER', 'ANALYZE', 'ORGANIZE', 'CREATE', 'RESEARCH INTELLIGENCE'].forEach(
      (category) => {
        expect(screen.getAllByText(category).length).toBeGreaterThanOrEqual(1);
      }
    );

    expect(FEATURES).toHaveLength(11);
    FEATURES.forEach((feature) => {
      expect(screen.getByRole('heading', { level: 4, name: feature.name })).toBeInTheDocument();
    });

    const directory = document.querySelector('#features');
    expect(directory).not.toBeNull();
    if (directory) {
      expect(
        within(directory as HTMLElement).getAllByText('Available').length
      ).toBeGreaterThanOrEqual(4);
      expect(
        within(directory as HTMLElement).getAllByText('Available with limits').length
      ).toBeGreaterThanOrEqual(3);
      expect(
        within(directory as HTMLElement).getAllByText('Available · metadata-based').length
      ).toBeGreaterThanOrEqual(2);
      expect(
        within(directory as HTMLElement).getAllByText('Optional local AI').length
      ).toBeGreaterThanOrEqual(1);
    }
  });

  it('shows the five workflow stages and source/trust guardrails', () => {
    renderLanding();

    ['01 DISCOVER', '02 UNDERSTAND', '03 EXPLORE', '04 ORGANIZE', '05 CREATE'].forEach(
      (stage) => {
        expect(screen.getByText(stage)).toBeInTheDocument();
      }
    );

    expect(screen.getByText('Every Research Claim Should Have a Source.')).toBeInTheDocument();
    expect(screen.getAllByText('NO SOURCE. NO UNSUPPORTED FACTUAL CLAIM.').length).toBeGreaterThanOrEqual(
      1
    );
    expect(
      screen.getByRole('heading', { name: 'Give Your Research a More Organized Starting Point.' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Explore the guest workspace without mandatory registration.')
    ).toBeInTheDocument();

    ['OpenAlex', 'Semantic Scholar', 'Crossref', 'arXiv', 'Unpaywall'].forEach((provider) => {
      expect(screen.getAllByText(provider).length).toBeGreaterThanOrEqual(1);
    });

    expect(
      screen.getByText(/does not automatically purge backend development-store records/i)
    ).toBeInTheDocument();
  });

  it('behaves as an accessible single-open FAQ accordion', async () => {
    const user = userEvent.setup();
    renderLanding();

    const firstQuestion = screen.getByRole('button', { name: 'What is AWORK.RE?' });
    const secondQuestion = screen.getByRole('button', {
      name: 'Do I need an account to use the workspace?',
    });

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
    expect(screen.queryByRole('region', { name: /Do I need an account/ })).not.toBeInTheDocument();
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
