import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PolicyPage } from '../features/policies/PolicyPage';
import type { PolicyKind } from '../features/policies/policyContent';

function renderPolicy(kind: PolicyKind, path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={path} element={<PolicyPage kind={kind} />} />
        <Route path="/" element={<div>Landing</div>} />
        <Route path="/research" element={<div>Research</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('public policy pages', () => {
  it('renders grounded research limitations content', () => {
    renderPolicy('limitations', '/research-limitations');

    expect(
      screen.getByRole('heading', { level: 1, name: 'What AWORK.RE can — and cannot — tell you.' })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Potential gap in the retrieved literature/).length).toBeGreaterThan(0);
    expect(
      screen.getByText(/A missing topic in retrieved results does not prove that research does not exist globally\./)
    ).toBeInTheDocument();
    expect(document.title).toBe('Research Limitations — AWORK.RE');
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toContain(
      '/research-limitations'
    );
  });

  it('renders grounded privacy information with no account or workspace claims', () => {
    renderPolicy('privacy', '/privacy');

    expect(
      screen.getByRole('heading', { level: 1, name: 'How the public research workflow handles information.' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no registration, login, profile, saved workspace or account dashboard/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/browser tab’s session storage/i)).toBeInTheDocument();
    expect(screen.getByText(/30 minutes by default/i)).toBeInTheDocument();
    expect(document.title).toBe('Privacy Information — AWORK.RE');
  });

  it('renders grounded terms of use and links to related information', () => {
    renderPolicy('terms', '/terms');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Terms for using the public AWORK.RE service.' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/not a generic AI chatbot, paper-writing service/i)
    ).toBeInTheDocument();
    const article = screen.getByRole('article');
    expect(within(article).getByRole('link', { name: 'Research Limitations' })).toHaveAttribute(
      'href',
      '/research-limitations'
    );
    expect(within(article).getByRole('link', { name: 'Privacy Information' })).toHaveAttribute(
      'href',
      '/privacy'
    );
    expect(screen.getAllByRole('link', { name: 'Start Research' }).length).toBeGreaterThan(0);
    expect(document.title).toBe('Terms of Use — AWORK.RE');
  });
});
