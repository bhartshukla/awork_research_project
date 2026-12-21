import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { GAP_EXPLORER_STAGES } from '../content';

export function GapExplorerShowcase() {
  return (
    <section
      id="research-intelligence"
      aria-labelledby="gap-explorer-heading"
      className="scroll-mt-24 bg-[#101B35] py-20 text-white sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:gap-14">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9BB5FF]">
              Flagship capability · Research Gap Explorer
            </p>
            <h2
              id="gap-explorer-heading"
              className="mt-4 max-w-[700px] text-balance text-3xl font-semibold leading-[1.08] tracking-[-0.035em] text-white sm:text-[2.6rem] lg:text-[3rem]"
            >
              Discover the opportunities hidden in existing research.
            </h2>
          </div>

          <div>
            <p className="max-w-xl text-[15px] leading-[1.75] text-[#C9D4E8] sm:text-base">
              Move from a broad research topic to a structured understanding of the existing
              literature and its potential unanswered questions.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link
                to="/gap-explorer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#3867F5] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#2F5AD9]"
              >
                Explore Research Gap Intelligence
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <p className="text-xs font-medium text-[#9BB5FF]">
                Live in the workspace · No mandatory registration
              </p>
            </div>
          </div>
        </div>

        <ol
          aria-label="Research Gap Explorer stages"
          className="mt-12 grid gap-px overflow-hidden rounded-xl border border-[#263B63] bg-[#263B63] lg:grid-cols-5"
        >
          {GAP_EXPLORER_STAGES.map((stage) => (
            <li key={stage.step} className="flex flex-col bg-[#101B35] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold tabular-nums tracking-[0.18em] text-[#9BB5FF]">
                  {stage.step}
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#5C83FF]" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-[17px] font-semibold leading-snug tracking-[-0.015em] text-white">
                {stage.title}
              </h3>
              <ul className="mt-3 space-y-2.5">
                {stage.points.map((point) => (
                  <li key={point} className="flex gap-2.5 text-[13px] leading-relaxed text-[#C9D4E8]">
                    <span
                      className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[#5C83FF]"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>

        <div className="mt-6 grid gap-6 rounded-xl border border-[#263B63] bg-[#14223F] p-5 sm:p-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-10">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9BB5FF]">
              Scientific integrity
            </p>
            <p className="mt-2.5 text-base font-semibold leading-snug text-white sm:text-[17px]">
              Potential gap in the retrieved literature.
            </p>
            <ul className="mt-3 grid gap-2 text-[13px] leading-relaxed text-[#C9D4E8] sm:grid-cols-2 sm:gap-x-8">
              <li>
                Absence from retrieved results is never treated as proof that a topic is globally
                unexplored.
              </li>
              <li>
                Author-reported limitations and system-generated observations are kept clearly
                separate.
              </li>
              <li>
                Findings link to supporting papers, DOI where available, source, section, excerpts
                and extraction method; missing evidence is reported rather than invented.
              </li>
              <li>
                AI confidence is never presented as scientific proof; optional AI output is
                validated against cited evidence and clearly labelled.
              </li>
            </ul>
          </div>

          <div className="border-t border-[#263B63] pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <p className="text-[13px] leading-relaxed text-[#C9D4E8]">
              Research Gap Explorer analyzes only the literature retrieved for your query and
              reports coverage limits honestly, from insufficient evidence to partial provider
              results.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-[#9BB5FF]">
              Find it in the workspace sidebar as{' '}
              <span className="font-semibold text-white">Gap Explorer</span>.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
