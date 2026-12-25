import { ArrowRight, BookOpen, CheckCircle2, Quote, Scale } from 'lucide-react';
import { RESEARCH_CHALLENGES } from '../content';
import { SectionHeading } from './SectionHeading';

const CHALLENGE_ICONS = [BookOpen, Quote, Scale];

const WORKFLOW_BENEFITS = [
  'Start from one research topic instead of juggling disconnected search tabs.',
  'See which sources responded, what was actually retrieved and how much of each paper was read.',
  'Keep verbatim author-reported statements separate from system observations and inference.',
  'Carry supporting excerpts through to potential gaps and the research questions they inform.',
];

export function WhySection() {
  return (
    <section
      id="product"
      aria-labelledby="why-heading"
      className="border-b border-[#E5EAF2] bg-white py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <SectionHeading
          id="why-heading"
          eyebrow="Why AWORK.RE?"
          title="Research begins with a question. Better research begins with evidence."
          description="Understanding existing literature is difficult when discovery, reading and interpretation live in separate places. AWORK.RE brings the evidence signals from retrieved papers into one guided workflow, so you can see what is supported before deciding what to investigate next."
        />

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {RESEARCH_CHALLENGES.map((challenge, index) => {
            const Icon = CHALLENGE_ICONS[index];
            return (
              <article
                key={challenge.title}
                className="rounded-2xl border border-[#E5EAF2] bg-[#FAFBFE] p-5 sm:p-6"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE4F0] bg-white text-[#2F5AD9]">
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-[15.5px] font-semibold leading-snug text-[#101B35]">
                  {challenge.title}
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#566277]">
                  {challenge.description}
                </p>
              </article>
            );
          })}
        </div>

        <div className="mt-8 grid gap-6 rounded-2xl border border-[#DCE4F0] bg-[#F6F8FC] p-6 sm:p-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2F5AD9]">
              One guided evidence workflow
            </p>
            <h3 className="mt-2 text-balance text-[clamp(1.3rem,2.2vw,1.7rem)] font-semibold tracking-[-0.03em] text-[#101B35]">
              From a topic to questions you can trace back to real papers.
            </h3>
            <p className="mt-3 text-[14.5px] leading-relaxed text-[#475467]">
              AWORK.RE is built for evidence-backed research gap discovery, not generic chat. Every
              stage is designed to show its sources, its limits and the difference between what an
              author reported and what the system observed.
            </p>
            <a
              href="#how-it-works"
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-[#1F3F9E] transition-colors hover:text-[#101B35]"
            >
              See the five-step workflow
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
          <ul className="space-y-3">
            {WORKFLOW_BENEFITS.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2.5 text-[14px] leading-relaxed text-[#334155]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3867F5]" aria-hidden="true" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
