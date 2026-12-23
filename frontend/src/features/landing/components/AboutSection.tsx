const SESSION_FACTS = [
  {
    title: 'Public access, no profile',
    description:
      'There is no registration, login, profile or saved workspace. Open the research page and start immediately.',
  },
  {
    title: 'Temporary, tab-scoped session',
    description:
      'An analysis runs as a temporary in-memory job protected by a random session token kept in this browser tab. Results expire automatically, typically within 30 minutes.',
  },
  {
    title: 'No database persistence',
    description:
      'Public analyses are not written to a user workspace or database. Export downloads the report directly to you as Markdown or JSON.',
  },
  {
    title: 'Session limits',
    description:
      'Requests are rate limited and bounded to protect the shared service. Do not submit confidential or personal information, and do not treat temporary sessions as anonymous.',
  },
];

export function AboutSection() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="border-b border-[#E5EAF2] bg-[#F6F8FC] py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2F5AD9]">
              About AWORK.RE
            </p>
            <h2
              id="about-heading"
              className="mt-3 text-[clamp(1.75rem,3.2vw,2.4rem)] font-semibold leading-tight tracking-[-0.035em] text-[#101B35]"
            >
              A research intelligence tool, not a dashboard.
            </h2>
            <p className="mt-4 text-[15.5px] leading-relaxed text-[#475467]">
              AWORK.RE is designed around a single job: moving from a research topic to evidence-backed
              potential research gaps and meaningful research questions. It focuses on academic
              literature analysis, not task management, grading or generic chat.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#566277]">
              AWORK.RE does not promise grades, publication or guaranteed research outcomes. It
              does not replace reading the source papers, peer review or your own judgement.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {SESSION_FACTS.map((fact) => (
              <article key={fact.title} className="rounded-xl border border-[#E5EAF2] bg-white p-5">
                <h3 className="text-sm font-semibold text-[#101B35]">{fact.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[#566277]">
                  {fact.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
