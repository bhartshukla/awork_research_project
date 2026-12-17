import {
  ArrowRight,
  CheckCircle2,
  Compass,
  FileSearch,
  FileSpreadsheet,
  FolderKanban,
  XCircle,
} from 'lucide-react';
import { PLATFORM_PILLARS } from '../content';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

const pillarIcons = [Compass, FileSearch, FolderKanban, FileSpreadsheet];

export function PlatformOverview() {
  return (
    <section
      id="platform"
      aria-labelledby="platform-heading"
      className="scroll-mt-24 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <Reveal>
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
            <SectionHeading
              id="platform-heading"
              eyebrow="The platform"
              title="A calmer, clearer place to do research."
              description="Research is rarely one question and one answer. It is a loop of searching, reading, comparing, noting, citing, and drafting. AWORK.RE gives those steps a shared home — while keeping retrieved sources, structured metadata, and AI suggestions visibly distinct."
            />

            <div className="rounded-2xl border border-[#DCE4F0] bg-[#F6F8FC] p-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2F5AD9]">
                In one sentence
              </p>
              <p className="mt-3 text-[15px] font-medium leading-relaxed text-[#172033]">
                AWORK.RE is an academic research workspace for discovering literature, understanding
                papers, organizing the work around them, and drafting structured outputs with visible
                source limits.
              </p>
              <ul className="mt-5 space-y-2.5 border-t border-[#DCE4F0] pt-5 text-xs">
                <li className="flex items-start gap-2 text-[#475467]">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9B5B52]" aria-hidden="true" />
                  Not a generic AI chatbot or a publishing platform.
                </li>
                <li className="flex items-start gap-2 text-[#475467]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2F6B4F]" aria-hidden="true" />
                  A workspace built around the research workflow, not a single prompt.
                </li>
              </ul>
            </div>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLATFORM_PILLARS.map((pillar, index) => {
            const Icon = pillarIcons[index] ?? Compass;
            return (
              <Reveal key={pillar.id} delay={index * 55}>
                <article className="h-full rounded-2xl border border-[#E5EAF2] bg-white p-5 shadow-[0_12px_36px_-30px_rgba(16,27,53,0.4)] transition-colors hover:border-[#B9C9E3]">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EDF3FF] text-[#3867F5]">
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-[15px] font-semibold tracking-[-0.01em] text-[#172033]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#566277]">
                    {pillar.description}
                  </p>
                  <a
                    href="#features"
                    className="mt-4 inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-[#2F5AD9] hover:text-[#1F44B6]"
                  >
                    See feature directory
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
