import { Compass, Layers, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import {
  coveragePlain,
  gapClassPlain,
  gapStrengthPlain,
} from './reportModel';

const CLASS_ROWS: { label: string; variant: 'green' | 'blue' | 'amber'; gapClass: string }[] = [
  { label: 'Explicit gap', variant: 'green', gapClass: 'explicit' },
  { label: 'Inferred gap', variant: 'blue', gapClass: 'inferred' },
  { label: 'Unverified candidate', variant: 'amber', gapClass: 'unverified_candidate' },
];

const STRENGTH_ROWS: { label: string; strength: string }[] = [
  { label: 'Limited', strength: 'limited' },
  { label: 'Moderate', strength: 'moderate' },
];

const COVERAGE_ROWS: { label: string; coverage: string }[] = [
  { label: 'Limited', coverage: 'limited' },
  { label: 'Partial', coverage: 'partial' },
  { label: 'Broad', coverage: 'broad' },
];

export function GapEvidenceGuide() {
  return (
    <section
      id="report-gap-guide"
      aria-labelledby="report-gap-guide-heading"
      className="scroll-mt-[132px] rounded-2xl border border-[#e2dccd] bg-[#faf6ec] p-4 sm:p-5 lg:scroll-mt-28"
    >
      <div className="flex items-start gap-2.5">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e7efe9] text-[#1f5c4b]">
          <Compass className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3
            id="report-gap-guide-heading"
            className="text-sm font-semibold tracking-[-0.01em] text-[#17251f]"
          >
            How to read evidence strength and coverage
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#4f5c54]">
            These labels describe only the retrieved corpus for this analysis. They are reading
            aids, not proof that a research gap exists globally.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-[#e2dccd] bg-white p-3.5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#4f5c54]">
            <ShieldAlert className="h-3.5 w-3.5 text-[#1f5c4b]" aria-hidden="true" />
            Gap classification
          </p>
          <ul className="mt-2.5 space-y-2.5">
            {CLASS_ROWS.map((row) => (
              <li key={row.gapClass} className="text-xs leading-relaxed text-[#46534c]">
                <Badge variant={row.variant}>{row.label}</Badge>
                <span className="mt-1 block">{gapClassPlain(row.gapClass)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-[#e2dccd] bg-white p-3.5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#4f5c54]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1f5c4b]" aria-hidden="true" />
            Evidence strength
          </p>
          <ul className="mt-2.5 space-y-2.5">
            {STRENGTH_ROWS.map((row) => (
              <li key={row.strength} className="text-xs leading-relaxed text-[#46534c]">
                <span className="font-semibold text-[#36443d]">{row.label}</span>
                <span className="mt-0.5 block">{gapStrengthPlain(row.strength)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-2 text-[11px] leading-relaxed text-amber-900">
            If an excerpt reads like a fragment or lacks context, the candidate is marked{' '}
            <strong>Needs verification</strong>. Its original wording is preserved verbatim and no
            complete gap statement is assumed.
          </p>
        </div>

        <div className="rounded-xl border border-[#e2dccd] bg-white p-3.5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#4f5c54]">
            <Layers className="h-3.5 w-3.5 text-[#1f5c4b]" aria-hidden="true" />
            Evidence coverage
          </p>
          <ul className="mt-2.5 space-y-2.5">
            {COVERAGE_ROWS.map((row) => (
              <li key={row.coverage} className="text-xs leading-relaxed text-[#46534c]">
                <span className="font-semibold text-[#36443d]">{row.label}</span>
                <span className="mt-0.5 block">{coveragePlain(row.coverage)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-[#4f5c54]">
        <span className="font-semibold text-[#36443d]">Categories stay separate:</span>{' '}
        author-reported limitations, author-reported future directions, deterministically observed
        corpus patterns, and any suggested research questions or directions. Suggestions are labelled
        as such and are never presented as established findings.
      </p>
    </section>
  );
}
