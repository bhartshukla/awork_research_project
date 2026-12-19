import { Link } from 'react-router-dom';

export function HeroSection() {
  return (
    <section className="border-b border-[#E5EAF2] bg-[#F6F8FC]">
      <div className="mx-auto flex w-full max-w-[920px] flex-col items-center px-5 pb-20 pt-20 text-center sm:px-8 sm:pb-24 sm:pt-28 lg:pb-28 lg:pt-32">
        <p className="text-[11px] font-semibold uppercase tracking-[0.19em] text-[#2F5AD9]">
          ACADEMIC RESEARCH WORKSPACE
        </p>

        <h1 className="mt-6 max-w-[840px] text-balance text-[clamp(2.4rem,6vw,4.35rem)] font-semibold leading-[1.06] tracking-[-0.045em] text-[#101B35]">
          Research, from discovery to a structured draft.
        </h1>

        <p className="mt-6 max-w-[660px] text-[17px] leading-[1.7] text-[#475467] sm:text-lg">
          Find academic literature, understand research papers, organize projects, manage citations
          and prepare structured reports in one focused workspace.
        </p>

        <div className="mt-9 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Link
            to="/dashboard"
            className="inline-flex min-h-12 items-center justify-center rounded-lg bg-[#3867F5] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#2F5AD9]"
          >
            Open Workspace
          </Link>
          <a
            href="#platform"
            className="inline-flex min-h-12 items-center justify-center rounded-lg border border-[#CBD6E6] bg-white px-7 text-sm font-semibold text-[#172033] transition-colors hover:border-[#9FB5D8] hover:bg-[#FAFBFE]"
          >
            Explore Platform
          </a>
        </div>

        <p className="mt-4 text-xs font-medium text-[#566277]">
          Start exploring without mandatory registration.
        </p>
      </div>
    </section>
  );
}
