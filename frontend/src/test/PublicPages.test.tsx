import type { ReactElement } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AboutPage } from '../features/landing/pages/AboutPage';
import { ContactPage } from '../features/landing/pages/ContactPage';
import { HowItWorksPage } from '../features/landing/pages/HowItWorksPage';
import { submitContactMessage } from '../services/api';

vi.mock('../services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/api')>();
  return {
    ...actual,
    submitContactMessage: vi.fn(),
  };
});

const mockSubmitContact = vi.mocked(submitContactMessage);

function renderRoute(path: string, element: ReactElement) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={path} element={element} />
      </Routes>
    </MemoryRouter>
  );
}

describe('public information pages', () => {
  beforeEach(() => {
    mockSubmitContact.mockReset();
  });

  it('renders the About and How It Works pages with public navigation', () => {
    const about = renderRoute('/about', <AboutPage />);
    expect(screen.getByRole('heading', { level: 1, name: /research intelligence built on traceable evidence/i })).toBeInTheDocument();
    expect(within(about.container).getByRole('link', { name: 'Discover Research' })).toHaveAttribute('href', '/discover');
    about.unmount();

    renderRoute('/how-it-works', <HowItWorksPage />);
    expect(screen.getByRole('heading', { level: 1, name: /from a research question/i })).toBeInTheDocument();
    expect(screen.getByText(/research overview, literature landscape/i)).toBeInTheDocument();
  });

  it('validates the contact form before submitting', () => {
    renderRoute('/contact', <ContactPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please correct the highlighted fields and try again.'
    );
    expect(mockSubmitContact).not.toHaveBeenCalled();
  });

  it('submits a valid contact message and shows the reference', async () => {
    mockSubmitContact.mockResolvedValue({
      id: 'cm_test_123',
      status: 'received',
      message: 'Your message has been received.',
    });

    renderRoute('/contact', <ContactPage />);

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'A. Researcher' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'researcher@example.org' } });
    fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'Workflow question' } });
    fireEvent.change(screen.getByLabelText('Message'), {
      target: { value: 'I would like to know how the evidence drawer works.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));

    await waitFor(() => {
      expect(mockSubmitContact).toHaveBeenCalledWith({
        name: 'A. Researcher',
        email: 'researcher@example.org',
        subject: 'Workflow question',
        message: 'I would like to know how the evidence drawer works.',
      });
    });

    expect(await screen.findByRole('status')).toHaveTextContent('Reference cm_test_123');
  });
});