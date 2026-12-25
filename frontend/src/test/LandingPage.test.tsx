import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LandingPage } from '../features/landing/LandingPage';

function LocationProbe() {
  const location = useLocation();
  return (
    <div data-testid="location-probe">
      {location.pathname}
      {location.search}
    </div>
  );
}

function renderLanding() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/research" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('public LandingPage', () => {
  it('shows the public research navigation with no login, account or dashboard destinations', () => {
    renderLanding();

    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    for (const label of [
      'Product',
      'How It Works',
      'Research Sources',
      'Our Approach',
      'FAQ',
    ]) {
      expect(screen.getAllByRole('link', { name: label }).length).toBeGreaterThan(0);
    }

    const navLinks = Array.from(nav.querySelectorAll('a')).map((link) => link.getAttribute('href'));
    expect(navLinks).toEqual([
      '#product',
      '#how-it-works',
      '#sources',
      '#approach',
      '#faq',
    ]);

    const ctas = screen.getAllByRole('link', { name: 'Start Research' });
    expect(ctas.length).toBeGreaterThan(0);
    for (const cta of ctas) expect(cta).toHaveAttribute('href', '/research');

    expect(document.querySelectorAll('a[href*="dashboard"], a[href*="login"]')).toHaveLength(0);
    expect(
      screen.queryByRole('link', { name: /log in|sign in|sign up|open workspace/i })
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/welcome back/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/guest workspace/i)).not.toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: "Don't just find research. Discover what research is missing." })
    ).toBeInTheDocument();
    expect(screen.getByText(/Real academic sources\. Inspectable evidence\. Transparent limitations\./)).toBeInTheDocument();
    expect(screen.getByText('Illustrative research workflow')).toBeInTheDocument();
    for (const step of [
      'Research Topic',
      'Academic Papers',
      'Research Evidence',
      'Potential Gaps',
      'Research Questions',
    ]) {
      expect(screen.getByText(step)).toBeInTheDocument();
    }
    expect(document.querySelector('img[src="/logo.png"]')).toBeInTheDocument();
    expect(document.querySelector('img[src$=".svg"]')).not.toBeInTheDocument();
  });

  it('renders the complete product narrative, evidence scope, sources and comparison sections', () => {
    renderLanding();

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Research begins with a question. Better research begins with evidence.',
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'From a research topic to evidence-backed questions.' })
    ).toBeInTheDocument();
    for (const step of [
      'Search Academic Literature',
      'Understand the Research Landscape',
      'Inspect Author-Reported Evidence',
      'Identify Potential Research Gaps',
      'Develop Research Questions',
    ]) {
      expect(screen.getByRole('heading', { level: 3, name: step })).toBeInTheDocument();
    }

    for (const capability of [
      'Literature Landscape',
      'Author-Reported Limitations',
      'Future Research Directions',
      'Potential Research Gap Discovery',
      'Evidence-Linked Research Questions',
      'Evidence Trail and References',
    ]) {
      expect(screen.getByRole('heading', { level: 3, name: capability })).toBeInTheDocument();
    }

    expect(
      screen.getByRole('heading', { level: 2, name: 'Research intelligence you can inspect, not just accept.' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/A missing topic in retrieved results does not prove that research does not exist globally\./)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/never claims full-text analysis when only metadata or an abstract was available/i)
    ).toBeInTheDocument();

    expect(screen.getByRole('heading', { level: 2, name: 'Built on real academic sources.' })).toBeInTheDocument();
    for (const provider of [
      'OpenAlex',
      'Semantic Scholar',
      'Crossref',
      'arXiv',
      'Europe PMC',
      'PubMed',
      'DOAJ',
      'CORE',
      'Unpaywall',
    ]) {
      expect(screen.getByRole('heading', { level: 3, name: provider })).toBeInTheDocument();
    }

    expect(screen.getByRole('heading', { level: 2, name: 'Who should use AWORK.RE?' })).toBeInTheDocument();
    for (const audience of ['Undergraduate Students', 'Postgraduate Students', 'Academic Researchers']) {
      expect(screen.getByRole('heading', { level: 3, name: audience })).toBeInTheDocument();
    }

    expect(
      screen.getByRole('heading', { level: 2, name: 'Built for evidence-linked discovery, not just retrieval or chat.' })
    ).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'AWORK.RE research intelligence workflow' })).toBeInTheDocument();

    expect(screen.getByRole('heading', { level: 2, name: 'Responsible research intelligence.' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Your next research question could start with a gap.' })
    ).toBeInTheDocument();
  });

  it('requires a topic in the hero and navigates to the research page with the topic', () => {
    renderLanding();

    fireEvent.click(screen.getByRole('button', { name: /Discover Research Gaps/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a research topic of at least 3 characters.'
    );
    expect(screen.queryByTestId('location-probe')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Research topic'), {
      target: { value: '  AI in early mental health detection  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Discover Research Gaps/i }));

    expect(screen.getByTestId('location-probe')).toHaveTextContent(
      '/research?topic=AI%20in%20early%20mental%20health%20detection&autostart=1'
    );
  });

  it('explains the evidence scope and lets visitors expand all 15 FAQ answers', () => {
    renderLanding();

    const faqSection = document.getElementById('faq');
    expect(faqSection).not.toBeNull();
    const faqButtons = within(faqSection as HTMLElement).getAllByRole('button');
    expect(faqButtons).toHaveLength(15);

    const question = screen.getByRole('button', {
      name: 'Does a missing topic mean no research exists?',
    });
    expect(question).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(question);
    expect(question).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/Absence from retrieved results is never treated as proof/i)).toBeVisible();
    expect(screen.getAllByText(/Potential gap in the retrieved literature/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Does AWORK\.RE use AI\?/i)).toBeInTheDocument();
  });

  it('opens and closes the accessible mobile navigation menu', () => {
    renderLanding();

    const trigger = screen.getByRole('button', { name: 'Open navigation' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Site navigation' });
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByRole('navigation', { name: 'Mobile navigation' })).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Start Research' })).toHaveAttribute('href', '/research');

    fireEvent.click(within(dialog).getByRole('button', { name: 'Close navigation' }));
    expect(screen.queryByRole('dialog', { name: 'Site navigation' })).not.toBeInTheDocument();
  });

  it('links the footer to grounded policy pages and real internal sections', () => {
    renderLanding();

    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByRole('link', { name: 'Research Limitations' })).toHaveAttribute(
      'href',
      '/research-limitations'
    );
    expect(within(footer).getByRole('link', { name: 'Privacy Information' })).toHaveAttribute(
      'href',
      '/privacy'
    );
    expect(within(footer).getByRole('link', { name: 'Terms of Use' })).toHaveAttribute('href', '/terms');
    expect(within(footer).getByRole('link', { name: 'Start Research' })).toHaveAttribute('href', '/research');
    expect(within(footer).getByRole('link', { name: 'How It Works' })).toHaveAttribute(
      'href',
      '#how-it-works'
    );
    expect(within(footer).getByText(new RegExp(`© ${new Date().getFullYear()} AWORK\\.RE`))).toBeInTheDocument();
  });
});
