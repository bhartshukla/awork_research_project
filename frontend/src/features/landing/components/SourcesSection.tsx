import { ACADEMIC_PROVIDERS } from '../content';
import { SectionHeading } from './SectionHeading';

const SOURCE_NOTES = [
  'Metadata, abstracts and open-access full text are tracked separately for every paper.',
  'Not every provider returns full text; some primarily supply metadata, abstracts or open-access links.',
  'CORE and Unpaywall are optional and are only used when configured by the deployment.',
];

export function SourcesSection() {
  return (
    <section
      id="sources"
      aria-labelledby="sources-heading"
      className="border-b border-[#E5EAF2] bg-[#F6F8FC] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <SectionHeading
          id="sources-heading"
          eyebrow="Academic sources"
          title="Built on real academic sources."
          description="Retrieval queries multiple independent scholarly services. Coverage, availability and full-text access vary by source and query, and partial failures are always shown in the report."
        />

        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ACADEMIC_PROVIDERS.map((provider) => (
            <article
              key={provider.name}
              className="flex flex-col rounded-2xl border border-[#E5EAF2] bg-white p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[15.5px] font-semibold text-[#101B35]">{provider.name}</h3>
                <span className="shrink-0 rounded-md border border-[#DCE4F0] bg-[#F6F8FC] px-2 py-0.5 text-[11px] font-medium text-[#475467]">
                  {provider.tag}
                </span>
              </div>
              <p className="mt-2 text-[13.5px] leading-relaxed text-[#566277]">{provider.role}</p>
              {provider.optional && (
                <p className="mt-3 text-[11px] font-medium text-[#6B5A1F]">
                  Optional source — availability depends on deployment configuration.
                </p>
              )}
            </article>
          ))}
        </div>

        <div className="mt-8 grid gap-3 rounded-2xl border border-[#DCE4F0] bg-white p-5 sm:p-6 md:grid-cols-3">
          {SOURCE_NOTES.map((note) => (
            <p key={note} className="text-[13px] leading-relaxed text-[#475467]">
              {note}
            </p>
          ))}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-[#566277]">
          AWORK.RE does not display fabricated live provider status or claim that every provider
          supplies full text. Reported coverage reflects only what was retrieved for that analysis.
        </p>
      </div>
    </section>
  );
}
