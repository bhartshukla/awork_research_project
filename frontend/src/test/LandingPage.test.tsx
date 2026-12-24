import { fireEvent, render, screen } from '@testing-library/react';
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
      'Research Intelligence',
      'How It Works',
      'Academic Sources',
      'About',
      'FAQ',
    ]) {
      expect(screen.getAllByRole('link', { name: label }).length).toBeGreaterThan(0);
    }

    const navLinks = Array.from(nav.querySelectorAll('a')).map((link) => link.getAttribute('href'));
    expect(navLinks).toEqual([
      '/#research-intelligence',
      '/#how-it-works',
      '/#sources',
      '/#about',
      '/#faq',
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
    expect(screen.getByRole('heading', { name: "Don't just find research. Discover what research is missing." })).toBeInTheDocument();
    expect(document.querySelector('img[src="/logo.png"]')).toBeInTheDocument();
    expect(document.querySelector('img[src$=".svg"]')).not.toBeInTheDocument();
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

  it('explains the evidence scope and lets visitors expand FAQ answers', () => {
    renderLanding();

    const question = screen.getByRole('button', {
      name: 'Does a missing topic mean no research exists?',
    });
    expect(question).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(question);
    expect(question).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/Absence from retrieved results is never treated as proof/i)).toBeInTheDocument();
    expect(screen.getByText(/Potential gap in the retrieved literature/i)).toBeInTheDocument();
  });
});
