import {
  AlertTriangle,
  BookOpen,
  Bot,
  Check,
  FileText,
  FolderKanban,
  Search,
  ShieldCheck,
  StickyNote,
} from 'lucide-react';
import type { FeaturePreviewKind } from '../content';

interface FeatureMiniPreviewProps {
  kind: FeaturePreviewKind;
  featureName: string;
}

const miniCard = 'rounded-lg border border-[#E5EAF2] bg-white p-2';
const miniChip =
  'inline-flex items-center gap-1 rounded-md border border-[#DCE4F0] bg-white px-1.5 py-0.5 text-[8.5px] font-medium text-[#475467]';
const miniChipActive =
  'inline-flex items-center gap-1 rounded-md border border-[#BCD0FF] bg-[#EDF3FF] px-1.5 py-0.5 text-[8.5px] font-semibold text-[#2447B8]';
const miniField =
  'flex items-center gap-1 rounded-md border border-[#DCE4F0] bg-white px-2 py-1 text-[8.5px] text-[#68748A]';

function MiniFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-[166px] overflow-hidden rounded-xl border border-[#DCE4F0] bg-[#F6F8FC]">
      <div className="flex h-6 items-center gap-1 border-b border-[#E5EAF2] bg-[#F8FAFD] px-2">
        <span className="h-1.5 w-1.5 rounded-full bg-[#D5DDEA]" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#D5DDEA]" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#D5DDEA]" />
        <span className="text-[8px] font-medium text-[#68748A]">AWORK.RE</span>
        <span className="ml-auto text-[7.5px] font-medium text-[#7A8699]">
          Illustrative UI preview
        </span>
      </div>
      <div className="p-2.5">{children}</div>
    </div>
  );
}

function MiniContent({ kind }: { kind: FeaturePreviewKind }) {
  switch (kind) {
    case 'discovery':
      return (
        <div className="space-y-2">
          <div className="flex gap-1">
            <div className={`${miniField} min-w-0 flex-1`}>
              <Search className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Search papers by title, topic…</span>
            </div>
            <span className="rounded-md bg-[#3867F5] px-1.5 py-1 text-[8.5px] font-semibold text-white">
              Search
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {['OpenAlex', 'Semantic Scholar', 'Crossref', 'arXiv'].map((provider) => (
              <span key={provider} className={miniChipActive}>
                <Check className="h-2 w-2" aria-hidden="true" />
                {provider}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap gap-1">
            <span className={miniChip}>Year</span>
            <span className={miniChip}>Author</span>
            <span className={miniChip}>Open access</span>
            <span className={miniChip}>Sort</span>
          </div>
          <div className="rounded-lg border border-dashed border-[#C9D6EA] bg-white/80 px-2 py-3 text-center">
            <p className="text-[9px] font-semibold text-[#344054]">Results appear after a real search</p>
            <p className="mt-0.5 text-[8.5px] text-[#68748A]">No sample papers shown</p>
          </div>
        </div>
      );
    case 'library':
      return (
        <div className="space-y-2">
          <div className={miniField}>
            <Search className="h-2.5 w-2.5" aria-hidden="true" />
            Search saved papers…
          </div>
          <div className="flex flex-wrap gap-1">
            <span className={miniChip}>By author</span>
            <span className={miniChip}>By topic or tag</span>
            <span className={miniChip}>Read</span>
            <span className={miniChip}>Important</span>
          </div>
          <div className={`${miniCard} py-3 text-center`}>
            <BookOpen className="mx-auto h-3.5 w-3.5 text-[#3867F5]" aria-hidden="true" />
            <p className="mt-1 text-[9px] font-semibold text-[#344054]">Your library is empty</p>
            <p className="mt-0.5 text-[8.5px] text-[#68748A]">Save a paper from Discovery</p>
          </div>
        </div>
      );
    case 'pdf':
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-md border border-[#E5EAF2] bg-white px-2 py-1 text-[8.5px] text-[#566277]">
            <span>PDF Reader</span>
            <span className="rounded bg-[#3867F5] px-1.5 py-0.5 font-semibold text-white">Upload PDF</span>
          </div>
          <div className="grid grid-cols-[1.1fr_0.9fr] gap-1.5">
            <div className="flex h-[78px] items-center justify-center rounded-md border border-[#DCE4F0] bg-white">
              <div className="w-10 space-y-1">
                <span className="block h-1 w-full rounded bg-[#DDE5F1]" />
                <span className="block h-1 w-4/5 rounded bg-[#DDE5F1]" />
                <span className="block h-1 w-full rounded bg-[#DDE5F1]" />
                <span className="block h-1 w-3/5 rounded bg-[#DDE5F1]" />
                <span className="block h-1 w-5/6 rounded bg-[#DDE5F1]" />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className={`${miniCard} p-1.5`}>
                <p className="text-[8px] font-semibold text-[#344054]">Page navigation</p>
                <p className="text-[8px] text-[#68748A]">Zoom · text search</p>
              </div>
              <div className={`${miniCard} p-1.5`}>
                <p className="text-[8px] font-semibold text-[#344054]">Metadata</p>
                <p className="text-[8px] text-[#68748A]">Unavailable when missing</p>
              </div>
            </div>
          </div>
          <p className="text-[8px] text-[#68748A]">Session-only · no text highlighting</p>
        </div>
      );
    case 'analysis':
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-semibold text-[#172033]">Structured Breakdown</span>
            <span className="rounded border border-[#DCE4F0] bg-white px-1 py-0.5 text-[8px] text-[#68748A]">
              No analysis
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {['Problem', 'Methodology', 'Dataset', 'Findings', 'Limitations', 'Keywords'].map(
              (section) => (
                <span key={section} className={miniChip}>
                  {section}
                </span>
              )
            )}
          </div>
          <div className="flex items-center gap-1.5 rounded-md border border-[#F4E3B8] bg-[#FFF9EC] px-2 py-1.5 text-[8.5px] leading-snug text-[#7A5612]">
            <AlertTriangle className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
            Missing sections are flagged, not invented.
          </div>
          <div className="flex gap-1">
            <span className="rounded-md bg-[#3867F5] px-2 py-1 text-[8.5px] font-semibold text-white">
              Analyze Paper
            </span>
            <span className={miniChip}>Export .md</span>
          </div>
        </div>
      );
    case 'compare':
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-semibold text-[#172033]">Select Papers (0/5)</span>
            <span className="text-[8px] text-[#68748A]">2–5 papers</span>
          </div>
          <div className="overflow-hidden rounded-md border border-[#E5EAF2] bg-white">
            <div className="grid grid-cols-3 gap-1 bg-[#F8FAFD] px-2 py-1 text-[8px] font-semibold text-[#566277]">
              <span>Field</span>
              <span>Paper A</span>
              <span>Paper B</span>
            </div>
            {['Authors', 'Year', 'Source', 'Abstract'].map((field) => (
              <div
                key={field}
                className="grid grid-cols-3 gap-1 border-t border-[#EEF2F8] px-2 py-1 text-[8px] text-[#68748A]"
              >
                <span className="font-medium text-[#475467]">{field}</span>
                <span>—</span>
                <span>—</span>
              </div>
            ))}
          </div>
          <p className="text-[8px] text-[#68748A]">AI synthesis requires optional local AI</p>
        </div>
      );
    case 'projects':
      return (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1">
            {['Planning', 'Literature Review', 'Analysis', 'Completed'].map((status) => (
              <span key={status} className={miniChip}>
                {status}
              </span>
            ))}
          </div>
          <div className={`${miniCard} py-3 text-center`}>
            <FolderKanban className="mx-auto h-3.5 w-3.5 text-[#3867F5]" aria-hidden="true" />
            <p className="mt-1 text-[9px] font-semibold text-[#344054]">No research projects yet</p>
            <p className="mt-0.5 text-[8.5px] text-[#68748A]">Track objectives and progress</p>
          </div>
          <div className="flex flex-wrap gap-1">
            <span className={miniChip}>Research questions</span>
            <span className={miniChip}>Keywords</span>
            <span className={miniChip}>Progress</span>
          </div>
        </div>
      );
    case 'notes':
      return (
        <div className="grid h-[126px] grid-cols-2 gap-1.5">
          <div className={`${miniCard} flex flex-col p-1.5`}>
            <div className="flex items-center justify-between">
              <span className="text-[8px] font-semibold text-[#344054]">Editor</span>
              <span className="rounded bg-[#F0FAF4] px-1 py-0.5 text-[7px] font-semibold text-[#1F6B43]">
                Saved
              </span>
            </div>
            <span className="mt-1.5 rounded border border-[#E5EAF2] px-1.5 py-1 text-[8px] text-[#68748A]">
              Note Title
            </span>
            <div className="mt-1.5 flex-1 rounded border border-[#E5EAF2] px-1.5 py-1 font-mono text-[7.5px] leading-relaxed text-[#68748A]">
              Write your research notes in Markdown…
            </div>
          </div>
          <div className={`${miniCard} flex flex-col p-1.5`}>
            <span className="text-[8px] font-semibold text-[#344054]">Preview</span>
            <div className="mt-1.5 flex flex-1 flex-col items-center justify-center rounded border border-dashed border-[#C9D6EA] bg-[#FAFBFE] text-center">
              <StickyNote className="h-3 w-3 text-[#3867F5]" aria-hidden="true" />
              <p className="mt-0.5 px-1 text-[7.5px] text-[#68748A]">Markdown preview</p>
            </div>
          </div>
        </div>
      );
    case 'citations':
      return (
        <div className="space-y-2">
          <div className="flex gap-1">
            <div className={`${miniField} min-w-0 flex-1`}>Lookup DOI</div>
            <span className={miniChip}>Lookup</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {['APA7', 'MLA9', 'IEEE', 'CHICAGO'].map((style) => (
              <span key={style} className={miniChipActive}>
                {style}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-1.5 rounded-md border border-[#F4E3B8] bg-[#FFF9EC] px-2 py-1.5 text-[8.5px] leading-snug text-[#7A5612]">
            <AlertTriangle className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
            Missing metadata is flagged, not fabricated.
          </div>
          <div className="flex gap-1">
            <span className="rounded-md bg-[#3867F5] px-2 py-1 text-[8.5px] font-semibold text-white">
              Generate Citations
            </span>
            <span className={miniChip}>Copy</span>
            <span className={miniChip}>Export .txt</span>
          </div>
        </div>
      );
    case 'report':
      return (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1">
            {['Abstract', 'Literature Review', 'Methodology', 'Findings', 'Limitations'].map(
              (section) => (
                <span key={section} className={miniChipActive}>
                  <Check className="h-2 w-2" aria-hidden="true" />
                  {section}
                </span>
              )
            )}
          </div>
          <div className={`${miniCard} flex items-center gap-2 py-2`}>
            <FileText className="h-3.5 w-3.5 shrink-0 text-[#3867F5]" aria-hidden="true" />
            <div>
              <p className="text-[8.5px] font-semibold text-[#344054]">Draft from selected inputs</p>
              <p className="text-[8px] text-[#68748A]">Edit every section before export</p>
            </div>
          </div>
          <div className="rounded-md border border-[#DCE4F0] bg-white px-2 py-1.5 text-[8px] leading-relaxed text-[#566277]">
            References (From Selected Paper Metadata)
          </div>
          <div className="flex gap-1">
            <span className="rounded-md bg-[#3867F5] px-2 py-1 text-[8.5px] font-semibold text-white">
              Generate Draft
            </span>
            <span className={miniChip}>Export Markdown</span>
          </div>
        </div>
      );
    case 'evidence':
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-[#172033]">
              <Bot className="h-3 w-3 text-[#3867F5]" aria-hidden="true" />
              AI Assistant
            </span>
            <span className={miniChipActive}>
              <ShieldCheck className="h-2 w-2" aria-hidden="true" />
              Evidence Mode
            </span>
          </div>
          <div className="rounded-md border border-dashed border-[#C9D6EA] bg-white p-2">
            <p className="text-[8.5px] font-semibold text-[#344054]">Source cards</p>
            <p className="mt-0.5 text-[8px] leading-relaxed text-[#68748A]">
              Metadata · evidence excerpt · claim links
            </p>
          </div>
          <div className="flex items-center gap-1.5 rounded-md border border-[#F4E3B8] bg-[#FFF9EC] px-2 py-1.5 text-[8px] leading-snug text-[#7A5612]">
            <AlertTriangle className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
            Insufficient evidence and unavailable AI are shown explicitly.
          </div>
        </div>
      );
    case 'general-ai':
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-[#172033]">
              <Bot className="h-3 w-3 text-[#3867F5]" aria-hidden="true" />
              AI Assistant
            </span>
            <span className={miniChipActive}>General Mode</span>
          </div>
          <div className={miniField}>Ask about your research context…</div>
          <div className="rounded-md border border-[#F4E3B8] bg-[#FFF9EC] px-2 py-1.5">
            <p className="text-[8px] font-semibold text-[#7A5612]">AI-generated suggestion</p>
            <div className="mt-1 space-y-1">
              <span className="block h-1 w-11/12 rounded bg-[#EADFC8]" />
              <span className="block h-1 w-3/4 rounded bg-[#EADFC8]" />
            </div>
          </div>
          <p className="text-[8px] leading-snug text-[#68748A]">
            Not verified evidence. Local AI is optional.
          </p>
        </div>
      );
    default:
      return null;
  }
}

export function FeatureMiniPreview({ kind, featureName }: FeatureMiniPreviewProps) {
  return (
    <div
      role="img"
      aria-label={`Illustrative interface preview for ${featureName}. No sample papers, citations, or search results are shown.`}
    >
      <MiniFrame>
        <MiniContent kind={kind} />
      </MiniFrame>
    </div>
  );
}
