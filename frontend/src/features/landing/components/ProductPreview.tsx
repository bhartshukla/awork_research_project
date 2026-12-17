import { Link } from 'react-router-dom';
import { ArrowUpRight, Compass, FileSpreadsheet, FileText, FolderKanban } from 'lucide-react';
import { DiscoveryPreview, PdfPreview, ProjectsPreview, ReportPreview } from './WorkspacePreviews';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

const previews = [
  {
    title: 'Search without leaving the workspace',
    description:
      'Choose providers, narrow by year or author, review returned metadata, and save useful papers to your library.',
    icon: Compass,
    route: '/discover',
    linkLabel: 'Open Discovery',
    preview: <DiscoveryPreview />,
  },
  {
    title: 'Read a PDF with the right tools beside it',
    description:
      'Use in-browser page rendering, zoom, extracted-text search, and document metadata. Opened PDFs are session-only.',
    icon: FileText,
    route: '/pdf-workspace',
    linkLabel: 'Open PDF Reader',
    preview: <PdfPreview />,
  },
  {
    title: 'Give every study a structured home',
    description:
      'Track research domain, objectives, questions, keywords, status, and progress — then connect the rest of your work to it.',
    icon: FolderKanban,
    route: '/projects',
    linkLabel: 'Open Projects',
    preview: <ProjectsPreview />,
  },
  {
    title: 'Turn organized inputs into a structured draft',
    description:
      'Choose a project, saved papers, and sections to generate an editable report draft whose references are labelled metadata-derived.',
    icon: FileSpreadsheet,
    route: '/reports',
    linkLabel: 'Open Reports',
    preview: <ReportPreview />,
  },
];

export function ProductPreview() {
  return (
    <section
      id="preview"
      aria-labelledby="preview-heading"
      className="scroll-mt-24 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <Reveal>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              id="preview-heading"
              eyebrow="Product previews"
              title="See the workspace before you open it."
              description="These previews follow the real interface’s layout and labels. They intentionally show empty and instructional states — not invented papers, fake citations, or staged search results."
            />
            <div className="max-w-sm rounded-xl border border-[#DCE4F0] bg-[#F6F8FC] p-4 text-xs leading-relaxed text-[#475467]">
              <span className="font-semibold text-[#172033]">About these previews:</span> static
              representations of existing screens. Open the guest workspace to use the live
              interfaces with your own inputs.
            </div>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {previews.map((item, index) => (
            <Reveal key={item.route} delay={index * 55}>
              <article className="flex h-full flex-col rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-[0_18px_44px_-36px_rgba(16,27,53,0.42)] sm:p-5">
                <div className="mb-5">{item.preview}</div>
                <div className="flex flex-1 flex-col px-1 pb-1">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EDF3FF] text-[#3867F5]">
                      <item.icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h3 className="text-[17px] font-semibold leading-snug tracking-[-0.015em] text-[#172033]">
                      {item.title}
                    </h3>
                  </div>
                  <p className="mt-3 text-[13.5px] leading-relaxed text-[#566277]">
                    {item.description}
                  </p>
                  <Link
                    to={item.route}
                    className="mt-4 inline-flex min-h-10 items-center gap-1.5 self-start text-[13px] font-semibold text-[#2F5AD9] transition-colors hover:text-[#1F44B6]"
                  >
                    {item.linkLabel}
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
