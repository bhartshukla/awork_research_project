import type { SessionStatus } from '../../features/research/session/types';

const STATUS_COPY: Record<SessionStatus, { label: string; tone: string }> = {
  draft: {
    label: 'Draft',
    tone: 'bg-canvas text-muted',
  },
  ready_for_retrieval: {
    label: 'Session ready — retrieval pending',
    tone: 'bg-primary-soft text-primary-dark',
  },
  retrieving: {
    label: 'Retrieving literature',
    tone: 'bg-primary-soft text-primary-dark',
  },
  completed: {
    label: 'Corpus retrieved',
    tone: 'bg-success-soft text-success',
  },
  partial: {
    label: 'Partial corpus retrieved',
    tone: 'bg-warning-soft text-warning',
  },
  failed: {
    label: 'Retrieval failed',
    tone: 'bg-danger-soft text-danger',
  },
  cancelled: {
    label: 'Retrieval cancelled',
    tone: 'bg-canvas text-muted',
  },
};

export function statusLabel(status: SessionStatus): string {
  return STATUS_COPY[status]?.label ?? status;
}

export function StatusBadge({ status }: { status: SessionStatus }) {
  const meta = STATUS_COPY[status] ?? STATUS_COPY.draft;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${meta.tone}`}
    >
      {meta.label}
    </span>
  );
}
