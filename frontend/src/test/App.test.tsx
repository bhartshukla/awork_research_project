import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../app/App';
import * as apiModule from '../services/api';

describe('AWORK.RE Application', () => {
  beforeEach(() => {
    vi.spyOn(apiModule.api, 'get').mockResolvedValue({ data: [] } as never);
    vi.spyOn(apiModule.api, 'post').mockResolvedValue({ data: {} } as never);
  });

  it('renders the landing page with hero headline and CTAs', () => {
    window.history.pushState({}, '', '/');
    render(<App />);
    expect(screen.getByText('Your Research. One Intelligent Workspace.')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Get Started/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: /Explore Features/i })).toBeInTheDocument();
  });

  it('redirects unauthenticated users from /dashboard to /login', async () => {
    window.history.pushState({}, '', '/dashboard');
    render(<App />);
    expect(await screen.findByText('Sign in to AWORK.RE')).toBeInTheDocument();
  });

  it('allows signing in via Local Development Mode and renders the workspace', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/login');
    render(<App />);

    const devBtn = screen.getByRole('button', { name: /Enter Local Workspace/i });
    await user.click(devBtn);

    expect(await screen.findByText(/Welcome back/i, {}, { timeout: 10000 })).toBeInTheDocument();
    expect(await screen.findByText('Research Progress Overview')).toBeInTheDocument();
  }, 15000);
});
