import {
  AlertTriangle,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  Compass,
  FileSearch,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Quote,
  Search,
  ShieldCheck,
  Star,
  StickyNote,
  Upload,
  User,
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
      className="overflow-hidden rounded-2xl border border-[#DCE4F0] bg-white shadow-[0_24px_60px_-34px_rgba(16,27,53,0.38)]"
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

export function HeroWorkspacePreview() {
  return (
    <div
      role="img"
      aria-label="Illustrative preview of the AWORK.RE workspace overview, showing quick actions, a discovery search panel, project status filters, and a source-first reminder. No sample papers, citations, or search results are shown."
      className="relative mx-auto w-full max-w-[570px]"
    >
      <div className="overflow-hidden rounded-[22px] border border-[#D9E2F0] bg-white shadow-[0_32px_80px_-38px_rgba(16,27,53,0.5)]">
        <div className="flex h-10 items-center justify-between gap-3 border-b border-[#E5EAF2] bg-[#F8FAFD] px-3.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D5DDEA]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#D5DDEA]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#D5DDEA]" />
            <span className="ml-1.5 text-[10px] font-medium text-[#68748A]">
              AWORK.RE · Workspace overview
            </span>
          </div>
          <span className="rounded-full border border-[#DCE4F0] bg-white px-2 py-0.5 text-[9px] font-semibold text-[#566277]">
            Guest workspace
          </span>
        </div>

        <div className="flex bg-[#F6F8FC]">
          <aside className="hidden w-12 shrink-0 flex-col items-center gap-3 bg-[#101B35] py-4 sm:flex">
            <span className="mb-1 flex h-7 w-7 items-center justify-center rounded-lg bg-[#5C83FF] text-[9px] font-bold text-[#101B35]">
              AW
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/12 text-white">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <BookOpen className="h-3.5 w-3.5 text-white/55" aria-hidden="true" />
            <FolderKanban className="h-3.5 w-3.5 text-white/55" aria-hidden="true" />
            <FileText className="h-3.5 w-3.5 text-white/55" aria-hidden="true" />
            <Quote className="h-3.5 w-3.5 text-white/55" aria-hidden="true" />
            <User className="mt-4 h-3.5 w-3.5 text-white/40" aria-hidden="true" />
          </aside>

          <div className="min-w-0 flex-1 p-3 sm:p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <p className={previewLabel}>Dashboard</p>
                <p className="mt-0.5 text-[13px] font-semibold tracking-[-0.01em] text-[#172033]">
                  Your research workspace
                </p>
              </div>
              <span className="hidden rounded-md bg-[#EDF3FF] px-2 py-1 text-[9px] font-semibold text-[#2447B8] min-[420px]:inline-flex">
                Start without registration
              </span>
            </div>

            <div className="mb-3 grid grid-cols-3 gap-2">
              {[
                { label: 'New Project', icon: FolderKanban },
                { label: 'Discover Papers', icon: Compass },
                { label: 'Upload PDF', icon: Upload },
                { label: 'Analyze Paper', icon: FileSearch },
                { label: 'Generate Report', icon: FileSpreadsheet },
                { label: 'Citations', icon: Quote },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg border border-[#E5EAF2] bg-white px-2 py-2 text-[#172033]"
                >
                  <item.icon className="mb-1 h-3.5 w-3.5 text-[#3867F5]" aria-hidden="true" />
                  <p className="truncate text-[9.5px] font-semibold">{item.label}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-[1.12fr_0.88fr]">
              <div className={previewCard}>
                <div className="mb-2 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EDF3FF] text-[#3867F5]">
                    <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className={previewTitle}>Discover papers</p>
                    <p className="text-[9px] text-[#68748A]">Search configured academic sources</p>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <div className={`${previewField} min-w-0 flex-1`}>
                    <Search className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">Title, topic, DOI, or keyword…</span>
                  </div>
                  <span className={previewButton}>Search</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {['OpenAlex', 'Semantic Scholar', 'Crossref', 'arXiv'].map((provider) => (
                    <span key={provider} className={previewChip}>
                      <Check className="h-2.5 w-2.5 text-[#3867F5]" aria-hidden="true" />
                      {provider}
                    </span>
                  ))}
                </div>
                <div className="mt-2.5 rounded-lg border border-dashed border-[#C9D6EA] bg-[#FAFBFE] px-3 py-3 text-center">
                  <p className="text-[10px] font-semibold text-[#344054]">
                    Results appear here after you search
                  </p>
                  <p className="mt-1 text-[9.5px] leading-relaxed text-[#5B677C]">
                    Metadata comes from the configured providers. No sample papers are shown in this
                    preview.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className={`${previewCard} p-2.5`}>
                  <p className={previewLabel}>Projects</p>
                  <p className="mt-1 text-[11px] font-semibold text-[#172033]">
                    No research projects yet
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {['Planning', 'Literature Review', 'Analysis'].map((status) => (
                      <span key={status} className={previewChip}>
                        {status}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl bg-[#101B35] p-3 text-white">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#9BB5FF]" aria-hidden="true" />
                    <p className="text-[10.5px] font-semibold">Source-first by design</p>
                  </div>
                  <p className="mt-1.5 text-[9.5px] leading-relaxed text-[#C9D4E8]">
                    Evidence Mode keeps retrieved sources separate from AI suggestions.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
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

export function PdfPreview() {
  return (
    <PreviewChrome
      label="AWORK.RE · PDF Reader & Extraction"
      ariaLabel="Illustrative PDF Reader empty state with an upload control, a 20 MB limit note, document metadata fields, and a search-within-PDF panel. No sample document is loaded."
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className={previewTitle}>PDF Reader &amp; Extraction</p>
          <p className="text-[9.5px] text-[#566277]">Read in-browser and search extracted text</p>
        </div>
        <span className={`${previewButton} px-3 py-1.5`}>
          <Upload className="h-3 w-3" aria-hidden="true" />
          Upload PDF
        </span>
      </div>

      <div className="rounded-xl border border-dashed border-[#C9D6EA] bg-white px-4 py-7 text-center">
        <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF3FF] text-[#3867F5]">
          <FileText className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="mt-3 text-xs font-semibold text-[#172033]">No PDF loaded</p>
        <p className={`mx-auto mt-1.5 max-w-md ${previewMuted}`}>
          Upload a research paper PDF (up to 20 MB) to read it in-browser, navigate pages, search
          extracted text, and view document metadata.
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          <span className={previewChip}>Page navigation</span>
          <span className={previewChip}>Zoom</span>
          <span className={previewChip}>Text search</span>
          <span className={previewChip}>Session-only</span>
        </div>
      </div>

      <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
        <div className={`${previewCard} p-2.5`}>
          <p className={previewLabel}>Document Metadata</p>
          <div className="mt-2 space-y-1.5 text-[10px] text-[#566277]">
            <p>File name · appears after upload</p>
            <p>Title · Unavailable when missing</p>
            <p>Author · Unavailable when missing</p>
          </div>
        </div>
        <div className={`${previewCard} p-2.5`}>
          <p className={previewLabel}>Search Within PDF</p>
          <div className={`${previewField} mt-2`}>
            <Search className="h-3 w-3" aria-hidden="true" />
            <span>Search extracted text…</span>
          </div>
          <p className="mt-1.5 text-[9.5px] leading-relaxed text-[#566277]">
            Matching pages link to the relevant page. Text selection and highlighting are not
            implemented.
          </p>
        </div>
      </div>
    </PreviewChrome>
  );
}

export function AnalysisPreview() {
  return (
    <PreviewChrome
      label="AWORK.RE · Research Paper Analysis"
      ariaLabel="Illustrative Paper Analysis interface with a run-analysis form for optional title, PDF upload, or pasted paper text, and an empty structured breakdown area with section labels."
    >
      <div className="grid gap-2.5 sm:grid-cols-[0.9fr_1.1fr]">
        <div className={previewCard}>
          <p className={previewTitle}>Run New Analysis</p>
          <p className="mt-0.5 text-[9.5px] text-[#566277]">Use pasted text or a PDF</p>
          <div className="mt-3 space-y-2">
            <div className={previewField}>Paper Title (optional for PDF)</div>
            <div className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#C9D6EA] bg-[#FAFBFE] px-2 py-2 text-[10px] text-[#566277]">
              <Upload className="h-3 w-3" aria-hidden="true" />
              Choose .pdf file
            </div>
            <div className="rounded-lg border border-[#DCE4F0] bg-white px-2.5 py-2 text-[10px] text-[#68748A]">
              Or paste paper text…
            </div>
            <span className={`${previewButton} w-full py-2`}>
              <FileSearch className="h-3 w-3" aria-hidden="true" />
              Analyze Paper
            </span>
          </div>
        </div>

        <div className={previewCard}>
          <div className="flex items-center justify-between gap-2">
            <p className={previewTitle}>Structured Breakdown</p>
            <span className="rounded-md border border-[#DCE4F0] px-1.5 py-0.5 text-[9px] text-[#566277]">
              No analysis selected
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1">
            {[
              'Overview',
              'Research Problem',
              'Methodology',
              'Dataset & Tools',
              'Main Findings',
              'Limitations',
              'Future Scope',
              'Keywords',
            ].map((section) => (
              <span key={section} className={previewChip}>
                {section}
              </span>
            ))}
          </div>
          <div className="mt-3 rounded-lg border border-[#F4E3B8] bg-[#FFF9EC] px-2.5 py-2 text-[9.5px] leading-relaxed text-[#7A5612]">
            Sections not found in the source text are flagged as unavailable rather than invented.
          </div>
          <p className="mt-2.5 text-[9.5px] leading-relaxed text-[#566277]">
            Saved analyses can be reviewed, exported as Markdown, or deleted.
          </p>
        </div>
      </div>
    </PreviewChrome>
  );
}

export function ComparePreview() {
  return (
    <PreviewChrome
      label="AWORK.RE · Compare Research Papers"
      ariaLabel="Illustrative Compare Research Papers interface. It shows a paper selector for two to five saved papers and a structured comparison table skeleton with authors, year, source, and abstract rows. No sample papers are shown."
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className={previewTitle}>Compare Research Papers</p>
          <p className="text-[9.5px] text-[#566277]">
            Select 2 to 5 saved papers for a structured table
          </p>
        </div>
        <span className="rounded-lg border border-[#DCE4F0] bg-white px-2.5 py-1.5 text-[9.5px] font-medium text-[#566277]">
          AI-Assisted Comparison · optional
        </span>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-[0.8fr_1.2fr]">
        <div className={previewCard}>
          <p className={previewLabel}>Select Papers (0/5)</p>
          <div className="mt-2 rounded-lg border border-dashed border-[#C9D6EA] bg-[#FAFBFE] px-2.5 py-4 text-center">
            <p className="text-[10px] font-semibold text-[#344054]">No saved papers yet</p>
            <p className="mt-1 text-[9.5px] leading-relaxed text-[#566277]">
              Save at least two papers from Discovery to compare them.
            </p>
          </div>
        </div>

        <div className={`${previewCard} overflow-hidden p-0`}>
          <div className="border-b border-[#E5EAF2] bg-[#FAFBFE] px-3 py-2">
            <p className={previewLabel}>Structured Comparison Table</p>
          </div>
          <div className="space-y-1.5 p-3">
            <div className="grid grid-cols-[1.1fr_1fr_1fr] gap-2 rounded-md bg-[#F6F8FC] px-2 py-1.5 text-[9px] font-semibold text-[#566277]">
              <span>Field</span>
              <span>Paper A</span>
              <span>Paper B</span>
            </div>
            {['Authors', 'Year', 'Source / Citations', 'Abstract / Problem'].map((field) => (
              <div
                key={field}
                className="grid grid-cols-[1.1fr_1fr_1fr] gap-2 border-b border-[#EEF2F8] px-2 py-1.5 text-[9.5px] text-[#566277] last:border-b-0"
              >
                <span className="font-medium text-[#344054]">{field}</span>
                <span className="text-[#9AA5B8]">—</span>
                <span className="text-[#9AA5B8]">—</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-2.5 flex items-start gap-1.5 text-[9.5px] leading-relaxed text-[#566277]">
        <Bot className="mt-0.5 h-3 w-3 shrink-0 text-[#3867F5]" aria-hidden="true" />
        AI synthesis runs only when optional local AI is available; otherwise an unavailable message
        is shown and the structured table remains available.
      </p>
    </PreviewChrome>
  );
}

export function ProjectsPreview() {
  return (
    <PreviewChrome
      label="AWORK.RE · Research Projects"
      ariaLabel="Illustrative Research Projects interface showing status filters, an empty projects message, and the types of details a project can hold."
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className={previewTitle}>Research Projects</p>
          <p className="text-[9.5px] text-[#566277]">
            Track objectives, questions, papers, and progress
          </p>
        </div>
        <span className={`${previewButton} px-2.5 py-1.5`}>New Project</span>
      </div>

      <div className="mb-2.5 flex flex-wrap gap-1">
        {[
          'Planning',
          'Literature Review',
          'Research in Progress',
          'Analysis',
          'Completed',
          'Archived',
        ].map((status) => (
          <span key={status} className={previewChip}>
            {status}
          </span>
        ))}
      </div>

      <div className={`${previewCard} px-4 py-6 text-center`}>
        <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-[#EDF3FF] text-[#3867F5]">
          <FolderKanban className="h-4 w-4" aria-hidden="true" />
        </span>
        <p className="mt-2.5 text-xs font-semibold text-[#172033]">No research projects yet</p>
        <p className={`mx-auto mt-1 max-w-sm ${previewMuted}`}>
          Create your first project to track objectives, papers, and progress.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {['Research domain', 'Objectives', 'Research questions', 'Keywords', 'Progress'].map(
            (field) => (
              <span key={field} className={previewChip}>
                {field}
              </span>
            )
          )}
        </div>
      </div>
    </PreviewChrome>
  );
}

export function NotesPreview() {
  return (
    <PreviewChrome
      label="AWORK.RE · Research Notes"
      ariaLabel="Illustrative Research Notes interface with a Markdown editor, note title, tags and linked project fields, save controls, and a preview panel. No sample note content is shown."
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className={previewTitle}>Research Notes</p>
          <p className="text-[9.5px] text-[#566277]">Markdown notes with live preview</p>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="rounded-lg border border-[#DCE4F0] bg-white px-2 py-1 text-[9.5px] font-medium text-[#566277]">
            Preview
          </span>
          <span className={`${previewButton} px-2.5 py-1`}>Save Now</span>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className={`${previewCard} space-y-2`}>
          <div className="flex items-center justify-between">
            <p className={previewLabel}>Editor</p>
            <span className="rounded-md border border-[#CDE8D8] bg-[#F0FAF4] px-1.5 py-0.5 text-[9px] font-semibold text-[#1F6B43]">
              Saved
            </span>
          </div>
          <div className={previewField}>Note Title</div>
          <div className="grid grid-cols-2 gap-1.5">
            <div className={previewField}>Tags</div>
            <div className={previewField}>Linked Project</div>
          </div>
          <div className="rounded-lg border border-[#DCE4F0] bg-white px-2.5 py-2.5 font-mono text-[9.5px] leading-relaxed text-[#566277]">
            Write your research notes in Markdown…
          </div>
        </div>

        <div className={`${previewCard} flex min-h-[150px] flex-col`}>
          <p className={previewLabel}>Preview</p>
          <div className="mt-2 flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-[#C9D6EA] bg-[#FAFBFE] px-3 py-4 text-center">
            <StickyNote className="h-4 w-4 text-[#3867F5]" aria-hidden="true" />
            <p className="mt-1.5 text-[10px] font-semibold text-[#344054]">Markdown preview</p>
            <p className="mt-1 text-[9.5px] leading-relaxed text-[#566277]">
              Formatting appears here as you write. Empty notes show an empty-preview placeholder.
            </p>
          </div>
        </div>
      </div>
    </PreviewChrome>
  );
}

export function CitationsPreview() {
  return (
    <PreviewChrome
      label="AWORK.RE · Citation Manager"
      ariaLabel="Illustrative Citation Manager interface with DOI lookup, metadata fields, four citation style labels, and an empty formatted references panel."
    >
      <div className="grid gap-2.5 sm:grid-cols-[1fr_1.05fr]">
        <div className={previewCard}>
          <p className={previewTitle}>Paper Metadata &amp; DOI Lookup</p>
          <div className="mt-2 flex gap-1.5">
            <div className={`${previewField} min-w-0 flex-1`}>Lookup DOI</div>
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4F0] bg-white px-2 py-1.5 text-[9.5px] font-semibold text-[#344054]">
              <Search className="h-2.5 w-2.5" aria-hidden="true" />
              Lookup DOI
            </span>
          </div>
          <div className={`${previewField} mt-2`}>Or load from Paper Library</div>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {['Title', 'Authors', 'Publication Year', 'Journal / Venue', 'DOI', 'URL'].map(
              (field) => (
                <div key={field} className="rounded-md border border-[#E5EAF2] bg-[#FAFBFE] px-2 py-1.5">
                  <p className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-[#68748A]">
                    {field}
                  </p>
                  <p className="mt-1 h-1.5 w-3/4 rounded bg-[#E7EDF5]" />
                </div>
              )
            )}
          </div>
          <span className={`${previewButton} mt-2 w-full py-1.5`}>
            <Quote className="h-3 w-3" aria-hidden="true" />
            Generate Citations
          </span>
        </div>

        <div className={previewCard}>
          <div className="flex items-center justify-between gap-2">
            <p className={previewTitle}>Formatted References</p>
            <span className="rounded-md border border-[#DCE4F0] px-1.5 py-0.5 text-[9px] text-[#566277]">
              Export .txt
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1">
            {['APA7', 'MLA9', 'IEEE', 'CHICAGO'].map((style) => (
              <span key={style} className={previewChipActive}>
                {style}
              </span>
            ))}
          </div>
          <div className="mt-2.5 rounded-lg border border-dashed border-[#C9D6EA] bg-[#FAFBFE] px-3 py-5 text-center">
            <Quote className="mx-auto h-4 w-4 text-[#3867F5]" aria-hidden="true" />
            <p className="mt-1.5 text-[10px] font-semibold text-[#344054]">
              Enter metadata or look up a DOI
            </p>
            <p className="mt-1 text-[9.5px] leading-relaxed text-[#566277]">
              Four citation styles will appear here, each ready to copy.
            </p>
          </div>
          <div className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-[#F4E3B8] bg-[#FFF9EC] px-2.5 py-2 text-[9.5px] leading-relaxed text-[#7A5612]">
            <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
            Missing metadata is flagged. Missing fields are marked rather than fabricated.
          </div>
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

      <div className="grid gap-2.5 sm:grid-cols-[1fr_1fr]">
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

export function EvidencePreview() {
  return (
    <PreviewChrome
      label="AWORK.RE · AI Research Assistant · Evidence Mode"
      ariaLabel="Illustrative AI Assistant in Evidence Mode, showing a question box, placeholder source-card fields, and an explanation that insufficient evidence or unavailable local AI is surfaced explicitly. No sample sources are shown."
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EDF3FF] text-[#3867F5]">
            <Bot className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div>
            <p className={previewTitle}>AI Research Assistant</p>
            <p className="text-[9.5px] text-[#566277]">Source-first research assistance</p>
          </div>
        </div>
        <div className="flex gap-1">
          <span className={previewChip}>General Mode</span>
          <span className={previewChipActive}>
            <ShieldCheck className="h-2.5 w-2.5" aria-hidden="true" />
            Evidence Mode
          </span>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-[0.9fr_1.1fr]">
        <div className={previewCard}>
          <p className={previewLabel}>Ask with Evidence Mode on</p>
          <div className="mt-2 rounded-lg border border-[#DCE4F0] bg-white px-2.5 py-2 text-[10px] leading-relaxed text-[#68748A]">
            Ask a research question…
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            <span className={previewChip}>Attach saved paper</span>
            <span className={previewChip}>Attach PDF text</span>
          </div>
          <div className="mt-2 flex items-center justify-between rounded-lg bg-[#EDF3FF] px-2.5 py-2">
            <span className="text-[9.5px] font-medium text-[#2447B8]">
              Retrieval + optional local AI
            </span>
            <span className="rounded-md bg-[#3867F5] px-2 py-1 text-[9.5px] font-semibold text-white">
              Send
            </span>
          </div>
        </div>

        <div className={previewCard}>
          <div className="flex items-center justify-between gap-2">
            <p className={previewLabel}>Source Cards</p>
            <span className="rounded-md border border-[#DCE4F0] px-1.5 py-0.5 text-[9px] text-[#566277]">
              No sample sources
            </span>
          </div>
          <div className="mt-2 rounded-lg border border-dashed border-[#C9D6EA] bg-[#FAFBFE] p-2.5">
            <div className="flex items-start gap-2">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EDF3FF] text-[#3867F5]">
                <FileText className="h-3 w-3" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-[10px] font-semibold text-[#344054]">
                  Retrieved source metadata appears here
                </p>
                <p className="text-[9.5px] leading-relaxed text-[#566277]">
                  Title · Authors · Date · DOI / URL · Verification status · Evidence excerpt
                </p>
              </div>
            </div>
          </div>
          <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-[#F4E3B8] bg-[#FFF9EC] px-2.5 py-2 text-[9.5px] leading-relaxed text-[#7A5612]">
            <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
            If evidence is insufficient, the reply says so and shows what was retrieved. If local AI
            is unavailable, it says that too — not that source retrieval failed.
          </div>
        </div>
      </div>
    </PreviewChrome>
  );
}

export function GeneralAiPreview() {
  return (
    <PreviewChrome
      label="AWORK.RE · AI Research Assistant · General Mode"
      ariaLabel="Illustrative AI Assistant in General Mode, showing a prompt field, a response placeholder labelled as an AI-generated suggestion rather than verified evidence, and an unavailable-state note."
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EDF3FF] text-[#3867F5]">
            <Bot className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div>
            <p className={previewTitle}>AI Research Assistant</p>
            <p className="text-[9.5px] text-[#566277]">General suggestions with context</p>
          </div>
        </div>
        <div className="flex gap-1">
          <span className={previewChipActive}>General Mode</span>
          <span className={previewChip}>Evidence Mode</span>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-[0.9fr_1.1fr]">
        <div className={previewCard}>
          <p className={previewLabel}>Prompt</p>
          <div className="mt-2 rounded-lg border border-[#DCE4F0] bg-white px-2.5 py-2 text-[10px] leading-relaxed text-[#68748A]">
            Ask about your research context…
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            <span className={previewChip}>Optional context</span>
            <span className={previewChip}>Suggested prompts</span>
          </div>
          <div className="mt-2 rounded-lg border border-[#DCE4F0] bg-[#FAFBFE] px-2.5 py-2 text-[9.5px] leading-relaxed text-[#566277]">
            Use General Mode for brainstorming, explanations, or outline ideas — not for verified
            factual claims.
          </div>
        </div>

        <div className={previewCard}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={previewLabel}>Assistant Reply</p>
            <span className="inline-flex items-center gap-1 rounded-md border border-[#F4E3B8] bg-[#FFF9EC] px-1.5 py-0.5 text-[9px] font-semibold text-[#7A5612]">
              <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
              Not verified evidence
            </span>
          </div>
          <div className="mt-2 space-y-1.5 rounded-lg border border-dashed border-[#C9D6EA] bg-[#FAFBFE] p-2.5">
            <p className="text-[10px] font-semibold text-[#344054]">
              General Mode — AI-generated suggestion
            </p>
            <span className="block h-1.5 w-11/12 rounded bg-[#E7EDF5]" />
            <span className="block h-1.5 w-4/5 rounded bg-[#E7EDF5]" />
            <span className="block h-1.5 w-2/3 rounded bg-[#E7EDF5]" />
            <p className="pt-1 text-[9.5px] leading-relaxed text-[#566277]">
              Replies are suggestions to check against sources, not evidence-backed claims.
            </p>
          </div>
          <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-[#DCE4F0] bg-[#F8FAFD] px-2.5 py-2 text-[9.5px] leading-relaxed text-[#566277]">
            <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-[#7A5612]" aria-hidden="true" />
            <span>
              <span className="font-semibold text-[#344054]">Local AI Unavailable:</span> if local AI
              is not running, the assistant says so and the rest of the workspace keeps working.
            </span>
          </div>
        </div>
      </div>
    </PreviewChrome>
  );
}
