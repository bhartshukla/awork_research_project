import { WORKFLOW_STAGES } from '../content';

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="border-b border-[#E5EAF2] bg-white py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2F5AD9]">
          How it works
        </p>
        <div className="mt-3 max-w-2xl">
          <h2
            id="how-it-works-heading"
            className="text-[clamp(1.75rem,3.2vw,2.4rem)] font-semibold tracking-[-0.035em] text-[#101B35]"
          >
            From a research topic to evidence-backed questions.
          </h2>
          <p className="mt-3 text-[15.5px] leading-relaxed text-[#475467]">
            One guided workflow. No dashboard, no setup and no account.
          </p>
        </div>

        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {WORKFLOW_STAGES.map((stage) => (
            <li
              key={stage.step}
              className="rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] p-5"
            >
              <span className="text-xs font-semibold tabular-nums text-[#3867F5]">
                {stage.step}
              </span>
              <h3 className="mt-2 text-[15px] font-semibold leading-snug text-[#101B35]">
                {stage.title}
              </h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-[#566277]">
                {stage.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
