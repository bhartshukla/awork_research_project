import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { HeroWorkspacePreview } from './WorkspacePreviews';

export function HeroSection() {
  return (
    <section className="relative isolate overflow-hidden border-b border-[#E5EAF2] bg-[#F6F8FC]">
      <div aria-hidden="true" className="landing-hero-grid absolute inset-0 -z-10 opacity-70" />
      <div
        aria-hidden="true"
        className="absolute -right-24 top-8 -z-10 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(92,131,255,0.18),transparent_68%)]"
      />
      <div className="mx-auto grid w-full max-w-[1200px] gap-12 px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-20 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-10 lg:px-10 lg:pb-24 lg:pt-24">
        <div className="max-w-[610px]">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#DCE4F0] bg-white/80 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.17em] text-[#2F5AD9] shadow-[0_4px_16px_-12px_rgba(16,27,53,0.35)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#3867F5]" aria-hidden="true" />
            ACADEMIC RESEARCH &amp; INTELLIGENCE WORKSPACE
          </p>

          <h1 className="mt-6 text-balance text-[clamp(2.55rem,6.4vw,4.65rem)] font-semibold leading-[1.03] tracking-[-0.055em] text-[#101B35]">
            Your Research Journey, <span className="text-[#2F5AD9]">Organized in One Workspace.</span>
          </h1>

          <p className="mt-6 max-w-[560px] text-[17px] leading-[1.72] text-[#475467] sm:text-lg">
            Discover academic papers, analyze literature, organize projects, manage citations, and
            create structured reports — with source-first guardrails and an optional local AI assistant.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              to="/dashboard"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#3867F5] px-6 text-sm font-semibold text-white shadow-[0_14px_30px_-16px_rgba(56,103,245,0.9)] transition-colors hover:bg-[#2F5AD9]"
            >
              Open Workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href="#features"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#CBD6E6] bg-white px-6 text-sm font-semibold text-[#172033] transition-colors hover:border-[#9FB5D8] hover:bg-[#FAFBFE]"
            >
              Explore Features
              <ArrowDown className="h-4 w-4 text-[#566277]" aria-hidden="true" />
            </a>
          </div>

          <p className="mt-4 flex items-center gap-2 text-xs font-medium text-[#566277]">
            <ShieldCheck className="h-4 w-4 text-[#2F6B4F]" aria-hidden="true" />
            Start exploring without mandatory registration.
          </p>

          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#DCE4F0] pt-5 text-[11px] font-medium text-[#475467]">
            {['Source-first design', 'Guest workspace available', 'AI is optional'].map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#2F6B4F]" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0">
          <HeroWorkspacePreview />
          <p className="mx-auto mt-4 max-w-[560px] text-center text-[11px] leading-relaxed text-[#566277] lg:text-left">
            Illustrative UI preview. No sample papers, citations, or search results are shown.
          </p>
        </div>
      </div>
    </section>
  );
}
