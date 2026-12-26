import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Compass, Search } from 'lucide-react';
import { PageHeader } from '../components/WorkspaceUi';
import { GapExplorerPanel } from '../components/GapExplorerPanel';
import { LiteraturePage } from './LiteraturePage';

type DiscoverMode = 'literature' | 'gaps';

export function DiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab =
    searchParams.get('tab') === 'gaps' || Boolean(searchParams.get('topic'))
      ? 'gaps'
      : 'literature';
  const [mode, setMode] = useState<DiscoverMode>(initialTab);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'gaps' || searchParams.get('topic')) {
      setMode('gaps');
    } else if (tabParam === 'literature') {
      setMode('literature');
    }
  }, [searchParams]);

  const switchMode = (next: DiscoverMode) => {
    setMode(next);
    const updated = new URLSearchParams(searchParams);
    updated.set('tab', next);
    setSearchParams(updated, { replace: true });
  };

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Compass className="h-3.5 w-3.5" aria-hidden="true" /> Academic Discovery &amp; Intelligence
          </>
        }
        title="Discover Research"
        description="Search real academic literature across scholarly sources or run an evidence-backed research gap analysis."
        actions={
          <div className="inline-flex rounded-lg border border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] p-1" role="tablist" aria-label="Discovery mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'literature'}
              onClick={() => switchMode('literature')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'literature'
                  ? 'bg-[var(--ws-accent)] text-white shadow-sm'
                  : 'text-[var(--ws-ink-soft)] hover:text-[var(--ws-ink)]'
              }`}
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              Literature Search
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'gaps'}
              onClick={() => switchMode('gaps')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'gaps'
                  ? 'bg-[var(--ws-accent)] text-white shadow-sm'
                  : 'text-[var(--ws-ink-soft)] hover:text-[var(--ws-ink)]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Gap &amp; Intelligence Analysis
            </button>
          </div>
        }
      />

      {mode === 'literature' ? (
        <LiteraturePage embedded />
      ) : (
        <GapExplorerPanel />
      )}
    </>
  );
}

