import {
  CircleHelp,
  Compass,
  Library,
  Link2,
  Quote,
  ScanSearch,
} from 'lucide-react';
import { CAPABILITIES } from '../content';
import { SectionHeading } from './SectionHeading';

const CAPABILITY_ICONS = [Library, Quote, Compass, ScanSearch, CircleHelp, Link2];

export function CapabilitiesSection() {
  return (
    <section
      id="capabilities"
      aria-labelledby="capabilities-heading"
      className="border-b border-[#E5EAF2] bg-white py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <SectionHeading
          id="capabilities-heading"
          eyebrow="Core capabilities"
          title="Built around the evidence researchers need to inspect."
          description="Six connected capabilities turn retrieved literature into an inspectable evidence trail — from landscape and author-reported limitations to potential gaps and research questions."
        />

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((capability, index) => {
            const Icon = CAPABILITY_ICONS[index];
            return (
              <article
                key={capability.title}
                className={`flex flex-col rounded-2xl border p-5 sm:p-6 ${
                  capability.flagship
                    ? 'border-[#B9C8F5] bg-[#F7F9FF] shadow-[0_22px_50px_-38px_rgba(47,90,217,0.55)]'
                    : 'border-[#E5EAF2] bg-[#FAFBFE]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      capability.flagship
                        ? 'bg-[#3867F5] text-white'
                        : 'border border-[#DCE4F0] bg-white text-[#2F5AD9]'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  {capability.flagship && (
                    <span className="rounded-md border border-[#C7D2FE] bg-white px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#1F3F9E]">
                      Flagship
                    </span>
                  )}
                </div>
                <h3 className="mt-4 text-[15.5px] font-semibold leading-snug text-[#101B35]">
                  {capability.title}
                </h3>
                <p className="mt-2 flex-1 text-[14px] leading-relaxed text-[#566277]">
                  {capability.description}
                </p>
                {capability.flagship && (
                  <div className="mt-4 rounded-xl border border-[#DCE4F0] bg-white p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2F5AD9]">
                      Every candidate gap carries
                    </p>
                    <ul className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-medium text-[#475467]">
                      {[
                        'Potential-gap label',
                        'Gap type and class',
                        'Supporting excerpts',
                        'Coverage',
                        'Mapped counter-evidence',
                      ].map((item) => (
                        <li
                          key={item}
                          className="rounded-md border border-[#E5EAF2] bg-[#FAFBFE] px-2 py-1"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        <p className="mt-6 text-xs leading-relaxed text-[#566277]">
          Findings describe only the retrieved corpus for an analysis. A candidate gap is never
          presented as proof that research is absent or that a study is novel.
        </p>
      </div>
    </section>
  );
}
