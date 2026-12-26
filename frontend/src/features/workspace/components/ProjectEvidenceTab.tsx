import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Compass,
  FileText,
  Filter,
  Search,
  ShieldAlert,
} from 'lucide-react';
import type { GapEvidenceExcerpt } from '../../../types';
import type { GapAnalysisRecord } from '../../../types/workspace';
import { useWorkspace } from '../useWorkspace';
import {
  formatDate,
  formatRelative,
  projectAnalyses,
  truncateText,
} from '../workspaceMetrics';
import {
  Alert,
  Badge,
  EmptyState,
  SectionCard,
  type BadgeTone,
} from './WorkspaceUi';
import { ResearchMetrics } from './ResearchMetrics';
import { EvidenceDrawer } from './EvidenceDrawer';

type EvidenceBucket =
  | 'contrary'
  | 'gap-support'
  | 'question'
  | 'limitation'
  | 'future-work'
  | 'evidence';

const BUCKET_META: Record<
  EvidenceBucket,
  { label: string; tone: BadgeTone; order: number }
> = {
  contrary: { label: 'Contrary evidence', tone: 'red', order: 0 },
  'gap-support': { label: 'Gap supporting evidence', tone: 'blue', order: 1 },
  question: { label: 'Question evidence', tone: 'purple', order: 2 },
  limitation: { label: 'Author-reported limitation', tone: 'amber', order: 3 },
  'future-work': { label: 'Author-reported future work', tone: 'amber', order: 4 },
  evidence: { label: 'Retrieved excerpt', tone: 'slate', order: 5 },
};

const ACCESS_OPTIONS = [
  { value: 'all', label: 'All access levels' },
  { value: 'full_text', label: 'Full text only' },
  { value: 'abstract', label: 'Abstract only' },
  { value: 'metadata', label: 'Metadata only' },
  { value: 'needs_verification', label: 'Needs verification only' },
];

interface EvidenceEntry {
  key: string;
  excerpt: GapEvidenceExcerpt;
  bucket: EvidenceBucket;
  analysisId: string;
  analysisTopic: string;
  gapTitle?: string;
  reason?: string;
}

function analysisTopic(analysis: GapAnalysisRecord): string {
  return analysis.request?.topic?.trim() || 'Untitled analysis';
}

function needsVerification(excerpt: GapEvidenceExcerpt): boolean {
  return Boolean(excerpt.truncated) || excerpt.access_level !== 'full_text';
}

function accessLabel(accessLevel: string): string {
  if (accessLevel === 'full_text') return 'full text';
  if (accessLevel === 'abstract') return 'abstract only';
  if (accessLevel === 'metadata') return 'metadata only';
  return accessLevel || 'unknown access';
}

function accessTone(accessLevel: string): BadgeTone {
  if (accessLevel === 'full_text') return 'green';
  if (accessLevel === 'abstract') return 'amber';
  return 'slate';
}

function collectEvidence(analyses: GapAnalysisRecord[]): EvidenceEntry[] {
  const entries: EvidenceEntry[] = [];
  const seen = new Set<string>();

  const add = (
    analysis: GapAnalysisRecord,
    excerpt: GapEvidenceExcerpt | null | undefined,
    bucket: EvidenceBucket,
    extra?: { gapTitle?: string; reason?: string }
  ) => {
    if (!excerpt || !excerpt.id) return;
    const key = `${analysis.id}:${bucket === 'contrary' ? 'contrary' : 'standard'}:${excerpt.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    entries.push({
      key,
      excerpt,
      bucket,
      analysisId: analysis.id,
      analysisTopic: analysisTopic(analysis),
      gapTitle: extra?.gapTitle,
      reason: extra?.reason,
    });
  };

  for (const analysis of analyses) {
    for (const gap of analysis.gaps ?? []) {
      for (const excerpt of gap.evidence ?? []) {
        add(analysis, excerpt, 'gap-support', { gapTitle: gap.title });
      }
      for (const contrary of gap.contradictory_evidence ?? []) {
        add(analysis, contrary.evidence, 'contrary', {
          gapTitle: gap.title,
          reason: contrary.reason,
        });
      }
    }
    for (const question of analysis.questions ?? []) {
      for (const excerpt of question.evidence ?? []) {
        add(analysis, excerpt, 'question', {
          gapTitle: question.gap_title || undefined,
        });
      }
    }
    for (const excerpt of analysis.limitations ?? []) {
      add(analysis, excerpt, 'limitation');
    }
    for (const excerpt of analysis.future_work ?? []) {
      add(analysis, excerpt, 'future-work');
    }
    for (const excerpt of analysis.evidence ?? []) {
      add(analysis, excerpt, 'evidence');
    }
  }

  return entries;
}

export function ProjectEvidenceTab({
  projectId,
  projectTitle,
}: {
  projectId: string;
  projectTitle: string;
}) {
  const { gapAnalyses } = useWorkspace();

  const [query, setQuery] = useState('');
  const [analysisFilter, setAnalysisFilter] = useState('all');
  const [accessFilter, setAccessFilter] = useState('all');
  const [bucketFilter, setBucketFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(24);
  const [excerpt, setExcerpt] = useState<GapEvidenceExcerpt | null>(null);
  const [contextNote, setContextNote] = useState<string | undefined>(undefined);

  useEffect(() => {
    setQuery('');
    setAnalysisFilter('all');
    setAccessFilter('all');
    setBucketFilter('all');
    setVisibleCount(24);
    setExcerpt(null);
    setContextNote(undefined);
  }, [projectId]);

  useEffect(() => {
    setVisibleCount(24);
  }, [query, analysisFilter, accessFilter, bucketFilter]);

  const analyses = useMemo(() => {
    return [...projectAnalyses(projectId, gapAnalyses)].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [projectId, gapAnalyses]);

  const entries = useMemo(() => collectEvidence(analyses), [analyses]);

  const bucketCounts = useMemo(() => {
    const counts = new Map<EvidenceBucket, number>();
    for (const entry of entries) {
      counts.set(entry.bucket, (counts.get(entry.bucket) ?? 0) + 1);
    }
    return counts;
  }, [entries]);

  const stats = useMemo(
    () => ({
      total: entries.length,
      fullText: entries.filter((entry) => entry.excerpt.access_level === 'full_text').length,
      needsVerification: entries.filter((entry) => needsVerification(entry.excerpt)).length,
      contrary: entries.filter((entry) => entry.bucket === 'contrary').length,
    }),
    [entries]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (analysisFilter !== 'all' && entry.analysisId !== analysisFilter) return false;
      const excerpt = entry.excerpt;
      if (accessFilter === 'needs_verification') {
        if (!needsVerification(excerpt)) return false;
      } else if (accessFilter !== 'all' && excerpt.access_level !== accessFilter) {
        return false;
      }
      if (bucketFilter !== 'all' && entry.bucket !== bucketFilter) return false;
      if (!q) return true;
      const haystack = [
        excerpt.excerpt,
        excerpt.paper_title,
        excerpt.section,
        excerpt.doi ?? '',
        excerpt.extraction_method,
        entry.gapTitle ?? '',
        entry.reason ?? '',
        entry.analysisTopic,
        BUCKET_META[entry.bucket].label,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [entries, query, analysisFilter, accessFilter, bucketFilter]);

  const visible = filtered.slice(0, visibleCount);
  const filtersActive =
    Boolean(query.trim()) ||
    analysisFilter !== 'all' ||
    accessFilter !== 'all' ||
    bucketFilter !== 'all';

  const clearFilters = () => {
    setQuery('');
    setAnalysisFilter('all');
    setAccessFilter('all');
    setBucketFilter('all');
  };

  const openExcerpt = (entry: EvidenceEntry) => {
    setExcerpt(entry.excerpt);
    const parts = [
      `From gap analysis “${entry.analysisTopic}” (${entry.analysisId}).`,
      entry.gapTitle ? `Related to: ${entry.gapTitle}.` : '',
      entry.bucket === 'contrary'
        ? 'Flagged as contrary evidence against the related gap candidate.'
        : '',
    ].filter(Boolean);
    setContextNote(parts.join(' '));
  };

  if (analyses.length === 0) {
    return (
      <>
        <Alert tone="info">
          This tab shows evidence excerpts from gap analyses linked to{' '}
          <strong>{projectTitle}</strong>. No evidence is generated or shown until an analysis has
          been run for this project.
        </Alert>
        <div className="mt-4">
          <EmptyState
            icon={Compass}
            title="No linked gap analysis yet"
            description="Evidence excerpts come from retrieved papers in a project-linked gap analysis. Run a gap analysis for this project to collect source excerpts, limitations, future-work statements and contrary evidence."
            action={
              <Link
                to={`/projects/${projectId}?tab=gaps`}
                className="ws-btn ws-btn-primary ws-btn-sm"
              >
                Open Gap Explorer
              </Link>
            }
          />
        </div>
      </>
    );
  }

  return (
    <div className="space-y-5">
      <Alert tone="info">
        Every excerpt below is an author-reported statement extracted from a retrieved paper in
        this project&apos;s linked corpus. Excerpts keep their access level and extraction method.
        Truncated or non-full-text excerpts are marked “Needs verification”; claims are not
        independently verified by the workspace and do not prove a gap exists in the wider
        literature.
      </Alert>

      <ResearchMetrics
        items={[
          {
            label: 'Unique excerpts',
            value: stats.total,
            note: `From ${analyses.length} linked gap analysis${analyses.length === 1 ? '' : 'es'}`,
            icon: FileText,
            tone: 'blue',
          },
          {
            label: 'Full-text excerpts',
            value: stats.fullText,
            note: 'Extracted from retrieved full text',
            icon: FileText,
            tone: 'green',
          },
          {
            label: 'Needs verification',
            value: stats.needsVerification,
            note: 'Truncated or abstract/metadata only',
            icon: AlertTriangle,
            tone: 'amber',
          },
          {
            label: 'Contrary evidence',
            value: stats.contrary,
            note: 'Excerpts flagged against a gap candidate',
            icon: ShieldAlert,
            tone: 'red',
          },
        ]}
      />

      <SectionCard
        title="Corpus scope and coverage"
        description="What each linked gap analysis actually retrieved and how far its evidence can support conclusions. Estimates are scoped to the retrieved corpus only."
      >
        <ul className="space-y-3">
          {analyses.map((analysis) => {
            const coverage = analysis.coverage;
            const gapStatusSupported = analysis.gap_status === 'supported';
            return (
              <li
                key={analysis.id}
                className="rounded-[11px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3.5"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={gapStatusSupported ? 'green' : 'amber'}>
                    {gapStatusSupported
                      ? 'Gap candidates supported in retrieved corpus'
                      : 'Insufficient evidence for gap candidates'}
                  </Badge>
                  <Badge tone={analysis.status === 'completed' ? 'green' : analysis.status === 'failed' ? 'red' : 'amber'}>
                    Analysis status: {analysis.status}
                  </Badge>
                  <span className="text-[10.5px] text-[var(--ws-muted)]">
                    {formatDate(analysis.createdAt)} · updated {formatRelative(analysis.updatedAt ?? analysis.createdAt)}
                  </span>
                </div>
                <h3 className="mt-1.5 text-[13px] font-bold leading-snug text-[var(--ws-ink)]">
                  {analysisTopic(analysis)}
                </h3>
                <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                  {analysis.evidence_status_message ||
                    'No evidence status message was recorded with this analysis.'}
                </p>
                {coverage && (
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[10.5px] text-[var(--ws-muted)]">
                    <Badge tone="slate">{coverage.corpus_size} paper(s) retrieved</Badge>
                    <Badge tone={coverage.papers_full_text_retrieved > 0 ? 'green' : 'slate'}>
                      {coverage.papers_full_text_retrieved} full-text retrieved
                    </Badge>
                    <Badge tone="amber">{coverage.papers_abstract_only} abstract only</Badge>
                    <Badge tone="slate">{coverage.papers_metadata_only} metadata only</Badge>
                    <Badge tone={gapStatusSupported ? 'blue' : 'slate'}>
                      {analysis.gaps?.length ?? 0} gap candidate(s)
                    </Badge>
                  </div>
                )}
                {analysis.coverage_analysis?.note && (
                  <p className="mt-2 text-[11px] leading-relaxed text-[var(--ws-muted)]">
                    {analysis.coverage_analysis.note}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </SectionCard>

      {entries.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No evidence excerpts were recorded"
          description="The linked gap analysis/analyses returned no usable excerpt-level evidence for this project. This can happen with abstract-only or metadata-only retrieval, and it is not proof that no relevant research exists. Open the Gap Explorer to inspect coverage or rerun with full-text retrieval."
          action={
            <Link to={`/projects/${projectId}?tab=gaps`} className="ws-btn ws-btn-outline ws-btn-sm">
              Open Gap Explorer
            </Link>
          }
        />
      ) : (
        <>
          <SectionCard>
            <div className="grid gap-3 md:grid-cols-[minmax(0,1.5fr)_minmax(0,0.9fr)_minmax(0,0.9fr)_minmax(0,0.9fr)]">
              <div>
                <label className="ws-label" htmlFor="evidence-search">
                  Search excerpts
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ws-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id="evidence-search"
                    className="ws-input pl-9"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Excerpt text, paper, section, gap…"
                  />
                </div>
              </div>
              <div>
                <label className="ws-label" htmlFor="evidence-analysis">
                  Gap analysis
                </label>
                <select
                  id="evidence-analysis"
                  className="ws-select"
                  value={analysisFilter}
                  onChange={(event) => setAnalysisFilter(event.target.value)}
                >
                  <option value="all">All linked analyses ({analyses.length})</option>
                  {analyses.map((analysis) => (
                    <option key={analysis.id} value={analysis.id}>
                      {truncateText(analysisTopic(analysis), 48)} · {formatDate(analysis.createdAt)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ws-label" htmlFor="evidence-access">
                  Access / verification
                </label>
                <select
                  id="evidence-access"
                  className="ws-select"
                  value={accessFilter}
                  onChange={(event) => setAccessFilter(event.target.value)}
                >
                  {ACCESS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ws-label" htmlFor="evidence-bucket">
                  Evidence type
                </label>
                <select
                  id="evidence-bucket"
                  className="ws-select"
                  value={bucketFilter}
                  onChange={(event) => setBucketFilter(event.target.value)}
                >
                  <option value="all">All evidence types ({entries.length})</option>
                  {(Object.keys(BUCKET_META) as EvidenceBucket[])
                    .filter((bucket) => (bucketCounts.get(bucket) ?? 0) > 0)
                    .map((bucket) => (
                      <option key={bucket} value={bucket}>
                        {BUCKET_META[bucket].label} ({bucketCounts.get(bucket)})
                      </option>
                    ))}
                </select>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-[11.5px] text-[var(--ws-muted)]" role="status">
                <Filter className="h-3 w-3" aria-hidden="true" />
                Showing {visible.length} of {filtered.length} matching excerpt
                {filtered.length === 1 ? '' : 's'} ({entries.length} unique excerpt
                {entries.length === 1 ? '' : 's'} in this project&apos;s linked analyses).
              </p>
              {filtersActive && (
                <button
                  type="button"
                  className="ws-btn ws-btn-ghost ws-btn-sm"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              )}
            </div>
          </SectionCard>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No excerpts match these filters"
              description="No evidence excerpt in the linked analyses matches the current search text, analysis, access level and evidence type. Clear or adjust the filters to review the rest."
              action={
                <button
                  type="button"
                  className="ws-btn ws-btn-outline ws-btn-sm"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <>
              <div className="space-y-3">
                {visible.map((entry) => {
                  const item = entry.excerpt;
                  const verify = needsVerification(item);
                  const meta = BUCKET_META[entry.bucket];
                  return (
                    <article key={entry.key} className="ws-card p-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        <Badge tone={accessTone(item.access_level)}>
                          Access: {accessLabel(item.access_level)}
                        </Badge>
                        <Badge tone={item.verbatim ? 'green' : 'slate'}>
                          {item.verbatim ? 'Verbatim source text' : 'Extracted text'}
                        </Badge>
                        {verify && (
                          <Badge tone="amber">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            Needs verification
                            {item.truncated ? ' · truncated' : ' · non-full-text'}
                          </Badge>
                        )}
                        {entry.bucket === 'contrary' && (
                          <Badge tone="red">Has counter-evidence</Badge>
                        )}
                      </div>

                      <h3 className="mt-2 text-[13px] font-bold leading-snug text-[var(--ws-ink)]">
                        {item.paper_title}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[var(--ws-muted)]">
                        {item.year ?? 'Year not reported'} · {item.section}
                        {item.page_number ? ` · p. ${item.page_number}` : ''} ·{' '}
                        {item.doi ? `DOI ${item.doi}` : 'DOI not reported'}
                      </p>

                      <blockquote className="mt-2.5 rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] px-3.5 py-3 text-[12.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                        “{item.excerpt}”
                      </blockquote>

                      {entry.bucket === 'contrary' && (
                        <p className="mt-2 rounded-lg border border-[#e8c3be] bg-[var(--ws-red-soft)] px-3 py-2 text-[11.5px] leading-relaxed text-[#7f281f]">
                          <strong>Contrary to gap candidate:</strong>{' '}
                          {entry.gapTitle ? `“${entry.gapTitle}” — ` : ''}
                          {entry.reason || 'No reason was reported by the analysis.'}
                        </p>
                      )}

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-[var(--ws-muted)]">
                        <span>
                          Analysis: {truncateText(entry.analysisTopic, 64)} (
                          {formatDate(item.extracted_at)}
                        )
                        </span>
                        {entry.gapTitle && entry.bucket !== 'contrary' && (
                          <span>Gap candidate: {truncateText(entry.gapTitle, 72)}</span>
                        )}
                        <span>
                          Method: {item.extraction_method}
                          {item.providers?.length
                            ? ` · source: ${item.providers.join(', ')}`
                            : item.provider
                              ? ` · source: ${item.provider}`
                              : ''}
                        </span>
                      </div>

                      <button
                        type="button"
                        className="ws-link mt-2.5 text-[11.5px]"
                        onClick={() => openExcerpt(entry)}
                      >
                        Inspect provenance and source
                      </button>
                    </article>
                  );
                })}
              </div>

              {filtered.length > visible.length && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-[var(--ws-muted)]">
                    Showing the first {visible.length} of {filtered.length} matching excerpts.
                    Narrow the filters or load more to review the rest.
                  </p>
                  <button
                    type="button"
                    className="ws-btn ws-btn-outline ws-btn-sm"
                    onClick={() => setVisibleCount((prev) => prev + 24)}
                  >
                    Show 24 more excerpts
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      <EvidenceDrawer
        excerpt={excerpt}
        onClose={() => setExcerpt(null)}
        contextNote={
          contextNote ??
          'Evidence excerpt from this project’s linked gap analysis. Compare access level and truncation status with the original source before quoting.'
        }
      />
    </div>
  );
}
