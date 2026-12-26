import { ChevronDown, Database, ShieldCheck } from 'lucide-react';
import type { GapProviderStatus, PublicResearchAnalysis } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { providerStateLabel, providerStateVariant } from './providerMeta';
import { providerName } from './providerMeta';
import { asArray, numeric, safeCoverage } from './reportModel';

type StatusBucketKey =
  | 'available'
  | 'limited'
  | 'failed'
  | 'no_results'
  | 'not_configured'
  | 'not_checked';

const BUCKETS: {
  key: StatusBucketKey;
  label: string;
  explanation: string;
}[] = [
  {
    key: 'available',
    label: 'Available',
    explanation: 'Responded for this analysis and supplied records where available.',
  },
  {
    key: 'limited',
    label: 'Limited or temporarily unavailable',
    explanation: 'Rate-limited or temporarily unavailable. This may reduce coverage from this source.',
  },
  {
    key: 'failed',
    label: 'Request failed',
    explanation: 'Could not be queried for this analysis, so papers from this source may be missing.',
  },
  {
    key: 'no_results',
    label: 'Responded with no records',
    explanation: 'The source was reachable but returned no matching records for this query.',
  },
  {
    key: 'not_configured',
    label: 'Requires optional configuration',
    explanation: 'Optional source not enabled. This is not a failure and does not indicate missing research.',
  },
  {
    key: 'not_checked',
    label: 'Not checked or other status',
    explanation: 'The source status was not checked or was not recognised for this analysis.',
  },
];

function bucketFor(status: GapProviderStatus): StatusBucketKey {
  if (status.state === 'available') return 'available';
  if (
    status.state === 'rate_limited' ||
    status.state === 'temporarily_unavailable' ||
    status.state === 'partial_results'
  ) {
    return 'limited';
  }
  if (status.state === 'request_failed') return 'failed';
  if (status.state === 'no_results') return 'no_results';
  if (status.state === 'not_configured') return 'not_configured';
  return 'not_checked';
}

export function DataCollectionStatus({ result }: { result: PublicResearchAnalysis }) {
  const statuses = asArray(result.provider_statuses);
  const errors = asArray(result.provider_errors);
  const coverage = safeCoverage(result);
  const requested = asArray(result.providers_requested);

  const grouped: Record<StatusBucketKey, GapProviderStatus[]> = {
    available: [],
    limited: [],
    failed: [],
    no_results: [],
    not_configured: [],
    not_checked: [],
  };
  for (const status of statuses) grouped[bucketFor(status)].push(status);

  const summaryParts: string[] = [];
  if (statuses.length === 0) {
    summaryParts.push('Status not recorded');
  } else {
    for (const bucket of BUCKETS) {
      if (grouped[bucket.key].length > 0) {
        summaryParts.push(`${grouped[bucket.key].length} ${bucket.label.toLowerCase()}`);
      }
    }
  }

  const limitedOrFailed = grouped.limited.length + grouped.failed.length;
  const notConfigured = grouped.not_configured.length;
  const coverageNote =
    limitedOrFailed > 0
      ? `${limitedOrFailed} requested source${limitedOrFailed === 1 ? '' : 's'} could not be fully used. This report covers only papers retrieved from the responding sources, which may reduce coverage. A missing result is not evidence that research is absent.`
      : statuses.length > 0
        ? 'No requested source reported a temporary outage or failure. Coverage still describes only the retrieved corpus for this analysis.'
        : 'Per-source status was not recorded for this analysis, so coverage can only be read from the retrieved-paper counts.';

  const providersAvailable = numeric(coverage.providers_available);
  const providersFailed = numeric(coverage.providers_failed);
  const providersNotConfigured = numeric(coverage.providers_not_configured);

  return (
    <details
      className="group rounded-2xl border border-[#e2dccd] bg-white"
      data-testid="data-collection-status"
    >
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3.5 transition-colors hover:bg-[#faf6ec] sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e7efe9] text-[#1f5c4b]">
            <Database className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-[#17251f]">Data collection status</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-[#4f5c54]">
              Which academic sources responded, and how that affects coverage
            </span>
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-2">
          <Badge variant={limitedOrFailed > 0 ? 'amber' : statuses.length > 0 ? 'green' : 'neutral'}>
            {summaryParts.join(' · ')}
          </Badge>
          <ChevronDown
            className="h-4 w-4 shrink-0 text-[#4f5c54] transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </span>
      </summary>

      <div className="space-y-4 border-t border-[#e2dccd] px-4 py-4 sm:px-5">
        <p className="flex items-start gap-2 rounded-xl border border-[#e2dccd] bg-[#faf6ec] px-3.5 py-3 text-xs leading-relaxed text-[#46534c]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2a6f58]" aria-hidden="true" />
          <span>{coverageNote}</span>
        </p>

        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#4f5c54]">
          <span>
            Requested:{' '}
            <span className="font-medium text-[#36443d]">
              {requested.length > 0
                ? requested.map(providerName).join(', ')
                : 'not recorded'}
            </span>
          </span>
          {providersAvailable != null && (
            <span>
              Available: <span className="font-medium text-[#36443d]">{providersAvailable}</span>
            </span>
          )}
          {providersFailed != null && (
            <span>
              Failed: <span className="font-medium text-[#36443d]">{providersFailed}</span>
            </span>
          )}
          {providersNotConfigured != null && (
            <span>
              Not configured:{' '}
              <span className="font-medium text-[#36443d]">{providersNotConfigured}</span>
            </span>
          )}
        </div>

        {statuses.length === 0 ? (
          <p
            className="rounded-lg border border-dashed border-[#c6bca6] bg-[#faf6ec] px-3.5 py-2.5 text-xs text-[#4f5c54]"
            data-testid="report-provider-statuses"
          >
            Per-provider status was not recorded for this analysis.
          </p>
        ) : (
          <div className="space-y-3.5" data-testid="report-provider-statuses">
            {BUCKETS.map((bucket) => {
              const items = grouped[bucket.key];
              if (items.length === 0) return null;
              return (
                <div key={bucket.key}>
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#4f5c54]">
                    {bucket.label} ({items.length})
                  </h3>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#4f5c54]">
                    {bucket.explanation}
                  </p>
                  <ul className="mt-1.5 space-y-2">
                    {items.map((provider) => (
                      <li
                        key={provider.id}
                        className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-[#e2dccd] bg-[#faf6ec] px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#17251f]">
                            {provider.name || providerName(provider.id)}
                          </p>
                          {provider.message && (
                            <p className="mt-0.5 text-xs leading-relaxed text-[#4f5c54]">
                              {provider.message}
                            </p>
                          )}
                          {provider.requires_api_key && !provider.configured && (
                            <p className="mt-0.5 text-[11px] text-[#4f5c54]">
                              Optional source; requires an API key in the server environment.
                            </p>
                          )}
                        </div>
                        <Badge variant={providerStateVariant(provider.state)} title={provider.state}>
                          {providerStateLabel(provider)}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}

        {notConfigured > 0 && (
          <p className="text-xs leading-relaxed text-[#4f5c54]">
            Optional sources that need configuration were skipped. Enabling them in a future run can
            widen coverage; their absence does not mean research is missing.
          </p>
        )}

        {errors.length > 0 && (
          <details className="rounded-xl border border-[#e2dccd] bg-[#faf6ec] px-3.5 py-2.5">
            <summary className="cursor-pointer text-xs font-semibold text-[#46534c]">
              Technical messages from sources ({errors.length})
            </summary>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#4f5c54]">
              {errors.map((error, index) => (
                <li key={`${error.provider}-${index}`} className="break-words">
                  {providerName(error.provider)}: {error.message}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </details>
  );
}
