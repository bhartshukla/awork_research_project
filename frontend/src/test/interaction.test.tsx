import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, useNavigate } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';

import { ErrorBoundary } from '../components/feedback/ErrorBoundary';
import { PageScroll } from '../components/layout/PageScroll';
import { VirtualList } from '../components/ui/VirtualList';

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('restores the saved position of a distinct history entry on back navigation', async () => {
  const user = userEvent.setup();
  let top = 0;
  vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => top);
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation((options?: ScrollToOptions | number) => {
    if (typeof options === 'object') top = options?.top ?? 0;
  });
  function RoutesUnderTest() {
    const navigate = useNavigate();
    return <><PageScroll /><Link to="/next">Next</Link><button onClick={() => navigate(-1)}>Back</button></>;
  }
  render(<MemoryRouter><RoutesUnderTest /></MemoryRouter>);
  await act(async () => { await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve())); });
  top = 735;
  fireEvent.scroll(window);
  await user.click(screen.getByRole('link', { name: 'Next' }));
  await waitFor(() => expect(top).toBe(0));
  await user.click(screen.getByRole('button', { name: 'Back' }));
  await waitFor(() => expect(scroll).toHaveBeenLastCalledWith({ top: 735, behavior: 'instant' }));
});

it('windows long lists and lets users render the complete list', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const rows = Array.from({ length: 80 }, (_, index) => `Record ${index + 1}`);
  render(<VirtualList items={rows} estimate={120} itemKey={(item) => item} label="Records">
    {(item) => <button>{item}</button>}
  </VirtualList>);
  expect(screen.getAllByRole('listitem').length).toBeLessThan(rows.length);
  expect(screen.queryByRole('button', { name: 'Record 80' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Render all listed results' }));
  expect(screen.getAllByRole('listitem')).toHaveLength(rows.length);
});

it('retries a failed region while leaving its sibling available', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  let broken = true;
  function Region() {
    if (broken) throw new Error('Component failure');
    return <p>Recovered results</p>;
  }
  const preventExpectedError = (event: ErrorEvent) => { if (event.message === 'Component failure') event.preventDefault(); };
  window.addEventListener('error', preventExpectedError);
  try {
    render(<><a href="/">Dashboard</a><ErrorBoundary region="Results"><Region /></ErrorBoundary></>);
  } finally {
    window.removeEventListener('error', preventExpectedError);
  }
  expect(screen.getByRole('link', { name: 'Dashboard' })).toBeVisible();
  expect(screen.getByRole('alert')).toHaveTextContent('Results could not be displayed');
  broken = false;
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(screen.getByText('Recovered results')).toBeVisible();
});
