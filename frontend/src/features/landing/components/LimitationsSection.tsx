import { AlertTriangle, Info, XCircle } from 'lucide-react';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

const notPromised = [
  'Publication, acceptance, grades, or a novelty guarantee. AWORK.RE does not score or certify originality.',
  'Plagiarism-free output. It is not a plagiarism checker or a substitute for careful attribution.',
  'Automatically verified citations. References depend on the metadata supplied or retrieved.',
  'A replacement for your supervisor, peers, editors, or ethics review. Those human checks still matter.',
  'Exhaustive literature coverage. Search coverage depends on the providers, query, and available metadata.',
];

const unavailableModules = [
  'Research Topic Finder',
  'Trending Research Topics',
  'Highly Rated Research Topics',
  'Research Gap Explorer',
  'Dataset Discovery & Matching',
  'Research Methodology Assistant',
  'Research Pipeline Explainer',
  'Research Tools Directory',
  'India Research Ethics & Legal Guide',
];

const productLimits = [
  {
    title: 'PDF reading is session-only',
    text: 'Opened PDFs are not persisted across refresh. Text selection and highlighting are not implemented, and fullscreen viewing is not a supported control.',
  },
  {
    title: 'AI depends on a local runtime',
    text: 'AI features are optional and depend on a locally running AI runtime. When it is unavailable, AI-dependent outputs are not generated and the interface says so.',
  },
  {
    title: 'Metadata still needs checking',
    text: 'Citations and report references are only as reliable as their metadata. Report references are metadata-derived, not automatically verified citations.',
  },
  {
    title: 'Guest data has boundaries',
    text: 'Guest mode has no cross-device sync, and reset does not purge backend development-store records tied to the previous guest UID.',
  },
  {
    title: 'External sources can fail',
    text: 'Academic providers can rate-limit, time out, or return partial results. Coverage and full-text availability vary by service and discipline.',
  },
];

export function LimitationsSection() {
  return (
    <section
      id="limitations"
      aria-labelledby="limitations-heading"
      className="scroll-mt-24 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <Reveal>
          <SectionHeading
            id="limitations-heading"
            eyebrow="Honest boundaries"
            title="What AWORK.RE does not do — and what to watch for."
            description="Trust comes from clear limits. Here is what the workspace will not promise, which modules are not available today, and where the current product stops."
          />
        </Reveal>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <Reveal>
            <article className="h-full rounded-2xl border border-[#EFDFC0] bg-[#FFFBF3] p-6">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FBEFD8] text-[#765212]">
                  <XCircle className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#172033]">
                  What AWORK.RE does not promise
                </h3>
              </div>
              <ul className="mt-5 space-y-3">
                {notPromised.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-[#5E4B25]">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B47B18]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          </Reveal>

          <Reveal delay={60}>
            <article className="h-full rounded-2xl border border-[#E5EAF2] bg-[#F6F8FC] p-6">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E5ECFA] text-[#2F5AD9]">
                  <Info className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#172033]">
                  Not available as workspace modules today
                </h3>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[#566277]">
                These planned or future capabilities are not implemented as dedicated modules. They
                are not presented here as available features:
              </p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {unavailableModules.map((module) => (
                  <li
                    key={module}
                    className="rounded-lg border border-[#DCE4F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#566277]"
                  >
                    {module}
                  </li>
                ))}
              </ul>
              <p className="mt-5 rounded-lg border border-[#DCE4F0] bg-white px-3.5 py-3 text-xs leading-relaxed text-[#566277]">
                The workspace also does not offer multi-user collaboration, cross-device sync, or a
                general web-search evidence pipeline.
              </p>
            </article>
          </Reveal>
        </div>

        <Reveal>
          <div className="mt-5 rounded-2xl border border-[#E5EAF2] bg-white p-6 shadow-[0_16px_44px_-40px_rgba(16,27,53,0.42)] sm:p-7">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EDF3FF] text-[#3867F5]">
                <AlertTriangle className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#172033]">
                Product limits to know before you rely on it
              </h3>
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {productLimits.map((limit) => (
                <div key={limit.title} className="rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] p-4">
                  <h4 className="text-sm font-semibold text-[#172033]">{limit.title}</h4>
                  <p className="mt-2 text-xs leading-relaxed text-[#566277]">{limit.text}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
