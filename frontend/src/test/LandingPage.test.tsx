import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LandingPage } from '../features/landing/LandingPage';
import {
  ACADEMIC_PROVIDERS,
  AI_MODES,
  AUDIENCE_PROFILES,
  FAQ_ITEMS,
  GAP_EXPLORER_STAGES,
  GUEST_FACTS,
  NAV_LINKS,
  RESEARCH_CHALLENGES,
  WORKFLOW_STAGES,
  WORKSPACE_FEATURES,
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
    [
      'Literature overview',
      'Research themes',
      'Reported limitations',
      'Potential research gaps',
      'Evidence references',
    ].forEach((label) => {
      expect(screen.getByText(label)).toBeInTheDocument();
    });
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
    expect(
      within(primaryNav).queryByRole('link', { name: /sign in|log in|login/i })
    ).not.toBeInTheDocument();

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

  it('uses one h1 and never skips heading levels', () => {
    const { container } = renderLanding();
    const headings = Array.from(container.querySelectorAll<HTMLHeadingElement>('h1, h2, h3, h4, h5, h6'));

    expect(container.querySelectorAll('h1')).toHaveLength(1);
    let previousLevel = 0;
    headings.forEach((heading) => {
      const level = Number(heading.tagName.slice(1));
      expect(level).toBeLessThanOrEqual(previousLevel + 1);
      previousLevel = level;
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
      expect(
        within(stageList).getByRole('heading', { level: 3, name: stage.title })
      ).toBeInTheDocument();
      stage.points.forEach((point) => {
        expect(within(stageList).getByText(point)).toBeInTheDocument();
      });
    });

    expect(
      screen.getAllByText('Potential gap in the retrieved literature.').length
    ).toBeGreaterThanOrEqual(1);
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

  it('lists the eight supporting workspace tools with working route links', () => {
    renderLanding();

    const workspaceSection = screen.getByRole('region', {
      name: 'Everything you need to continue your research.',
    });
    expect(WORKSPACE_FEATURES).toHaveLength(8);
    WORKSPACE_FEATURES.forEach((feature) => {
      expect(
        within(workspaceSection).getByRole('heading', { level: 3, name: feature.title })
      ).toBeInTheDocument();
      expect(within(workspaceSection).getByText(feature.description)).toBeInTheDocument();
      feature.links.forEach((link) => {
        expect(within(workspaceSection).getByRole('link', { name: link.label })).toHaveAttribute(
          'href',
          link.to
        );
      });
    });
    expect(
      within(workspaceSection).getByText(/Research Gap\s+Explorer is where the evidence comes together\./)
    ).toBeInTheDocument();
  });

  it('states the academic sources, source-first principle, and evidence limitations', () => {
    renderLanding();

    const sourcesSection = screen.getByRole('region', {
      name: 'Research intelligence built on academic sources.',
    });
    expect(ACADEMIC_PROVIDERS).toHaveLength(5);
    ACADEMIC_PROVIDERS.forEach((provider) => {
      expect(
        within(sourcesSection).getByRole('heading', { level: 3, name: provider.name })
      ).toBeInTheDocument();
      expect(within(sourcesSection).getByText(provider.role)).toBeInTheDocument();
      expect(within(sourcesSection).getByText(provider.tag)).toBeInTheDocument();
    });
    expect(
      within(sourcesSection).getByText('NO SOURCE. NO UNSUPPORTED FACTUAL CLAIM.')
    ).toBeInTheDocument();
    expect(
      within(sourcesSection).getByText(
        'AWORK.RE distinguishes retrieved metadata, accessible paper content and generated suggestions. Evidence availability and coverage depend on the sources retrieved.'
      )
    ).toBeInTheDocument();
    expect(
      within(sourcesSection).getByText(/Unpaywall is optional open-access enrichment, not a primary Discovery search provider\./)
    ).toBeInTheDocument();
    expect(
      within(sourcesSection).getByText(/Retrieval is not verification\./)
    ).toBeInTheDocument();
  });

  it('separates AI modes and describes the optional local Ollama runtime', () => {
    renderLanding();

    const aiSection = screen.getByRole('region', {
      name: 'AI assistance, grounded in research context.',
    });
    expect(AI_MODES).toHaveLength(2);
    AI_MODES.forEach((mode) => {
      expect(
        within(aiSection).getByRole('heading', { level: 3, name: mode.label })
      ).toBeInTheDocument();
      expect(within(aiSection).getByText(mode.description)).toBeInTheDocument();
    });
    expect(
      within(aiSection).getByRole('heading', { level: 3, name: 'Optional local runtime' })
    ).toBeInTheDocument();
    expect(
      within(aiSection).getByText(/AI responses require a locally configured and running Ollama runtime\./)
    ).toBeInTheDocument();
    expect(
      within(aiSection).getByText(/remain usable without Ollama/)
    ).toBeInTheDocument();
  });

  it('describes the audience without promising grades, publication, or outcomes', () => {
    renderLanding();

    const audienceSection = screen.getByRole('region', {
      name: 'For students and researchers shaping a research direction.',
    });
    expect(AUDIENCE_PROFILES).toHaveLength(4);
    AUDIENCE_PROFILES.forEach((profile) => {
      expect(
        within(audienceSection).getByRole('heading', { level: 3, name: profile.title })
      ).toBeInTheDocument();
      expect(within(audienceSection).getByText(profile.description)).toBeInTheDocument();
    });
    expect(
      within(audienceSection).getByText(/It does not promise grades, publication or guaranteed\s+research outcomes\./)
    ).toBeInTheDocument();
  });

  it('explains guest storage, export, and the actual reset behaviour', () => {
    renderLanding();

    const privacySection = screen.getByRole('region', {
      name: 'Start researching without mandatory registration.',
    });
    GUEST_FACTS.forEach((fact) => {
      expect(
        within(privacySection).getByRole('heading', { level: 3, name: fact.label })
      ).toBeInTheDocument();
      expect(within(privacySection).getByText(fact.text)).toBeInTheDocument();
    });
    expect(
      within(privacySection).getByText(/Reset Guest Workspace requires confirmation\./)
    ).toBeInTheDocument();
    expect(
      within(privacySection).getByText(/deletes\s+backend records for the active identity/)
    ).toBeInTheDocument();
    expect(
      within(privacySection).getByText(/interface reports\s+that backend records could not be cleared\./)
    ).toBeInTheDocument();
    expect(
      within(privacySection).getByText(/does not guarantee cross-device synchronization/)
    ).toBeInTheDocument();
  });

  it('reduces the FAQ to ten questions and behaves as an accessible single-open accordion', async () => {
    const user = userEvent.setup();
    renderLanding();

    expect(FAQ_ITEMS).toHaveLength(10);
    expect(FAQ_ITEMS.map((item) => item.question)).toEqual([
      'What is AWORK.RE?',
      'How is it different from academic paper search engines?',
      'What is Research Gap Explorer?',
      'Which academic sources are supported?',
      'How are potential research gaps identified?',
      'Does AWORK.RE provide verified research evidence?',
      'Do I need an account?',
      'Does AI require Ollama?',
      'Can I use it without AI?',
      'Where is my guest workspace data stored?',
    ]);
    expect(document.querySelectorAll('#faq h3 > button[aria-controls]')).toHaveLength(10);

    const firstQuestion = screen.getByRole('button', { name: 'What is AWORK.RE?' });
    const secondQuestion = screen.getByRole('button', {
      name: 'How is it different from academic paper search engines?',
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
    expect(
      screen.queryByRole('region', {
        name: 'How is it different from academic paper search engines?',
      })
    ).not.toBeInTheDocument();
  });

  it('closes with the final CTA and a footer with required links and principle', () => {
    renderLanding();

    const finalCta = screen.getByRole('region', {
      name: 'Your next research idea starts with better understanding.',
    });
    expect(
      within(finalCta).getByText(
        'Explore existing research, examine its limitations and develop your next research direction with evidence.'
      )
    ).toBeInTheDocument();
    expect(within(finalCta).getByRole('link', { name: 'Open AWORK.RE' })).toHaveAttribute(
      'href',
      '/dashboard'
    );
    expect(within(finalCta).getByRole('link', { name: 'Explore the Platform' })).toHaveAttribute(
      'href',
      '#platform'
    );

    const footer = screen.getByRole('contentinfo');
    expect(
      within(footer).getByText(
        'An academic research intelligence platform for discovering literature, understanding evidence and developing research directions.'
      )
    ).toBeInTheDocument();
    expect(
      within(footer).getByText('No source. No unsupported factual claim.')
    ).toBeInTheDocument();
    expect(within(footer).getByRole('link', { name: 'Platform' })).toHaveAttribute(
      'href',
      '#platform'
    );
    expect(within(footer).getByRole('link', { name: 'Research Intelligence' })).toHaveAttribute(
      'href',
      '#research-intelligence'
    );
    expect(within(footer).getByRole('link', { name: 'Academic Sources' })).toHaveAttribute(
      'href',
      '#sources'
    );
    expect(within(footer).getByRole('link', { name: 'FAQ' })).toHaveAttribute('href', '#faq');
    expect(within(footer).getByRole('link', { name: 'Open Workspace' })).toHaveAttribute(
      'href',
      '/dashboard'
    );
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
      expect(within(dialog).getByRole('link', { name: item.label })).toHaveAttribute(
        'href',
        item.href
      );
    });

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Site navigation' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
