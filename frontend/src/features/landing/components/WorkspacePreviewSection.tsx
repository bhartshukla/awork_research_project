import { Link } from 'react-router-dom';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { SectionHeading } from './SectionHeading';

const NAV_ITEMS = [
  'Home',
  'Discover Research',
  'My Projects',
  'Research Library',
  'Research Planning',
  'Saved Items',
  'Recent Activity',
  'Settings',
];

const PROJECT_TABS = [
  '01 Overview',
  '02 Literature',
  '03 Evidence',
  '04 Research Gaps',
  '05 Research Questions',
  '08 Research Plan',
];

export function WorkspacePreviewSection() {
  return (
    <section
      id="workspace"
      aria-labelledby="workspace-heading"
      className="border-b border-[#0b1a15] bg-[#17251f] py-16 text-[#f7f2e7] sm:py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center lg:gap-14">
          <div>
            <SectionHeading
              id="workspace-heading"
              eyebrow="Project workspace"
              tone="dark"
              title="Keep the whole study in one research folio."
              description="Move from public discovery into a connected project workspace where papers, evidence excerpts, potential gaps, questions, methodology and planning stay in view together."
            />

            <ul className="mt-7 space-y-3 text-[13.5px] leading-relaxed text-[#c8d4cd]">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#e2be77]" aria-hidden="true" />
                Five primary destinations: Home, Discover Research, My Projects, Research Library and
                Research Planning.
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#e2be77]" aria-hidden="true" />
                Project folios connect overview, literature, evidence, gaps, questions, methodology,
                datasets and the research plan.
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#e2be77]" aria-hidden="true" />
                A context folio keeps session identity, connected records and scientific-integrity
                notes visible beside your work.
              </li>
            </ul>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/dashboard"
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[#f4ead2] px-4 text-[13px] font-semibold text-[#17251f] transition-colors hover:bg-[#fffdf8]"
              >
                Open Workspace
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/research"
                className="inline-flex min-h-11 items-center rounded-md border border-[#e2be77]/45 px-4 text-[13px] font-semibold text-[#f4efe2] transition-colors hover:border-[#e2be77] hover:bg-white/5"
              >
                Start Public Research
              </Link>
            </div>
            <p className="mt-4 text-[11.5px] leading-relaxed text-[#9fb1a7]">
              The workspace opens with a private local guest identity in this browser. No login
              screen is required for the local implementation.
            </p>
          </div>

          <div
            className="min-w-0 rounded-[10px] border border-[#e2be77]/30 bg-[#0f221d] p-2 shadow-[0_34px_80px_-44px_rgba(0,0,0,0.7)] sm:p-3"
            role="img"
            aria-label="Illustrative preview of the AWORK.RE project workspace showing primary navigation, a project folio with numbered tabs and a contextual folio."
          >
            <div className="overflow-hidden rounded-[7px] bg-[#f1ebdd]">
              <div className="flex items-center justify-between gap-3 border-b border-[#c9bea7] bg-[#17251f] px-3.5 py-2.5 text-[#f4efe2]">
                <span className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-[#d8bd88]">
                  AWORK.RE · Research Intelligence Desk
                </span>
                <span className="rounded-full border border-[#f4efe2]/20 px-2 py-0.5 text-[8.5px] font-semibold text-[#dbe4de]">
                  AI offline · optional
                </span>
              </div>

              <div className="flex min-h-[330px]">
                <div className="w-[118px] shrink-0 border-r border-[#c9bea7] bg-[#17251f] p-2 text-[8.5px] text-[#c8d4cd] sm:w-[142px] sm:p-2.5">
                  <p className="mb-2 px-1.5 font-mono text-[7.5px] uppercase tracking-[0.16em] text-[#d8bd88]">
                    I · Primary
                  </p>
                  {NAV_ITEMS.slice(0, 5).map((item) => (
                    <p
                      key={item}
                      className={`mb-0.5 rounded-sm px-1.5 py-1.5 ${
                        item === 'My Projects'
                          ? 'bg-[#e2be77]/15 font-semibold text-[#f8eed9]'
                          : ''
                      }`}
                    >
                      {item}
                    </p>
                  ))}
                  <p className="mb-2 mt-3 px-1.5 font-mono text-[7.5px] uppercase tracking-[0.16em] text-[#d8bd88]">
                    II · Secondary
                  </p>
                  {NAV_ITEMS.slice(5).map((item) => (
                    <p key={item} className="mb-0.5 rounded-sm px-1.5 py-1.5">
                      {item}
                    </p>
                  ))}
                </div>

                <div className="min-w-0 flex-1 p-3 sm:p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-[8px] uppercase tracking-[0.16em] text-[#1f5c4b]">
                        Project workspace
                      </p>
                      <p className="mt-1 font-serif text-[20px] leading-tight text-[#17251f]">
                        My Research Projects
                      </p>
                    </div>
                    <span className="hidden shrink-0 rounded-sm bg-[#1f5c4b] px-2 py-1 text-[8.5px] font-semibold text-[#fffdf8] sm:inline-block">
                      + New project
                    </span>
                  </div>

                  <div className="mt-3.5 rounded-md border border-[#d5cbb8] bg-[#fffdf8] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-sm bg-[#17251f] px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.14em] text-[#f6efe1]">
                        Project folio
                      </span>
                      <span className="text-[8.5px] text-[#536057]">
                        Research question · Evidence · Gaps · Plan
                      </span>
                    </div>
                    <p className="mt-2.5 font-serif text-[17px] leading-snug text-[#17251f]">
                      Your project keeps every stage connected.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1 text-[8px] text-[#536057]">
                      {PROJECT_TABS.map((tab) => (
                        <span
                          key={tab}
                          className={`rounded-sm border px-1.5 py-0.5 ${
                            tab === '04 Research Gaps'
                              ? 'border-[#b98a35]/50 bg-[#f4ead2] text-[#5c4a22]'
                              : 'border-[#ddd4c1] bg-[#f7f2e7]'
                          }`}
                        >
                          {tab}
                        </span>
                      ))}
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <div className="rounded-sm border border-[#e2dacb] bg-[#faf6ec] p-2 text-[8.5px] leading-relaxed text-[#536057]">
                        <span className="font-semibold text-[#36443d]">Literature & evidence</span>
                        <p className="mt-0.5">Saved papers stay linked to verbatim excerpts.</p>
                      </div>
                      <div className="rounded-sm border border-[#e2dacb] bg-[#faf6ec] p-2 text-[8.5px] leading-relaxed text-[#536057]">
                        <span className="font-semibold text-[#36443d]">Questions & decisions</span>
                        <p className="mt-0.5">Selected questions, tasks and decisions share context.</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-start gap-2 rounded-md border border-[#e0d1ac] bg-[#fbf6e8] px-2.5 py-2 text-[8.5px] leading-relaxed text-[#5c4a22]">
                    <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>
                      Gaps and questions are scoped to the retrieved corpus. AI suggestions are
                      optional and always labelled separately.
                    </span>
                  </div>
                </div>

                <div className="hidden w-[150px] shrink-0 border-l border-[#d5cbb8] bg-[#f7f2e5] p-3 xl:block">
                  <span className="rounded-sm bg-[#17251f] px-1.5 py-0.5 text-[7.5px] font-semibold uppercase tracking-[0.16em] text-[#f6efe1]">
                    Context folio
                  </span>
                  <p className="mt-2 font-serif text-[17px] leading-tight text-[#17251f]">
                    Working set
                  </p>
                  <p className="mt-1.5 text-[8px] leading-relaxed text-[#536057]">
                    Session context, connected records and integrity notes stay beside your work.
                  </p>
                  <div className="mt-3 space-y-1 border-t border-[#ddd4c1] pt-2 text-[8px] text-[#536057]">
                    <p className="font-semibold text-[#36443d]">Connected records</p>
                    <p>Projects · Papers · Notes · Reports</p>
                  </div>
                  <div className="mt-3 rounded-sm border border-[#e0d1ac] bg-[#fbf6e8] p-2 text-[8px] leading-relaxed text-[#5c4a22]">
                    <p className="font-semibold">Scientific integrity</p>
                    <p className="mt-0.5">Author statements, observations and AI stay distinct.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-4 text-[10.5px] uppercase tracking-[0.12em] text-[#8fa39a]">
          Interface preview · illustrative layout · no sample projects, metrics or findings
        </p>
      </div>
    </section>
  );
}
