import { COMPARISON_ROWS } from '../content';
import { SectionHeading } from './SectionHeading';

export function ComparisonSection() {
  return (
    <section
      id="difference"
      aria-labelledby="difference-heading"
      className="border-b border-[#E5EAF2] bg-[#F6F8FC] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <SectionHeading
          id="difference-heading"
          eyebrow="What makes AWORK.RE different"
          title="Built for evidence-linked discovery, not just retrieval or chat."
          description="A factual look at how a conventional paper search, a generic AI research chat and the AWORK.RE research intelligence workflow differ."
        />

        <p className="mt-10 text-xs text-[#566277] lg:hidden">
          Scroll horizontally inside the table to compare all four columns.
        </p>

        <div
          role="region"
          aria-label="Research workflow comparison table"
          tabIndex={0}
          className="mt-3 overflow-x-auto rounded-2xl border border-[#DCE4F0] bg-white shadow-[0_20px_50px_-44px_rgba(16,27,53,0.5)] lg:mt-10"
        >
          <table className="w-full min-w-[900px] border-collapse text-left text-[13.5px]">
            <caption className="sr-only">
              Comparison of conventional academic paper search, generic AI research chat and the
              AWORK.RE research intelligence workflow across seven research dimensions.
            </caption>
            <thead>
              <tr className="border-b border-[#DCE4F0] bg-[#FAFBFE]">
                <th
                  scope="col"
                  className="w-[18%] px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#566277]"
                >
                  Dimension
                </th>
                <th
                  scope="col"
                  className="w-[25%] px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#566277]"
                >
                  Conventional academic paper search
                </th>
                <th
                  scope="col"
                  className="w-[25%] px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#566277]"
                >
                  Generic AI research chat
                </th>
                <th
                  scope="col"
                  className="w-[32%] bg-[#EEF2FF] px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#1F3F9E]"
                >
                  AWORK.RE research intelligence workflow
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAF2]">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.dimension} className="align-top">
                  <th
                    scope="row"
                    className="px-5 py-4 font-semibold leading-snug text-[#101B35]"
                  >
                    {row.dimension}
                  </th>
                  <td className="px-5 py-4 leading-relaxed text-[#566277]">{row.conventional}</td>
                  <td className="px-5 py-4 leading-relaxed text-[#566277]">{row.aiChat}</td>
                  <td className="bg-[#F7F9FF] px-5 py-4 leading-relaxed text-[#334155]">
                    {row.awork}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[#566277]">
          <span className="font-semibold text-[#475467]">Scope note:</span> this is a general
          comparison of typical workflows. Search services and AI tools vary widely in features,
          sources and safeguards, so the table does not describe every specific product.
        </p>
      </div>
    </section>
  );
}
