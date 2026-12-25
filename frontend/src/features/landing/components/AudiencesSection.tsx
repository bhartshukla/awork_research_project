import { CheckCircle2, GraduationCap, Microscope, BookOpenCheck } from 'lucide-react';
import { AUDIENCES } from '../content';
import { SectionHeading } from './SectionHeading';

const AUDIENCE_ICONS = [GraduationCap, BookOpenCheck, Microscope];

export function AudiencesSection() {
  return (
    <section
      id="audiences"
      aria-labelledby="audiences-heading"
      className="border-b border-[#E5EAF2] bg-white py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <SectionHeading
          id="audiences-heading"
          eyebrow="Who it is for"
          title="Who should use AWORK.RE?"
          description="AWORK.RE supports early-stage literature exploration for students and researchers who want to understand what a retrieved body of work reports and where its limitations point."
        />

        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          {AUDIENCES.map((audience, index) => {
            const Icon = AUDIENCE_ICONS[index];
            return (
              <article
                key={audience.title}
                className="flex flex-col rounded-2xl border border-[#E5EAF2] bg-[#FAFBFE] p-5 sm:p-6"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE4F0] bg-white text-[#2F5AD9]">
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-[17px] font-semibold tracking-[-0.02em] text-[#101B35]">
                  {audience.title}
                </h3>
                <p className="mt-1 text-[13px] font-semibold text-[#2F5AD9]">
                  {audience.subtitle}
                </p>
                <p className="mt-3 text-[14px] leading-relaxed text-[#566277]">
                  {audience.description}
                </p>
                <ul className="mt-4 space-y-2 border-t border-[#E5EAF2] pt-4">
                  {audience.uses.map((use) => (
                    <li key={use} className="flex items-start gap-2 text-[13px] leading-relaxed text-[#475467]">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3867F5]" aria-hidden="true" />
                      <span>{use}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>

        <p className="mt-6 text-xs leading-relaxed text-[#566277]">
          AWORK.RE is a research aid, not a substitute for supervision, peer review or reading the
          source papers. It does not guarantee research novelty, publication or a complete review.
        </p>
      </div>
    </section>
  );
}
