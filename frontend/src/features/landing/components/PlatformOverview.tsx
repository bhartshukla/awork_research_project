import { BookOpen, FileText, FolderKanban, Search } from 'lucide-react';
import { CAPABILITIES, type Capability } from '../content';
import { SectionHeading } from './SectionHeading';

const ICONS: Record<Capability['id'], typeof Search> = {
  discover: Search,
  understand: BookOpen,
  organize: FolderKanban,
  create: FileText,
};

export function PlatformOverview() {
  return (
    <section
      id="platform"
      aria-labelledby="platform-heading"
      className="scroll-mt-24 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <SectionHeading
          id="platform-heading"
          eyebrow="What you can do"
          title="One workspace for your research."
          description="Move from finding academic literature to understanding papers, organizing research and preparing structured drafts."
        />

        <div className="mt-12 grid gap-x-12 gap-y-10 sm:grid-cols-2">
          {CAPABILITIES.map((capability, index) => {
            const Icon = ICONS[capability.id];
            return (
              <article key={capability.id} className="border-t border-[#DCE4F0] pt-6">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[11px] font-semibold tabular-nums tracking-[0.14em] text-[#2F5AD9]">
                    0{index + 1}
                  </span>
                  <Icon
                    className="h-5 w-5 text-[#3867F5]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-4 text-xl font-semibold tracking-[-0.02em] text-[#172033]">
                  {capability.title}
                </h3>
                <p className="mt-2 max-w-md text-[14px] leading-relaxed text-[#566277]">
                  {capability.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
