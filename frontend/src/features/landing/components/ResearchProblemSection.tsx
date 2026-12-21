import { RESEARCH_CHALLENGES } from '../content';

export function ResearchProblemSection() {
  return (
    <section
      id="platform"
      aria-labelledby="problem-heading"
      className="scroll-mt-24 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2F5AD9]">
              The research problem
            </p>
            <h2
              id="problem-heading"
              className="mt-4 max-w-[560px] text-balance text-3xl font-semibold leading-[1.12] tracking-[-0.035em] text-[#101B35] sm:text-[2.5rem] lg:text-[2.85rem]"
            >
              Finding papers is easy. Knowing what to research is harder.
            </h2>
          </div>

          <ol className="divide-y divide-[#E5EAF2] border-y border-[#E5EAF2]">
            {RESEARCH_CHALLENGES.map((item) => (
              <li
                key={item.step}
                className="grid grid-cols-[2.5rem_1fr] gap-4 py-5 sm:grid-cols-[3.25rem_1fr] sm:gap-6"
              >
                <span className="pt-0.5 text-[11px] font-semibold tabular-nums tracking-[0.14em] text-[#2F5AD9]">
                  {item.step}
                </span>
                <div>
                  <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-[#172033]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 max-w-xl text-[14px] leading-relaxed text-[#566277]">
                    {item.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-12 border-l-2 border-[#3867F5] pl-5 sm:mt-14 sm:pl-6">
          <p className="max-w-3xl text-lg font-medium leading-snug tracking-[-0.015em] text-[#101B35] sm:text-[1.35rem]">
            AWORK.RE connects literature discovery with evidence-based research direction.
          </p>
        </div>
      </div>
    </section>
  );
}
