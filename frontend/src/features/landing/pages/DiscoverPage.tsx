import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { Icon } from '../../../components/ui/Icon';
import { VirtualList } from '../../../components/ui/VirtualList';
import { downloadText } from '../../research/components/analysisHelpers';
import { useSession } from '../../research/session/SessionProvider';
import { formatDateTime } from '../../../utils/format';

export function DiscoverPage() {
  const navigate = useNavigate();
  const {
    ready,
    activeSession,
    history,
    preferences,
    openSession,
    deleteSavedSession,
    clearAllSessions,
    updatePreferences,
    importSession,
  } = useSession();

  const [openingId, setOpeningId] = useState<string | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [importStatus, setImportStatus] = useState('');
  const [importing, setImporting] = useState(false);

  async function restoreFile(file: File) {
    setImporting(true);
    setImportStatus('');
    try {
      const session = await importSession(file);
      setImportStatus(`Imported “${session.input.topic}” into saved sessions.`);
    } catch (error) {
      setImportStatus(error instanceof Error ? error.message : 'The research session could not be imported.');
    } finally {
      setImporting(false);
    }
  }

  async function handleOpen(sessionId: string) {
    setOpeningId(sessionId);
    try {
      const session = await openSession(sessionId);
      if (session) navigate('/research/workspace');
    } catch {
      // The provider surfaces a safe, user-facing error banner.
    } finally {
      setOpeningId(null);
    }
  }

  async function handleDelete(sessionId: string) {
    setDeletingId(sessionId);
    try {
      await deleteSavedSession(sessionId);
      setRemoveId(null);
    } catch {
      // The provider surfaces a safe, user-facing error banner.
    } finally {
      setDeletingId(null);
    }
  }

  async function handleClearAll() {
    setClearing(true);
    try {
      await clearAllSessions();
      setConfirmClearOpen(false);
    } catch {
      // The provider surfaces a safe, user-facing error banner.
    } finally {
      setClearing(false);
    }
  }

  const current = activeSession?.input.topic ? activeSession : null;
  const sessions = current ? [current, ...history] : history;
  return <div className="container-page py-12 sm:py-16">
    <div className="page-reading">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1>Saved research</h1>
          <p className="workspace-description">Pick up where you left off. Sessions are saved in this browser.</p>
        </div>
        <Link className="btn-primary gap-2" to="/research/new"><Icon name="add-line" /> New analysis</Link>
      </div>
      {!ready ? <p className="app-empty" role="status">Loading saved research…</p> : !sessions.length ?
        <p className="app-empty mt-5">No research sessions are saved in this browser yet.</p> : <VirtualList items={sessions} itemKey={(session) => session.id} estimate={88} label="Saved research sessions" className="mt-5 ">
          {(session) => <div className="result-row flex flex-wrap items-center justify-between gap-3">
            <div>
              <button className="block text-left font-bold text-primary hover:underline" type="button"
                disabled={openingId === session.id} onClick={() => void handleOpen(session.id)}>{session.input.topic}</button>
              <p className="result-meta mt-1">{session.id === current?.id ? 'Current session · ' : ''}{session.papers.length} papers · {formatDateTime(session.updatedAt)}</p>
            </div>
            <div className="flex gap-3">
              <button className="see-more-link" type="button" disabled={openingId === session.id} onClick={() => void handleOpen(session.id)}
                aria-label={`Open ${session.input.topic}`}><Icon name="arrow-right-up-line" /> Open</button>
              <button type="button" className="see-more-link" aria-label={`Export ${session.input.topic}`}
                onClick={() => downloadText('awork-session.json', JSON.stringify(session, null, 2), 'application/json')}>
                <Icon name="download-2-line" /> Export
              </button>
              {session.id !== current?.id && <button className="see-more-link" type="button" onClick={() => setRemoveId(session.id)}
                aria-label={`Remove ${session.input.topic}`}><Icon name="delete-bin-6-line" /></button>}
            </div>
          </div>}
        </VirtualList>}
      <details className="see-more mt-4">
        <summary><Icon name="settings-3-line" /> See more storage options <Icon name="arrow-down-s-line" /></summary>
        <div className="mt-3 space-y-4 text-sm">
          <label className="block">Import a saved session
            <input type="file" className="field-input mt-1" accept=".json,application/json" disabled={!ready || importing || clearing}
              onChange={(event) => { const input = event.currentTarget; const file = input.files?.[0]; if (file) void restoreFile(file); input.value = ''; }} />
          </label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={preferences.keepSessionHistory}
            onChange={(event) => updatePreferences({ keepSessionHistory: event.target.checked })} /> Keep previous sessions in local history</label>
          {(activeSession || history.length > 0) && <div><button type="button" className="btn-secondary" onClick={() => setConfirmClearOpen(true)}>Clear all local data</button></div>}
          {importStatus && <p role="status" className="text-muted">{importStatus}</p>}
        </div>
      </details>
    </div>
    <ConfirmDialog open={confirmClearOpen} title="Delete all local research data?"
      description="This permanently removes every saved research session from this browser."
      confirmLabel={clearing ? 'Clearing…' : 'Delete all local data'} cancelLabel="Keep data"
      busy={clearing} onConfirm={() => void handleClearAll()} onCancel={() => setConfirmClearOpen(false)} />
    <ConfirmDialog open={Boolean(removeId)} title="Remove this saved session?"
      description="This removes the selected research session from this browser."
      confirmLabel="Remove session" cancelLabel="Keep session" busy={Boolean(deletingId)}
      onConfirm={() => { if (removeId) void handleDelete(removeId); }} onCancel={() => setRemoveId(null)} />
  </div>;
}
