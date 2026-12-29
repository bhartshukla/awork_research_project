import { useSession } from '../../features/research/session/SessionProvider';

export function SessionErrorBanner({ wide = false }: { wide?: boolean }) {
  const { error, clearError } = useSession();
  if (!error) return null;

  return (
    <div className="border-b border-danger/20 bg-danger-soft">
      <div
        role="alert"
        className={`${
          wide
            ? 'mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-danger sm:px-6 lg:px-8'
            : 'container-page flex flex-wrap items-center justify-between gap-3 py-3 text-sm text-danger'
        }`}
      >
        <p>{error}</p>
        <button
          type="button"
          onClick={clearError}
          className="rounded-md border border-danger/30 px-2.5 py-1 text-xs font-medium text-danger hover:bg-surface"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
