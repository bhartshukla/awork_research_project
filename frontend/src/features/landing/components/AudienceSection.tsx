import { AUDIENCE_PROFILES } from '../content';

export function AudienceSection() {
  return (
    <section
      id="researchers"
      aria-labelledby="audience-heading"
      className="scroll-mt-24 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <div className="max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2F5AD9]">
            Who it is for
          </p>
          <h2
            id="audience-heading"
            className="mt-4 text-balance text-3xl font-semibold leading-[1.1] tracking-[-0.035em] text-[#101B35] sm:text-4xl lg:text-[2.65rem]"
          >
            For students and researchers shaping a research direction.
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#566277] sm:text-[17px]">
            AWORK.RE supports coursework research projects, literature reviews, dissertation
            planning and independent study. It does not promise grades, publication or guaranteed
            research outcomes.
          </p>
        </div>

        <div className="mt-12 grid gap-x-12 sm:grid-cols-2">
          {AUDIENCE_PROFILES.map((profile) => (
            <article key={profile.title} className="border-t border-[#DCE4F0] py-6">
              <h3 className="text-[18px] font-semibold tracking-[-0.015em] text-[#172033]">
                {profile.title}
              </h3>
              <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-[#566277]">
                {profile.description}
              </p>
            </article>
          ))}
        </div>

        <p className="mt-8 max-w-3xl border-l-2 border-[#DCE4F0] pl-4 text-xs leading-relaxed text-[#566277]">
          AWORK.RE supports your research process. It does not replace supervision, peer review or
          ethics review.
        </p>
      </div>
    </section>
  );
}
