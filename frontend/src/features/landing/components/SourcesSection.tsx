import { ACADEMIC_PROVIDERS, SOURCE_PRINCIPLES } from '../content';

export function SourcesSection() {
  return (
    <section
      id="sources"
      aria-labelledby="sources-heading"
      className="border-b border-[#E5EAF2] bg-white py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2F5AD9]">
          Academic sources
        </p>
        <div className="mt-3 max-w-2xl">
          <h2
            id="sources-heading"
            className="text-[clamp(1.75rem,3.2vw,2.4rem)] font-semibold tracking-[-0.035em] text-[#101B35]"
          >
            Built on real academic sources.
          </h2>
          <p className="mt-3 text-[15.5px] leading-relaxed text-[#475467]">
            Retrieval queries multiple independent scholarly services. Coverage, availability and
            full-text access vary by provider and query, and partial failures are always shown.
          </p>
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ACADEMIC_PROVIDERS.map((provider) => (
            <article
              key={provider.name}
              className="rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-semibold text-[#101B35]">{provider.name}</h3>
                <span className="rounded-md border border-[#E5EAF2] bg-white px-2 py-0.5 text-[11px] font-medium text-[#566277]">
                  {provider.tag}
                </span>
              </div>
              <p className="mt-2 text-[13.5px] leading-relaxed text-[#566277]">{provider.role}</p>
            </article>
          ))}
        </div>

        <div className="mt-8 grid gap-4 rounded-xl border border-[#DCE4F0] bg-[#F6F8FC] p-5 sm:grid-cols-2 lg:grid-cols-4 lg:p-6">
          {SOURCE_PRINCIPLES.map((principle) => (
            <div key={principle.title}>
              <h3 className="text-sm font-semibold text-[#101B35]">{principle.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#566277]">
                {principle.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
