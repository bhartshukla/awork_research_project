import type { ReactNode } from 'react';
import { AlertTriangle, BookOpenCheck, Info, ShieldCheck } from 'lucide-react';
import type {
  GapCoverageAnalysis,
  GapCoverageFacet,
  GapTheme,
  PublicResearchAnalysis,
} from '../../types';
import { DataCollectionStatus } from './DataCollectionStatus';
import { InfoTip } from './InfoTip';
import {
  asArray,
  buildCorpusSummary,
  formatMetricValue,
  numeric,
  safeCoverage,
  safeCoverageAnalysis,
  safeRequest,
} from './reportModel';

function MetricCard({
  label,
  value,
  info,
  align = 'left',
}: {
  label: string;
  value: number | null;
  info: ReactNode;
  align?: 'left' | 'right';
}) {
  return (
    <div className="min-w-0 rounded-xl border border-[#e2dccd] bg-white px-3.5 py-3">
      <dt className="flex flex-wrap items-start gap-1 text-[11px] font-medium leading-snug text-[#4f5c54]">
        <span>{label}</span>
        <InfoTip label={label} align={align}>
          {info}
        </InfoTip>
      </dt>
      <dd className="mt-1.5 text-2xl font-semibold tracking-[-0.03em] text-[#17251f] tabular-nums">
        {formatMetricValue(value)}
      </dd>
    </div>
  );
}

function ThemesList({
  themes,
  corpusSize,
}: {
  themes: GapTheme[];
  corpusSize: number;
}) {
  if (themes.length === 0) return null;
  return (
    <div className="rounded-xl border border-[#e2dccd] bg-white p-4">
      <div className="flex items-center gap-1.5">
        <h4 className="text-[11px] font-semibold uppercase tracking-wide text-[#4f5c54]">
          Research themes
        </h4>
        <InfoTip label="Research themes in the overview">
          Themes are recurring topics detected from the retrieved records only. Counts show how many
          retrieved papers mention each theme; they are not claims about the wider literature.
        </InfoTip>
      </div>
      <ul className="mt-2.5 space-y-2">
        {themes.map((theme) => {
          const count = numeric(theme.paper_count) ?? 0;
          const pct = corpusSize > 0 ? Math.min(100, Math.round((count / corpusSize) * 100)) : 0;
          return (
            <li key={theme.id || theme.label} className="text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 break-words font-medium text-[#36443d]">{theme.label}</span>
                <span className="shrink-0 text-[#4f5c54]">
                  {count}/{corpusSize} papers
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#e7efe9]" aria-hidden="true">
                <div
                  className="h-full rounded-full bg-[#3f8a72]"
                  style={{ width: count > 0 ? `${Math.max(4, pct)}%` : '0%' }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function FacetCard({
  title,
  facets,
  total,
  info,
}: {
  title: string;
  facets: GapCoverageFacet[];
  total: number;
  info: string;
}) {
  if (facets.length === 0) return null;
  return (
    <div className="rounded-xl border border-[#e2dccd] bg-white p-4">
      <div className="flex items-center gap-1.5">
        <h4 className="text-[11px] font-semibold uppercase tracking-wide text-[#4f5c54]">{title}</h4>
        <InfoTip label={`${title} in the overview`}>{info}</InfoTip>
      </div>
      <ul className="mt-2.5 space-y-2">
        {facets.map((facet) => {
          const count = numeric(facet.paper_count) ?? 0;
          const pct = total > 0 ? Math.min(100, Math.round((count / total) * 100)) : 0;
          return (
            <li key={facet.id || facet.label} className="text-xs">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="min-w-0 break-words font-medium text-[#36443d]"
                  title={facet.explanation || facet.basis}
                >
                  {facet.label}
                </span>
                <span className="shrink-0 text-[#4f5c54]">
                  {count}/{total} papers
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#e7efe9]" aria-hidden="true">
                <div
                  className="h-full rounded-full bg-[#3f8a72]"
                  style={{ width: count > 0 ? `${Math.max(4, pct)}%` : '0%' }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CoverageCharts({
  coverage,
  analysis,
  corpusSize,
}: {
  coverage: ReturnType<typeof safeCoverage>;
  analysis: GapCoverageAnalysis;
  corpusSize: number;
}) {
  const fullText = numeric(coverage.papers_full_text_retrieved);
  const abstractOnly = numeric(coverage.papers_abstract_only);
  const metadataOnly = numeric(coverage.papers_metadata_only);
  const hasBreakdown = fullText != null || abstractOnly != null || metadataOnly != null;
  const counted = (fullText ?? 0) + (abstractOnly ?? 0) + (metadataOnly ?? 0);
  const denominator = Math.max(corpusSize, counted, 1);

  const segments = [
    { key: 'full_text', label: 'Full text', count: fullText ?? 0, color: 'bg-emerald-500' },
    { key: 'abstract', label: 'Abstract only', count: abstractOnly ?? 0, color: 'bg-[#2a6f58]' },
    { key: 'metadata', label: 'Metadata', count: metadataOnly ?? 0, color: 'bg-slate-400' },
  ].filter((segment) => segment.count > 0);

  const trends = asArray(analysis.publication_trends).filter(
    (trend) => typeof trend.year === 'number' && typeof trend.paper_count === 'number'
  );
  const maxTrend = trends.reduce((max, trend) => Math.max(max, trend.paper_count), 0);
  const accessLabelText =
    counted > 0
      ? `Access coverage of the ${corpusSize} retrieved ${
          corpusSize === 1 ? 'paper' : 'papers'
        }: ${fullText ?? 0} full text, ${abstractOnly ?? 0} abstract only, ${metadataOnly ?? 0} metadata.`
      : '';
  const trendLabel =
    trends.length > 0
      ? `Publication years in the retrieved corpus: ${trends
          .map(
            (trend) =>
              `${trend.year}, ${trend.paper_count} ${trend.paper_count === 1 ? 'paper' : 'papers'}`
          )
          .join('; ')}.`
      : '';

  if (!hasBreakdown && trends.length === 0) return null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-xl border border-[#e2dccd] bg-[#faf6ec] p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#4f5c54]">
          How much of each retrieved paper was read
        </h3>
        {corpusSize === 0 ? (
          <p className="mt-2 text-xs leading-relaxed text-[#4f5c54]">
            No papers were retrieved, so there is no access coverage to display.
          </p>
        ) : hasBreakdown && counted > 0 ? (
          <>
            <div
              className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-[#e7e1d3]"
              role="img"
              aria-label={accessLabelText}
            >
              {segments.map((segment) => (
                <span
                  key={segment.key}
                  className={`${segment.color} h-full`}
                  style={{ width: `${(segment.count / denominator) * 100}%` }}
                />
              ))}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#46534c]">
              {segments.map((segment) => (
                <li key={segment.key} className="inline-flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${segment.color}`} aria-hidden="true" />
                  <span>
                    {segment.label}: <span className="font-semibold text-[#17251f]">{segment.count}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] leading-relaxed text-[#4f5c54]">
              Counts are from the retrieved corpus only. Metadata-level records contribute to coverage
              and themes but never to excerpt-based findings.
              {counted < corpusSize
                ? ` Access breakdown was recorded for ${counted} of ${corpusSize} retrieved records.`
                : ''}
            </p>
          </>
        ) : (
          <p className="mt-2 text-xs leading-relaxed text-[#4f5c54]">
            An access-level breakdown was not recorded for this analysis.
          </p>
        )}
      </div>

      <div className="rounded-xl border border-[#e2dccd] bg-[#faf6ec] p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#4f5c54]">
          Publication years in the retrieved corpus
        </h3>
        {trends.length > 0 ? (
          <>
            <ul className="mt-3 space-y-2" aria-label={trendLabel}>
              {trends.map((trend) => (
                <li key={trend.year} className="flex items-center gap-3 text-xs">
                  <span className="w-10 shrink-0 font-medium tabular-nums text-[#36443d]">
                    {trend.year}
                  </span>
                  <span
                    className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[#e7e1d3]"
                    aria-hidden="true"
                  >
                    <span
                      className="block h-full rounded-full bg-[#2a6f58]"
                      style={{
                        width:
                          trend.paper_count > 0 && maxTrend > 0
                            ? `${Math.max(4, (trend.paper_count / maxTrend) * 100)}%`
                            : '0%',
                      }}
                    />
                  </span>
                  <span className="w-20 shrink-0 text-right text-[#4f5c54]">
                    {trend.paper_count} {trend.paper_count === 1 ? 'paper' : 'papers'}
                  </span>
                </li>
              ))}
            </ul>
            {analysis.publication_trend_note && (
              <p className="mt-2 text-[11px] leading-relaxed text-[#4f5c54]">
                {analysis.publication_trend_note}
              </p>
            )}
          </>
        ) : (
          <p className="mt-2 text-xs leading-relaxed text-[#4f5c54]">
            Publication year counts were not recorded for this analysis, so no chart is shown.
          </p>
        )}
      </div>
    </div>
  );
}

export function ReportOverview({ result }: { result: PublicResearchAnalysis }) {
  const request = safeRequest(result);
  const coverage = safeCoverage(result);
  const analysis = safeCoverageAnalysis(result);
  const papers = asArray(result.papers);
  const themes = asArray(result.themes);
  const limitations = asArray(result.limitations);
  const futureWork = asArray(result.future_work);
  const gaps = asArray(result.gaps);
  const evidence = asArray(result.evidence);
  const corpusSize = numeric(coverage.corpus_size) ?? papers.length;
  const fullText = numeric(coverage.papers_full_text_retrieved);
  const abstractOnly = numeric(coverage.papers_abstract_only);
  const metadataOnly = numeric(coverage.papers_metadata_only);
  const evidenceTotal = numeric(coverage.evidence_total) ?? evidence.length;
  const limitationCount = numeric(coverage.limitation_excerpts) ?? limitations.length;
  const futureCount = numeric(coverage.future_work_excerpts) ?? futureWork.length;
  const papersWithStatements = numeric(coverage.papers_with_limitations_or_future_work);
  const yearsMin = numeric(coverage.years_min);
  const yearsMax = numeric(coverage.years_max);
  const corpusNote = typeof result.corpus_note === 'string' ? result.corpus_note : '';
  const summary = buildCorpusSummary(result);
  const facetTotal = analysis.corpus_size || corpusSize;
  const facetNote = [analysis.note, analysis.method_note].filter(Boolean).join(' ');
  const hasAnyFacet =
    themes.length > 0 ||
    analysis.topics.length > 0 ||
    analysis.methods.length > 0 ||
    analysis.datasets.length > 0 ||
    analysis.populations.length > 0 ||
    analysis.underrepresented_areas.length > 0;

  const metrics: { label: string; value: number | null; info: ReactNode }[] = [
    {
      label: 'Unique retrieved papers',
      value: corpusSize,
      info: 'Distinct paper records retrieved for this analysis after combining sources. It is not the size of the wider literature.',
    },
    {
      label: 'Full text analysed',
      value: fullText,
      info: 'Retrieved papers whose accessible full text was retrieved and analysed. Full text can provide limitation and future-work excerpts with provenance.',
    },
    {
      label: 'Abstract-only records',
      value: abstractOnly,
      info: 'Retrieved papers analysed using the abstract because full text was not accessed. Abstract-only records can contribute abstract-level excerpts.',
    },
    {
      label: 'Metadata-only records',
      value: metadataOnly,
      info: 'Retrieved paper records with title and metadata only. They contribute to corpus counts and themes but never to excerpt-based findings.',
    },
    {
      label: 'Potential gap candidates',
      value: gaps.length,
      info: 'Evidence-derived candidate research gaps in this retrieved corpus. They are potential leads, not proof that a gap exists globally.',
    },
    {
      label: 'Evidence excerpts',
      value: evidenceTotal,
      info: 'Verbatim author-reported excerpts extracted from the retrieved papers. Each excerpt keeps its paper, section, access level and extraction method.',
    },
  ];

  const hasAccessData = fullText != null || abstractOnly != null || metadataOnly != null;
  const countedAccess = (fullText ?? 0) + (abstractOnly ?? 0) + (metadataOnly ?? 0);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#d8c293] bg-gradient-to-br from-[#f3f7f1] via-white to-white p-4 sm:p-5">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1f5c4b]">
          <BookOpenCheck className="h-3.5 w-3.5" aria-hidden="true" />
          What was retrieved and read
        </p>
        <p className="mt-1.5 text-[15px] font-medium leading-relaxed text-[#17251f]">{summary}</p>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#4f5c54]">
          Corpus at a glance
        </h3>
        <dl className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {metrics.map((metric, index) => (
            <MetricCard
              key={metric.label}
              label={metric.label}
              value={metric.value}
              info={metric.info}
              align={index % 3 === 2 ? 'right' : 'left'}
            />
          ))}
        </dl>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#e2dccd] bg-[#faf6ec] p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#4f5c54]">
            What was asked
          </h3>
          <dl className="mt-2 space-y-2 text-sm">
            <div>
              <dt className="text-xs font-medium text-[#4f5c54]">Research topic</dt>
              <dd className="mt-0.5 font-medium leading-relaxed text-[#17251f]">
                {request.topic || 'Research topic not recorded'}
              </dd>
            </div>
            {request.research_question && (
              <div>
                <dt className="text-xs font-medium text-[#4f5c54]">Research question</dt>
                <dd className="mt-0.5 leading-relaxed text-[#36443d]">
                  {request.research_question}
                </dd>
              </div>
            )}
          </dl>
          <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1.5 text-xs text-[#4f5c54] sm:grid-cols-2">
            {request.domain && (
              <div>
                <dt className="inline font-medium text-[#36443d]">Discipline: </dt>
                <dd className="inline">{request.domain}</dd>
              </div>
            )}
            <div>
              <dt className="inline font-medium text-[#36443d]">Year range: </dt>
              <dd className="inline">
                {request.year_from ?? 'any'} to {request.year_to ?? 'any'}
              </dd>
            </div>
            <div>
              <dt className="inline font-medium text-[#36443d]">Maximum papers: </dt>
              <dd className="inline">{request.max_papers ?? 'not recorded'}</dd>
            </div>
            <div>
              <dt className="inline font-medium text-[#36443d]">Full text requested: </dt>
              <dd className="inline">
                {request.include_full_text == null
                  ? 'not recorded'
                  : request.include_full_text
                    ? 'Yes'
                    : 'No'}
              </dd>
            </div>
            {asArray(request.keywords).length > 0 && (
              <div className="sm:col-span-2">
                <dt className="inline font-medium text-[#36443d]">Keywords: </dt>
                <dd className="inline">{asArray(request.keywords).join(', ')}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="rounded-xl border border-[#e2dccd] bg-[#faf6ec] p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#4f5c54]">
            Analysis summary
          </h3>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#36443d]">
            {result.overview || 'No overview summary was generated.'}
          </p>
          {corpusNote && (
            <p className="mt-3 rounded-lg border border-[#e2dccd] bg-white px-3 py-2 text-xs leading-relaxed text-[#4f5c54]">
              <Info className="mr-1 inline h-3.5 w-3.5 text-[#2a6f58]" aria-hidden="true" />
              {corpusNote}
            </p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3 text-xs leading-relaxed text-amber-900">
        <p className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            <span className="font-semibold">Scope and limits:</span> Findings describe only the
            retrieved corpus ({corpusSize} unique {corpusSize === 1 ? 'paper' : 'papers'}); they are
            not a global literature review and are not proof that a research gap is novel or that
            research is absent. Read and verify cited papers before relying on any finding.
          </span>
        </p>
      </div>

      <CoverageCharts coverage={coverage} analysis={analysis} corpusSize={corpusSize} />

      <div>
        <div className="flex flex-wrap items-center gap-1.5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#4f5c54]">
            Observed patterns in the retrieved corpus
          </h3>
          <InfoTip label="Observed patterns in the retrieved corpus">
            These facets are detected deterministically from retrieved metadata, abstracts and
            accessible full text. They describe this corpus only and are not proof that a topic,
            method or population is absent from the wider literature.
          </InfoTip>
        </div>
        {hasAnyFacet ? (
          <div className="mt-2 grid gap-3 md:grid-cols-2">
            <ThemesList themes={themes} corpusSize={corpusSize} />
            <FacetCard
              title="Topics detected"
              facets={analysis.topics}
              total={facetTotal}
              info="Topic labels attached to the retrieved records. Counts describe this corpus only."
            />
            <FacetCard
              title="Methods detected"
              facets={analysis.methods}
              total={facetTotal}
              info="Method terms detected in retrieved titles, abstracts, topics or accessible full text. Detection is deterministic and may miss unstated methods."
            />
            <FacetCard
              title="Populations detected"
              facets={analysis.populations}
              total={facetTotal}
              info="Population terms detected in the retrieved records. Counts describe this corpus only and are not a claim about all studies."
            />
            <FacetCard
              title="Datasets explicitly named"
              facets={analysis.datasets}
              total={facetTotal}
              info="Datasets named in the retrieved text. Datasets that were not named are not counted."
            />
            <FacetCard
              title="Under-represented within the retrieved corpus"
              facets={analysis.underrepresented_areas}
              total={facetTotal}
              info="Areas with fewer supporting records inside this retrieved corpus. This is not evidence that the area is under-researched globally."
            />
          </div>
        ) : (
          <p className="mt-2 rounded-xl border border-dashed border-[#c6bca6] bg-[#faf6ec] px-4 py-4 text-sm leading-relaxed text-[#4f5c54]">
            No specific topics, methods, datasets or populations were detected in the retrieved
            metadata for this corpus.
          </p>
        )}
        {facetNote && (
          <details className="mt-2 rounded-xl border border-[#e2dccd] bg-white px-3.5 py-2.5">
            <summary className="cursor-pointer text-xs font-semibold text-[#46534c]">
              How these coverage patterns are detected
            </summary>
            <p className="mt-2 text-xs leading-relaxed text-[#4f5c54]">{facetNote}</p>
          </details>
        )}
      </div>

      <div className="rounded-xl border border-[#e2dccd] bg-[#faf6ec] p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#4f5c54]">
          Data-collection limitations reported by authors
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-[#36443d]">
          {limitationCount > 0 || futureCount > 0
            ? `${limitationCount} limitation excerpt${limitationCount === 1 ? '' : 's'} and ${futureCount} future-work excerpt${futureCount === 1 ? '' : 's'} were extracted${
                papersWithStatements != null
                  ? ` from ${papersWithStatements} retrieved ${papersWithStatements === 1 ? 'paper' : 'papers'}`
                  : ''
              }. These are author-reported statements kept verbatim in the cited sections below.`
            : 'No author-reported limitation or future-work excerpts were extracted from this retrieved corpus. That means none were found in the accessible text using the extraction rules, not that the studies have no limitations.'}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
          <a href="#report-limitations" className="font-semibold text-[#1f5c4b] hover:underline">
            Read author-reported limitations
          </a>
          <a href="#report-future-directions" className="font-semibold text-[#1f5c4b] hover:underline">
            Read future research directions
          </a>
        </div>
      </div>

      <div>
        <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#4f5c54]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#2a6f58]" aria-hidden="true" />
          Data collection status
        </h3>
        <div className="mt-2">
          <DataCollectionStatus result={result} />
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-[#4f5c54]">
          {yearsMin != null || yearsMax != null
            ? `Publication years observed in retrieved records: ${yearsMin ?? 'not available'} to ${yearsMax ?? 'not available'}. `
            : 'Publication year range was not recorded. '}
          Missing records from an unavailable source are never treated as evidence that research on
          the topic is absent.
        </p>
      </div>

      {hasAccessData && countedAccess === 0 && corpusSize > 0 && (
        <p className="text-xs leading-relaxed text-[#4f5c54]">
          An access-level breakdown was recorded as zero analysed records. Check the retrieved paper
          records below for what was available.
        </p>
      )}
    </div>
  );
}
