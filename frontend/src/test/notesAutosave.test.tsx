import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  noteRepo: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
  projectRepo: {
    list: vi.fn(),
  },
}));

vi.mock('../services/guestWorkspace', () => ({
  createGuestRepository: (config: { store: string }) =>
    config.store === 'notes' ? mocks.noteRepo : mocks.projectRepo,
  localId: (prefix: string) => `${prefix}-mock`,
  localTimestampFields: () => ({ createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }),
}));

import { NotesPage } from '../features/notes/NotesPage';
import { ToastProvider } from '../context/ToastContext';

const noteA = {
  id: 'note-a',
  userId: 'guest-local',
  title: 'Note A',
  content: 'Content A',
  tags: [],
  project_id: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};
const noteB = {
  ...noteA,
  id: 'note-b',
  title: 'Note B',
  content: 'Content B',
};

function renderNotes() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <NotesPage />
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('NotesPage autosave and loading behaviour', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.noteRepo.list.mockResolvedValue([noteA, noteB]);
    mocks.projectRepo.list.mockResolvedValue([]);
    mocks.noteRepo.update.mockImplementation(async (id: string, payload: Record<string, unknown>) => ({
      ...(id === noteA.id ? noteA : noteB),
      ...payload,
      id,
    }));
  });

  it('flushes unsaved edits before switching notes and keeps the newly selected note intact', async () => {
    const user = userEvent.setup();
    renderNotes();

    const titleInput = await screen.findByLabelText('Note Title');
    expect(titleInput).toHaveValue('Note A');

    await user.clear(titleInput);
    await user.type(titleInput, 'Edited A');
    await user.click(screen.getByText('Note B'));

    expect(titleInput).toHaveValue('Note B');
    await waitFor(() =>
      expect(mocks.noteRepo.update).toHaveBeenCalledWith(
        'note-a',
        expect.objectContaining({ title: 'Edited A', content: 'Content A' })
      )
    );
    // The response for the outgoing note must not overwrite the active editor.
    expect(screen.getByLabelText('Note Title')).toHaveValue('Note B');
  });

  it('shows a recoverable error state when loading notes fails', async () => {
    const user = userEvent.setup();
    mocks.noteRepo.list.mockRejectedValueOnce(new Error('backend down')).mockResolvedValueOnce([noteA]);

    renderNotes();

    expect(await screen.findByText('backend down')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try Again' }));
    expect(await screen.findByDisplayValue('Note A')).toBeInTheDocument();
  });
});
