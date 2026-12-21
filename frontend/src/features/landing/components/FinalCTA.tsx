import { Link } from 'react-router-dom';

export function FinalCTA() {
  return (
    <section aria-labelledby="final-cta-heading" className="bg-[#101B35] py-20 sm:py-24">
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9BB5FF]">
            Start with better understanding
          </p>
          <h2
            id="final-cta-heading"
            className="mt-4 text-balance text-3xl font-semibold leading-[1.08] tracking-[-0.035em] text-white sm:text-[2.75rem] lg:text-5xl"
          >
            Your next research idea starts with better understanding.
          </h2>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-[#C9D4E8] sm:text-[17px]">
            Explore existing research, examine its limitations and develop your next research
            direction with evidence.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <Link
              to="/dashboard"
              className="inline-flex min-h-12 items-center justify-center rounded-lg bg-[#3867F5] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#2F5AD9]"
            >
              Open AWORK.RE
            </Link>
            <a
              href="#platform"
              className="inline-flex min-h-12 items-center justify-center rounded-lg border border-[#3A4D74] bg-transparent px-7 text-sm font-semibold text-white transition-colors hover:border-[#5C83FF] hover:bg-[#17284F]"
            >
              Explore the Platform
            </a>
          </div>
          <p className="mt-4 text-xs font-medium text-[#B9C6DC]">
            Guest-first access · No mandatory registration
          </p>
        </div>
      </div>
    </section>
  );
}
