import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  MessageSquare,
  Quote,
  Search,
  StickyNote,
} from 'lucide-react';
import { WORKSPACE_FEATURES } from '../content';

const ICONS = [Search, BookOpen, FileText, MessageSquare, FolderKanban, StickyNote, Quote, FileSpreadsheet];

export function SupportingWorkspaceSection() {
  return (
    <section
      id="workspace"
      aria-labelledby="workspace-heading"
      className="scroll-mt-24 border-y border-[#E5EAF2] bg-[#F6F8FC] py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <div className="max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2F5AD9]">
            Supporting workspace
          </p>
          <h2
            id="workspace-heading"
            className="mt-4 text-balance text-3xl font-semibold leading-[1.1] tracking-[-0.035em] text-[#101B35] sm:text-4xl lg:text-[2.65rem]"
          >
            Everything you need to continue your research.
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#566277] sm:text-[17px]">
            These tools support the larger research intelligence workflow: find literature,
            understand it, keep your work organized and prepare structured drafts. Research Gap
            Explorer is where the evidence comes together.
          </p>
        </div>

        <div className="mt-12 grid gap-x-12 sm:grid-cols-2">
          {WORKSPACE_FEATURES.map((feature, index) => {
            const Icon = ICONS[index];
            return (
              <article key={feature.title} className="border-t border-[#DCE4F0] py-6">
                <div className="flex items-start gap-3.5">
                  <Icon
                    className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#3867F5]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[#172033]">
                      {feature.title}
                    </h3>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#566277]">
                      {feature.description}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1">
                      {feature.links.map((link) => (
                        <Link
                          key={link.to}
                          to={link.to}
                          className="inline-flex min-h-8 items-center gap-1 text-[12.5px] font-semibold text-[#2F5AD9] transition-colors hover:text-[#1F44B6]"
                        >
                          {link.label}
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
