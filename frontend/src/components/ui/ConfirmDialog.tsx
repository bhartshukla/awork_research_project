import { useId } from 'react';
import { Icon } from './Icon';
import { ModalDialog } from './ModalDialog';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();

  if (!open) return null;

  return (
    <ModalDialog labelId={titleId} descriptionId={descriptionId} className="max-w-md p-6" preventClose={busy} onClose={onCancel}>
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="self-center text-lg font-bold text-ink">
            {title}
          </h2>
          <button type="button" className="nav-icon-button" aria-label="Close confirmation" onClick={onCancel} disabled={busy}>
            <Icon name="close-line" />
          </button>
        </div>
        <p id={descriptionId} className="mt-3 text-sm leading-6 text-muted">
          {description}
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            data-initial-focus
            className="btn-secondary"
            onClick={onCancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={onConfirm}
            disabled={busy}
          >
            {confirmLabel}
          </button>
        </div>
    </ModalDialog>
  );
}
