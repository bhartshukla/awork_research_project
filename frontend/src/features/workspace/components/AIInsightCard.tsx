import type { ReactNode } from 'react';
import { BrainCircuit, Info, RefreshCw, Sparkles } from 'lucide-react';
import { Alert, Badge } from './WorkspaceUi';

export function AIInsightCard({
  title,
  children,
  footer,
  aiAvailable = true,
  origin = 'ai',
  onDismiss,
}: {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  aiAvailable?: boolean;
  origin?: 'ai' | 'rule' | 'system';
  onDismiss?: () => void;
}) {
  const originLabel =
    origin === 'ai'
      ? 'AI suggestion · not evidence'
      : origin === 'rule'
        ? 'Rule-based suggestion · verify before use'
        : 'System observation';

  return (
    <section
      className="rounded-[14px] border p-4"
      style={{
        borderColor: origin === 'ai' ? '#d8cfe4' : 'var(--ws-line)',
        background:
          origin === 'ai'
            ? 'linear-gradient(180deg, #fbf7ee 0%, #ffffff 65%)'
            : 'var(--ws-panel)',
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-[var(--ws-purple-soft)] text-[var(--ws-purple)]">
            {origin === 'ai' ? (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            ) : origin === 'rule' ? (
              <BrainCircuit className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Info className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <h3 className="text-[13px] font-bold leading-snug text-[var(--ws-ink)]">{title}</h3>
            <div className="mt-1">
              <Badge tone={origin === 'ai' ? 'purple' : origin === 'rule' ? 'blue' : 'slate'}>
                {originLabel}
              </Badge>
            </div>
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            className="ws-btn ws-btn-ghost ws-btn-sm"
            onClick={onDismiss}
            aria-label={`Dismiss ${title}`}
          >
            Dismiss
          </button>
        )}
      </div>

      {!aiAvailable && origin === 'ai' ? (
        <div className="mt-3">
          <Alert tone="warn">
            Local AI is unavailable. No AI suggestion was generated. Deterministic evidence and
            project tools remain fully usable.
          </Alert>
        </div>
      ) : (
        <div className="mt-3 text-xs leading-relaxed text-[var(--ws-ink-soft)]">{children}</div>
      )}

      {footer && <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--ws-line)] pt-3">{footer}</div>}
    </section>
  );
}

export function AIStatusNotice({
  available,
  details,
  onRefresh,
  refreshing,
}: {
  available: boolean | null;
  details?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] px-3 py-2 text-[11.5px] text-[var(--ws-ink-soft)]">
      <span className="flex items-center gap-2">
        <span className={`ws-status-dot ${available ? 'is-on' : ''}`} aria-hidden="true" />
        <span>
          <strong>Local AI:</strong>{' '}
          {available === null
            ? 'Checking availability…'
            : available
              ? 'Available (optional assistance; suggestions are never evidence)'
              : 'Offline / not configured — all evidence tools still work without AI'}
        </span>
      </span>
      {details && <span className="text-[var(--ws-muted)]">{details}</span>}
      {onRefresh && (
        <button
          type="button"
          className="ws-btn ws-btn-outline ws-btn-sm"
          onClick={onRefresh}
          disabled={refreshing}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          Recheck
        </button>
      )}
    </div>
  );
}
