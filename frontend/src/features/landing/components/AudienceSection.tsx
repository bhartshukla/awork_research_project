import {
  BookOpen,
  Briefcase,
  GraduationCap,
  Info,
  Layers,
  User,
  Users,
} from 'lucide-react';
import { INTENDED_AUDIENCES } from '../content';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

const audienceIcons = {
  undergraduate: GraduationCap,
  postgraduate: BookOpen,
  phd: Layers,
  'academic-researchers': Users,
  'independent-researchers': User,
  'research-professionals': Briefcase,
} as const;

export function AudienceSection() {
  return (
    <section
      id="researchers"
      aria-labelledby="audience-heading"
      className="scroll-mt-24 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <Reveal>
          <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
            <SectionHeading
              id="audience-heading"
              eyebrow="For researchers"
              title="Built for the people who carry a research question through."
              description="AWORK.RE supports individual research workflows across experience levels. Each audience gets the same honest tools — never a promise of outcomes."
            />
            <p className="rounded-xl border border-[#DCE4F0] bg-[#F6F8FC] p-4 text-xs leading-relaxed text-[#475467] lg:justify-self-end lg:max-w-sm">
              <span className="font-semibold text-[#172033]">One important boundary:</span> this is a
              research workspace, not a supervisor, examiner, or co-author. Your judgement and expert
              guidance still matter.
            </p>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {INTENDED_AUDIENCES.map((audience, index) => {
            const Icon = audienceIcons[audience.id as keyof typeof audienceIcons] ?? User;
            return (
              <Reveal key={audience.id} delay={(index % 3) * 45}>
                <article className="flex h-full flex-col rounded-2xl border border-[#E5EAF2] bg-white p-5 shadow-[0_14px_40px_-36px_rgba(16,27,53,0.42)] transition-colors hover:border-[#BCCCE5]">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF3FF] text-[#3867F5]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-[18px] font-semibold tracking-[-0.015em] text-[#172033]">
                    {audience.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#566277]">
                    {audience.description}
                  </p>
                  <div className="mt-auto pt-5">
                    <div className="border-t border-[#E5EAF2] pt-4">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#566277]">
                        Realistic use case
                      </p>
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#475467]">
                        {audience.useCase}
                      </p>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>

        <Reveal>
          <p className="mt-7 flex items-start gap-2 text-xs leading-relaxed text-[#566277]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3867F5]" aria-hidden="true" />
            <span>
              AWORK.RE does not guarantee grades, publication, novelty, acceptance, or any specific
              research outcome, and it does not replace supervision, ethics review, or peer review.
            </span>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
