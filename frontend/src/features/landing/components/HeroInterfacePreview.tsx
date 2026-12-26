import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  FileText,
  Link2,
  Scale,
  Search,
  ShieldCheck,
} from 'lucide-react';

const SOURCE_TAGS = ['OpenAlex', 'Crossref', 'Europe PMC', 'arXiv', '+3 sources'];

/**
 * Illustrative interface composition built from AWORK.RE's real labels and
 * evidence structure. It intentionally contains no invented papers, counts,
 * metrics, findings or references.
 */
export function HeroInterfacePreview() {
  return (
    <div
      className="relative mx-auto w-full max-w-[580px]"
      role="img"
      aria-label="Illustrative preview of the AWORK.RE research desk showing a topic query, retrieved source coverage, a potential research gap and its evidence excerpt structure."
      data-testid="hero-interface-preview"
    >
      <div
        className="pointer-events-none absolute -inset-3 hidden rounded-[14px] border border-[#d2c7b1] sm:block"
        aria-hidden="true"
      />
      <div className="relative overflow-hidden rounded-[10px] border border-[#c9bea7] bg-[#fffdf8] shadow-[0_36px_80px_-48px_rgba(23,37,31,0.5)]">
        <div className="flex items-center justify-between gap-3 border-b border-[#d9cfba] bg-[#17251f] px-4 py-3 text-[#f4efe2]">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex gap-1" aria-hidden="true">
              <span className="block h-1.5 w-1.5 rounded-full bg-[#e2be77]" />
              <span className="block h-1.5 w-1.5 rounded-full bg-[#5d7469]" />
              <span className="block h-1.5 w-1.5 rounded-full bg-[#5d7469]" />
            </span>
            <span className="truncate font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#c7d4cc]">
              AWORK.RE · Research desk
            </span>
          </div>
          <span className="shrink-0 rounded-sm border border-[#e2be77]/45 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#e2be77]">
            Illustrative preview
          </span>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#7a5a1f]">
                Research topic
              </p>
              <p className="mt-1.5 font-serif text-[19px] leading-snug text-[#17251f]">
                Search a topic, research problem or academic question
              </p>
            </div>
            <span className="mt-1 hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#d5cbb8] bg-[#f7f2e7] text-[#1f5c4b] sm:inline-flex">
              <Search className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          <div className="mt-3 flex items-center gap-2 rounded-md border border-[#c9bea7] bg-[#fbf8f0] px-3 py-2.5">
            <span className="min-w-0 flex-1 truncate text-[12px] text-[#536057]">
              Enter a research topic…
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#17251f] px-2.5 py-1.5 text-[10.5px] font-semibold text-[#f8f3e7]">
              Start research
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </span>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
            {SOURCE_TAGS.map((tag) => (
              <span
                key={tag}
                className="rounded-sm border border-[#ddd4c1] bg-[#f7f2e7] px-2 py-0.5 text-[10px] font-medium text-[#536057]"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="mt-4 rounded-[8px] border border-[#d5cbb8] bg-[#faf6ec] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-sans text-[10px] font-bold uppercase tracking-[0.14em] text-[#1f5c4b]">
                Potential gap in the retrieved literature
              </p>
              <span className="rounded-sm border border-[#dccb9f] bg-[#f4ead2] px-2 py-0.5 text-[9.5px] font-semibold text-[#70551f]">
                Corpus-scoped · not proof of absence
              </span>
            </div>

            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between gap-3 rounded-md border border-[#e2dacb] bg-[#fffdf8] px-3 py-2">
                <span className="flex items-center gap-2 text-[11.5px] font-medium text-[#36443d]">
                  <FileText className="h-3.5 w-3.5 text-[#1f5c4b]" aria-hidden="true" />
                  Supporting evidence excerpt
                </span>
                <span className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-[#7a5a1f]">
                  Verbatim
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-md border border-[#e2dacb] bg-[#fffdf8] px-3 py-2">
                <span className="flex items-center gap-2 text-[11.5px] font-medium text-[#36443d]">
                  <Scale className="h-3.5 w-3.5 text-[#1f5c4b]" aria-hidden="true" />
                  Contradictory evidence
                </span>
                <span className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-[#7a5a1f]">
                  Mapped separately
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-md border border-[#e2dacb] bg-[#fffdf8] px-3 py-2">
                <span className="flex items-center gap-2 text-[11.5px] font-medium text-[#36443d]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#1f5c4b]" aria-hidden="true" />
                  Access level and verification
                </span>
                <span className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-[#7a5a1f]">
                  Always shown
                </span>
              </div>
            </div>
          </div>

          <div className="mt-3 rounded-[8px] border border-[#e0d7c5] border-l-2 border-l-[#b98a35] bg-[#fffdf8] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#7a5a1f]">
                Evidence excerpt
              </p>
              <span className="rounded-sm border border-[#e5d2a8] bg-[#f8efdc] px-1.5 py-0.5 text-[9px] font-semibold text-[#6f4a0c]">
                Needs verification
              </span>
            </div>
            <p className="mt-2 font-serif text-[14.5px] italic leading-relaxed text-[#36443d]">
              "Verbatim excerpt from a retrieved paper appears here."
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[#536057]">
              <span className="inline-flex items-center gap-1">
                <Link2 className="h-3 w-3" aria-hidden="true" />
                Paper · DOI or canonical source
              </span>
              <span>Section</span>
              <span>Provider</span>
              <span>Access level</span>
            </div>
          </div>

          <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-[#e4dccb] pt-3">
            <p className="flex items-center gap-1.5 text-[10.5px] text-[#536057]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1f5c4b]" aria-hidden="true" />
              No papers or findings are shown until a live analysis runs.
            </p>
            <BookOpen className="h-4 w-4 shrink-0 text-[#7a5a1f]" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
}
