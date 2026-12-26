import { Link } from 'react-router-dom';
import { ArrowUpRight, Bot, CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react';
import { SectionHeading } from './SectionHeading';

const AI_MODES = [
  'Evaluate gap candidates',
  'Critique research questions',
  'Methodology advice',
  'Critical review',
  'Structured recommendation',
];

export function AISection() {
  return (
    <section
      id="ai"
      aria-labelledby="ai-heading"
      className="border-b border-[#d5cbb8] bg-[#f7f2e7] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:items-center lg:gap-16">
          <div>
            <SectionHeading
              id="ai-heading"
              eyebrow="Optional AI companion"
              title="A supporting companion. Never the authority."
              description="AWORK.RE is not an AI chatbot dressed up as a research tool. The core workflow — literature retrieval, evidence extraction, potential gap analysis and research questions — is deterministic and works without AI."
            />

            <ul className="mt-7 space-y-3 text-[13.5px] leading-relaxed text-[#4c5a51]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1f5c4b]" aria-hidden="true" />
                Optional local AI assistance is off by default for public analyses and never required
                to complete a review.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1f5c4b]" aria-hidden="true" />
                AI output is clearly labelled as a suggestion — not evidence — and never adds
                citations, papers or claims beyond the retrieved context.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1f5c4b]" aria-hidden="true" />
                Nothing is auto-saved, auto-selected or applied to your project. You review and
                approve every suggestion.
              </li>
            </ul>

            <Link
              to="/assistant"
              className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-md border border-[#bfb39a] bg-[#fffdf8] px-4 text-[13px] font-semibold text-[#17251f] transition-colors hover:border-[#1f5c4b] hover:text-[#1f5c4b]"
            >
              Open AI Assistant
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div
            className="min-w-0 rounded-[10px] border border-[#c9bea7] bg-[#fffdf8] p-4 shadow-[0_26px_60px_-44px_rgba(23,37,31,0.5)] sm:p-5"
            role="img"
            aria-label="Illustrative preview of the optional AI companion panel showing its offline-by-default status, suggestion label and approval boundary."
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#e2dacb] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-sm bg-[#17251f] text-[#e2be77]">
                  <Bot className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-serif text-[18px] leading-tight text-[#17251f]">
                    AI Research Assistant
                  </p>
                  <p className="text-[10px] text-[#536057]">Secondary · contextual · optional</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d5cbb8] bg-[#f7f2e7] px-2.5 py-1 text-[9.5px] font-semibold text-[#536057]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#8f9b8c]" aria-hidden="true" />
                AI offline · optional
              </span>
            </div>

            <div className="mt-4 rounded-md border border-[#e0d7c5] border-l-2 border-l-[#b98a35] bg-[#faf6ec] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[#7a6845]">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  AI suggestion · not evidence
                </span>
                <span className="rounded-sm border border-[#e5d2a8] bg-[#f8efdc] px-1.5 py-0.5 text-[8.5px] font-semibold uppercase tracking-[0.1em] text-[#6f4a0c]">
                  Pending approval
                </span>
              </div>
              <p className="mt-2.5 text-[12px] leading-relaxed text-[#536057]">
                A suggestion appears separately from retrieved evidence. It does not modify the
                project until you explicitly accept or save it.
              </p>
            </div>

            <div className="mt-4">
              <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#7a6845]">
                Contextual modes
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {AI_MODES.map((mode) => (
                  <span
                    key={mode}
                    className="rounded-sm border border-[#ddd4c1] bg-[#fffdf8] px-2 py-1 text-[10px] font-medium text-[#46544b]"
                  >
                    {mode}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-md border border-[#e0e7e1] bg-[#eef4ef] px-3 py-2.5 text-[10.5px] leading-relaxed text-[#365046]">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Evidence remains the authority. AI supports your reasoning; it does not replace
              verification against the cited papers.
            </div>

            <p className="mt-3 text-[9.5px] text-[#5a665e]">
              Illustrative interface preview · actual availability depends on deployment configuration.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
