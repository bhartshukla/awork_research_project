import {
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  FileSpreadsheet,
  Search,
  Star,
  StickyNote,
} from 'lucide-react';

const previewTitle = 'text-[11px] font-semibold text-[#172033]';
const previewLabel = 'text-[9px] font-semibold uppercase tracking-[0.13em] text-[#68748A]';
const previewMuted = 'text-[10px] leading-[1.55] text-[#566277]';
const previewCard = 'rounded-xl border border-[#E5EAF2] bg-white p-3';
const previewField =
  'flex items-center gap-1.5 rounded-lg border border-[#DCE4F0] bg-white px-2.5 py-1.5 text-[10px] text-[#68748A]';
const previewButton =
  'inline-flex items-center justify-center gap-1 rounded-lg bg-[#3867F5] px-2.5 py-1.5 text-[10px] font-semibold text-white';
const previewChip =
  'inline-flex items-center gap-1 rounded-md border border-[#DCE4F0] bg-white px-2 py-0.5 text-[10px] font-medium text-[#344054]';
const previewChipActive =
  'inline-flex items-center gap-1 rounded-md border border-[#BCD0FF] bg-[#EDF3FF] px-2 py-0.5 text-[10px] font-semibold text-[#2447B8]';

interface PreviewChromeProps {
  label: string;
  ariaLabel: string;
  children: React.ReactNode;
}

function PreviewChrome({ label, ariaLabel, children }: PreviewChromeProps) {
  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className="overflow-hidden rounded-xl border border-[#DCE4F0] bg-white"
    >
      <div className="flex h-9 items-center gap-1.5 border-b border-[#E5EAF2] bg-[#F8FAFD] px-3.5">
        <span className="h-2 w-2 rounded-full bg-[#D5DDEA]" />
        <span className="h-2 w-2 rounded-full bg-[#D5DDEA]" />
        <span className="h-2 w-2 rounded-full bg-[#D5DDEA]" />
        <span className="ml-1.5 min-w-0 truncate rounded-md border border-[#E5EAF2] bg-white px-2.5 py-0.5 text-[10px] font-medium text-[#68748A]">
          {label}
        </span>
      </div>
      <div className="bg-[#F6F8FC] p-3 sm:p-4">{children}</div>
      <div className="flex items-center justify-between gap-2 border-t border-[#E5EAF2] bg-white px-3.5 py-1.5">
        <span className="text-[9px] font-medium text-[#566277]">Illustrative UI preview</span>
        <span className="hidden text-[9px] text-[#7A8699] min-[420px]:inline">
          Static representation
        </span>
      </div>
    </div>
  );
}

export function DiscoveryPreview() {
  return (
    <PreviewChrome
      label="AWORK.RE · Discover Papers"
      ariaLabel="Illustrative Discover Papers interface with a search field, provider selector, year and author filters, and an empty results area waiting for a real query."
    >
      <div className="space-y-2.5">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className={`${previewField} flex-1 py-2`}>
            <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Search papers by title, topic, DOI, or keyword…</span>
          </div>
          <span className={`${previewButton} px-3 py-2`}>Search Papers</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['OpenAlex', 'Semantic Scholar', 'Crossref', 'arXiv'].map((provider) => (
            <span key={provider} className={previewChipActive}>
              <Check className="h-2.5 w-2.5" aria-hidden="true" />
              {provider}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ['Year from', 'e.g. 2020'],
            ['Year to', 'e.g. 2026'],
            ['Author', 'Filter by author'],
            ['Sort', 'Relevance'],
          ].map(([label, hint]) => (
            <div key={label} className="rounded-lg border border-[#E5EAF2] bg-white p-2">
              <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-[#68748A]">
                {label}
              </p>
              <p className="mt-1 text-[10px] text-[#566277]">{hint}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-dashed border-[#C9D6EA] bg-white/80 px-4 py-5 text-center">
          <span className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-[#EDF3FF] text-[#3867F5]">
            <Compass className="h-4 w-4" aria-hidden="true" />
          </span>
          <p className="mt-2 text-xs font-semibold text-[#172033]">
            No search results are shown in this preview
          </p>
          <p className={`mx-auto mt-1 max-w-sm ${previewMuted}`}>
            Run a query in the workspace to see metadata returned by the configured providers, along
            with any partial-provider notices.
          </p>
        </div>
      </div>
    </PreviewChrome>
  );
}

export function LibraryPreview() {
  return (
    <PreviewChrome
      label="AWORK.RE · Paper Library"
      ariaLabel="Illustrative Paper Library interface showing search and filter controls, an empty library message, and controls for reading status, important flags, tags, and notes."
    >
      <div className={`${previewCard} mb-2.5`}>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className={`${previewField} flex-1`}>
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Search saved papers…</span>
          </div>
          <span className={previewChip}>Filter by author</span>
          <span className={previewChip}>Filter by topic or tag</span>
        </div>
      </div>
      <div className={`${previewCard} px-4 py-6 text-center`}>
        <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-[#EDF3FF] text-[#3867F5]">
          <BookOpen className="h-4 w-4" aria-hidden="true" />
        </span>
        <p className="mt-2.5 text-xs font-semibold text-[#172033]">Your library is empty</p>
        <p className={`mx-auto mt-1 max-w-sm ${previewMuted}`}>
          Saved papers appear here with their source metadata. Save a record from Discovery to start
          building your reading list.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {[
            { label: 'Mark read / unread', icon: CheckCircle2 },
            { label: 'Star important', icon: Star },
            { label: 'Tags & personal notes', icon: StickyNote },
          ].map((item) => (
            <span key={item.label} className={previewChip}>
              <item.icon className="h-2.5 w-2.5 text-[#3867F5]" aria-hidden="true" />
              {item.label}
            </span>
          ))}
        </div>
      </div>
    </PreviewChrome>
  );
}

export function ReportPreview() {
  return (
    <PreviewChrome
      label="AWORK.RE · Research Reports"
      ariaLabel="Illustrative Research Report Generator interface with a report builder for title, project, saved papers, and selectable sections, plus an empty draft area. References are labelled as coming from selected paper metadata."
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className={previewTitle}>Research Reports</p>
          <p className="text-[9.5px] text-[#566277]">
            Assemble structured drafts from projects and saved papers
          </p>
        </div>
        <div className="flex gap-1.5">
          <span className="rounded-lg border border-[#DCE4F0] bg-white px-2 py-1 text-[9.5px] font-medium text-[#566277]">
            Export Markdown
          </span>
          <span className="rounded-lg border border-[#DCE4F0] bg-white px-2 py-1 text-[9.5px] font-medium text-[#566277]">
            Save Report
          </span>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className={previewCard}>
          <p className={previewTitle}>Report Builder</p>
          <div className={`${previewField} mt-2`}>Report title</div>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            <div className={previewField}>Select a project…</div>
            <div className={previewField}>Select saved papers…</div>
          </div>
          <p className={`${previewLabel} mt-2.5`}>Sections</p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {['Abstract', 'Introduction', 'Literature Review', 'Methodology', 'Findings', 'Limitations'].map(
              (section) => (
                <span key={section} className={previewChipActive}>
                  <Check className="h-2.5 w-2.5" aria-hidden="true" />
                  {section}
                </span>
              )
            )}
            <span className={previewChip}>+ more</span>
          </div>
          <span className={`${previewButton} mt-2.5 w-full py-1.5`}>Generate Draft</span>
        </div>

        <div className={`${previewCard} flex flex-col`}>
          <p className={previewTitle}>Draft Output</p>
          <div className="mt-2 flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-[#C9D6EA] bg-[#FAFBFE] px-3 py-5 text-center">
            <FileSpreadsheet className="h-4 w-4 text-[#3867F5]" aria-hidden="true" />
            <p className="mt-1.5 text-[10px] font-semibold text-[#344054]">
              Choose sections and source papers
            </p>
            <p className="mt-1 text-[9.5px] leading-relaxed text-[#566277]">
              Then click Generate Draft. You can edit every section before saving or exporting.
            </p>
          </div>

          <div className="mt-2 rounded-lg border border-[#DCE4F0] bg-[#F8FAFD] px-2.5 py-2 text-[9.5px] leading-relaxed text-[#566277]">
            <span className="font-semibold text-[#344054]">
              References (From Selected Paper Metadata)
            </span>
            <br />
            Metadata-derived, not automatically verified citations.
          </div>
        </div>
      </div>
    </PreviewChrome>
  );
}
