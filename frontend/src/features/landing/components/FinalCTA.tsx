import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function FinalCTA() {
  return (
    <section
      aria-labelledby="final-cta-heading"
      className="relative overflow-hidden bg-[#101B35] py-16 sm:py-20"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_80%_50%,rgba(56,103,245,0.22),transparent_58%)]"
        aria-hidden="true"
      />
      <div className="relative mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9DB7FF]">
              Start your research
            </p>
            <h2
              id="final-cta-heading"
              className="mt-3 text-balance text-[clamp(1.75rem,3.2vw,2.5rem)] font-semibold leading-tight tracking-[-0.035em] text-white"
            >
              Your next research question could start with a gap.
            </h2>
            <p className="mt-4 text-pretty text-[15.5px] leading-relaxed text-[#C7D2E4]">
              Explore academic literature, inspect what researchers have reported and investigate
              potential research directions with evidence you can trace.
            </p>
          </div>
          <Link
            to="/discover"
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-[#101B35] shadow-[0_18px_40px_-24px_rgba(0,0,0,0.6)] transition-colors hover:bg-[#E8EEF9]"
          >
            Start Research
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
