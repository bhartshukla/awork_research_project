import { Link } from 'react-router-dom';
import { ArrowRight, FileSearch, Info } from 'lucide-react';

const evidenceFields = [
  'Paper ID',
  'DOI where available',
  'Source',
  'Year & section',
  'Excerpt & extraction method',
];

const overviewPlaceholders = [
  ['Retrieved papers', '—'],
  ['Accessible full texts', '—'],
  ['Evidence excerpts', '—'],
];

/**
 * Illustrative hero preview for the Research Intelligence workspace.
 * It intentionally contains no papers, counts, citations, or findings:
 * only labels, placeholders, and descriptive copy. The single action links
 * to the live Gap Explorer route so a visitor can run a real analysis.
 */
export function HeroIntelligencePreview() {
  return (
    <figure className="landing-preview-enter m-0 min-w-0">
      <div className="overflow-hidden rounded-xl border border-[#DCE4F0] bg-white shadow-[0_24px_60px_-32px_rgba(16,27,53,0.28)]">
        <div className="flex items-center justify-between gap-3 border-b border-[#E5EAF2] bg-[#FAFBFE] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#101B35] text-white"
              aria-hidden="true"
            >
              <FileSearch className="h-3 w-3" />
            </span>
            <span className="truncate text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#172033]">
              Research intelligence workspace
            </span>
          </div>
          <span className="shrink-0 rounded-md border border-[#BCD0FF] bg-[#EDF3FF] px-2 py-0.5 text-[10px] font-semibold text-[#2447B8]">
            Illustrative preview
          </span>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <div>
            <label
              htmlFor="hero-topic-preview"
              className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#68748A]"
            >
              Research topic
            </label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                id="hero-topic-preview"
                type="text"
                readOnly
                value=""
                placeholder="Enter a research topic, e.g. AI in early mental health detection..."
                aria-describedby="hero-preview-caption"
                className="min-h-11 min-w-0 flex-1 cursor-default rounded-lg border border-[#DCE4F0] bg-[#F8FAFD] px-3 text-xs text-[#172033] placeholder:text-[#68748A] focus-visible:border-[#3867F5] sm:text-[12.5px]"
              />
              <Link
                to="/gap-explorer"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#3867F5] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#2F5AD9]"
              >
                Explore Research Gaps
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="rounded-lg border border-[#E5EAF2] bg-[#FAFBFE] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <p className="text-[11px] font-semibold text-[#172033]">Literature overview</p>
              <p className="text-[10px] text-[#68748A]">Populated after retrieval</p>
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-2.5">
              {overviewPlaceholders.map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-md border border-[#E5EAF2] bg-white px-2.5 py-2"
                >
                  <dt className="text-[9.5px] leading-snug text-[#68748A]">{label}</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#172033]">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-[#E5EAF2] p-3.5">
              <p className="text-[11px] font-semibold text-[#172033]">Research themes</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5" aria-hidden="true">
                <span className="h-5 w-20 rounded-md bg-[#EDF3FF]" />
                <span className="h-5 w-16 rounded-md bg-[#F1F4F9]" />
                <span className="h-5 w-24 rounded-md bg-[#F1F4F9]" />
              </div>
              <p className="mt-2 text-[10.5px] leading-relaxed text-[#566277]">
                Recurring themes appear from retrieved topics and terms.
              </p>
            </div>
            <div className="rounded-lg border border-[#E5EAF2] p-3.5">
              <p className="text-[11px] font-semibold text-[#172033]">Reported limitations</p>
              <div className="mt-2.5 space-y-1.5" aria-hidden="true">
                <span className="block h-2 w-full rounded bg-[#EEF2F8]" />
                <span className="block h-2 w-4/5 rounded bg-[#EEF2F8]" />
              </div>
              <p className="mt-2 text-[10.5px] leading-relaxed text-[#566277]">
                Author-stated excerpts keep their paper, section and source.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[#E5EAF2] bg-white p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[11px] font-semibold text-[#172033]">Potential research gaps</p>
              <span className="rounded-md border border-[#BCD0FF] bg-[#EDF3FF] px-2 py-0.5 text-[10px] font-medium text-[#2447B8]">
                Potential gap in the retrieved literature
              </span>
            </div>
            <p className="mt-2 text-[10.5px] leading-relaxed text-[#566277]">
              Shown only when the retrieved corpus supports a finding, with evidence coverage,
              confidence reasoning and any contradictory-evidence candidates.
            </p>
          </div>

          <div className="border-t border-[#E5EAF2] pt-3.5">
            <p className="text-[11px] font-semibold text-[#172033]">Evidence references</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {evidenceFields.map((field) => (
                <li
                  key={field}
                  className="rounded-md border border-[#E5EAF2] bg-[#FAFBFE] px-2 py-1 text-[10px] font-medium text-[#475467]"
                >
                  {field}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <figcaption
        id="hero-preview-caption"
        className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-[#566277]"
      >
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#68748A]" aria-hidden="true" />
        <span>
          Illustrative interface preview only — no real papers, counts, findings, or citations are
          shown. Explore Research Gaps opens the live Gap Explorer, where you enter your own topic
          to run a real analysis.
        </span>
      </figcaption>
    </figure>
  );
}
