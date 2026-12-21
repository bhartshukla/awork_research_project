import { WORKFLOW_STAGES } from '../content';

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="scroll-mt-24 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <div className="max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2F5AD9]">
            How AWORK.RE works
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-4 text-balance text-3xl font-semibold leading-[1.1] tracking-[-0.035em] text-[#101B35] sm:text-4xl lg:text-[2.65rem]"
          >
            From a research topic to a research direction.
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#566277] sm:text-[17px]">
            Four stages connect the workflow. Analyze is the core intelligence step, where
            retrieved literature becomes themes, potential gaps and evidence-backed questions.
          </p>
        </div>

        <ol className="mt-12 grid gap-px overflow-hidden rounded-xl border border-[#DCE4F0] bg-[#DCE4F0] md:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STAGES.map((stage) => {
            const highlighted = Boolean(stage.highlight);
            return (
              <li
                key={stage.step}
                className={`flex flex-col p-6 sm:p-7 ${
                  highlighted ? 'bg-[#101B35] text-white' : 'bg-white'
                }`}
              >
                <div className="flex min-h-6 items-center justify-between gap-3">
                  <span
                    className={`text-[11px] font-semibold tabular-nums tracking-[0.16em] ${
                      highlighted ? 'text-[#9BB5FF]' : 'text-[#2F5AD9]'
                    }`}
                  >
                    {stage.step}
                  </span>
                  {highlighted && (
                    <span className="rounded-md border border-[#2B437A] bg-[#17284F] px-2 py-0.5 text-[10px] font-semibold text-[#C9D4E8]">
                      Core intelligence stage
                    </span>
                  )}
                </div>
                <h3
                  className={`mt-4 text-xl font-semibold tracking-[-0.02em] ${
                    highlighted ? 'text-white' : 'text-[#172033]'
                  }`}
                >
                  {stage.title}
                </h3>
                <p
                  className={`mt-2 text-[13.5px] leading-relaxed ${
                    highlighted ? 'text-[#C9D4E8]' : 'text-[#566277]'
                  }`}
                >
                  {stage.description}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
