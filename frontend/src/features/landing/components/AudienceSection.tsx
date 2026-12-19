import { AUDIENCES } from '../content';
import { SectionHeading } from './SectionHeading';

export function AudienceSection() {
  return (
    <section
      id="researchers"
      aria-labelledby="audience-heading"
      className="scroll-mt-24 border-y border-[#E5EAF2] bg-[#F6F8FC] py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <SectionHeading
          id="audience-heading"
          eyebrow="Who it is for"
          title="For people working on research."
          description="The same workspace supports each starting point, without promising grades, publication or research outcomes."
        />

        <div className="mt-12 grid gap-x-12 gap-y-9 sm:grid-cols-2">
          {AUDIENCES.map((audience) => (
            <article key={audience.id} className="border-t border-[#CBD6E6] pt-5">
              <h3 className="text-[18px] font-semibold tracking-[-0.015em] text-[#172033]">
                {audience.title}
              </h3>
              <p className="mt-2 max-w-md text-[14px] leading-relaxed text-[#566277]">
                {audience.description}
              </p>
            </article>
          ))}
        </div>

        <p className="mt-10 max-w-3xl border-l-2 border-[#DCE4F0] pl-4 text-xs leading-relaxed text-[#566277]">
          AWORK.RE is a research workspace, not a replacement for a supervisor, peer reviewer or
          ethics review.
        </p>
      </div>
    </section>
  );
}
