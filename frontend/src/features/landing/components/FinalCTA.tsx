import { Link } from 'react-router-dom';

export function FinalCTA() {
  return (
    <section aria-labelledby="final-cta-heading" className="bg-[#101B35] py-20 sm:py-24">
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <h2
            id="final-cta-heading"
            className="text-balance text-3xl font-semibold leading-[1.1] tracking-[-0.035em] text-white sm:text-5xl"
          >
            Start organizing your research.
          </h2>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-[#C9D4E8] sm:text-[17px]">
            Discover academic literature, keep your research materials connected and prepare
            structured drafts in one workspace.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3">
            <Link
              to="/dashboard"
              className="inline-flex min-h-12 items-center justify-center rounded-lg bg-[#3867F5] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#2F5AD9]"
            >
              Open Workspace
            </Link>
            <p className="text-xs font-medium text-[#B9C6DC]">No mandatory registration to begin.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
