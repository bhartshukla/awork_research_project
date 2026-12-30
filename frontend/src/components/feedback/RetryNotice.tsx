import { Icon } from '../ui/Icon';

export function RetryNotice({ message, onRetry, disabled = false }: {
  message: string; onRetry: () => void; disabled?: boolean;
}) {
  return <div className="operation-error">
    <p role="alert">{message}</p>
    <button className="btn-secondary gap-2" type="button" disabled={disabled} onClick={onRetry}><Icon name="refresh-line" /> Retry</button>
  </div>;
}
