import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Quote } from 'lucide-react';
import { CAPABILITIES } from '../content';

export function IntelligenceSection() {
  return (
    <section
      id="research-intelligence"
      aria-labelledby="intelligence-heading"
      className="border-b border-[#E5EAF2] bg-[#F6F8FC] py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2F5AD9]">
              Research intelligence
            </p>
            <h2
              id="intelligence-heading"
              className="mt-3 text-[clamp(1.75rem,3.2vw,2.4rem)] font-semibold leading-tight tracking-[-0.035em] text-[#101B35]"
            >
              Potential gaps, backed by inspectable evidence.
            </h2>
            <p className="mt-4 text-[15.5px] leading-relaxed text-[#475467]">
              AWORK.RE does not hand you a black-box list of ideas. Every potential gap is
              classified, linked to supporting papers and excerpts, and shown with its coverage
              and any mapped counter-evidence.
            </p>

            <div className="mt-6 space-y-3">
              <p className="flex items-start gap-2.5 text-sm text-[#334155]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3867F5]" aria-hidden="true" />
                Author-reported evidence is kept separate from system observations and AI suggestions.
              </p>
              <p className="flex items-start gap-2.5 text-sm text-[#334155]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3867F5]" aria-hidden="true" />
                A topic missing from results is never treated as proof that research is absent.
              </p>
              <p className="flex items-start gap-2.5 text-sm text-[#334155]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3867F5]" aria-hidden="true" />
                Every gap and question shows evidence strength, coverage and verification guidance.
              </p>
            </div>

            <Link
              to="/research"
              className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#3867F5] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#2F5AD9]"
            >
              Start a research analysis
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div>
            <div className="grid gap-3 sm:grid-cols-2">
              {CAPABILITIES.map((capability) => (
                <article
                  key={capability.title}
                  className={`rounded-xl border p-5 ${
                    capability.flagship
                      ? 'border-[#9DB2F2] bg-white shadow-[0_18px_40px_-28px_rgba(47,90,217,0.55)] sm:col-span-2'
                      : 'border-[#E5EAF2] bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[15px] font-semibold text-[#101B35]">
                      {capability.title}
                    </h3>
                    {capability.flagship && (
                      <span className="rounded-md border border-[#C7D2FE] bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-semibold text-[#1F3F9E]">
                        Flagship
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[#566277]">
                    {capability.description}
                  </p>
                  {capability.flagship && (
                    <div className="mt-4 rounded-lg border border-[#E5EAF2] bg-[#FAFBFE] p-3.5">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-[#566277]">
                        <span className="rounded border border-[#E5EAF2] bg-white px-1.5 py-0.5">
                          Illustrative finding structure
                        </span>
                        <span className="rounded border border-[#E5EAF2] bg-white px-1.5 py-0.5">
                          Potential gap in the retrieved literature
                        </span>
                      </div>
                      <p className="mt-2 flex items-start gap-2 text-[13px] leading-relaxed text-[#334155]">
                        <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3867F5]" aria-hidden="true" />
                        Example: an author-reported limitation excerpt is shown verbatim with its
                        paper, section, access level and source link, followed by the coverage
                        counts and any contradictory evidence mapped in the retrieved corpus.
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[#566277]">
              Gap findings describe only the retrieved corpus for a specific analysis. They are
              not a global literature review and are not proof that research is absent.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
