import { CheckCircle2, Info } from 'lucide-react';
import {
  CitationsPreview,
  ComparePreview,
  DiscoveryPreview,
} from './WorkspacePreviews';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

const showcases = [
  {
    id: 'discover-save',
    kicker: '01 / Discover & save',
    title: 'A discovery surface that keeps results tied to their source.',
    description:
      'Start with a question, choose your providers, and judge the returned metadata on its merits. Relevant papers move into your library instead of disappearing into another browser tab.',
    points: [
      'Query configured providers from one place and combine overlapping records with DOI and title deduplication.',
      'Narrow results by year, author, open access, and sort order without leaving the search view.',
      'Save useful papers to a library where reading state, tags, and personal notes stay attached.',
    ],
    limit:
      'External providers control their own uptime, coverage, and rate limits. Partial-provider notices stay visible, and unavailable providers are not replaced with invented results.',
    preview: <DiscoveryPreview />,
  },
  {
    id: 'read-analyze-compare',
    kicker: '02 / Read, analyze & compare',
    title: 'Closer reading, with a clear view of what each tool can do.',
    description:
      'Read a paper in the browser, create a structured first-pass breakdown, and place saved papers side by side. The interface is built to support your judgement, not replace it.',
    points: [
      'Open a PDF for page navigation, zoom, extracted-text search, and document metadata in one view.',
      'Generate structured sections such as research problem, methodology, datasets, findings, limitations, and future scope — with missing sections flagged.',
      'Compare 2 to 5 saved papers on authors, year, source/citation information, and abstracts in a structured table.',
    ],
    limit:
      'PDF files are session-only and do not carry across refresh; text selection and highlighting are not implemented. Pasted paper text is the more thoroughly checked route for Paper Analysis, and AI-assisted comparison requires optional local AI.',
    preview: <ComparePreview />,
  },
  {
    id: 'cite-report',
    kicker: '03 / Cite & create',
    title: 'Citations and drafts that show their metadata basis.',
    description:
      'Move from saved records to formatted references and an editable report draft. AWORK.RE labels what comes from metadata so you know exactly what still needs checking.',
    points: [
      'Generate APA 7, MLA 9, IEEE, and Chicago citations from saved-paper metadata or entered details, then copy or export them.',
      'Look up a DOI through Crossref to populate metadata, and see an explicit warning whenever fields are incomplete.',
      'Choose a project, saved papers, and sections to generate a structured report draft, save it, and export Markdown.',
    ],
    limit:
      'Citations are only as reliable as their metadata. Report references are drawn from selected paper metadata and are not automatically verified citations — check every reference against the original work before submission.',
    preview: <CitationsPreview />,
  },
];

export function FeatureShowcase() {
  return (
    <section
      id="showcase"
      aria-labelledby="showcase-heading"
      className="scroll-mt-24 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <Reveal>
          <SectionHeading
            id="showcase-heading"
            eyebrow="How the pieces connect"
            title="Designed for source-aware research, not blind automation."
            description="Three connected workflows show how the workspace keeps you oriented from a first search to a structured draft — without hiding the limits of the tools along the way."
            align="center"
            className="mx-auto"
          />
        </Reveal>

        <div className="mt-16 space-y-20 lg:space-y-24">
          {showcases.map((item, index) => {
            const previewFirst = index % 2 === 1;
            return (
              <div
                key={item.id}
                className="grid items-center gap-9 lg:grid-cols-2 lg:gap-14"
              >
                <Reveal className={previewFirst ? 'lg:order-2' : ''}>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#2F5AD9]">
                      {item.kicker}
                    </p>
                    <h3 className="mt-3 text-balance text-3xl font-semibold leading-[1.13] tracking-[-0.035em] text-[#172033] sm:text-[2.1rem]">
                      {item.title}
                    </h3>
                    <p className="mt-4 text-[15px] leading-relaxed text-[#475467]">
                      {item.description}
                    </p>

                    <ul className="mt-6 space-y-3">
                      {item.points.map((point) => (
                        <li key={point} className="flex items-start gap-3 text-[13.5px] leading-relaxed text-[#475467]">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#2F6B4F]"
                            aria-hidden="true"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-[#EFDFC0] bg-[#FFFBF3] px-3.5 py-3 text-xs leading-relaxed text-[#66501E]">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{item.limit}</span>
                    </div>
                  </div>
                </Reveal>

                <Reveal className={previewFirst ? 'lg:order-1' : ''} delay={80}>
                  <div>{item.preview}</div>
                </Reveal>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
