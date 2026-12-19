import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { DiscoveryPreview, LibraryPreview, ReportPreview } from './WorkspacePreviews';
import { SectionHeading } from './SectionHeading';

const previews = [
  {
    id: 'discovery',
    name: 'Academic Paper Discovery',
    description:
      'Search configured scholarly sources, filter results by year or author, review returned metadata and save useful papers to your library.',
    benefit: 'Keep the shortlist you build connected to the rest of your work.',
    route: '/discover',
    linkLabel: 'Open Discovery',
    preview: <DiscoveryPreview />,
  },
  {
    id: 'library',
    name: 'Paper Library',
    description:
      'Review saved papers, track reading state and keep tags and personal notes attached to each record.',
    benefit: 'Return to your reading list with the context you saved.',
    route: '/library',
    linkLabel: 'Open Paper Library',
    preview: <LibraryPreview />,
  },
  {
    id: 'reports',
    name: 'Research Reports',
    description:
      'Assemble an editable draft from a project and selected saved papers, with references drawn from the metadata you selected.',
    benefit: 'Start drafting from organized inputs instead of a blank page.',
    route: '/reports',
    linkLabel: 'Open Research Reports',
    preview: <ReportPreview />,
  },
];

export function ProductPreview() {
  return (
    <section
      id="product"
      aria-labelledby="product-heading"
      className="scroll-mt-24 border-y border-[#E5EAF2] bg-[#F6F8FC] py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <SectionHeading
          id="product-heading"
          eyebrow="Product experience"
          title="A closer look at the workspace."
          description="Three views from the actual application. Each preview is a static representation of an existing screen, shown with empty or instructional states rather than invented papers or search results."
        />

        <div className="mt-12 border-y border-[#DCE4F0]">
          {previews.map((item, index) => (
            <article
              key={item.id}
              className="grid gap-8 py-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-14 lg:py-12"
            >
              <div className={index % 2 === 1 ? 'lg:order-2' : ''}>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2F5AD9]">
                  0{index + 1} · Workspace view
                </p>
                <h3 className="mt-3 text-2xl font-semibold leading-tight tracking-[-0.025em] text-[#172033]">
                  {item.name}
                </h3>
                <p className="mt-3 max-w-md text-[14px] leading-relaxed text-[#566277]">
                  {item.description}
                </p>
                <p className="mt-4 border-l-2 border-[#DCE4F0] pl-4 text-[13px] leading-relaxed text-[#475467]">
                  <span className="font-semibold text-[#172033]">Why it helps:</span> {item.benefit}
                </p>
                <Link
                  to={item.route}
                  className="mt-5 inline-flex min-h-10 items-center gap-1.5 text-[13px] font-semibold text-[#2F5AD9] transition-colors hover:text-[#1F44B6]"
                >
                  {item.linkLabel}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className={`min-w-0 ${index % 2 === 1 ? 'lg:order-1' : ''}`}>{item.preview}</div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
