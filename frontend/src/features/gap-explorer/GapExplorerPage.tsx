import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  ChevronRight,
  Compass,
  FileSearch,
  FileText,
  Filter,
  Info,
  Lightbulb,
  ListChecks,
  RefreshCw,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  createGapReport,
  extractApiError,
  getGapAnalysis,
  getGapProviderHealth,
  listGapAnalyses,
  refreshGapAnalysis,
  saveGapFindingsToNotes,
  startGapAnalysis,
} from '../../services/api';
import { useToast } from '../../context/ToastContext';
import type {
  GapAIStatus,
  GapAnalysisRequest,
  GapAnalysisResponse,
  GapAnalysisSummary,
  GapCoverageAnalysis,
  GapCoverageFacet,
  GapEvidenceExcerpt,
  GapFinding,
  GapPaperRecord,
  GapProviderHealth,
  GapProviderStatus,
  GapQuestion,
} from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Tabs } from '../../components/ui/Tabs';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/feedback/States';
import { EvidenceExcerptCard, EvidenceInspectorModal } from './GapEvidence';
import { accessLabel, formatProvenanceTime } from './format';

const DEFAULT_PROVIDERS = [
  'openalex',
  'semantic_scholar',
  'crossref',
  'arxiv',
  'europe_pmc',
  'pubmed',
  'doaj',
];

const PROVIDER_LABELS: Record<string, string> = {
  openalex: 'OpenAlex',
  semantic_scholar: 'Semantic Scholar',
  crossref: 'Crossref',
  arxiv: 'arXiv',
  europe_pmc: 'Europe PMC',
  pubmed: 'PubMed',
  core: 'CORE',
  doaj: 'DOAJ',
  unpaywall: 'Unpaywall',
};

const FALLBACK_OPTIONS: GapProviderStatus[] = DEFAULT_PROVIDERS.map((id) => ({
  id,
  name: PROVIDER_LABELS[id] || id,
  configured: true,
  state: 'not_checked',
  state_label: 'Not checked',
  message: 'Provider status has not been checked yet.',
}));

const STATUS_META: Record<string, { label: string; variant: 'green' | 'amber' | 'red' | 'neutral' | 'blue'; message: string }> = {
  completed: {
    label: 'Analysis completed',
    variant: 'green',
    message: 'Retrieval and evidence analysis finished for the observed retrieved corpus.',
  },
  partial: {
    label: 'Partial results',
    variant: 'amber',
    message:
      'Some selected providers were unavailable, rate limited or failed. Findings reflect only the papers that were actually retrieved.',
  },
  no_results: {
    label: 'No results',
    variant: 'blue',
    message: 'No papers matched the query in the selected providers. No gap findings were generated.',
  },
  failed: {
    label: 'Retrieval failed',
    variant: 'red',
    message: 'No papers could be retrieved from the selected providers. No gap findings were generated.',
  },
};

function providerLabel(provider: GapProviderStatus | string): string {
  if (typeof provider === 'string') return PROVIDER_LABELS[provider] || provider.replace(/_/g, ' ');
  return PROVIDER_LABELS[provider.id] || provider.name || provider.id;
}

function providerStateVariant(state: string): 'green' | 'amber' | 'red' | 'neutral' | 'blue' {
  switch (state) {
    case 'available':
      return 'green';
    case 'rate_limited':
    case 'temporarily_unavailable':
    case 'partial_results':
      return 'amber';
    case 'request_failed':
      return 'red';
    case 'no_results':
      return 'blue';
    default:
      return 'neutral';
  }
}

function providerStateLabel(provider: GapProviderStatus): string {
  if (provider.state_label) return provider.state_label;
  return provider.state.replace(/_/g, ' ');
}

function analysisLevelLabel(level: string): string {
  if (level === 'full_text') return 'Full text analysed';
  if (level === 'abstract') return 'Abstract analysed';
  return 'Metadata only';
}

function AIStatusBanner({ ai }: { ai: GapAIStatus }) {
  if (ai.status === 'not_requested') return null;

  let tone: 'green' | 'amber' | 'neutral' = 'neutral';
  let title = 'Local AI synthesis status';
  let detail = ai.details;

  if (ai.status === 'used') {
    tone = 'green';
    title = 'Local AI suggestions were validated against cited evidence';
    detail = `${ai.suggestion_count} gap suggestion(s), ${ai.question_count} question(s), ${
      ai.theme_interpretation_count ?? 0
    } theme interpretation(s) and ${
      ai.future_work_interpretation_count ?? 0
    } future-work interpretation(s) retained${
      ai.model ? ` (model: ${ai.model})` : ''
    }. ${ai.details}`.trim();
  } else if (ai.status === 'unavailable') {
    tone = 'amber';
    title = 'Local AI unavailable — deterministic evidence analysis is still shown';
  } else if (ai.status === 'invalid_response') {
    tone = 'amber';
    title = 'Local AI response was invalid and rejected — deterministic evidence analysis is still shown';
  } else if (ai.status === 'request_failed') {
    tone = 'amber';
    title = 'Local AI request failed — deterministic evidence analysis is still shown';
  } else if (ai.status === 'skipped_no_evidence') {
    title = 'Local AI synthesis skipped — no supporting excerpts were found';
  } else if (ai.status === 'no_valid_suggestions') {
    title = 'Local AI returned no evidence-supported suggestions — deterministic analysis preserved';
  } else if (ai.status === 'invalid_json') {
    tone = 'amber';
    title = 'Local AI response could not be parsed — deterministic evidence analysis is still shown';
  }

  const toneClasses =
    tone === 'green'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200'
      : tone === 'amber'
        ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200'
        : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300';

  return (
    <div className={`rounded-lg border px-4 py-3 text-sm ${toneClasses}`} role="status">
      <div className="flex items-start gap-2">
        {tone === 'green' ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        ) : tone === 'amber' ? (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        ) : (
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
        )}
        <div className="space-y-1">
          <p className="font-semibold">{title}</p>
          {detail && <p className="text-xs opacity-90">{detail}</p>}
          {ai.error && <p className="text-xs opacity-90">Error: {ai.error}</p>}
          {ai.rejected_claims.length > 0 && (
            <p className="text-xs opacity-90">
              {ai.rejected_claims.length} AI claim(s) were rejected because they were not supported by
              the cited retrieved excerpts.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function CoverageFacetGroup({
  title,
  facets,
  paperTitles,
  emptyLabel,
}: {
  title: string;
  facets: GapCoverageFacet[];
  paperTitles: Record<string, string>;
  emptyLabel: string;
}) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {title}
      </h3>
      {facets.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">{emptyLabel}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {facets.map((facet) => {
            const paperRefs = facet.paper_ids.map((id) => paperTitles[id] || id);
            const shownRefs = paperRefs.slice(0, 2);
            return (
              <div
                key={facet.id}
                className="max-w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800"
                title={paperRefs.join(' | ') || undefined}
                data-testid="coverage-facet"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                    {facet.label}
                  </span>
                  <Badge variant={facet.paper_count > 0 ? 'blue' : 'neutral'}>
                    {facet.paper_count} paper(s)
                  </Badge>
                </div>
                {facet.paper_ids.length > 0 && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Supporting papers:{' '}
                    {shownRefs.join('; ')}
                    {paperRefs.length > shownRefs.length
                      ? ` +${paperRefs.length - shownRefs.length} more`
                      : ''}
                  </p>
                )}
                {facet.explanation && (
                  <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                    {facet.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CoverageAnalysisCard({ analysis }: { analysis: GapAnalysisResponse }) {
  const coverageAnalysis: GapCoverageAnalysis | undefined = analysis.coverage_analysis;
  if (!coverageAnalysis) return null;
  const paperTitles: Record<string, string> = Object.fromEntries(
    analysis.papers.map((paper) => [paper.id, paper.title])
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>Coverage Analysis in the Retrieved Corpus</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300">
          {coverageAnalysis.note}
        </p>
        <CoverageFacetGroup
          title="Research topics"
          facets={coverageAnalysis.topics}
          paperTitles={paperTitles}
          emptyLabel="No recurring topics were identified in the retrieved corpus."
        />
        <CoverageFacetGroup
          title="Methods detected"
          facets={coverageAnalysis.methods}
          paperTitles={paperTitles}
          emptyLabel="No explicit method cues were detected in the retrieved corpus."
        />
        <CoverageFacetGroup
          title="Datasets explicitly named"
          facets={coverageAnalysis.datasets}
          paperTitles={paperTitles}
          emptyLabel="No explicitly named datasets were detected in the retrieved corpus."
        />
        <CoverageFacetGroup
          title="Populations detected"
          facets={coverageAnalysis.populations}
          paperTitles={paperTitles}
          emptyLabel="No explicit population cues were detected in the retrieved corpus."
        />
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Publication-year distribution
          </h3>
          {coverageAnalysis.publication_trends.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No publication years were available in the retrieved metadata.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {coverageAnalysis.publication_trends.map((trend) => (
                <Badge key={trend.year} variant="neutral">
                  {trend.year}: {trend.paper_count} paper(s)
                </Badge>
              ))}
            </div>
          )}
          <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {coverageAnalysis.publication_trend_note}
          </p>
        </div>
        <CoverageFacetGroup
          title="Under-represented within the retrieved corpus"
          facets={coverageAnalysis.underrepresented_areas}
          paperTitles={paperTitles}
          emptyLabel="No under-represented facets were flagged for this corpus."
        />
        <p className="text-[11px] italic text-slate-500 dark:text-slate-400">
          {coverageAnalysis.method_note}
        </p>
      </CardContent>
    </Card>
  );
}

function gapClassVariant(gapClass?: string): 'green' | 'blue' | 'amber' | 'neutral' {
  if (gapClass === 'explicit') return 'green';
  if (gapClass === 'inferred') return 'blue';
  if (gapClass === 'unverified_candidate') return 'amber';
  return 'neutral';
}

function FindingCard({
  finding,
  onInspect,
}: {
  finding: GapFinding;
  onInspect: (title: string, evidence: GapEvidenceExcerpt[]) => void;
}) {
  const gapClassLabel =
    finding.gap_class_label ||
    (finding.gap_class === 'explicit'
      ? 'Explicit Gap'
      : finding.gap_class === 'inferred'
        ? 'Inferred Gap'
        : finding.gap_class === 'unverified_candidate'
          ? 'Unverified Candidate'
          : finding.gap_class || 'Explicit Gap');
  const gapTypeLabel = finding.gap_type_label || finding.gap_type || 'Gap type not classified';
  const coverage = finding.evidence_coverage;
  const supportingPapers = finding.supporting_papers || [];
  const contradictory = finding.contradictory_evidence || [];
  const allInspectedEvidence = [
    ...finding.evidence,
    ...contradictory.map((item) => item.evidence),
  ];
  return (
    <Card>
      <CardContent className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="blue" title={finding.label}>
            {finding.label}
          </Badge>
          {finding.ai_assisted && <Badge variant="amber">AI-assisted synthesis</Badge>}
          <Badge variant={gapClassVariant(finding.gap_class)} title={finding.gap_class_note}>
            {gapClassLabel}
          </Badge>
          <Badge variant="neutral">{gapTypeLabel}</Badge>
          <Badge variant="neutral">{finding.kind.replace(/_/g, ' ')}</Badge>
          <Badge variant="neutral">Evidence strength: {finding.evidence_strength}</Badge>
          <Badge variant="neutral">
            {finding.support_count} supporting paper{finding.support_count === 1 ? '' : 's'};{' '}
            {finding.evidence.length} excerpt{finding.evidence.length === 1 ? '' : 's'}
          </Badge>
        </div>
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">{finding.title}</h3>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {finding.description}
        </p>
        {finding.gap_class_note && (
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            <span className="font-medium">Gap class basis:</span> {finding.gap_class_note}
          </p>
        )}
        {(coverage || finding.confidence_explanation) && (
          <div className="rounded-md border border-slate-200 bg-slate-50/70 p-2.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300">
            {coverage && (
              <p>
                <span className="font-medium">Evidence coverage:</span>{' '}
                {coverage.supporting_papers_count} of {coverage.corpus_size} retrieved paper(s)
                {' '}({coverage.coverage_label}); {coverage.supporting_excerpts_count} excerpt(s)
                {' '} = {coverage.full_text_excerpts} full-text, {coverage.abstract_excerpts}{' '}
                abstract-level, {coverage.metadata_excerpts} metadata-level; contradictory mapped:{' '}
                {coverage.contradictory_evidence_count}. {coverage.note}
              </p>
            )}
            {finding.confidence_explanation && (
              <p className="mt-1">
                <span className="font-medium">Confidence explanation (not proof):</span>{' '}
                {finding.confidence_explanation}
              </p>
            )}
          </div>
        )}
        {supportingPapers.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Supporting papers
            </h4>
            <ul className="mt-1 space-y-1 text-xs text-slate-600 dark:text-slate-300">
              {supportingPapers.map((paper) => (
                <li key={paper.paper_id} data-testid="supporting-paper">
                  <span className="font-medium text-slate-800 dark:text-slate-100">
                    {paper.paper_title}
                  </span>{' '}
                  (paper ID: {paper.paper_id}; DOI: {paper.doi || 'not available'}; provider(s):{' '}
                  {paper.providers.length > 0 ? paper.providers.join(', ') : 'unknown'}; year:{' '}
                  {paper.year ?? 'not available'}; canonical URL:{' '}
                  {paper.canonical_url || 'not available'}; access:{' '}
                  {paper.access_levels.join(', ') || 'unknown'})
                </li>
              ))}
            </ul>
          </div>
        )}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Contradictory evidence mapped ({contradictory.length})
          </h4>
          {contradictory.length === 0 ? (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              None mapped in the retrieved corpus. This is not evidence of consensus beyond the
              retrieved corpus.
            </p>
          ) : (
            <div className="mt-1 space-y-2">
              {contradictory.map((item, index) => (
                <article
                  key={`${item.evidence.id}-${index}`}
                  className="rounded-md border border-amber-200 bg-amber-50/60 p-2.5 text-xs dark:border-amber-900/60 dark:bg-amber-950/20"
                  data-testid="contradictory-evidence"
                >
                  <p className="font-medium text-amber-900 dark:text-amber-200">
                    Contrast cue: {item.reason.replace(/_/g, ' ')}
                    {item.matched_terms.length > 0
                      ? ` (terms: ${item.matched_terms.join(', ')})`
                      : ''}
                  </p>
                  <blockquote className="mt-1 border-l-2 border-amber-400 pl-2 italic text-slate-700 dark:text-slate-200">
                    “{item.evidence.excerpt}”
                  </blockquote>
                  <p className="mt-1 text-slate-500 dark:text-slate-400">
                    {item.evidence.paper_title} (paper ID: {item.evidence.paper_id}; DOI:{' '}
                    {item.evidence.doi || 'not available'}; provider: {item.evidence.provider};
                    year: {item.evidence.year ?? 'not available'}; section:{' '}
                    {item.evidence.section}; access: {item.evidence.access_level}; extraction:{' '}
                    {item.evidence.extraction_method}; page:{' '}
                    {item.evidence.page_number != null
                      ? `Page ${item.evidence.page_number} (exact PDF page text match)`
                      : 'not available'}; extracted at: {item.evidence.extracted_at})
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{item.note}</p>
                </article>
              ))}
            </div>
          )}
        </div>
        {finding.terms.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {finding.terms.map((term) => (
              <Badge key={term} variant="neutral">
                {term}
              </Badge>
            ))}
          </div>
        )}
        <p className="text-xs italic text-slate-500 dark:text-slate-400">{finding.disclaimer}</p>
        <div className="pt-1">
          <Button
            size="sm"
            variant="outline"
            icon={<FileSearch className="h-3.5 w-3.5" />}
            onClick={() =>
              onInspect(`Evidence for: ${finding.title}`, allInspectedEvidence)
            }
          >
            Inspect evidence ({allInspectedEvidence.length})
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function QuestionCard({
  question,
  onInspect,
}: {
  question: GapQuestion;
  onInspect: (title: string, evidence: GapEvidenceExcerpt[]) => void;
}) {
  return (
    <Card>
      <CardContent className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="blue">{question.label}</Badge>
          {question.ai_assisted && <Badge variant="amber">AI-assisted suggestion</Badge>}
        </div>
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          {question.question}
        </h3>
        {question.rationale && (
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {question.rationale}
          </p>
        )}
        <p className="text-xs italic text-slate-500 dark:text-slate-400">{question.disclaimer}</p>
        <div className="pt-1">
          <Button
            size="sm"
            variant="outline"
            icon={<FileSearch className="h-3.5 w-3.5" />}
            onClick={() => onInspect('Evidence for suggested question', question.evidence)}
          >
            Inspect evidence ({question.evidence.length})
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function PaperRecordCard({ paper }: { paper: GapPaperRecord }) {
  const doiUrl = paper.doi
    ? paper.doi.startsWith('http')
      ? paper.doi
      : `https://doi.org/${paper.doi}`
    : null;
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge
            variant={
              paper.analysis_level === 'full_text'
                ? 'green'
                : paper.analysis_level === 'abstract'
                  ? 'blue'
                  : 'neutral'
            }
          >
            {analysisLevelLabel(paper.analysis_level)}
          </Badge>
          {paper.publication_year && <Badge variant="neutral">{paper.publication_year}</Badge>}
          {paper.is_open_access && <Badge variant="green">Open Access</Badge>}
          <Badge variant="neutral">
            {paper.evidence_count} excerpt{paper.evidence_count === 1 ? '' : 's'}
          </Badge>
        </div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{paper.title}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {paper.authors.length > 0 ? paper.authors.slice(0, 6).join(', ') : 'Authors unavailable'}
          {paper.journal ? ` · ${paper.journal}` : ''}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Providers: {paper.providers.length > 0 ? paper.providers.join(', ') : paper.source}
          {' · '}Full text status: {paper.full_text_status.replace(/_/g, ' ')}
          {paper.full_text_format ? ` (${paper.full_text_format})` : ''}
          {' · '}Retrieved: {formatProvenanceTime(paper.retrieved_at)}
        </p>
        {paper.full_text_error && (
          <p className="text-xs italic text-slate-500 dark:text-slate-400">
            Full text note: {paper.full_text_error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {doiUrl && (
            <a
              href={doiUrl}
              target="_blank"
              rel="noreferrer"
              className="text-blue-700 hover:underline dark:text-blue-400"
            >
              DOI: {paper.doi}
            </a>
          )}
          {paper.url && (
            <a
              href={paper.url}
              target="_blank"
              rel="noreferrer"
              className="text-blue-700 hover:underline dark:text-blue-400"
            >
              Canonical source
            </a>
          )}
          {paper.pdf_url && (
            <a
              href={paper.pdf_url}
              target="_blank"
              rel="noreferrer"
              className="text-blue-700 hover:underline dark:text-blue-400"
            >
              PDF
            </a>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function GapExplorerPage() {
  const { showToast } = useToast();

  const [topic, setTopic] = useState('');
  const [researchQuestion, setResearchQuestion] = useState('');
  const [keywords, setKeywords] = useState('');
  const [domain, setDomain] = useState('');
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');
  const [maxPapers, setMaxPapers] = useState('12');
  const [selectedProviders, setSelectedProviders] = useState<string[]>(DEFAULT_PROVIDERS);
  const [includeFullText, setIncludeFullText] = useState(true);
  const [useAi, setUseAi] = useState(true);

  const [providerOptions, setProviderOptions] = useState<GapProviderStatus[]>(FALLBACK_OPTIONS);
  const [health, setHealth] = useState<GapProviderHealth | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthError, setHealthError] = useState<string | null>(null);

  const [history, setHistory] = useState<GapAnalysisSummary[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [actionLoading, setActionLoading] = useState<'refresh' | 'notes' | 'report' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<GapAnalysisResponse | null>(null);
  const [activeTab, setActiveTab] = useState('limitations');
  const [inspector, setInspector] = useState<{
    title: string;
    items: GapEvidenceExcerpt[];
  } | null>(null);

  const refreshHistory = useCallback(async () => {
    try {
      const summaries = await listGapAnalyses();
      setHistory(Array.isArray(summaries) ? summaries : []);
    } catch {
      /* history is non-critical */
    }
  }, []);

  const loadHealth = useCallback(async (probe = false) => {
    setHealthLoading(true);
    setHealthError(null);
    try {
      const data = await getGapProviderHealth(probe);
      setHealth(data);
      if (Array.isArray(data.providers) && data.providers.length > 0) {
        setProviderOptions(data.providers);
        setSelectedProviders((prev) => {
          const ids = new Set(data.providers.map((p) => p.id));
          let next = prev.filter((id) => ids.has(id));
          const core = data.providers.find((p) => p.id === 'core');
          if (core?.configured && !next.includes('core')) next = [...next, 'core'];
          if (next.length === 0) {
            next = data.providers.filter((p) => p.configured).map((p) => p.id);
          }
          return next;
        });
      }
    } catch (err) {
      setHealthError(extractApiError(err, 'Unable to check provider status'));
    } finally {
      setHealthLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHealth(false);
    void refreshHistory();
  }, [loadHealth, refreshHistory]);

  const toggleProvider = (id: string) => {
    setSelectedProviders((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const applyRequestToForm = (request: GapAnalysisRequest) => {
    setTopic(request.topic || '');
    setResearchQuestion(request.research_question || '');
    setKeywords((request.keywords || []).join(', '));
    setDomain(request.domain || '');
    setYearFrom(request.year_from ? String(request.year_from) : '');
    setYearTo(request.year_to ? String(request.year_to) : '');
    setMaxPapers(String(request.max_papers || 12));
    if (request.providers && request.providers.length > 0) {
      setSelectedProviders(request.providers);
    }
    setIncludeFullText(request.include_full_text !== false);
    setUseAi(request.use_ai !== false);
  };

  const handleAnalyze = async () => {
    const cleanedTopic = topic.trim();
    if (cleanedTopic.length < 3) {
      showToast('Enter a research topic (at least 3 characters)', 'info');
      return;
    }
    const parsedFrom = yearFrom.trim() ? Number(yearFrom) : undefined;
    const parsedTo = yearTo.trim() ? Number(yearTo) : undefined;
    if (parsedFrom !== undefined && parsedTo !== undefined && parsedFrom > parsedTo) {
      showToast('Year From must be less than or equal to Year To', 'error');
      return;
    }
    const parsedMax = Math.min(25, Math.max(1, Math.floor(Number(maxPapers) || 12)));
    const payload: GapAnalysisRequest = {
      topic: cleanedTopic,
      research_question: researchQuestion.trim() || undefined,
      keywords: keywords
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 20),
      domain: domain.trim() || undefined,
      year_from: parsedFrom,
      year_to: parsedTo,
      max_papers: parsedMax,
      providers: selectedProviders.length > 0 ? selectedProviders : undefined,
      include_full_text: includeFullText,
      use_ai: useAi,
    };

    setAnalyzing(true);
    setError(null);
    try {
      const result = await startGapAnalysis(payload);
      setAnalysis(result);
      setActiveTab('limitations');
      if (result.status === 'completed') {
        showToast('Gap analysis completed', 'success');
      } else if (result.status === 'partial') {
        showToast('Analysis completed with partial provider results', 'info');
      } else if (result.status === 'no_results') {
        showToast('No papers matched this query', 'info');
      } else {
        showToast('Retrieval failed for the selected providers', 'error');
      }
      void refreshHistory();
    } catch (err) {
      setError(extractApiError(err, 'Research gap analysis failed'));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleLoadAnalysis = async (analysisId: string) => {
    setLoadingAnalysis(true);
    setError(null);
    try {
      const result = await getGapAnalysis(analysisId);
      setAnalysis(result);
      applyRequestToForm(result.request);
      setActiveTab('limitations');
      showToast('Loaded saved gap analysis', 'info');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load analysis'), 'error');
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const handleRefresh = async () => {
    if (!analysis) return;
    setActionLoading('refresh');
    try {
      const refreshed = await refreshGapAnalysis(analysis.id);
      setAnalysis(refreshed);
      showToast(
        `Analysis refreshed (version ${refreshed.analysis_version ?? analysis.analysis_version + 1})`,
        'success'
      );
      void refreshHistory();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to refresh analysis'), 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleSaveToNotes = async () => {
    if (!analysis) return;
    setActionLoading('notes');
    try {
      const saved = await saveGapFindingsToNotes(analysis.id, { include_questions: true });
      setAnalysis((prev) =>
        prev
          ? {
              ...prev,
              saved_note_ids: prev.saved_note_ids.includes(saved.note.id)
                ? prev.saved_note_ids
                : [...prev.saved_note_ids, saved.note.id],
            }
          : prev
      );
      showToast(`Saved ${saved.saved_finding_ids.length} supported finding(s) to Notes`, 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to save findings to Notes'), 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCreateReport = async () => {
    if (!analysis) return;
    setActionLoading('report');
    try {
      const created = await createGapReport(analysis.id, { include_questions: true });
      setAnalysis((prev) =>
        prev
          ? {
              ...prev,
              created_report_ids: prev.created_report_ids.includes(created.report.id)
                ? prev.created_report_ids
                : [...prev.created_report_ids, created.report.id],
            }
          : prev
      );
      showToast(`Created report: ${created.report.title}`, 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to create report'), 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const openInspector = (title: string, evidence: GapEvidenceExcerpt[]) => {
    setInspector({ title, items: evidence });
  };

  const hasSupportedFindings = Boolean(
    analysis &&
      analysis.gap_status === 'supported' &&
      analysis.gaps.some((gap) => gap.evidence.length > 0)
  );
  const canAct = Boolean(analysis && hasSupportedFindings && !analyzing);

  const tabs = analysis
    ? [
        {
          id: 'limitations',
          label: `Author Limitations (${analysis.limitations.length})`,
          icon: <Filter className="h-3.5 w-3.5" />,
        },
        {
          id: 'future_work',
          label: `Future Work (${analysis.future_work.length})`,
          icon: <Target className="h-3.5 w-3.5" />,
        },
        {
          id: 'evidence',
          label: `All Evidence (${analysis.evidence.length})`,
          icon: <ListChecks className="h-3.5 w-3.5" />,
        },
        {
          id: 'papers',
          label: `Retrieved Papers (${analysis.papers.length})`,
          icon: <FileText className="h-3.5 w-3.5" />,
        },
      ]
    : [];

  return (
    <div>
      <PageHeader
        title="Research Gap Explorer"
        description="Retrieve real papers, inspect verbatim evidence with provenance, and surface potential gaps in the observed retrieved literature."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Research Gap Explorer' }]}
      />

      <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Gap findings are labeled “Potential gap in the retrieved literature”. Coverage and themes
            reflect only the retrieved corpus for this analysis, not the global literature. A
            potential gap is not proof that research is absent. AI-assisted items are suggestions
            validated against cited excerpts.
          </p>
        </div>
      </div>

      <Card className="mb-6">
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Analyze a research topic</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            icon={<RefreshCw className="h-3.5 w-3.5" />}
            loading={healthLoading}
            onClick={() => void loadHealth(true)}
          >
            Check live provider status
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAnalyze();
            }}
            className="space-y-4"
          >
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                label="Research Topic"
                placeholder="e.g., retrieval augmented generation evaluation"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                maxLength={300}
              />
              <Input
                label="Domain (optional)"
                placeholder="e.g., Computer Science"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                maxLength={120}
              />
            </div>

            <Textarea
              label="Research Question (optional)"
              placeholder="e.g., How is retrieval augmented generation evaluated across open corpora?"
              value={researchQuestion}
              onChange={(e) => setResearchQuestion(e.target.value)}
              rows={2}
              maxLength={1000}
            />

            <Input
              label="Keywords (comma-separated, optional)"
              placeholder="e.g., provenance, evidence synthesis, open access"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
            />

            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                label="Year From"
                type="number"
                min={1800}
                max={2100}
                placeholder="2020"
                value={yearFrom}
                onChange={(e) => setYearFrom(e.target.value)}
              />
              <Input
                label="Year To"
                type="number"
                min={1800}
                max={2100}
                placeholder="2026"
                value={yearTo}
                onChange={(e) => setYearTo(e.target.value)}
              />
              <Input
                label="Paper Limit"
                type="number"
                min={1}
                max={25}
                value={maxPapers}
                onChange={(e) => setMaxPapers(e.target.value)}
              />
            </div>

            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Academic Providers
              </legend>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {providerOptions.map((provider) => (
                  <label
                    key={provider.id}
                    className="flex cursor-pointer items-center gap-1.5 text-sm text-slate-700 dark:text-slate-300"
                  >
                    <input
                      type="checkbox"
                      checked={selectedProviders.includes(provider.id)}
                      onChange={() => toggleProvider(provider.id)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-blue-700"
                    />
                    <span>{providerLabel(provider)}</span>
                    {!provider.configured && (
                      <span className="text-xs text-slate-400">(optional key not configured)</span>
                    )}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between dark:border-slate-800">
              <div className="flex flex-wrap gap-4">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={includeFullText}
                    onChange={(e) => setIncludeFullText(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-700"
                  />
                  Retrieve open-access full text when available
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={useAi}
                    onChange={(e) => setUseAi(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-700"
                  />
                  Use optional local AI (Ollama) suggestions
                </label>
              </div>
              <Button
                type="submit"
                size="lg"
                loading={analyzing}
                icon={<Sparkles className="h-4 w-4" />}
              >
                {analyzing ? 'Analyzing retrieved literature...' : 'Analyze Research Gaps'}
              </Button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              AI is optional and local-only. If Ollama is unavailable or returns invalid output, the
              deterministic evidence analysis is still shown. Full-text retrieval is limited to
              bounded open-access sources and never bypasses paywalls.
            </p>
          </form>
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Provider Status</CardTitle>
            {health && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Last checked: {formatProvenanceTime(health.checked_at)}
              </p>
            )}
          </div>
          {healthLoading && (
            <span className="text-xs text-slate-500 dark:text-slate-400">Checking providers...</span>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          {healthError && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <span>{healthError}</span>
              <Button size="sm" variant="outline" onClick={() => void loadHealth(false)}>
                Retry
              </Button>
            </div>
          )}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {providerOptions.map((provider) => (
              <div
                key={provider.id}
                className="rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                    {providerLabel(provider)}
                  </span>
                  <Badge variant={providerStateVariant(provider.state)}>
                    {providerStateLabel(provider)}
                  </Badge>
                </div>
                {provider.message && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {provider.message}
                  </p>
                )}
              </div>
            ))}
          </div>
          {health?.ai && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Local AI ({health.ai.model || 'unconfigured'}):{' '}
              {health.ai.available ? 'Available' : 'Unavailable'} — {health.ai.details}
            </p>
          )}
          <p className="text-xs italic text-slate-500 dark:text-slate-400">
            Provider states distinguish available, rate limited, unavailable, not configured, no
            results, partial results, and request failed. Optional keys (CORE, Unpaywall, NCBI) are
            never required.
          </p>
        </CardContent>
      </Card>

      {history.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Saved Analyses</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex flex-wrap gap-2">
              {history.slice(0, 8).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={loadingAnalysis}
                  onClick={() => void handleLoadAnalysis(item.id)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs text-slate-700 transition-colors hover:border-blue-400 hover:text-blue-700 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-blue-500 dark:hover:text-blue-300 cursor-pointer"
                >
                  <span className="block max-w-[260px] truncate font-medium">{item.topic}</span>
                  <span className="mt-0.5 block text-[11px] text-slate-500 dark:text-slate-400">
                    {item.status.replace(/_/g, ' ')} · {item.papers_count} paper(s) ·{' '}
                    {item.gaps_count} gap(s) · v{item.analysis_version}
                  </span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {analyzing ? (
        <Card className="mb-6">
          <CardContent>
            <div className="space-y-3" role="status" aria-live="polite">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-100">
                <Search className="h-4 w-4 animate-pulse text-blue-700 dark:text-blue-400" />
                Retrieving papers, extracting verbatim evidence, and checking optional local AI...
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div className="h-full w-1/2 animate-pulse rounded-full bg-blue-700 dark:bg-blue-500" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Provider statuses, corpus coverage, and evidence provenance will be recorded with
                this analysis.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : loadingAnalysis ? (
        <LoadingSkeleton rows={3} />
      ) : error ? (
        <div className="mb-6">
          <ErrorState message={error} onRetry={() => void handleAnalyze()} />
        </div>
      ) : !analysis ? (
        <EmptyState
          icon={<Compass className="h-6 w-6" />}
          title="Explore evidence-backed research gaps"
          description="Enter a research topic above to retrieve real academic papers, inspect author-stated limitations and future work, and surface potential gaps in the retrieved literature. Guest-first access is supported; no login is required."
        />
      ) : (
        <div className="space-y-5">
          {(() => {
            const meta =
              STATUS_META[analysis.status] ||
              ({
                label: analysis.status,
                variant: 'neutral' as const,
                message: analysis.evidence_status_message,
              } as const);
            const toneClasses =
              meta.variant === 'green'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200'
                : meta.variant === 'amber'
                  ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200'
                  : meta.variant === 'red'
                    ? 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200'
                    : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300';
            return (
              <div className={`rounded-lg border px-4 py-3 ${toneClasses}`} role="status">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                  <Badge variant="neutral">Analysis v{analysis.analysis_version}</Badge>
                  {analysis.refresh_count > 0 && (
                    <Badge variant="neutral">Refreshed {analysis.refresh_count}x</Badge>
                  )}
                  {analysis.retrieved_at && (
                    <span className="text-xs opacity-80">
                      Retrieved: {formatProvenanceTime(analysis.retrieved_at)}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm">{meta.message}</p>
                {analysis.status === 'partial' && analysis.provider_errors.length > 0 && (
                  <p className="mt-1 text-xs opacity-90">
                    Provider notes: {analysis.provider_errors.map((e) => `${e.provider} (${e.message})`).join('; ')}
                  </p>
                )}
                {analysis.evidence_status_message && (
                  <p className="mt-1 text-xs opacity-90">{analysis.evidence_status_message}</p>
                )}
              </div>
            );
          })()}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={<RefreshCw className="h-3.5 w-3.5" />}
              loading={actionLoading === 'refresh'}
              disabled={actionLoading !== null}
              onClick={() => void handleRefresh()}
            >
              Refresh Analysis
            </Button>
            <Button
              size="sm"
              icon={<BookmarkPlus className="h-3.5 w-3.5" />}
              loading={actionLoading === 'notes'}
              disabled={!canAct || actionLoading !== null}
              title={
                hasSupportedFindings
                  ? 'Save supported findings to Notes'
                  : 'No evidence-backed findings are available to save'
              }
              onClick={() => void handleSaveToNotes()}
            >
              Save Findings to Notes
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={<FileText className="h-3.5 w-3.5" />}
              loading={actionLoading === 'report'}
              disabled={!canAct || actionLoading !== null}
              title={
                hasSupportedFindings
                  ? 'Create a report from supported findings'
                  : 'No evidence-backed findings are available for a report'
              }
              onClick={() => void handleCreateReport()}
            >
              Create Report
            </Button>
            {analysis.saved_note_ids.length > 0 && (
              <Badge variant="green">{analysis.saved_note_ids.length} note(s) saved</Badge>
            )}
            {analysis.created_report_ids.length > 0 && (
              <Badge variant="green">{analysis.created_report_ids.length} report(s) created</Badge>
            )}
          </div>

          <AIStatusBanner ai={analysis.ai} />

          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Overview</CardTitle>
              <Button
                variant="ghost"
                size="sm"
                icon={<ListChecks className="h-3.5 w-3.5" />}
                onClick={() =>
                  openInspector('All supporting evidence', analysis.evidence)
                }
              >
                Inspect supporting evidence
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {analysis.overview}
              </p>
              <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300">
                {analysis.corpus_note}
              </p>

              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Observed corpus coverage
                </h3>
                <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {[
                    { label: 'Retrieved papers', value: analysis.coverage.corpus_size },
                    { label: 'Full text analysed', value: analysis.coverage.papers_full_text_retrieved },
                    { label: 'Abstract only', value: analysis.coverage.papers_abstract_only },
                    { label: 'Metadata only', value: analysis.coverage.papers_metadata_only },
                    { label: 'Evidence excerpts', value: analysis.coverage.evidence_total },
                    { label: 'Full-text excerpts', value: analysis.coverage.evidence_full_text },
                    { label: 'Abstract excerpts', value: analysis.coverage.evidence_abstract },
                    { label: 'Limitation excerpts', value: analysis.coverage.limitation_excerpts },
                    { label: 'Future-work excerpts', value: analysis.coverage.future_work_excerpts },
                    { label: 'Supported gap findings', value: analysis.coverage.gaps_supported },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800"
                    >
                      <dt className="text-[11px] text-slate-500 dark:text-slate-400">{stat.label}</dt>
                      <dd className="text-lg font-semibold text-slate-900 dark:text-white">
                        {stat.value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Providers requested: {analysis.providers_requested.join(', ') || 'none'} · available{' '}
                  {analysis.coverage.providers_available} · failed{' '}
                  {analysis.coverage.providers_failed} · not configured{' '}
                  {analysis.coverage.providers_not_configured}
                  {analysis.coverage.years_min !== null && analysis.coverage.years_max !== null
                    ? ` · publication years ${analysis.coverage.years_min}–${analysis.coverage.years_max}`
                    : ''}
                  {analysis.coverage.full_text_requested
                    ? ` · full-text attempts ${analysis.coverage.full_text_attempted} (not available ${analysis.coverage.full_text_not_available}, failed ${analysis.coverage.full_text_failed}, too large ${analysis.coverage.full_text_too_large}, unsupported ${analysis.coverage.full_text_unsupported})`
                    : ' · full-text retrieval was not requested'}
                </p>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Provider status for this analysis
                </h3>
                <div className="flex flex-wrap gap-2">
                  {analysis.provider_statuses.map((raw) => {
                    const status = raw as unknown as GapProviderStatus;
                    return (
                      <Badge
                        key={status.id}
                        variant={providerStateVariant(status.state)}
                        title={status.message || undefined}
                      >
                        {providerLabel(status)}: {providerStateLabel(status)}
                      </Badge>
                    );
                  })}
                </div>
              </div>

              {analysis.progress.timeline.length > 0 && (
                <div>
                  <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Analysis progress ({analysis.progress.percent}%)
                  </h3>
                  <ol className="space-y-1.5">
                    {analysis.progress.timeline.map((step, index) => (
                      <li
                        key={`${step.stage}-${index}`}
                        className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span className="font-medium">{step.label}</span>
                        <span className="text-slate-400">
                          {step.percent}% · {formatProvenanceTime(step.timestamp)}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Observed Themes in the Retrieved Corpus</CardTitle>
            </CardHeader>
            <CardContent>
              {analysis.themes.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No recurring themes were identified in the retrieved corpus.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {analysis.themes.map((theme) => (
                    <div
                      key={theme.id}
                      className="rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                          {theme.label}
                        </span>
                        <Badge variant="blue">{theme.paper_count} paper(s)</Badge>
                      </div>
                      {theme.terms.length > 0 && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Terms: {theme.terms.join(', ')}
                        </p>
                      )}
                      <p className="mt-0.5 text-[11px] italic text-slate-400">{theme.basis}</p>
                    </div>
                  ))}
                </div>
              )}
              {analysis.ai_theme_interpretations.length > 0 && (
                <div className="mt-4 space-y-2 rounded-lg border border-indigo-200 bg-indigo-50/50 p-3 dark:border-indigo-900/60 dark:bg-indigo-950/20">
                  <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                    AI-assisted theme interpretations (verify against cited papers)
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Optional local-model interpretations of themes observed in this retrieved
                    corpus. They are not findings, not proof of a gap, and not evidence of global
                    absence.
                  </p>
                  <ul className="space-y-2">
                    {analysis.ai_theme_interpretations.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-md border border-indigo-100 bg-white/70 px-3 py-2 dark:border-indigo-900/50 dark:bg-slate-900/40"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="blue">{item.theme_label}</Badge>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            Papers: {item.paper_ids.join(', ') || 'none'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-700 dark:text-slate-200">
                          {item.interpretation}
                        </p>
                        {item.matched_terms.length > 0 && (
                          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                            Matched terms: {item.matched_terms.join(', ')}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                  {analysis.ai_theme_interpretations[0].disclaimer && (
                    <p className="text-[11px] italic text-slate-500 dark:text-slate-400">
                      {analysis.ai_theme_interpretations[0].disclaimer}
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <CoverageAnalysisCard analysis={analysis} />

          <section aria-label="Potential gaps">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white">
                <Target className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                Potential Gaps in the Retrieved Literature
              </h2>
              <Badge variant="neutral">{analysis.gaps.length} finding(s)</Badge>
            </div>
            {analysis.gaps.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-6 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-300">
                {analysis.gap_status === 'insufficient_evidence'
                  ? analysis.evidence_status_message ||
                    'Insufficient explicit evidence was found in the retrieved corpus to support potential gaps.'
                  : 'No evidence-backed potential gaps were identified in the retrieved corpus.'}
              </div>
            ) : (
              <div className="space-y-3">
                {analysis.gaps.map((finding) => (
                  <FindingCard key={finding.id} finding={finding} onInspect={openInspector} />
                ))}
              </div>
            )}
          </section>

          <section aria-label="Suggested research questions">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white">
                <Lightbulb className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                Suggested Research Questions
              </h2>
              <Badge variant="neutral">{analysis.questions.length} suggestion(s)</Badge>
            </div>
            <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
              These questions are evidence-derived suggestions for further investigation, not
              findings. Verify them against the cited excerpts.
            </p>
            {analysis.questions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-6 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-300">
                No evidence-backed research questions were suggested for the retrieved corpus.
              </div>
            ) : (
              <div className="space-y-3">
                {analysis.questions.map((question) => (
                  <QuestionCard
                    key={question.id}
                    question={question}
                    onInspect={openInspector}
                  />
                ))}
              </div>
            )}
          </section>

          <Card>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <FileSearch className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Evidence &amp; Retrieved Corpus
                </h2>
              </div>
              <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
              <div
                id={`panel-${activeTab}`}
                role="tabpanel"
                aria-labelledby={`tab-${activeTab}`}
                className="space-y-3 pt-1"
              >
                {activeTab === 'limitations' && (
                  <>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Verbatim author-stated limitations from retrieved abstracts and open-access
                      full texts. Each excerpt records its access level and provenance.
                    </p>
                    {analysis.limitations.length === 0 ? (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        No explicit author-stated limitation statements were extracted from the
                        retrieved abstracts or full texts.
                      </p>
                    ) : (
                      analysis.limitations.map((item) => (
                        <EvidenceExcerptCard key={item.id} evidence={item} />
                      ))
                    )}
                  </>
                )}
                {activeTab === 'future_work' && (
                  <>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Verbatim author-stated future-work statements from retrieved abstracts and
                      open-access full texts.
                    </p>
                    {analysis.future_work.length === 0 ? (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        No explicit future-work statements were extracted from the retrieved
                        abstracts or full texts.
                      </p>
                    ) : (
                      analysis.future_work.map((item) => (
                        <EvidenceExcerptCard key={item.id} evidence={item} />
                      ))
                    )}
                    {analysis.ai_future_work_interpretations.length > 0 && (
                      <div className="mt-4 space-y-3 rounded-lg border border-indigo-200 bg-indigo-50/50 p-3 dark:border-indigo-900/60 dark:bg-indigo-950/20">
                        <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                          AI-assisted future-work interpretations (verify against cited excerpts)
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">
                          Optional local-model interpretations of the author-stated future-work
                          excerpts above. They are not author claims, findings, or proof of global
                          absence.
                        </p>
                        {analysis.ai_future_work_interpretations.map((item) => (
                          <div
                            key={item.id}
                            className="space-y-2 rounded-md border border-indigo-100 bg-white/70 px-3 py-2 dark:border-indigo-900/50 dark:bg-slate-900/40"
                          >
                            <p className="text-xs text-slate-700 dark:text-slate-200">
                              {item.interpretation}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              Papers: {item.paper_ids.join(', ') || 'none'}
                              {item.matched_terms.length > 0
                                ? ` | Matched terms: ${item.matched_terms.join(', ')}`
                                : ''}
                            </p>
                            {item.evidence.map((ev) => (
                              <EvidenceExcerptCard key={`${item.id}-${ev.id}`} evidence={ev} />
                            ))}
                          </div>
                        ))}
                        {analysis.ai_future_work_interpretations[0].disclaimer && (
                          <p className="text-[11px] italic text-slate-500 dark:text-slate-400">
                            {analysis.ai_future_work_interpretations[0].disclaimer}
                          </p>
                        )}
                      </div>
                    )}
                  </>
                )}
                {activeTab === 'evidence' && (
                  <>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      All extracted evidence excerpts with provenance. Metadata-only papers do not
                      contribute excerpts.
                    </p>
                    {analysis.evidence.length === 0 ? (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        No evidence excerpts were extracted from the retrieved corpus.
                      </p>
                    ) : (
                      analysis.evidence.map((item) => (
                        <EvidenceExcerptCard key={item.id} evidence={item} />
                      ))
                    )}
                  </>
                )}
                {activeTab === 'papers' && (
                  <>
                    {analysis.papers.length === 0 ? (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        No papers were retrieved for this analysis.
                      </p>
                    ) : (
                      analysis.papers.map((paper) => (
                        <PaperRecordCard key={paper.id} paper={paper} />
                      ))
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          <p className="flex items-start gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Evidence levels: {accessLabel('full_text')}, {accessLabel('abstract')}, and{' '}
            {accessLabel('metadata')} are recorded separately. Corpus coverage is observed coverage
            for this retrieval, not systematic review or global literature coverage.
          </p>
        </div>
      )}

      <EvidenceInspectorModal
        open={Boolean(inspector)}
        title={inspector?.title || 'Supporting evidence'}
        items={inspector?.items || []}
        onClose={() => setInspector(null)}
      />
    </div>
  );
}
