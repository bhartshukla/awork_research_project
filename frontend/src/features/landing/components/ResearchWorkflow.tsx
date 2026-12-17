import { Info } from 'lucide-react';
import { WORKFLOW_STEPS } from '../content';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

export function ResearchWorkflow() {
  return (
    <section
      id="workflow"
      aria-labelledby="workflow-heading"
      className="relative isolate scroll-mt-24 overflow-hidden bg-[#101B35] py-20 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_15%_0%,rgba(92,131,255,0.2),transparent_38%),radial-gradient(circle_at_92%_100%,rgba(56,103,245,0.16),transparent_36%)]"
      />
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <Reveal>
          <SectionHeading
            id="workflow-heading"
            eyebrow="Research workflow"
            title="From first search to final draft, five clear stages."
            description="A suggested rhythm for using the workspace. Each stage maps to tools that exist today — and the tools remain yours to use in whatever order your research needs."
            align="center"
            tone="dark"
            className="mx-auto"
          />
        </Reveal>

        <ol className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {WORKFLOW_STEPS.map((stage, index) => (
            <li key={stage.step} className="flex">
              <Reveal className="w-full" delay={index * 45}>
                <article className="flex h-full flex-col rounded-2xl border border-white/12 bg-white/[0.055] p-5 transition-colors hover:bg-white/[0.08]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9BB5FF]">
                      {stage.step} {stage.label}
                    </span>
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-[#5C83FF]"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-4 text-[19px] font-semibold leading-snug tracking-[-0.02em] text-white">
                    {stage.title}
                  </h3>
                  <p className="mt-3 text-[13px] leading-relaxed text-[#C9D4E8]">
                    {stage.description}
                  </p>
                  <div className="mt-auto pt-5">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#9BB5FF]">
                      Workspace tools
                    </p>
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {stage.tools.map((tool) => (
                        <li
                          key={tool}
                          className="rounded-md border border-white/12 bg-white/[0.06] px-2 py-1 text-[10.5px] font-medium leading-snug text-[#DCE5F5]"
                        >
                          {tool}
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              </Reveal>
            </li>
          ))}
        </ol>

        <Reveal>
          <p className="mx-auto mt-8 flex max-w-3xl items-start justify-center gap-2.5 text-center text-xs leading-relaxed text-[#B9C6DC]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9BB5FF]" aria-hidden="true" />
            <span>
              This is a suggested research rhythm, not an automated pipeline. Research Gap Explorer,
              Topic Finder, and Dataset Discovery are not available modules in the current workspace.
            </span>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
