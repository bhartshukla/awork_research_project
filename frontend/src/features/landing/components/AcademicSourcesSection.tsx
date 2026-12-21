import { ACADEMIC_PROVIDERS } from '../content';

export function AcademicSourcesSection() {
  return (
    <section
      id="sources"
      aria-labelledby="sources-heading"
      className="scroll-mt-24 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto grid w-full max-w-[1200px] gap-12 px-5 sm:px-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:px-10">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2F5AD9]">
            Academic sources &amp; evidence
          </p>
          <h2
            id="sources-heading"
            className="mt-4 text-balance text-3xl font-semibold leading-[1.1] tracking-[-0.035em] text-[#101B35] sm:text-4xl lg:text-[2.65rem]"
          >
            Research intelligence built on academic sources.
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#566277] sm:text-[17px]">
            AWORK.RE builds on independent scholarly services and makes their roles and limitations
            visible.
          </p>

          <ul className="mt-8 divide-y divide-[#E5EAF2] border-y border-[#E5EAF2]">
            {ACADEMIC_PROVIDERS.map((provider) => (
              <li
                key={provider.name}
                className="grid gap-1.5 py-4 sm:grid-cols-[0.34fr_0.66fr] sm:items-baseline sm:gap-6"
              >
                <div>
                  <h3 className="text-sm font-semibold text-[#172033]">{provider.name}</h3>
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#68748A]">
                    {provider.tag}
                  </p>
                </div>
                <p className="text-[13px] leading-relaxed text-[#566277]">{provider.role}</p>
              </li>
            ))}
          </ul>

          <p className="mt-4 text-xs leading-relaxed text-[#566277]">
            Unpaywall is optional open-access enrichment, not a primary Discovery search provider.
            The Gap Explorer can also query Europe PMC, PubMed and DOAJ, and CORE when its optional
            API key is configured.
          </p>
        </div>

        <div className="lg:pt-2">
          <div className="border-l-2 border-[#101B35] pl-5 sm:pl-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2F5AD9]">
              Source-first principle
            </p>
            <p className="mt-3 text-2xl font-semibold leading-tight tracking-[-0.025em] text-[#101B35] sm:text-[1.75rem]">
              NO SOURCE. NO UNSUPPORTED FACTUAL CLAIM.
            </p>
            <p className="mt-4 text-[14px] leading-relaxed text-[#566277]">
              AWORK.RE distinguishes retrieved metadata, accessible paper content and generated
              suggestions. Evidence availability and coverage depend on the sources retrieved.
            </p>
          </div>

          <div className="mt-6 rounded-lg border border-[#E5EAF2] bg-[#F8FAFD] p-4">
            <p className="text-[13px] leading-relaxed text-[#566277]">
              Retrieval is not verification. Not every provider offers full text, and findings
              describe only the corpus retrieved for a query. Always check the cited source before
              relying on a claim.
            </p>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-[#566277]">
            These are independent external services. AWORK.RE is not affiliated with, sponsored by,
            or endorsed by them.
          </p>
        </div>
      </div>
    </section>
  );
}
