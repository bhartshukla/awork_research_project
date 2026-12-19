import { ACADEMIC_SOURCES } from '../content';
import { SectionHeading } from './SectionHeading';

export function SourceTransparency() {
  return (
    <section
      id="sources"
      aria-labelledby="sources-heading"
      className="scroll-mt-24 border-y border-[#E5EAF2] bg-[#F6F8FC] py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <SectionHeading
          id="sources-heading"
          eyebrow="Academic sources & evidence"
          title="Built around academic sources."
          description="Research depends on understanding where information comes from. AWORK.RE brings together supported academic discovery services and makes source limitations visible."
        />

        <div className="mt-12 grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2F5AD9]">
              Supported discovery services
            </p>
            <ul className="mt-4 divide-y divide-[#DCE4F0] border-y border-[#DCE4F0]">
              {ACADEMIC_SOURCES.map((source) => (
                <li
                  key={source.name}
                  className="grid gap-1.5 py-4 sm:grid-cols-[0.34fr_0.66fr] sm:items-baseline sm:gap-6"
                >
                  <h3 className="text-sm font-semibold text-[#172033]">{source.name}</h3>
                  <p className="text-[13px] leading-relaxed text-[#566277]">{source.role}</p>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-[#566277]">
              Unpaywall is optional open-access enrichment, not a Discovery search provider.
            </p>
          </div>

          <div>
            <div className="border-l-2 border-[#101B35] pl-5 sm:pl-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2F5AD9]">
                Source-first principle
              </p>
              <p className="mt-3 text-2xl font-semibold leading-tight tracking-[-0.025em] text-[#172033]">
                No source. No unsupported factual claim.
              </p>
              <p className="mt-4 text-[14px] leading-relaxed text-[#566277]">
                Retrieved metadata does not automatically prove that a paper supports a claim.
                Evidence availability depends on source retrieval and accessible evidence.
              </p>
            </div>

            <p className="mt-6 text-xs leading-relaxed text-[#566277]">
              These are independent external services. AWORK.RE is not affiliated with, sponsored
              by, or endorsed by them. Provider coverage varies, and not every provider offers
              full-text PDFs.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
