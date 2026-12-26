import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Compass,
  Database,
  FlaskConical,
  Layers,
  Map as MapIcon,
  TrendingUp,
  Users,
} from 'lucide-react';
import type {
  GapCoverageFacet,
  GapTheme,
  GapYearTrend,
} from '../../../types';
import type { GapAnalysisRecord } from '../../../types/workspace';
import { useWorkspace } from '../useWorkspace';
import { useWorkspaceOutlet } from '../useWorkspaceOutlet';
import { formatDate } from '../workspaceMetrics';
import {
  Alert,
  Badge,
  EmptyState,
  Field,
  PageHeader,
  SectionCard,
} from '../components/WorkspaceUi';

interface BarItem {
  label: string;
  value: number;
  detail?: string;
}

function HorizontalBars({
  items,
  corpusSize,
  emptyLabel,
  tone = 'blue',
}: {
  items: BarItem[];
  corpusSize: number;
  emptyLabel: string;
  tone?: 'blue' | 'green' | 'gold' | 'ink';
}) {
  if (items.length === 0) {
    return (
      <p className="rounded-[10px] border border-dashed border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] px-3 py-4 text-[11.5px] leading-relaxed text-[var(--ws-muted)]">
        {emptyLabel}
      </p>
    );
  }
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <div>
      {items.map((item) => {
        const share =
          corpusSize > 0 ? Math.round((item.value / corpusSize) * 100) : 0;
        const description = `${item.label}: ${item.value} paper${
          item.value === 1 ? '' : 's'
        } (${share}% of ${corpusSize} retrieved paper${corpusSize === 1 ? '' : 's'})${
          item.detail ? `. ${item.detail}` : ''
        }`;
        return (
          <div
            className="ws-bar-row"
            key={item.label}
            title={description}
            aria-label={description}
          >
            <span className="ws-bar-row-label">{item.label}</span>
            <div className="ws-bar-track">
              <div
                className={`ws-bar-fill ${
                  tone === 'green'
                    ? 'is-green'
                    : tone === 'gold'
                      ? 'is-gold'
                      : tone === 'ink'
                        ? 'is-ink'
                        : ''
                }`}
                style={{ width: `${Math.max((item.value / max) * 100, item.value > 0 ? 2 : 0)}%` }}
              />
            </div>
            <span className="ws-bar-value">
              {item.value} · {share}%
            </span>
          </div>
        );
      })}
    </div>
  );
}

function facetItems(facets: GapCoverageFacet[] | undefined): BarItem[] {
  return (facets ?? [])
    .filter((facet) => facet.paper_count > 0)
    .map((facet) => ({
      label: facet.label,
      value: facet.paper_count,
      detail: `${facet.basis}. ${facet.explanation}`,
    }));
}

function YearTrendChart({
  trends,
  corpusSize,
  note,
}: {
  trends: GapYearTrend[];
  corpusSize: number;
  note: string;
}) {
  const totalWithYears = trends.reduce((sum, item) => sum + item.paper_count, 0);
  if (trends.length === 0) {
    return (
      <p className="rounded-[10px] border border-dashed border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] px-3 py-4 text-[11.5px] leading-relaxed text-[var(--ws-muted)]">
        No publication years were reported by the retrieved papers, so no trend can be shown.
      </p>
    );
  }
  const max = Math.max(...trends.map((item) => item.paper_count), 1);
  return (
    <figure className="m-0">
      <div
        className="flex items-end gap-2 overflow-x-auto pb-1"
        style={{ height: 200 }}
        role="img"
        aria-label={`Publication year distribution for ${corpusSize} retrieved papers. ${trends
          .map((item) => `${item.year}: ${item.paper_count}`)
          .join(', ')}.`}
      >
        {trends.map((item) => {
          const heightPct = Math.max(4, Math.round((item.paper_count / max) * 145));
          const share =
            totalWithYears > 0
              ? Math.round((item.paper_count / totalWithYears) * 100)
              : 0;
          return (
            <div
              key={item.year}
              className="flex min-w-[46px] flex-1 flex-col items-center justify-end gap-1.5"
              title={`${item.year}: ${item.paper_count} paper${
                item.paper_count === 1 ? '' : 's'
              } (${share}% of papers with a reported year)`}
            >
              <span className="text-[10.5px] font-bold tabular-nums text-[var(--ws-ink-soft)]">
                {item.paper_count}
              </span>
              <div
                className="w-full max-w-[42px] rounded-t-[6px]"
                style={{
                  height: heightPct,
                  background:
                    'linear-gradient(180deg, #4c927c 0%, #1f5c4b 100%)',
                }}
              />
              <span className="text-[10.5px] tabular-nums text-[var(--ws-muted)]">
                {item.year}
              </span>
            </div>
          );
        })}
      </div>
      <figcaption className="mt-2 text-[11px] leading-relaxed text-[var(--ws-muted)]">
        {note ||
          'Counts show publication years as reported by retrieved records only. Missing years are excluded, so this is not a complete field trend.'}
      </figcaption>
    </figure>
  );
}

function CoverageBars({
  title,
  segments,
  total,
}: {
  title: string;
  segments: { label: string; value: number; color: string }[];
  total: number;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-[11.5px] font-semibold text-[var(--ws-ink-soft)]">
        <span>{title}</span>
        <span className="tabular-nums text-[var(--ws-muted)]">{total} total</span>
      </div>
      <div
        className="mt-2 flex h-3.5 w-full overflow-hidden rounded-full bg-[#e6dfcd]"
        role="img"
        aria-label={`${title}: ${segments
          .map((segment) => `${segment.label} ${segment.value}`)
          .join(', ')}`}
      >
        {total > 0 &&
          segments
            .filter((segment) => segment.value > 0)
            .map((segment) => (
              <div
                key={segment.label}
                style={{
                  width: `${(segment.value / total) * 100}%`,
                  background: segment.color,
                }}
                title={`${segment.label}: ${segment.value} of ${total} (${Math.round(
                  (segment.value / total) * 100
                )}%)`}
              />
            ))}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
        {segments.map((segment) => (
          <li
            key={segment.label}
            className="flex items-center gap-1.5 text-[11px] text-[var(--ws-ink-soft)]"
          >
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ background: segment.color }}
              aria-hidden="true"
            />
            {segment.label}: <strong className="tabular-nums">{segment.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

function directionLabels(analysis: GapAnalysisRecord): BarItem[] {
  const groups = new Map<string, number>();
  for (const question of analysis.questions ?? []) {
    if (!question.research_direction?.trim()) continue;
    const label = (question.gap_title || 'Evidence-linked direction').trim();
    groups.set(label, (groups.get(label) ?? 0) + 1);
  }
  return Array.from(groups.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

function themeItems(themes: GapTheme[] | undefined): BarItem[] {
  return (themes ?? [])
    .filter((theme) => theme.paper_count > 0)
    .map((theme) => ({
      label: theme.label,
      value: theme.paper_count,
      detail: `${theme.basis}${
        theme.terms?.length ? ` Terms: ${theme.terms.join(', ')}` : ''
      }`,
    }));
}

export function LandscapePage() {
  const { gapAnalyses } = useWorkspace();
  const { setRightPanel } = useWorkspaceOutlet();
  const sorted = useMemo(
    () =>
      [...gapAnalyses].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [gapAnalyses]
  );
  const [selectedId, setSelectedId] = useState<string>('');
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');

  const selected = useMemo(() => {
    if (selectedId) {
      const found = sorted.find((analysis) => analysis.id === selectedId);
      if (found) return found;
    }
    return (
      sorted.find((analysis) => analysis.papers?.length > 0) ?? sorted[0] ?? null
    );
  }, [sorted, selectedId]);

  useEffect(() => {
    if (!selected) return;
    setRightPanel(
      <>
        <div className="ws-right-section">
          <div className="ws-eyebrow">Corpus scope</div>
          <h2 className="mt-1.5 text-sm font-bold leading-snug text-[var(--ws-ink)]">
            {selected.request?.topic ?? 'Untitled analysis'}
          </h2>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--ws-muted)]">
            {selected.papers?.length ?? 0} retrieved paper(s) · analysed{' '}
            {formatDate(selected.retrieved_at ?? selected.createdAt)}
          </p>
          <p className="mt-2 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
            {selected.coverage_analysis?.note}
          </p>
        </div>
        <div className="ws-right-section">
          <div className="ws-eyebrow">How to read these charts</div>
          <ul className="mt-2 space-y-2 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
            <li>Every count is derived from papers actually retrieved in this analysis.</li>
            <li>Themes and facets are descriptive observations — not causal claims or field-wide trends.</li>
            <li>Hover or focus a bar for its count and basis.</li>
            <li>Nothing is shown when the retrieved corpus has no supporting data.</li>
          </ul>
        </div>
        <div className="ws-right-section">
          <div className="ws-eyebrow">Method note</div>
          <p className="mt-2 text-[11px] leading-relaxed text-[var(--ws-muted)]">
            {selected.coverage_analysis?.method_note || 'No method note was reported.'}
          </p>
          <Link to="/gap-explorer" className="ws-btn ws-btn-outline ws-btn-sm mt-3">
            <Compass aria-hidden="true" /> Open Gap Explorer
          </Link>
        </div>
      </>
    );
    return () => setRightPanel(null);
  }, [selected, setRightPanel]);

  const filteredTrends = useMemo(() => {
    const trends = selected?.coverage_analysis?.publication_trends ?? [];
    const from = yearFrom.trim() ? Number(yearFrom) : null;
    const to = yearTo.trim() ? Number(yearTo) : null;
    return trends.filter(
      (item) =>
        (from === null || item.year >= from) && (to === null || item.year <= to)
    );
  }, [selected, yearFrom, yearTo]);

  if (!selected) {
    return (
      <>
        <PageHeader
          eyebrow={<><MapIcon className="h-3.5 w-3.5" aria-hidden="true" /> Corpus landscape</>}
          title="Research Landscape"
          description="Visualise publication years, themes, methods, populations and evidence coverage from your real analyses."
        />
        <EmptyState
          icon={MapIcon}
          title="No analysed corpus to visualise yet"
          description="Run a Research Gap Explorer analysis first. Once papers are retrieved, this page charts only the papers actually observed — publication years, themes, methods, populations and evidence coverage."
          action={
            <Link to="/gap-explorer" className="ws-btn ws-btn-primary ws-btn-sm">
              <Compass aria-hidden="true" /> Run a gap analysis
            </Link>
          }
        />
      </>
    );
  }

  const ca = selected.coverage_analysis;
  const coverage = selected.coverage;
  const corpusSize = ca?.corpus_size ?? selected.papers?.length ?? 0;
  const paperSegments = coverage
    ? [
        {
          label: 'Full text retrieved',
          value: coverage.papers_full_text_retrieved,
          color: '#1f6b52',
        },
        {
          label: 'Abstract only',
          value: coverage.papers_abstract_only,
          color: '#3e7f8c',
        },
        {
          label: 'Metadata only',
          value: coverage.papers_metadata_only,
          color: '#b9ae97',
        },
      ]
    : [];
  const excerptSegments = coverage
    ? [
        {
          label: 'Full-text excerpts',
          value: coverage.evidence_full_text,
          color: '#1f6b52',
        },
        {
          label: 'Abstract excerpts',
          value: coverage.evidence_abstract,
          color: '#3e7f8c',
        },
        {
          label: 'Metadata excerpts',
          value: coverage.evidence_metadata,
          color: '#b9ae97',
        },
      ]
    : [];
  const directions = directionLabels(selected);
  const hasCoverageData = Boolean(ca && ca.corpus_size > 0);

  return (
    <>
      <PageHeader
        eyebrow={<><MapIcon className="h-3.5 w-3.5" aria-hidden="true" /> Corpus landscape</>}
        title="Research Landscape"
        description="Real charts from a selected analysis. Every count is tied to the retrieved corpus — never field-wide estimates or invented relationships."
        actions={
          <Link to="/gap-explorer" className="ws-btn ws-btn-outline">
            <Compass aria-hidden="true" /> Gap Explorer
          </Link>
        }
      />

      <SectionCard className="mb-5">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1.6fr)_repeat(2,minmax(0,0.7fr))]">
          <Field label="Analysis to visualise" htmlFor="landscape-analysis">
            <select
              id="landscape-analysis"
              className="ws-select"
              value={selected.id}
              onChange={(event) => setSelectedId(event.target.value)}
            >
              {sorted.map((analysis) => (
                <option key={analysis.id} value={analysis.id}>
                  {analysis.request?.topic ?? 'Untitled analysis'} ·{' '}
                  {formatDate(analysis.createdAt)} · {analysis.papers?.length ?? 0} paper(s)
                </option>
              ))}
            </select>
          </Field>
          <Field label="Limit year chart from" htmlFor="landscape-year-from">
            <input
              id="landscape-year-from"
              type="number"
              className="ws-input"
              min={1800}
              max={2100}
              value={yearFrom}
              onChange={(event) => setYearFrom(event.target.value)}
              placeholder="Any"
            />
          </Field>
          <Field label="Limit year chart to" htmlFor="landscape-year-to">
            <input
              id="landscape-year-to"
              type="number"
              className="ws-input"
              min={1800}
              max={2100}
              value={yearTo}
              onChange={(event) => setYearTo(event.target.value)}
              placeholder="Any"
            />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px] text-[var(--ws-muted)]">
          <Badge tone="blue">{corpusSize} retrieved paper{corpusSize === 1 ? '' : 's'}</Badge>
          <Badge tone="green">{coverage?.evidence_total ?? 0} evidence excerpts</Badge>
          <Badge tone="amber">{selected.gaps?.length ?? 0} gap candidates</Badge>
          <Badge tone="purple">{selected.questions?.length ?? 0} question suggestions</Badge>
          <span>
            Scope: {ca?.scope?.replace(/_/g, ' ') || 'retrieved corpus only'}
          </span>
        </div>
        {selected.gap_status !== 'supported' && (
          <div className="mt-3">
            <Alert tone="warn">
              <strong>Evidence status:</strong>{' '}
              {selected.evidence_status_message ||
                'The analysis did not find sufficient evidence to support gap claims.'}{' '}
              Landscape charts still describe the retrieved papers only.
            </Alert>
          </div>
        )}
      </SectionCard>

      {!hasCoverageData ? (
        <EmptyState
          icon={BarChart3}
          title="No coverage observations for this analysis"
          description={
            selected.status === 'failed'
              ? 'This analysis failed before any corpus was retrieved, so no charts can be produced.'
              : 'No papers were retrieved for this analysis, so there is no landscape data to display.'
          }
          action={
            <Link to="/gap-explorer" className="ws-btn ws-btn-primary ws-btn-sm">
              Run a new analysis
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          <SectionCard
            title="Publication years"
            description="Distribution of reported publication years in the retrieved corpus."
          >
            <YearTrendChart
              trends={filteredTrends}
              corpusSize={corpusSize}
              note={ca?.publication_trend_note ?? ''}
            />
            {filteredTrends.length === 0 && (yearFrom || yearTo) && (
              <button
                type="button"
                className="ws-btn ws-btn-outline ws-btn-sm mt-3"
                onClick={() => {
                  setYearFrom('');
                  setYearTo('');
                }}
              >
                Clear year limits
              </button>
            )}
          </SectionCard>

          <div className="ws-grid ws-grid-2 items-start">
            <SectionCard
              title="Observed themes"
              description="Papers grouped by recurring terms present in titles, abstracts or full text."
              action={<Layers className="h-4 w-4 text-[var(--ws-muted)]" aria-hidden="true" />}
            >
              <HorizontalBars
                items={themeItems(selected.themes)}
                corpusSize={corpusSize}
                tone="blue"
                emptyLabel="No recurring themes were observed in this corpus."
              />
            </SectionCard>

            <SectionCard
              title="Research methods"
              description="Methods explicitly named in the retrieved papers. Not inferred when unreported."
              action={<FlaskConical className="h-4 w-4 text-[var(--ws-muted)]" aria-hidden="true" />}
            >
              <HorizontalBars
                items={facetItems(ca?.methods)}
                corpusSize={corpusSize}
                tone="green"
                emptyLabel="No method terms were observed in titles, abstracts or full text."
              />
            </SectionCard>

            <SectionCard
              title="Study populations"
              description="Populations named in retrieved records, counted at the paper level."
              action={<Users className="h-4 w-4 text-[var(--ws-muted)]" aria-hidden="true" />}
            >
              <HorizontalBars
                items={facetItems(ca?.populations)}
                corpusSize={corpusSize}
                tone="gold"
                emptyLabel="No population terms were observed in the retrieved corpus."
              />
            </SectionCard>

            <SectionCard
              title="Observed topics"
              description="Topic facets observed in the corpus metadata and text."
              action={<Database className="h-4 w-4 text-[var(--ws-muted)]" aria-hidden="true" />}
            >
              <HorizontalBars
                items={facetItems(ca?.topics)}
                corpusSize={corpusSize}
                tone="ink"
                emptyLabel="No topic facets were observed in the retrieved corpus."
              />
            </SectionCard>
          </div>

          <div className="ws-grid ws-grid-2 items-start">
            <SectionCard
              title="Evidence coverage"
              description="How much of each retrieved paper was actually available to analyse."
            >
              {coverage ? (
                <div className="space-y-4">
                  <CoverageBars
                    title="Retrieved papers by access level"
                    segments={paperSegments}
                    total={coverage.corpus_size}
                  />
                  <CoverageBars
                    title="Evidence excerpts by source access level"
                    segments={excerptSegments}
                    total={coverage.evidence_total}
                  />
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11.5px] text-[var(--ws-ink-soft)]">
                    <div className="flex justify-between border-b border-dotted border-[var(--ws-line-strong)] pb-1">
                      <span>Limitation excerpts</span>
                      <strong className="tabular-nums">{coverage.limitation_excerpts}</strong>
                    </div>
                    <div className="flex justify-between border-b border-dotted border-[var(--ws-line-strong)] pb-1">
                      <span>Future-work excerpts</span>
                      <strong className="tabular-nums">{coverage.future_work_excerpts}</strong>
                    </div>
                    <div className="flex justify-between border-b border-dotted border-[var(--ws-line-strong)] pb-1">
                      <span>Papers with excerpts</span>
                      <strong className="tabular-nums">
                        {coverage.papers_with_limitations_or_future_work}
                      </strong>
                    </div>
                    <div className="flex justify-between border-b border-dotted border-[var(--ws-line-strong)] pb-1">
                      <span>Full-text attempts</span>
                      <strong className="tabular-nums">{coverage.full_text_attempted}</strong>
                    </div>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[var(--ws-muted)]">
                    {coverage.note}
                  </p>
                  {coverage.full_text_failed > 0 && (
                    <Alert tone="warn">
                      Full text could not be retrieved for {coverage.full_text_failed} paper(s).
                      Those papers contributed abstract or metadata evidence only.
                    </Alert>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[var(--ws-muted)]">Coverage details were not reported.</p>
              )}
            </SectionCard>

            <SectionCard
              title="Research directions"
              description="Direction statements proposed from evidence-supported gaps and charted by gap."
              action={<TrendingUp className="h-4 w-4 text-[var(--ws-muted)]" aria-hidden="true" />}
            >
              <HorizontalBars
                items={directions}
                corpusSize={corpusSize}
                tone="green"
                emptyLabel="No evidence-linked research directions were proposed for this analysis. Directions appear only when a gap is supported by retrieved evidence."
              />
              {(selected.questions ?? []).length > 0 && (
                <ul className="mt-4 space-y-2.5 border-t border-[var(--ws-line)] pt-3">
                  {(selected.questions ?? []).slice(0, 4).map((question) => (
                    <li
                      key={question.id}
                      className="rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="blue">Suggested direction</Badge>
                        {question.ai_assisted && <Badge tone="purple">AI-assisted wording</Badge>}
                        <span className="text-[10.5px] text-[var(--ws-muted)]">
                          {question.evidence?.length ?? 0} excerpt(s)
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11.5px] font-semibold leading-snug text-[var(--ws-ink)]">
                        {question.question}
                      </p>
                      {question.research_direction && (
                        <p className="mt-1 text-[11px] leading-relaxed text-[var(--ws-ink-soft)]">
                          {question.research_direction}
                        </p>
                      )}
                      {question.gap_title && (
                        <p className="mt-1 text-[10.5px] text-[var(--ws-muted)]">
                          Linked gap: {question.gap_title}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>

          <div className="ws-grid ws-grid-2 items-start">
            <SectionCard
              title="Under-represented areas within this corpus"
              description="Facets with only one observed paper. This describes the retrieved sample only."
            >
              {ca?.underrepresented_areas?.length ? (
                <ul className="space-y-2">
                  {ca.underrepresented_areas.map((facet) => (
                    <li
                      key={`${facet.facet_type}-${facet.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--ws-line)] px-3 py-2 text-xs"
                      title={`${facet.basis}. ${facet.explanation}`}
                    >
                      <span className="text-[var(--ws-ink-soft)]">
                        <Badge tone="slate">{facet.facet_type}</Badge>{' '}
                        <strong className="text-[var(--ws-ink)]">{facet.label}</strong>
                        <span className="ml-1 text-[11px] text-[var(--ws-muted)]">
                          {facet.explanation}
                        </span>
                      </span>
                      <span className="tabular-nums text-[11px] text-[var(--ws-muted)]">
                        {facet.paper_count}/{corpusSize} paper(s)
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-[10px] border border-dashed border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] px-3 py-4 text-[11.5px] leading-relaxed text-[var(--ws-muted)]">
                  No facets were observed in only one paper. This is not evidence that every area
                  is well studied.
                </p>
              )}
            </SectionCard>

            <SectionCard
              title="Observed dataset mentions"
              description="Datasets explicitly named in the retrieved texts."
            >
              <HorizontalBars
                items={facetItems(ca?.datasets)}
                corpusSize={corpusSize}
                tone="blue"
                emptyLabel="No dataset names were observed in the retrieved corpus."
              />
            </SectionCard>
          </div>
        </div>
      )}
    </>
  );
}
