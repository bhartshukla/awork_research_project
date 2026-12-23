import { CheckCircle2, Loader2 } from 'lucide-react';
import type { ResearchStage } from '../../types';

export function ProgressStages({
  stages,
  running,
}: {
  stages: ResearchStage[];
  running: boolean;
}) {
  return (
    <div
      className="rounded-xl border border-[#DCE4F0] bg-white p-5 shadow-xs"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-2 text-sm font-semibold text-[#101B35]">
        {running ? (
          <Loader2 className="h-4 w-4 animate-spin text-[#3867F5]" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
        )}
        {running ? 'Research intelligence analysis in progress' : 'Retrieval and analysis complete'}
      </div>

      {stages.length === 0 ? (
        <p className="mt-3 text-sm text-[#566277]">
          Starting the analysis job and requesting academic sources...
        </p>
      ) : (
        <ol className="mt-4 space-y-2.5" data-testid="progress-stages">
          {stages.map((stage, index) => {
            const isCurrent = running && index === stages.length - 1;
            return (
              <li key={`${stage.key}-${index}`} className="flex items-start gap-2.5 text-sm">
                {isCurrent ? (
                  <Loader2
                    className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-[#3867F5]"
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                )}
                <span className={isCurrent ? 'font-medium text-[#101B35]' : 'text-[#475467]'}>
                  {stage.label}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <p className="mt-4 text-xs leading-relaxed text-[#566277]">
        Steps appear as the backend completes each real pipeline stage. No estimated percentages
        or simulated progress are shown.
      </p>
    </div>
  );
}
