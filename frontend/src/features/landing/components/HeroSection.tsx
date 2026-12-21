import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { HeroIntelligencePreview } from './HeroIntelligencePreview';

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden border-b border-[#E5EAF2] bg-[#F6F8FC]"
    >
      <div className="landing-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto grid w-full max-w-[1240px] items-center gap-12 px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-20 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:px-10 lg:pb-24 lg:pt-24">
        <div className="min-w-0">
          <p className="flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2F5AD9]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#3867F5]" aria-hidden="true" />
            ACADEMIC RESEARCH INTELLIGENCE PLATFORM
          </p>

          <h1
            id="hero-heading"
            className="mt-5 text-balance text-[clamp(2.5rem,5.5vw,4.35rem)] font-semibold leading-[1.04] tracking-[-0.045em] text-[#101B35]"
          >
            <span className="block">Don&apos;t just find research.</span>{' '}
            <span className="block text-[#2F5AD9]">Discover what research is missing.</span>
          </h1>

          <p className="mt-6 max-w-[600px] text-[16.5px] leading-[1.7] text-[#475467] sm:text-[17.5px]">
            AWORK.RE helps you explore academic literature, understand existing studies, identify
            potential research gaps and develop evidence-backed research questions.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href="#research-intelligence"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#3867F5] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#2F5AD9]"
            >
              Explore Research Intelligence
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <Link
              to="/dashboard"
              className="inline-flex min-h-12 items-center justify-center rounded-lg border border-[#CBD6E6] bg-white px-6 text-sm font-semibold text-[#172033] transition-colors hover:border-[#9FB5D8] hover:bg-[#FAFBFE]"
            >
              Open Workspace
            </Link>
          </div>

          <p className="mt-4 text-xs font-medium text-[#566277]">
            Guest-first access · No mandatory registration
          </p>
        </div>

        <div className="min-w-0">
          <HeroIntelligencePreview />
        </div>
      </div>
    </section>
  );
}
