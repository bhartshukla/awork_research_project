import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function FinalCTA() {
  return (
    <section
      aria-labelledby="final-cta-heading"
      className="bg-[#101B35] py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2
              id="final-cta-heading"
              className="text-[clamp(1.75rem,3.2vw,2.4rem)] font-semibold leading-tight tracking-[-0.035em] text-white"
            >
              Start with a research topic. Leave with inspectable evidence.
            </h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-[#C7D2E4]">
              Explore the retrieved literature, examine what authors report as limitations and
              develop research questions grounded in real sources.
            </p>
          </div>
          <Link
            to="/research"
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-6 text-sm font-semibold text-[#101B35] transition-colors hover:bg-[#E8EEF9]"
          >
            Start Research
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
