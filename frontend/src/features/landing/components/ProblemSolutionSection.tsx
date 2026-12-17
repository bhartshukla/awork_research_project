import { ArrowDown, ArrowRight, CheckCircle2, CircleAlert } from 'lucide-react';
import { PROBLEM_SOLUTIONS } from '../content';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

export function ProblemSolutionSection() {
  return (
    <section
      aria-labelledby="problems-heading"
      className="border-y border-[#E5EAF2] bg-[#F6F8FC] py-20 sm:py-24"
    >
      <div className="mx-auto grid w-full max-w-[1200px] gap-10 px-5 sm:px-8 lg:grid-cols-[0.78fr_1.22fr] lg:gap-16 lg:px-10">
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <div>
            <SectionHeading
              id="problems-heading"
              eyebrow="Why a workspace"
              title="The hard part is not finding more information. It is keeping it connected."
              description="A research workflow should not force you to rebuild context every time you move from a search result to a PDF, a note, a citation, or a draft."
            />
            <div className="mt-7 rounded-xl border border-[#DCE4F0] bg-white p-4">
              <p className="text-xs leading-relaxed text-[#475467]">
                AWORK.RE does not promise that the work becomes automatic. It gives each step a place
                to live — and tells you when a source, citation, or AI answer needs more scrutiny.
              </p>
            </div>
          </div>
        </Reveal>

        <div className="space-y-3.5">
          {PROBLEM_SOLUTIONS.map((item, index) => (
            <Reveal key={item.problem} delay={index * 45}>
              <article className="grid gap-3 rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-[0_12px_32px_-30px_rgba(16,27,53,0.35)] sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:gap-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF3F1] text-[#9B4E43]">
                    <CircleAlert className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A5B54]">
                      The friction
                    </p>
                    <p className="mt-1 text-[13.5px] font-medium leading-relaxed text-[#172033]">
                      {item.problem}
                    </p>
                  </div>
                </div>

                <span className="mx-auto flex h-7 w-7 items-center justify-center rounded-full border border-[#DCE4F0] bg-[#F8FAFD] text-[#68748A]">
                  <ArrowDown className="h-3.5 w-3.5 sm:hidden" aria-hidden="true" />
                  <ArrowRight className="hidden h-3.5 w-3.5 sm:block" aria-hidden="true" />
                </span>

                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF8F3] text-[#2F6B4F]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#2F6B4F]">
                      In the workspace
                    </p>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-[#475467]">
                      {item.solution}
                    </p>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
