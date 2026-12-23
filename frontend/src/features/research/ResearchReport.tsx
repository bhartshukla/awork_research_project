import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  FileJson,
  FileText,
  Info,
  Printer,
} from 'lucide-react';
import type {
  ExportFormat,
  GapAIFutureWorkInterpretation,
  GapCoverageFacet,
  GapFinding,
  GapPaperRecord,
  GapProviderStatus,
  GapQuestion,
  PublicResearchAnalysis,
} from '../../types';
import { exportResearchAnalysis, extractApiError } from '../../services/api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EvidenceExcerptCard } from './EvidenceExcerptCard';
import { GapFindingCard } from './GapFindingCard';
import {
  analysisLevelLabel,
  fullTextStatusLabel,
  providerName,
  providerStateLabel,
  providerStateVariant,
} from './providerMeta';
import {
  accessLabel,
  doiUrl,
  formatAuthors,
  formatProvenanceTime,
  safeExternalUrl,
} from './format';

const SECTION_LINKS = [
  { id: 'report-overview', label: 'Overview' },
  { id: 'report-landscape', label: 'Literature Landscape' },
  { id: 'report-themes', label: 'Research Themes' },
  { id: 'report-limitations', label: 'Limitations' },
  { id: 'report-future-directions', label: 'Future Directions' },
  { id: 'report-gaps', label: 'Potential Gaps' },
  { id: 'report-questions', label: 'Research Questions' },
  { id: 'report-evidence', label: 'Supporting Evidence' },
  { id: 'report-references', label: 'References' },
  { id: 'report-export', label: 'Export' },
];

function ReportSection({
  id,
  step,
  eyebrow,
  title,
  description,
  children,
  tone = 'default',
}: {
  id: string;
  step: string;
  eyebrow: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  tone?: 'default' | 'flagship';
}) {
  const shell =
    tone === 'flagship'
      ? 'rounded-2xl border border-[#B9C8F5] bg-gradient-to-b from-[#F4F7FF] via-white to-white p-5 shadow-[0_28px_70px_-44px_rgba(47,90,217,0.6)] sm:p-7'
      : 'rounded-2xl border border-[#E5EAF2] bg-white p-5 shadow-[0_14px_38px_-32px_rgba(16,27,53,0.45)] sm:p-7';

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={`scroll-mt-24 ${shell}`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold tabular-nums ${
            tone === 'flagship'
              ? 'bg-[#3867F5] text-white'
              : 'bg-[#EEF2FF] text-[#2F5AD9]'
          }`}
          aria-hidden="true"
        >
          {step}
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2F5AD9]">
            {eyebrow}
          </p>
          <h2
            id={`${id}-heading`}
            className="mt-1 text-[clamp(1.25rem,2.2vw,1.6rem)] font-semibold tracking-[-0.03em] text-[#101B35]"
          >
            {title}
          </h2>
          {description && (
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475467]">{description}</p>
          )}
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-[#CBD6E6] bg-[#FAFBFE] px-4 py-4 text-sm leading-relaxed text-[#566277]">
      {children}
    </p>
  );
}

function ExternalAnchor({
  href,
  children,
  className = '',
}: {
  href: string | null;
  children: ReactNode;
  className?: string;
}) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex items-center gap-1 font-medium text-[#2F5AD9] hover:underline ${className}`}
    >
      {children}
      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
    </a>
  );
}

function statusMeta(result: PublicResearchAnalysis): {
  label: string;
  variant: 'green' | 'blue' | 'amber' | 'red' | 'neutral';
  detail: string;
} {
  if (result.status === 'failed') {
    return {
      label: 'Analysis failed before completion',
      variant: 'red',
      detail:
        result.evidence_status_message ||
        'The analysis failed before completion. No findings were produced.',
    };
  }
  if (result.status === 'partial') {
    return {
      label: 'Partial results',
      variant: 'amber',
      detail:
        result.evidence_status_message ||
        'One or more academic sources were unavailable. Results cover only the papers that were retrieved.',
    };
  }
  if (result.status === 'no_results') {
    return {
      label: 'No papers retrieved',
      variant: 'amber',
      detail:
        result.evidence_status_message ||
        'No papers were retrieved for this topic and filter combination. No findings are inferred.',
    };
  }
  if (result.gaps.length > 0) {
    return {
      label: 'Analysis completed',
      variant: 'blue',
      detail:
        result.evidence_status_message ||
        'Evidence-backed potential gaps were derived from the retrieved corpus only.',
    };
  }
  return {
    label: 'Analysis completed',
    variant: 'neutral',
    detail:
      result.evidence_status_message ||
      'No evidence-backed potential gaps were generated for the retrieved corpus.',
  };
}

function ProviderStatusRow({ provider }: { provider: GapProviderStatus }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-[#E5EAF2] bg-[#FAFBFE] px-3.5 py-2.5">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#172033]">
          {provider.name || providerName(provider.id)}
        </p>
        <p className="mt-0.5 text-xs leading-relaxed text-[#566277]">{provider.message}</p>
      </div>
      <Badge variant={providerStateVariant(provider.state)} title={provider.state}>
        {providerStateLabel(provider)}
      </Badge>
    </li>
  );
}

function CoverageFacetList({
  title,
  facets,
  total,
}: {
  title: string;
  facets: GapCoverageFacet[];
  total: number;
}) {
  if (!facets || facets.length === 0) return null;
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wide text-[#566277]">{title}</h4>
      <div className="mt-2 flex flex-wrap gap-2">
        {facets.map((facet) => (
          <span
            key={facet.id}
            title={`${facet.explanation || facet.basis} · Paper IDs: ${
              facet.paper_ids.join(', ') || 'none'
            }`}
            className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-[#E5EAF2] bg-white px-2.5 py-1.5 text-xs text-[#334155]"
          >
            <span className="font-medium">{facet.label}</span>
            <span className="text-[#566277]">
              {facet.paper_count}/{total} retrieved paper(s)
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

function PaperRecordCard({ paper }: { paper: GapPaperRecord }) {
  const doiLink = doiUrl(paper.doi);
  const sourceLink = safeExternalUrl(paper.url);
  const pdfLink = safeExternalUrl(paper.pdf_url);

  return (
    <article
      data-testid="paper-record"
      className="rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] p-4"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="neutral">{analysisLevelLabel(paper.analysis_level)}</Badge>
        {paper.is_open_access && <Badge variant="green">Open access</Badge>}
        {paper.full_text_status && paper.full_text_status !== 'retrieved' && (
          <Badge variant="neutral">Full text: {fullTextStatusLabel(paper.full_text_status)}</Badge>
        )}
        {paper.publication_year != null && (
          <span className="text-xs font-medium text-[#566277]">{paper.publication_year}</span>
        )}
      </div>

      <h3 className="mt-2 text-[15px] font-semibold leading-snug text-[#101B35]">
        {paper.title || 'Untitled work'}
      </h3>
      <p className="mt-1 text-xs text-[#566277]">
        {formatAuthors(paper.authors)}
        {paper.journal ? ` · ${paper.journal}` : ''}
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
        <ExternalAnchor href={doiLink}>DOI: {paper.doi}</ExternalAnchor>
        <ExternalAnchor href={sourceLink}>Source record</ExternalAnchor>
        <ExternalAnchor href={pdfLink}>PDF</ExternalAnchor>
        <span className="text-[#566277]">
          Providers:{' '}
          {paper.providers.length > 0 ? paper.providers.map(providerName).join(', ') : 'unknown'}
        </span>
        {paper.citation_count != null && (
          <span className="text-[#566277]">Citations: {paper.citation_count}</span>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#566277]">
        <span>Paper ID: {paper.id}</span>
        {paper.evidence_count > 0 && (
          <span className="font-medium text-[#1F3F9E]">
            {paper.evidence_count} evidence excerpt(s) attached
          </span>
        )}
        {paper.topics.length > 0 && <span>Topics: {paper.topics.join(', ')}</span>}
      </div>

      {paper.abstract && paper.abstract_available && (
        <details className="mt-2.5 rounded-lg border border-[#E5EAF2] bg-white px-3 py-2">
          <summary className="cursor-pointer text-xs font-semibold text-[#334155]">
            Show retrieved abstract
          </summary>
          <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-[#475467]">
            {paper.abstract}
          </p>
        </details>
      )}
    </article>
  );
}

function AIFutureWorkNotes({ items }: { items: GapAIFutureWorkInterpretation[] }) {
  if (items.length === 0) return null;
  return (
    <div className="mt-5 space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-[#566277]">
        AI-assisted future-work interpretations (verify against cited evidence)
      </h3>
      {items.map((item) => (
        <article
          key={item.id}
          className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="amber">AI-assisted interpretation</Badge>
            {item.matched_terms.length > 0 && (
              <span className="text-xs text-[#566277]">
                Matched terms: {item.matched_terms.join(', ')}
              </span>
            )}
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#334155]">{item.interpretation}</p>
          {item.paper_ids.length > 0 && (
            <p className="mt-1.5 text-xs text-[#566277]">
              Cited paper records: {item.paper_ids.join(', ')}
            </p>
          )}
          {item.evidence.length > 0 && (
            <div className="mt-2 space-y-2">
              {item.evidence.map((evidence, index) => (
                <EvidenceExcerptCard key={`${evidence.id}-${index}`} evidence={evidence} />
              ))}
            </div>
          )}
          <p className="mt-2 text-xs italic leading-relaxed text-[#566277]">{item.disclaimer}</p>
        </article>
      ))}
    </div>
  );
}

function QuestionCard({ question }: { question: GapQuestion }) {
  return (
    <article
      data-testid="research-question"
      className="rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] p-4"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant={question.ai_assisted ? 'amber' : 'blue'}>{question.label}</Badge>
        <Badge variant="neutral">
          {question.ai_assisted
            ? 'AI-assisted suggestion (verify against cited evidence)'
            : 'Deterministic evidence analysis'}
        </Badge>
      </div>
      <h3 className="mt-2.5 text-[15px] font-semibold leading-snug text-[#101B35]">
        {question.question}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-[#475467]">{question.rationale}</p>
      {question.paper_ids.length > 0 && (
        <p className="mt-1.5 text-xs text-[#566277]">
          Supporting paper records: {question.paper_ids.join(', ')}
        </p>
      )}
      {question.evidence.length > 0 ? (
        <div className="mt-3 space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-[#566277]">
            Linked evidence ({question.evidence.length})
          </h4>
          {question.evidence.map((evidence, index) => (
            <EvidenceExcerptCard key={`${evidence.id}-${index}`} evidence={evidence} />
          ))}
        </div>
      ) : (
        <p className="mt-3 text-xs italic text-[#566277]">
          No evidence excerpt is linked to this question; treat it as unsupported.
        </p>
      )}
      <p className="mt-2.5 text-xs italic leading-relaxed text-[#566277]">{question.disclaimer}</p>
    </article>
  );
}

interface ReferenceItem {
  key: string;
  paper: GapPaperRecord;
  citation: string;
}

function buildReferences(papers: GapPaperRecord[]): ReferenceItem[] {
  const withEvidence = papers.filter((paper) => paper.evidence_count > 0);
  const withoutEvidence = papers.filter((paper) => paper.evidence_count === 0);
  return [...withEvidence, ...withoutEvidence].map((paper, index) => {
    const authors = formatAuthors(paper.authors);
    const year = paper.publication_year != null ? String(paper.publication_year) : 'n.d.';
    const title = paper.title || 'Untitled work';
    const venue = paper.journal ? ` ${paper.journal}.` : '';
    const doi = paper.doi ? ` ${doiUrl(paper.doi) || paper.doi}` : '';
    return {
      key: `R${index + 1}`,
      paper,
      citation: `${authors} (${year}). ${title}.${venue}${doi}`,
    };
  });
}

function ExportPanel({
  analysisId,
  sessionToken,
}: {
  analysisId: string;
  sessionToken: string;
}) {
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const [error, setError] = useState<string | null>(null);

  const shortId = analysisId.slice(0, 8);

  const download = async (format: ExportFormat) => {
    setBusy(format);
    setError(null);
    try {
      const blob = await exportResearchAnalysis(analysisId, sessionToken, format);
      const extension = format === 'json' ? 'json' : 'md';
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `awork-research-report-${shortId}.${extension}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(extractApiError(err, 'The report could not be exported. Please try again.'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <div className="grid gap-3 md:grid-cols-3">
        <div className="flex flex-col rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#101B35]">
            <FileText className="h-4 w-4 text-[#3867F5]" aria-hidden="true" />
            Markdown report
          </div>
          <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#566277]">
            Structured .md file with coverage, themes, limitations, future directions, potential
            gaps, questions, evidence excerpts and references.
          </p>
          <Button
            variant="outline"
            className="mt-3"
            loading={busy === 'markdown'}
            disabled={busy !== null}
            icon={<Download className="h-4 w-4" aria-hidden="true" />}
            onClick={() => download('markdown')}
          >
            Download Markdown
          </Button>
        </div>

        <div className="flex flex-col rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#101B35]">
            <FileJson className="h-4 w-4 text-[#3867F5]" aria-hidden="true" />
            JSON report
          </div>
          <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#566277]">
            Machine-readable export of the analysis with corpus coverage, provenance, evidence
            excerpts and retrieved references.
          </p>
          <Button
            variant="outline"
            className="mt-3"
            loading={busy === 'json'}
            disabled={busy !== null}
            icon={<Download className="h-4 w-4" aria-hidden="true" />}
            onClick={() => download('json')}
          >
            Download JSON
          </Button>
        </div>

        <div className="flex flex-col rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#101B35]">
            <Printer className="h-4 w-4 text-[#3867F5]" aria-hidden="true" />
            PDF (browser print)
          </div>
          <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#566277]">
            Uses your browser&apos;s print dialog. Choose &quot;Save as PDF&quot;. Collapsed gap
            evidence is included automatically when printing.
          </p>
          <Button
            variant="outline"
            className="mt-3"
            icon={<Printer className="h-4 w-4" aria-hidden="true" />}
            onClick={() => window.print()}
          >
            Print / Save as PDF
          </Button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
        >
          {error}
        </p>
      )}

      <p className="mt-3 text-xs leading-relaxed text-[#566277]">
        Exports are generated from this retrieved analysis only. References come from retrieved
        paper metadata; nothing is fabricated. Do not submit sensitive information.
      </p>
    </div>
  );
}

export function ResearchReport({
  result,
  analysisId,
  sessionToken,
}: {
  result: PublicResearchAnalysis;
  analysisId: string;
  sessionToken: string;
}) {
  const meta = statusMeta(result);
  const coverage = result.coverage;
  const coverageAnalysis = result.coverage_analysis;
  const papersById: Record<string, GapPaperRecord> = {};
  for (const paper of result.papers) papersById[paper.id] = paper;
  const references = buildReferences(result.papers);
  const corpusSize = coverage.corpus_size ?? result.papers.length;
  const ai = result.ai;
  const aiLabel = !ai.requested
    ? 'Optional local AI synthesis was not requested; deterministic evidence analysis only.'
    : ai.used
      ? `Optional local AI synthesis used (model: ${ai.model || 'local model'}). Outputs are validated against cited excerpts and labelled AI-assisted.`
      : `Optional local AI synthesis was requested (model: ${ai.model || 'local model'}) but was not used: ${ai.details || ai.status}.`;

  const stats: { label: string; value: number }[] = [
    { label: 'Unique retrieved papers', value: corpusSize },
    { label: 'Full text analysed', value: coverage.papers_full_text_retrieved ?? 0 },
    { label: 'Abstract-only records', value: coverage.papers_abstract_only ?? 0 },
    { label: 'Metadata-only records', value: coverage.papers_metadata_only ?? 0 },
    { label: 'Open-access records', value: coverage.open_access_papers ?? 0 },
    { label: 'Evidence excerpts extracted', value: coverage.evidence_total ?? 0 },
    { label: 'Author-reported limitation excerpts', value: coverage.limitation_excerpts ?? 0 },
    { label: 'Author-reported future-work excerpts', value: coverage.future_work_excerpts ?? 0 },
  ];

  return (
    <div className="space-y-6" data-testid="research-report">
      {/* Report header */}
      <div className="rounded-2xl border border-[#DCE4F0] bg-white p-5 shadow-[0_14px_38px_-30px_rgba(16,27,53,0.5)] sm:p-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2F5AD9]">
              Research intelligence report
            </p>
            <h2 className="mt-2 text-[clamp(1.5rem,2.8vw,2.1rem)] font-semibold leading-tight tracking-[-0.035em] text-[#101B35]">
              {result.request.topic}
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge variant={meta.variant}>{meta.label}</Badge>
              <Badge variant={result.gaps.length > 0 ? 'blue' : 'neutral'}>
                {result.gaps.length} potential gap candidate(s)
              </Badge>
              <Badge variant="neutral">{corpusSize} retrieved paper(s)</Badge>
              {result.gaps.some((gap) => gap.ai_assisted) && (
                <Badge variant="amber">Includes AI-assisted synthesis (verify)</Badge>
              )}
            </div>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#475467]">{meta.detail}</p>
          </div>
          <div className="no-print flex flex-wrap gap-2 lg:shrink-0">
            <a
              href="#report-gaps"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#3867F5] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2F5AD9]"
            >
              View potential gaps
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        <nav
          aria-label="Report sections"
          className="no-print mt-5 flex flex-wrap gap-1.5 border-t border-[#E5EAF2] pt-4"
        >
          {SECTION_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              className="rounded-md px-2.5 py-1.5 text-xs font-medium text-[#475467] transition-colors hover:bg-[#F6F8FC] hover:text-[#101B35]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 border-t border-[#E5EAF2] pt-4 text-xs text-[#566277]">
          <span>
            Retrieved: <span className="font-medium text-[#334155]">{formatProvenanceTime(result.retrieved_at)}</span>
          </span>
          <span>
            Analysis completed:{' '}
            <span className="font-medium text-[#334155]">
              {formatProvenanceTime(result.completed_at)}
            </span>
          </span>
          <span>
            Analysis ID: <span className="font-medium text-[#334155]">{result.id}</span>
          </span>
        </div>
      </div>

      {/* 1. Overview */}
      <ReportSection
        id="report-overview"
        step="01"
        eyebrow="Overview"
        title="Research topic overview and corpus coverage"
        description="What was asked, which sources responded, and exactly how much of the literature the analysis could actually read."
      >
        <div className="space-y-5">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#566277]">
                Research topic
              </p>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#172033]">
                {result.request.topic}
              </p>
              {result.request.research_question && (
                <>
                  <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-[#566277]">
                    Research question
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[#334155]">
                    {result.request.research_question}
                  </p>
                </>
              )}
              <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 text-xs text-[#566277] sm:grid-cols-2">
                {result.request.domain && (
                  <div>
                    <dt className="inline font-medium text-[#334155]">Discipline: </dt>
                    <dd className="inline">{result.request.domain}</dd>
                  </div>
                )}
                <div>
                  <dt className="inline font-medium text-[#334155]">Year range: </dt>
                  <dd className="inline">
                    {result.request.year_from ?? 'any'} to {result.request.year_to ?? 'any'}
                  </dd>
                </div>
                <div>
                  <dt className="inline font-medium text-[#334155]">Maximum papers: </dt>
                  <dd className="inline">{result.request.max_papers ?? 'not recorded'}</dd>
                </div>
                {result.request.keywords && result.request.keywords.length > 0 && (
                  <div className="sm:col-span-2">
                    <dt className="inline font-medium text-[#334155]">Keywords: </dt>
                    <dd className="inline">{result.request.keywords.join(', ')}</dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#566277]">
                Overview summary
              </p>
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#334155]">
                {result.overview || 'No overview summary was generated.'}
              </p>
              <p className="mt-3 rounded-lg border border-[#E5EAF2] bg-white px-3 py-2 text-xs leading-relaxed text-[#566277]">
                <Info className="mr-1 inline h-3.5 w-3.5 text-[#3867F5]" aria-hidden="true" />
                {result.corpus_note}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3 text-xs leading-relaxed text-amber-900">
            <p className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                <span className="font-semibold">Scope and limits:</span> Findings describe only the
                retrieved corpus ({corpusSize} unique paper(s)); they are not a global literature
                review and are not proof that a research gap is novel or that research is absent.
                Read and verify cited papers before relying on any finding.
              </span>
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#566277]">
              Corpus coverage
            </h3>
            <dl className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-[#E5EAF2] bg-white px-3.5 py-3"
                >
                  <dt className="text-[11px] leading-snug text-[#566277]">{stat.label}</dt>
                  <dd className="mt-1 text-xl font-semibold tabular-nums text-[#101B35]">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-xs leading-relaxed text-[#566277]">
              Evidence breakdown: {coverage.evidence_full_text ?? 0} full-text excerpt(s),{' '}
              {coverage.evidence_abstract ?? 0} abstract excerpt(s), {coverage.evidence_metadata ?? 0}{' '}
              metadata-level record(s). Publication years observed:{' '}
              {coverage.years_min != null || coverage.years_max != null
                ? `${coverage.years_min ?? 'not available'} to ${coverage.years_max ?? 'not available'}`
                : 'not available'}
              . Metadata-only records contribute to corpus counts and themes but never to
              excerpt-based findings.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#566277]">
              Academic source status
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#566277]">
              Providers requested:{' '}
              {result.providers_requested.length > 0
                ? result.providers_requested.map(providerName).join(', ')
                : 'not recorded'}
              . Available: {coverage.providers_available ?? 0}; failed:{' '}
              {coverage.providers_failed ?? 0}; not configured:{' '}
              {coverage.providers_not_configured ?? 0}.
            </p>
            {result.provider_errors.length > 0 && (
              <div className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900">
                <p className="font-semibold">Source failures reported for this analysis</p>
                <ul className="mt-1 space-y-1">
                  {result.provider_errors.map((error, index) => (
                    <li key={`${error.provider}-${index}`}>
                      {providerName(error.provider)}: {error.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {result.provider_statuses.length > 0 ? (
              <ul className="mt-2 space-y-2" data-testid="report-provider-statuses">
                {result.provider_statuses.map((provider) => (
                  <ProviderStatusRow key={provider.id} provider={provider} />
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-[#566277]">
                Per-provider status was not recorded for this analysis.
              </p>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#566277]">
              Observed coverage facets (retrieved corpus only)
            </h3>
            <div className="mt-2 space-y-3">
              <CoverageFacetList
                title="Topics"
                facets={coverageAnalysis.topics}
                total={coverageAnalysis.corpus_size || corpusSize}
              />
              <CoverageFacetList
                title="Methods detected"
                facets={coverageAnalysis.methods}
                total={coverageAnalysis.corpus_size || corpusSize}
              />
              <CoverageFacetList
                title="Datasets explicitly named"
                facets={coverageAnalysis.datasets}
                total={coverageAnalysis.corpus_size || corpusSize}
              />
              <CoverageFacetList
                title="Populations detected"
                facets={coverageAnalysis.populations}
                total={coverageAnalysis.corpus_size || corpusSize}
              />
              <CoverageFacetList
                title="Under-represented within the retrieved corpus"
                facets={coverageAnalysis.underrepresented_areas}
                total={coverageAnalysis.corpus_size || corpusSize}
              />
              {coverageAnalysis.publication_trends.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-[#566277]">
                    Publication-year distribution
                  </h4>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {coverageAnalysis.publication_trends.map((trend) => (
                      <span
                        key={trend.year}
                        className="rounded-lg border border-[#E5EAF2] bg-white px-2.5 py-1.5 text-xs text-[#334155]"
                      >
                        {trend.year}: {trend.paper_count} paper(s)
                      </span>
                    ))}
                  </div>
                  {coverageAnalysis.publication_trend_note && (
                    <p className="mt-1.5 text-xs text-[#566277]">
                      {coverageAnalysis.publication_trend_note}
                    </p>
                  )}
                </div>
              )}
              {(coverageAnalysis.note || coverageAnalysis.method_note) && (
                <p className="text-xs leading-relaxed text-[#566277]">
                  {coverageAnalysis.note}{' '}
                  {coverageAnalysis.method_note}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-[#E5EAF2] bg-[#FAFBFE] px-3.5 py-2.5 text-xs leading-relaxed text-[#566277]">
            <span className="font-semibold text-[#334155]">Optional AI synthesis:</span> {aiLabel}
            {ai.rejected_claims.length > 0 && (
              <span>
                {' '}
                {ai.rejected_claims.length} AI claim(s) were rejected because they could not be
                validated against cited excerpts.
              </span>
            )}
          </div>
        </div>
      </ReportSection>

      {/* 2. Literature Landscape */}
      <ReportSection
        id="report-landscape"
        step="02"
        eyebrow="Literature landscape"
        title="Retrieved papers"
        description="Real records retrieved from the academic sources for this topic. Access level labels show whether each paper was analysed as full text, abstract only, or metadata only."
      >
        {result.papers.length === 0 ? (
          <EmptyNote>
            No unique papers were retrieved for this topic and filter combination. Nothing is
            inferred without retrieved evidence — try broader wording, removing year filters, or
            retrying later.
          </EmptyNote>
        ) : (
          <div className="space-y-3">
            {result.papers.map((paper) => (
              <PaperRecordCard key={paper.id} paper={paper} />
            ))}
          </div>
        )}
      </ReportSection>

      {/* 3. Research Themes */}
      <ReportSection
        id="report-themes"
        step="03"
        eyebrow="Research themes"
        title="Recurring themes observed in the retrieved corpus"
        description="Themes are derived deterministically from retrieved titles, abstracts and accessible texts. Paper counts refer to the retrieved corpus only."
      >
        {result.themes.length === 0 ? (
          <EmptyNote>
            No recurring research themes were detected in the retrieved metadata for this corpus.
          </EmptyNote>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {result.themes.map((theme) => (
              <article
                key={theme.id}
                data-testid="research-theme"
                className="rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#101B35]">{theme.label}</h3>
                  <Badge variant="blue">
                    {theme.paper_count}/{corpusSize} retrieved paper(s)
                  </Badge>
                </div>
                {theme.terms.length > 0 && (
                  <p className="mt-1.5 text-xs text-[#566277]">
                    Terms: {theme.terms.join(', ')}
                  </p>
                )}
                {theme.paper_ids.length > 0 && (
                  <p className="mt-1 break-all text-xs text-[#566277]">
                    Paper IDs: {theme.paper_ids.join(', ')}
                  </p>
                )}
                <p className="mt-1.5 text-xs italic text-[#566277]">Basis: {theme.basis}</p>
              </article>
            ))}
          </div>
        )}

        {result.ai_theme_interpretations.length > 0 && (
          <div className="mt-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#566277]">
              AI-assisted theme interpretations (verify against cited papers)
            </h3>
            {result.ai_theme_interpretations.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="amber">AI-assisted interpretation</Badge>
                  <span className="text-xs font-semibold text-[#334155]">{item.theme_label}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#334155]">{item.interpretation}</p>
                {item.paper_ids.length > 0 && (
                  <p className="mt-1.5 text-xs text-[#566277]">
                    Paper records: {item.paper_ids.join(', ')}
                  </p>
                )}
                <p className="mt-2 text-xs italic leading-relaxed text-[#566277]">
                  {item.disclaimer}
                </p>
              </article>
            ))}
          </div>
        )}
      </ReportSection>

      {/* 4. Research Limitations */}
      <ReportSection
        id="report-limitations"
        step="04"
        eyebrow="Research limitations"
        title="Author-reported limitations (verbatim excerpts)"
        description="Explicit limitation statements written by the authors of the retrieved papers. Each excerpt keeps its paper, section, access level and extraction provenance."
      >
        {result.limitations.length === 0 ? (
          <EmptyNote>
            No explicit author-reported limitation excerpts were extracted from the retrieved corpus.
            This does not mean the studies have no limitations — only that none were stated in the
            retrieved abstracts or accessible full texts using recognisable phrasing.
          </EmptyNote>
        ) : (
          <div className="space-y-3">
            {result.limitations.map((evidence, index) => (
              <EvidenceExcerptCard key={`${evidence.id}-${index}`} evidence={evidence} />
            ))}
          </div>
        )}
      </ReportSection>

      {/* 5. Future Directions */}
      <ReportSection
        id="report-future-directions"
        step="05"
        eyebrow="Future directions"
        title="Author-reported future research directions"
        description="Explicit calls for further research written by the authors of the retrieved papers. System observations and optional AI suggestions are kept separate below."
      >
        {result.future_work.length === 0 ? (
          <EmptyNote>
            No explicit author-reported future-work excerpts were extracted from the retrieved corpus.
          </EmptyNote>
        ) : (
          <div className="space-y-3">
            {result.future_work.map((evidence, index) => (
              <EvidenceExcerptCard key={`${evidence.id}-${index}`} evidence={evidence} />
            ))}
          </div>
        )}

        <AIFutureWorkNotes items={result.ai_future_work_interpretations} />
      </ReportSection>

      {/* 6. Potential Research Gaps — flagship */}
      <ReportSection
        id="report-gaps"
        step="06"
        eyebrow="Potential research gaps"
        title="Evidence-backed potential gaps in the retrieved literature"
        tone="flagship"
        description="The most important output of the analysis: candidate gaps derived from author-reported limitations and future work, coverage analysis, themes and mapped contradictory evidence. Every candidate expands to inspect its exact supporting excerpts and provenance."
      >
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge variant="blue">{result.gaps.length} candidate(s)</Badge>
          <Badge variant="neutral">
            {result.gaps.filter((gap) => !gap.ai_assisted).length} from deterministic evidence analysis
          </Badge>
          {result.gaps.some((gap) => gap.ai_assisted) && (
            <Badge variant="amber">
              {result.gaps.filter((gap) => gap.ai_assisted).length} AI-assisted (verify against cited evidence)
            </Badge>
          )}
        </div>

        <p className="mb-4 rounded-lg border border-[#C7D2FE] bg-white/80 px-3.5 py-2.5 text-xs leading-relaxed text-[#334155]">
          Every item is labelled <strong>&ldquo;Potential gap in the retrieved literature&rdquo;</strong>
          . A candidate gap is not proof that research is absent globally, and a missing candidate
          is not proof that no gap exists. Check coverage, confidence explanations and contradictory
          evidence for each item before using it.
        </p>

        {result.gaps.length === 0 ? (
          <EmptyNote>
            No evidence-backed potential gaps were generated for this retrieved corpus. This usually
            means too few explicit limitation or future-work excerpts were available, or coverage was
            too limited.{result.evidence_status_message ? ` ${result.evidence_status_message}` : ''}{' '}
            Insufficient evidence is not evidence that research gaps do not exist.
          </EmptyNote>
        ) : (
          <div className="space-y-4" data-testid="gap-findings-list">
            {result.gaps.map((gap: GapFinding, index: number) => (
              <GapFindingCard
                key={gap.id || index}
                finding={gap}
                index={index}
                papersById={papersById}
              />
            ))}
          </div>
        )}
      </ReportSection>

      {/* 7. Research Questions */}
      <ReportSection
        id="report-questions"
        step="07"
        eyebrow="Research questions"
        title="Suggested research questions linked to evidence"
        description="Questions are suggestions derived from evidence-backed potential gaps. Each links back to the paper records and excerpts that motivated it."
      >
        {result.questions.length === 0 ? (
          <EmptyNote>
            No evidence-linked research questions were generated because no evidence-backed
            potential gaps were found in the retrieved corpus. Questions are never produced without
            supporting evidence.
          </EmptyNote>
        ) : (
          <div className="space-y-3">
            {result.questions.map((question, index) => (
              <QuestionCard key={question.id || index} question={question} />
            ))}
          </div>
        )}
      </ReportSection>

      {/* 8. Supporting Evidence */}
      <ReportSection
        id="report-evidence"
        step="08"
        eyebrow="Supporting evidence"
        title="Evidence trail with verbatim excerpts"
        description="Every excerpt extracted from the retrieved corpus, with its paper, provider, section, access level, extraction method and timestamp. Excerpts are verbatim; page numbers are shown only when an exact PDF page text match exists."
      >
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge variant="blue">{result.evidence.length} excerpt(s)</Badge>
          <Badge variant="green">{coverage.evidence_full_text ?? 0} full text</Badge>
          <Badge variant="blue">{coverage.evidence_abstract ?? 0} abstract</Badge>
          <Badge variant="neutral">{coverage.evidence_metadata ?? 0} metadata</Badge>
        </div>
        {result.evidence.length === 0 ? (
          <EmptyNote>
            No evidence excerpts were extracted from the retrieved corpus. Findings are never
            fabricated when excerpts are unavailable.
          </EmptyNote>
        ) : (
          <div className="space-y-3">
            {result.evidence.map((evidence, index) => (
              <EvidenceExcerptCard key={`${evidence.id}-${index}`} evidence={evidence} />
            ))}
          </div>
        )}
      </ReportSection>

      {/* 9. References */}
      <ReportSection
        id="report-references"
        step="09"
        eyebrow="References"
        title="References from the retrieved corpus"
        description="References are formatted only from retrieved paper metadata. Records that appeared in supporting evidence are listed first. Missing author or year information is marked explicitly; nothing is completed or guessed."
      >
        {references.length === 0 ? (
          <EmptyNote>
            No papers were retrieved, so there are no references to list.
          </EmptyNote>
        ) : (
          <ol className="space-y-3">
            {references.map(({ key, paper, citation }) => {
              const doiLink = doiUrl(paper.doi);
              const sourceLink = safeExternalUrl(paper.url);
              const pdfLink = safeExternalUrl(paper.pdf_url);
              return (
                <li
                  key={key}
                  data-testid="reference-item"
                  className="rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] p-4"
                >
                  <p className="text-sm leading-relaxed text-[#172033]">
                    <span className="mr-1.5 font-semibold text-[#1F3F9E]">[{key}]</span>
                    {citation}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#566277]">
                    <ExternalAnchor href={doiLink}>DOI</ExternalAnchor>
                    <ExternalAnchor href={sourceLink}>Source</ExternalAnchor>
                    <ExternalAnchor href={pdfLink}>PDF</ExternalAnchor>
                    <span>
                      Access: {accessLabel(paper.analysis_level)} · Providers:{' '}
                      {paper.providers.length > 0
                        ? paper.providers.map(providerName).join(', ')
                        : 'unknown'}
                    </span>
                    <span>Paper ID: {paper.id}</span>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </ReportSection>

      {/* 10. Export */}
      <div className="no-print">
        <ReportSection
          id="report-export"
          step="10"
          eyebrow="Export"
          title="Export this research intelligence report"
          description="Download the report as Markdown or JSON, or print/save it as PDF from your browser. Exports contain only retrieved metadata, evidence and findings from this analysis."
        >
          <ExportPanel analysisId={analysisId} sessionToken={sessionToken} />
        </ReportSection>
      </div>

      <p className="flex items-start gap-2 rounded-xl border border-[#E5EAF2] bg-white px-4 py-3 text-xs leading-relaxed text-[#566277]">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3867F5]" aria-hidden="true" />
        <span>
          <span className="font-semibold text-[#334155]">Reminder:</span> This report describes
          only the retrieved corpus for this single analysis. It is not a systematic review, not
          proof of research absence, and not a substitute for reading the cited sources.
        </span>
      </p>
    </div>
  );
}
