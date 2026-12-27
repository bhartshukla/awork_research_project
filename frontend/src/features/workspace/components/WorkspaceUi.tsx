import {
  useEffect,
  useId,
  type ReactNode,
} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  RefreshCw,
  X,
  type LucideIcon,
} from 'lucide-react';

export type BadgeTone =
  | 'blue'
  | 'green'
  | 'amber'
  | 'red'
  | 'purple'
  | 'slate';

const TONE_CLASS: Record<BadgeTone, string> = {
  blue: 'ws-toneblue',
  green: 'ws-tonegreen',
  amber: 'ws-toneamber',
  red: 'ws-tonered',
  purple: 'ws-tonepurple',
  slate: 'ws-toneslate',
};

export function Badge({
  tone = 'slate',
  children,
  title,
}: {
  tone?: BadgeTone;
  children: ReactNode;
  title?: string;
}) {
  return (
    <span className={`ws-badge ${TONE_CLASS[tone]}`} title={title}>
      {children}
    </span>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="ws-page-header">
      <div className="min-w-0">
        {eyebrow && <div className="ws-eyebrow">{eyebrow}</div>}
        <h1 className="ws-h1">{title}</h1>
        {description && <div className="ws-subtitle">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SectionCard({
  title,
  description,
  action,
  children,
  className = '',
  id,
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`ws-card ws-card-pad ${className}`}>
      {(title || action) && (
        <div className="ws-card-header">
          <div className="min-w-0">
            {title && <h2 className="ws-h2">{title}</h2>}
            {description && (
              <p className="mt-1 text-xs leading-relaxed text-[var(--ws-muted)]">
                {description}
              </p>
            )}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Alert({
  tone = 'info',
  children,
  icon,
}: {
  tone?: 'info' | 'success' | 'warn' | 'error';
  children: ReactNode;
  icon?: ReactNode;
}) {
  const defaultIcon =
    tone === 'error' ? (
      <AlertTriangle aria-hidden="true" />
    ) : tone === 'success' ? (
      <CheckCircle2 aria-hidden="true" />
    ) : tone === 'warn' ? (
      <AlertTriangle aria-hidden="true" />
    ) : (
      <Info aria-hidden="true" />
    );
  const cls =
    tone === 'error'
      ? 'ws-alert--error'
      : tone === 'success'
        ? 'ws-alert--success'
        : tone === 'warn'
          ? 'ws-alert--warn'
          : 'ws-alert--info';
  return (
    <div
      className={`ws-alert ${cls}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {icon ?? defaultIcon}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="ws-empty">
      <span className="ws-empty-icon">
        <Icon aria-hidden="true" />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <div className="ws-empty-actions">{action}</div>}
    </div>
  );
}

export function LoadingState({
  label = 'Loading workspace data',
  rows = 3,
}: {
  label?: string;
  rows?: number;
}) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ws-muted)]">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        {label}
      </div>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="ws-skeleton h-20 w-full" />
      ))}
    </div>
  );
}

export function ErrorPanel({
  title = 'This section could not be loaded',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-[var(--ws-radius)] border border-[#e6c3bd] bg-[var(--ws-red-soft)] px-6 py-8 text-center"
    >
      <AlertTriangle className="mb-2 h-6 w-6 text-[var(--ws-red)]" aria-hidden="true" />
      <h3 className="text-sm font-bold text-[#7f281f]">{title}</h3>
      <p className="mt-1 max-w-[52ch] text-xs leading-relaxed text-[#7f281f]">
        {message}
      </p>
      {onRetry && (
        <button type="button" className="ws-btn ws-btn-outline ws-btn-sm mt-4" onClick={onRetry}>
          <RefreshCw aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}

export function Modal({
  title,
  description,
  onClose,
  children,
  footer,
  wide = false,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  const titleId = useId();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="ws-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`ws-modal ${wide ? 'ws-modal-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="ws-modal-header">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-bold text-[var(--ws-ink)]">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-xs leading-relaxed text-[var(--ws-muted)]">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            className="ws-icon-btn ws-icon-btn--light"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="ws-modal-body">{children}</div>
        {footer && <div className="ws-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirm',
  tone = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  tone?: 'danger' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal
      title={title}
      onClose={loading ? () => undefined : onCancel}
      footer={
        <>
          <button
            type="button"
            className="ws-btn ws-btn-outline"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`ws-btn ${tone === 'danger' ? 'ws-btn-danger' : 'ws-btn-primary'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="text-[13px] leading-relaxed text-[var(--ws-ink-soft)]">{message}</div>
    </Modal>
  );
}

export function ProgressBar({
  percent,
  tone = 'blue',
  label,
}: {
  percent: number;
  tone?: 'blue' | 'green';
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div
      className="ws-progress"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      aria-label={label ?? 'Progress'}
    >
      <div
        className={`ws-progress-fill ${tone === 'green' ? 'is-green' : ''}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="ws-field">
      <label className="ws-label" htmlFor={htmlFor}>
        {label}
        {required && <span className="text-[var(--ws-red)]"> *</span>}
      </label>
      {children}
      {hint && <p className="ws-help">{hint}</p>}
    </div>
  );
}

export function InlineSpinner({ label = 'Working', size = 'md' }: { label?: string; size?: 'sm' | 'md' }) {
  return (
    <span className="inline-flex items-center gap-1.5" role="status">
      <Loader2 className={size === 'sm' ? 'h-3 w-3 animate-spin' : 'h-3.5 w-3.5 animate-spin'} aria-hidden="true" />
      {label}
    </span>
  );
}
