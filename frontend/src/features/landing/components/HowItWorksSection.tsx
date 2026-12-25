import { WORKFLOW_STAGES } from '../content';
import { SectionHeading } from './SectionHeading';

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="border-b border-[#E5EAF2] bg-[#F6F8FC] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <SectionHeading
          id="how-it-works-heading"
          eyebrow="How it works"
          title="From a research topic to evidence-backed questions."
          description="One connected workflow. No dashboard, no setup and no account. Each step shows what was retrieved, what was read and what the evidence supports."
        />

        <div className="relative mt-12">
          <div
            className="pointer-events-none absolute left-[10%] right-[10%] top-[17px] hidden h-px bg-[#D3DDEB] lg:block"
            aria-hidden="true"
          />
          <ol className="grid gap-8 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-9 lg:grid-cols-5 lg:gap-5">
            {WORKFLOW_STAGES.map((stage, index) => (
              <li key={stage.step} className="relative flex gap-4 sm:block">
                {index < WORKFLOW_STAGES.length - 1 && (
                  <span
                    className="absolute left-[17px] top-10 h-[calc(100%-1.5rem)] w-px bg-[#D3DDEB] sm:hidden"
                    aria-hidden="true"
                  />
                )}
                <div className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#B9C8F5] bg-white text-xs font-bold tabular-nums text-[#2F5AD9] shadow-[0_6px_18px_-12px_rgba(47,90,217,0.6)]">
                  {stage.step}
                </div>
                <div className="min-w-0 pt-0.5 sm:pt-4">
                  <h3 className="text-[15px] font-semibold leading-snug text-[#101B35]">
                    {stage.title}
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[#566277]">
                    {stage.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <p className="mt-8 max-w-3xl text-xs leading-relaxed text-[#566277]">
          The retrieved corpus is bounded by the sources queried, the query terms and the access
          available for each paper. AWORK.RE shows those limits in the report instead of implying
          complete coverage.
        </p>
      </div>
    </section>
  );
}
