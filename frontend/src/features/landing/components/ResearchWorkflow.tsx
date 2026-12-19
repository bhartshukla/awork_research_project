import { WORKFLOW_STEPS } from '../content';
import { SectionHeading } from './SectionHeading';

export function ResearchWorkflow() {
  return (
    <section
      id="workflow"
      aria-labelledby="workflow-heading"
      className="scroll-mt-24 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <SectionHeading
          id="workflow-heading"
          eyebrow="Research workflow"
          title="A connected way to work through research."
          description="A suggested rhythm for using the workspace. It is not an automated research pipeline, and each tool remains yours to use in whatever order your work needs."
        />

        <ol className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-4 lg:gap-0">
          {WORKFLOW_STEPS.map((stage) => (
            <li
              key={stage.step}
              className="border-t border-[#CBD6E6] pt-5 lg:border-t-2 lg:border-[#101B35] lg:pr-8 lg:pt-6"
            >
              <div className="flex items-baseline gap-2.5">
                <span className="text-[11px] font-semibold tabular-nums tracking-[0.14em] text-[#2F5AD9]">
                  {stage.step}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#566277]">
                  {stage.label}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-semibold tracking-[-0.02em] text-[#172033]">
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
