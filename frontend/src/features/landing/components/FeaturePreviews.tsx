import {
  BookOpen,
  CheckCircle2,
  FileSearch,
  FileText,
  FolderKanban,
  Link2,
  ListChecks,
  MessageCircleQuestion,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const PROVIDERS = ['OpenAlex', 'Semantic Scholar', 'Crossref', 'arXiv', 'Europe PMC', 'PubMed', 'DOAJ'];

function Frame({
  title,
  children,
  badge,
}: {
  title: string;
  children: React.ReactNode;
  badge?: string;
}) {
  return (
    <div className="overflow-hidden rounded-[8px] border border-[#d5cbb8] bg-[#fffdf8] shadow-[0_18px_40px_-34px_rgba(23,37,31,0.45)]">
      <div className="flex items-center justify-between gap-2 border-b border-[#e2dacb] bg-[#faf6ec] px-3 py-2">
        <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#7a6845]">
          {title}
        </span>
        <span className="rounded-sm border border-[#ddd4c1] px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.1em] text-[#7a6845]">
          {badge ?? 'Preview'}
        </span>
      </div>
      <div className="p-3">{children}</div>
    </div>
  );
}

export function FeaturePreview({ featureId }: { featureId: string }) {
  switch (featureId) {
    case 'academic-research-discovery':
      return (
        <Frame title="Discover Research · Literature">
          <div className="flex items-center gap-2 rounded-md border border-[#c9bea7] bg-[#fbf8f0] px-2.5 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#1f5c4b]" aria-hidden="true" />
            <span className="truncate text-[11px] text-[#536057]">
              Search academic papers by topic, author or DOI…
            </span>
            <span className="ml-auto shrink-0 rounded bg-[#1f5c4b] px-2 py-1 text-[9px] font-semibold text-[#fffdf8]">
              Search
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {['Year range', 'Open access', 'Sort: relevance'].map((chip) => (
              <span
                key={chip}
                className="rounded-sm border border-[#ddd4c1] bg-[#f7f2e7] px-1.5 py-0.5 text-[9px] font-medium text-[#536057]"
              >
                {chip}
              </span>
            ))}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1">
            {PROVIDERS.map((provider) => (
              <span
                key={provider}
                className="rounded-sm bg-[#eef2ed] px-1.5 py-0.5 text-[8.5px] font-medium text-[#3f5a4f]"
              >
                {provider}
              </span>
            ))}
          </div>
          <div className="mt-3 space-y-1.5">
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="flex items-center gap-2.5 rounded-md border border-[#e6dfd1] bg-[#fffdf8] px-2.5 py-2"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-[#f1ebdd] text-[#1f5c4b]">
                  <FileText className="h-3 w-3" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="h-1.5 w-[72%] rounded-sm bg-[#d9d0be]" />
                  <div className="h-1.5 w-[46%] rounded-sm bg-[#e8e1d3]" />
                </div>
                <span className="shrink-0 rounded-sm border border-[#d5cbb8] px-1.5 py-0.5 text-[8px] font-medium text-[#536057]">
                  Abstract · DOI
                </span>
              </div>
            ))}
          </div>
        </Frame>
      );

    case 'literature-intelligence':
      return (
        <Frame title="Literature Intelligence">
          <div className="flex items-center justify-between gap-2">
            <p className="font-serif text-[15px] text-[#17251f]">Retrieved corpus</p>
            <span className="text-[9px] font-medium text-[#536057]">Observed, not inferred</span>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {[
              { label: 'Coverage & access', icon: BookOpen },
              { label: 'Recurring themes', icon: FileSearch },
              { label: 'Methods & designs', icon: ListChecks },
              { label: 'Datasets & populations', icon: FolderKanban },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="rounded-md border border-[#e2dacb] bg-[#faf6ec] p-2.5">
                  <Icon className="h-3.5 w-3.5 text-[#1f5c4b]" aria-hidden="true" />
                  <p className="mt-1.5 text-[10px] font-semibold leading-snug text-[#36443d]">
                    {item.label}
                  </p>
                  <p className="mt-0.5 text-[8.5px] leading-snug text-[#5a665e]">
                    Summarised from retrieved records
                  </p>
                </div>
              );
            })}
          </div>
          <div className="mt-2.5 rounded-md border border-[#e2dacb] px-2.5 py-2">
            <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#7a6845]">
              Access levels tracked separately
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5 text-[9px] font-medium">
              <span className="rounded-sm bg-[#e7efe9] px-1.5 py-0.5 text-[#1f5c4b]">Full text</span>
              <span className="rounded-sm bg-[#f4ead2] px-1.5 py-0.5 text-[#70551f]">Abstract</span>
              <span className="rounded-sm bg-[#f1ebdd] px-1.5 py-0.5 text-[#536057]">Metadata only</span>
            </div>
          </div>
        </Frame>
      );

    case 'research-gap-exploration':
      return (
        <Frame title="Research Gap Exploration">
          <div className="rounded-md border border-[#d5cbb8] bg-[#faf6ec] p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-sm bg-[#17251f] px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.1em] text-[#f4efe2]">
                Potential gap
              </span>
              <span className="rounded-sm border border-[#dccb9f] bg-[#f4ead2] px-1.5 py-0.5 text-[8.5px] font-medium text-[#70551f]">
                In the retrieved literature
              </span>
            </div>
            <p className="mt-2.5 font-serif text-[16px] leading-snug text-[#17251f]">
              Corpus-scoped candidate direction
            </p>
            <div className="mt-2.5 space-y-1.5 text-[10px] text-[#4c5a51]">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3 w-3 shrink-0 text-[#1f5c4b]" aria-hidden="true" />
                Supported by verbatim excerpts from retrieved papers
              </div>
              <div className="flex items-center gap-1.5">
                <Scale className="h-3 w-3 shrink-0 text-[#b98a35]" aria-hidden="true" />
                Contradictory evidence mapped separately
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-3 w-3 shrink-0 text-[#1f5c4b]" aria-hidden="true" />
                Evidence strength and coverage explained
              </div>
            </div>
          </div>
          <p className="mt-2.5 flex items-start gap-1.5 text-[9px] leading-relaxed text-[#7a6845]">
            <Sparkles className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
            Never proof that research is absent globally. Human verification is expected.
          </p>
        </Frame>
      );

    case 'evidence-verification':
      return (
        <Frame title="Evidence Verification">
          <div className="rounded-md border border-[#e0d7c5] border-l-2 border-l-[#b98a35] bg-[#fffdf8] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#7a6845]">
                Evidence excerpt
              </span>
              <span className="rounded-sm border border-[#e5d2a8] bg-[#f8efdc] px-1.5 py-0.5 text-[8px] font-semibold text-[#6f4a0c]">
                Needs verification
              </span>
            </div>
            <p className="mt-2 font-serif text-[13.5px] italic leading-relaxed text-[#36443d]">
              “Verbatim author-reported excerpt from the retrieved paper.”
            </p>
          </div>
          <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 text-[9.5px]">
            {[
              ['Paper', 'Title · Authors · Year'],
              ['Source link', 'DOI or canonical URL'],
              ['Section', 'Paper section'],
              ['Access level', 'Abstract / full text'],
            ].map(([term, value]) => (
              <div key={term} className="min-w-0">
                <dt className="font-semibold uppercase tracking-[0.1em] text-[#7a6845]">{term}</dt>
                <dd className="mt-0.5 flex items-center gap-1 text-[#46544b]">
                  <Link2 className="h-2.5 w-2.5 shrink-0 text-[#1f5c4b]" aria-hidden="true" />
                  <span className="truncate">{value}</span>
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-2.5 flex flex-wrap gap-1.5 text-[8.5px] font-medium">
            <span className="inline-flex items-center gap-1 rounded-sm bg-[#e7efe9] px-1.5 py-0.5 text-[#1f5c4b]">
              <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" /> Source linked
            </span>
            <span className="inline-flex items-center gap-1 rounded-sm bg-[#e7efe9] px-1.5 py-0.5 text-[#1f5c4b]">
              <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" /> Access level shown
            </span>
            <span className="rounded-sm bg-[#f1ebdd] px-1.5 py-0.5 text-[#536057]">
              Counter-evidence mapped separately
            </span>
          </div>
        </Frame>
      );

    case 'research-question-development':
      return (
        <Frame title="Research Question Development">
          <div className="rounded-md border border-[#e2dacb] bg-[#faf6ec] p-2.5">
            <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#7a6845]">
              Draft research question
            </p>
            <p className="mt-1.5 font-serif text-[15px] leading-snug text-[#17251f]">
              How does your problem behave under a defined condition, population and context?
            </p>
          </div>
          <div className="mt-2.5 grid gap-1.5 text-[9.5px]">
            <div className="flex items-center gap-2 rounded-md border border-[#e6dfd1] px-2.5 py-2 text-[#46544b]">
              <MessageCircleQuestion className="h-3.5 w-3.5 shrink-0 text-[#1f5c4b]" aria-hidden="true" />
              Linked to the potential gap it addresses
            </div>
            <div className="flex items-center gap-2 rounded-md border border-[#e6dfd1] px-2.5 py-2 text-[#46544b]">
              <FileText className="h-3.5 w-3.5 shrink-0 text-[#1f5c4b]" aria-hidden="true" />
              Linked to supporting evidence excerpts
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <span className="text-[8.5px] text-[#5a665e]">Saved only when you explicitly choose.</span>
            <span className="rounded-sm bg-[#1f5c4b] px-2 py-1 text-[9px] font-semibold text-[#fffdf8]">
              Save question
            </span>
          </div>
        </Frame>
      );

    case 'project-workspace':
    default:
      return (
        <Frame title="Project Workspace">
          <div className="flex gap-2">
            <div className="w-20 shrink-0 rounded-md bg-[#17251f] p-2 text-[8px] text-[#c8d4cd]">
              <p className="mb-1.5 font-mono uppercase tracking-[0.1em] text-[#e2be77]">Desk</p>
              {['Home', 'Discover', 'Projects', 'Library', 'Planning'].map((item) => (
                <p
                  key={item}
                  className={`rounded-sm px-1.5 py-1 ${
                    item === 'Projects' ? 'bg-[#e2be77]/15 text-[#f8eed9]' : ''
                  }`}
                >
                  {item}
                </p>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <div className="rounded-md border border-[#e2dacb] bg-[#faf6ec] p-2.5">
                <p className="font-serif text-[14px] text-[#17251f]">My Research Projects</p>
                <p className="mt-0.5 text-[8.5px] text-[#5a665e]">
                  Literature, evidence, gaps and plan in one place
                </p>
                <div className="mt-2 flex flex-wrap gap-1 text-[8px] text-[#545f57]">
                  {['01 Overview', '02 Literature', '03 Evidence', '04 Gaps', '05 Questions', '08 Plan'].map(
                    (tab) => (
                      <span
                        key={tab}
                        className="rounded-sm border border-[#ddd4c1] bg-[#fffdf8] px-1.5 py-0.5"
                      >
                        {tab}
                      </span>
                    )
                  )}
                </div>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div className="rounded-md border border-[#e2dacb] p-2 text-[8.5px] leading-relaxed text-[#536057]">
                  <p className="font-semibold text-[#36443d]">Evidence linked</p>
                  <p className="mt-0.5">Excerpts stay tied to saved papers.</p>
                </div>
                <div className="rounded-md border border-[#e2dacb] p-2 text-[8.5px] leading-relaxed text-[#536057]">
                  <p className="font-semibold text-[#36443d]">Planning connected</p>
                  <p className="mt-0.5">Tasks and decisions stay in context.</p>
                </div>
              </div>
            </div>
          </div>
        </Frame>
      );
  }
}
