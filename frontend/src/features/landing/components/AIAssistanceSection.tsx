import { AI_MODES } from '../content';

export function AIAssistanceSection() {
  return (
    <section
      id="ai"
      aria-labelledby="ai-heading"
      className="scroll-mt-24 border-y border-[#E5EAF2] bg-[#F6F8FC] py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <div className="max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2F5AD9]">
            AI assistance
          </p>
          <h2
            id="ai-heading"
            className="mt-4 text-balance text-3xl font-semibold leading-[1.1] tracking-[-0.035em] text-[#101B35] sm:text-4xl lg:text-[2.65rem]"
          >
            AI assistance, grounded in research context.
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#566277] sm:text-[17px]">
            AI is an optional assistant inside the research workflow, not the product&apos;s
            identity. It is separated from retrieved sources and clearly labeled when used.
          </p>
        </div>

        <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-[#DCE4F0] bg-[#DCE4F0] md:grid-cols-2">
          {AI_MODES.map((mode) => (
            <article key={mode.id} className="bg-white p-6 sm:p-7">
              <h3 className="text-lg font-semibold tracking-[-0.015em] text-[#172033]">
                {mode.label}
              </h3>
              <p className="mt-2.5 text-[14px] leading-relaxed text-[#566277]">
                {mode.description}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-4 grid gap-4 rounded-xl border border-[#DCE4F0] bg-white p-5 sm:grid-cols-[0.32fr_0.68fr] sm:items-start sm:gap-6 sm:p-6">
          <h3 className="text-sm font-semibold text-[#172033]">Optional local runtime</h3>
          <div>
            <p className="text-[13.5px] leading-relaxed text-[#566277]">
              AI responses require a locally configured and running Ollama runtime. Retrieval,
              deterministic analysis and the rest of the workspace remain usable without Ollama;
              AI-dependent features show an unavailable state when it is not running.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#68748A]">
              AI suggestions are not verified academic evidence. Model confidence is never treated
              as proof.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
