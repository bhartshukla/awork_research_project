import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../app/App';
import * as apiModule from '../services/api';

describe('AWORK.RE Application', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(apiModule.api, 'get').mockResolvedValue({ data: [] } as never);
    vi.spyOn(apiModule.api, 'post').mockResolvedValue({ data: {} } as never);
  });

  it('renders the landing page with the exact hero headline and CTAs', () => {
    window.history.pushState({}, '', '/');
    render(<App />);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: "Don't just find research. Discover what research is missing.",
      })
    ).toBeInTheDocument();
    expect(screen.getByText('ACADEMIC RESEARCH INTELLIGENCE PLATFORM')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Open Workspace/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('link', { name: 'Explore Research Intelligence' })).toBeInTheDocument();
  });

  it('loads the dashboard in guest mode without redirecting to login', async () => {
    window.history.pushState({}, '', '/dashboard');
    render(<App />);
    expect(await screen.findByText(/Welcome back/i, {}, { timeout: 10000 })).toBeInTheDocument();
    expect(await screen.findByText('Research Progress Overview')).toBeInTheDocument();
  }, 15000);
});
