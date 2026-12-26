import {
  BookOpenCheck,
  CheckCircle2,
  FileText,
  Link2,
  Quote,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { TRANSPARENCY_PRINCIPLES } from '../content';
import { SectionHeading } from './SectionHeading';

const PRINCIPLE_ICONS = [
  Link2,
  Quote,
  FileText,
  ShieldCheck,
  Scale,
  CheckCircle2,
  BookOpenCheck,
];

export function EvidenceSection() {
  return (
    <section
      id="evidence"
      aria-labelledby="evidence-heading"
      className="border-b border-[#d5cbb8] bg-[#fffdf8] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-16">
          <div>
            <SectionHeading
              id="evidence-heading"
              eyebrow="Evidence & provenance"
              title="Evidence you can trace back to the paper."
              description="AWORK.RE does not ask you to trust a summary. Observations, excerpts and candidate gaps stay tied to their source records and stated limits so you can verify them against the original paper."
            />

            <ul className="mt-9 divide-y divide-[#e2dacb] border-y border-[#e2dacb]">
              {TRANSPARENCY_PRINCIPLES.map((principle, index) => {
                const Icon = PRINCIPLE_ICONS[index];
                return (
                  <li key={principle.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3.5 py-4">
                    <span className="mt-0.5 inline-flex h-7 w-7 items-center justify-center rounded-sm border border-[#d9cfba] bg-[#faf6ec] text-[#1f5c4b]">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-sans text-[14px] font-bold leading-snug text-[#17251f]">
                        {principle.title}
                      </h3>
                      <p className="mt-1 text-[13px] leading-[1.7] text-[#536057]">
                        {principle.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="min-w-0">
            <div
              className="relative rounded-[10px] border border-[#c9bea7] bg-[#17251f] p-3 shadow-[0_34px_70px_-46px_rgba(23,37,31,0.65)] sm:p-4"
              role="img"
              aria-label="Illustrative evidence ledger preview showing a verbatim excerpt, source attribution, access-level status, verification indicators and a separate contradictory-evidence block."
            >
              <div className="flex items-center justify-between gap-3 px-1 pb-3 pt-1 text-[#f4efe2]">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#e2be77]">
                    Evidence ledger
                  </p>
                  <p className="mt-1 font-serif text-[19px] leading-tight">Every claim keeps its trail</p>
                </div>
                <span className="shrink-0 rounded-sm border border-[#e2be77]/40 px-2 py-1 text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#e2be77]">
                  Illustrative preview
                </span>
              </div>

              <div className="overflow-hidden rounded-[8px] bg-[#fffdf8]">
                <div className="border-b border-[#e2dacb] px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[#7a6845]">
                      <BookOpenCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Source attribution
                    </span>
                    <span className="rounded-sm border border-[#d5cbb8] bg-[#f7f2e7] px-1.5 py-0.5 text-[9px] font-medium text-[#536057]">
                      Paper record
                    </span>
                  </div>
                  <p className="mt-2 text-[11.5px] leading-relaxed text-[#46544b]">
                    Title · Authors · Venue · Year · DOI or canonical URL · Provider
                  </p>
                </div>

                <div className="border-b border-[#e2dacb] px-4 py-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#7a6845]">
                      Verbatim evidence excerpt
                    </span>
                    <span className="rounded-sm border border-[#e5d2a8] bg-[#f8efdc] px-1.5 py-0.5 text-[9px] font-semibold text-[#6f4a0c]">
                      Needs verification · abstract-only
                    </span>
                  </div>
                  <blockquote className="mt-2.5 border-l-2 border-[#b98a35] pl-3 font-serif text-[16px] italic leading-relaxed text-[#2f3d35]">
                    “The supporting sentence from the retrieved paper appears here, exactly as
                    reported by the authors.”
                  </blockquote>
                  <p className="mt-2.5 text-[10px] leading-relaxed text-[#536057]">
                    Paper · Section · Source · Extraction method · Timestamp
                  </p>
                </div>

                <div className="grid border-b border-[#e2dacb] sm:grid-cols-2">
                  <div className="border-b border-[#e2dacb] p-4 sm:border-b-0 sm:border-r">
                    <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#7a6845]">
                      Access status
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[9.5px] font-medium">
                      <span className="rounded-sm border border-[#ddd4c1] bg-[#f7f2e7] px-1.5 py-0.5 text-[#536057]">
                        Metadata only
                      </span>
                      <span className="rounded-sm border border-[#e5d2a8] bg-[#f8efdc] px-1.5 py-0.5 text-[#6f4a0c]">
                        Abstract
                      </span>
                      <span className="rounded-sm border border-[#bdd6cb] bg-[#e7efe9] px-1.5 py-0.5 text-[#17483b]">
                        Open-access full text
                      </span>
                    </div>
                    <p className="mt-2 text-[9.5px] leading-relaxed text-[#536057]">
                      Metadata-only papers never produce excerpt-based findings.
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#7a6845]">
                      Verification indicators
                    </p>
                    <ul className="mt-2 space-y-1.5 text-[10px] leading-snug text-[#46544b]">
                      {['Source linked', 'Excerpt provenance', 'Access level labelled'].map((item) => (
                        <li key={item} className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-[#1f5c4b]" aria-hidden="true" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 bg-[#faf6ec] px-4 py-3.5">
                  <Scale className="mt-0.5 h-4 w-4 shrink-0 text-[#8a5a12]" aria-hidden="true" />
                  <div>
                    <p className="text-[11px] font-bold text-[#17251f]">Contradictory evidence</p>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#536057]">
                      Retrieved records that complicate a candidate gap are mapped separately where
                      available. Absence of mapped counter-evidence is not evidence of consensus.
                    </p>
                  </div>
                </div>
              </div>

              <p className="px-1 pt-3 text-[9.5px] leading-relaxed text-[#b9c8bf]">
                Illustrative interface preview. Live analyses show content only from papers actually
                retrieved for your query.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
