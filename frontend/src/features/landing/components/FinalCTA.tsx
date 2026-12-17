import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Reveal } from './Reveal';

export function FinalCTA() {
  return (
    <section
      aria-labelledby="final-cta-heading"
      className="relative isolate overflow-hidden bg-[#101B35] py-20 sm:py-24"
    >
      <div aria-hidden="true" className="landing-cta-grid absolute inset-0 -z-10 opacity-50" />
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-0 -z-10 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(56,103,245,0.32),transparent_68%)]"
      />
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <Reveal>
          <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.06] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.17em] text-[#9BB5FF]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Start with the guest workspace
            </p>
            <h2
              id="final-cta-heading"
              className="mt-5 text-balance text-3xl font-semibold leading-[1.1] tracking-[-0.04em] text-white sm:text-5xl"
            >
              Give Your Research a More Organized Starting Point.
            </h2>
            <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-[#C9D4E8] sm:text-[17px]">
              Bring discovery, reading, analysis, projects, notes, citations, and structured report
              drafting into one workspace — with source limits and AI boundaries kept in view.
            </p>
            <div className="mt-8 flex flex-col items-center gap-3">
              <Link
                to="/dashboard"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#3867F5] px-6 text-sm font-semibold text-white shadow-[0_16px_36px_-16px_rgba(92,131,255,0.85)] transition-colors hover:bg-[#2F5AD9]"
              >
                Open Workspace
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <p className="text-xs font-medium text-[#B9C6DC]">
                Explore the guest workspace without mandatory registration.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
