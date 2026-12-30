import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { Icon } from '../../../components/ui/Icon';
import { VirtualList } from '../../../components/ui/VirtualList';
import { RetryNotice } from '../../../components/feedback/RetryNotice';
import type { CorpusPaper, EvidenceRecord, ResearchGapRecord, ResearchSession } from '../session/types';
import { analyzeCorpus, COMPARISON_FIELDS, selectTopicExcerpt } from '../evidence';
import { fetchOpenText } from '../api/openTextApi';
import { getAssistantStatus, rankEvidence } from '../api/assistantApi';
import { analyzeCorpusForReview, retrieveReviewSources } from '../sourceReview';
import { createLocalId } from '../session/sessionFactory';
import { PaperDetailDialog } from './PaperDetailDialog';
import { downloadText, externalUrl, paperUrl, type AnalysisUpdate } from './analysisHelpers';

export function SourceLink({ url, children }: { url?: string | null; children: ReactNode }) {
  const href = externalUrl(url);
  return href ? <a className="text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary" href={href} target="_blank" rel="noreferrer">{children}</a> : null;
}

export function EvidenceList({ items, papers, review }: {
  items: EvidenceRecord[]; papers: CorpusPaper[];
  review?: (id: string, status: EvidenceRecord['validationStatus']) => void;
}) {
  return <ul className="space-y-3">
    {items.map((item) => {
      const paper = papers.find(({ id }) => id === item.paperId);
      return <li key={item.id} className="border-l-2 border-line pl-3 text-sm">
        {item.excerpt && <blockquote className="leading-6 text-ink">{item.excerpt}</blockquote>}
        <p className="result-meta mt-1">
          <SourceLink url={item.sourceUrl}>{paper?.title ?? 'Paper source'}</SourceLink>
          {!externalUrl(item.sourceUrl) && (paper?.title ?? 'Source link unavailable')}
          {paper?.year && ` · ${paper.year}`}{item.section && ` · ${item.section}`}
          {item.licenseUrl && <> · <SourceLink url={item.licenseUrl}>License</SourceLink></>}
          {item.validationStatus === 'reviewed' && ' · Reviewed'}
          {item.validationStatus === 'rejected' && ' · Rejected'}
        </p>
        {review && <div className="mt-1 flex gap-3 text-xs">
          <button type="button" className="text-primary underline"
            disabled={item.validationStatus === 'reviewed'} onClick={() => review(item.id, 'reviewed')}>Review excerpt</button>
          <button type="button" className="text-primary underline"
            disabled={item.validationStatus === 'rejected'} onClick={() => review(item.id, 'rejected')}>Reject excerpt</button>
        </div>}
      </li>;
    })}
  </ul>;
}

function associatedEvidence(session: ResearchSession, gap: ResearchGapRecord) {
  return session.evidence.filter((item) => gap.evidenceIds.includes(item.id));
}

export function GapExplorer({ session, update }: { session: ResearchSession; update: AnalysisUpdate }) {
  const [showRejected, setShowRejected] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [limit, setLimit] = useState(6);
  const [reviewState, setReviewState] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [highlighted, setHighlighted] = useState<string[]>([]);
  const analysisRequest = useRef<AbortController | null>(null);
  useEffect(() => () => analysisRequest.current?.abort(), [session.id]);
  const papers = session.corpus?.papers ?? [];
  const gaps = session.gaps.filter((gap) => (showRejected || gap.status !== 'rejected') &&
    (!savedOnly || session.savedGapIds?.includes(gap.id)) &&
    (gap.status === 'rejected' || session.evidence.some((item) => gap.evidenceIds.includes(item.id) &&
      item.validationStatus !== 'rejected' && externalUrl(item.sourceUrl))))
    .sort((a, b) => Number(b.evidenceIds.some((id) => highlighted.includes(id))) -
      Number(a.evidenceIds.some((id) => highlighted.includes(id))));

  async function reviewSources() {
    if (analysisRequest.current || session.status === 'retrieving') return;
    const controller = new AbortController();
    analysisRequest.current = controller;
    setReviewing(true);
    setReviewError('');
    setReviewState('Searching academic sources and checking available full text…');
    setHighlighted([]);
    try {
      const review = await retrieveReviewSources(session, controller.signal, 'gaps');
      let analyzed = analyzeCorpusForReview(session);
      const saved = await update((current) => {
        const changes = review.apply(current);
        analyzed = { evidence: changes.evidence ?? current.evidence, gaps: changes.gaps ?? current.gaps,
          paperIntelligence: changes.paperIntelligence ?? current.paperIntelligence };
        return changes;
      });
      if (controller.signal.aborted) return;
      if (!saved) { setReviewState(''); setReviewError('The results could not be saved.'); return; }
      const evidence = analyzed.evidence.filter((item) => externalUrl(item.sourceUrl) && item.validationStatus !== 'rejected');
      const gapsAvailable = analyzed.gaps.filter((gap) => gap.status !== 'rejected' &&
        evidence.some(({ id }) => gap.evidenceIds.includes(id)));
      const prompt = `Which excerpts identify a limitation or an open research question about ${session.input.topic}?`;
      const relevant = gapsAvailable.flatMap(({ evidenceIds }) => evidence.filter(({ id }) => evidenceIds.includes(id)));
      if (relevant.length) {
        const runtime = await getAssistantStatus(controller.signal).catch(() => null);
        if (runtime?.provider === 'ollama' && runtime.available) {
          const selected = await rankEvidence(prompt, relevant, controller.signal).catch(() => null);
          if (controller.signal.aborted) return;
          if (selected?.ids.length) setHighlighted(selected.ids);
        }
      }
      const coverage = review.sourceSearchFailed ? 'The live search was unavailable. Saved sources were reviewed.'
        : `${review.providers} academic sources responded. ${review.fullTexts} additional licensed full-text records were checked.`;
      if (review.sourceSearchFailed) setReviewError('The live source search could not finish. Any saved evidence is still available.');
      if (!controller.signal.aborted) setReviewState(gapsAvailable.length
        ? `Found ${gapsAvailable.length} ${gapsAvailable.length === 1 ? 'candidate' : 'candidates'} with source excerpts. ${coverage}`
        : `No source-linked gap emerged from this review. ${coverage} Try narrowing the population, setting, or method.`);
    } catch {
      if (!controller.signal.aborted) { setReviewState(''); setReviewError('The review could not finish. Your existing evidence is still available.'); }
    } finally {
      if (analysisRequest.current === controller) analysisRequest.current = null;
      if (!controller.signal.aborted) setReviewing(false);
    }
  }

  function changeStatus(gap: ResearchGapRecord, status: string) {
    void update((current) => ({
      gaps: current.gaps.map((item) => item.id === gap.id ? { ...item, status } : item),
    }));
  }

  return <>
    <p className="workspace-description">Search for scholarly reviews, check available full text, and trace potential gaps back to the papers that support them.</p>
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button className="btn-primary gap-2" type="button" aria-busy={reviewing} disabled={reviewing || session.status === 'retrieving'} onClick={() => void reviewSources()}>
        <Icon name={reviewing ? 'loader-4-line' : 'file-search-line'} /> {reviewing ? 'Reviewing sources…' : 'Analyze sources'}
      </button>
      {reviewing && <button type="button" className="btn-secondary" onClick={() => {
        analysisRequest.current?.abort(); analysisRequest.current = null;
        setReviewing(false); setReviewState('Source search stopped.');
      }}>Stop search</button>}
      <Link className="see-more-link" to="?view=assistant"><Icon name="chat-3-line" /> Ask the assistant</Link>
    </div>
    {reviewState && <p className="mt-2 text-sm text-muted" role="status">{reviewState}</p>}
    {reviewError && <RetryNotice message={reviewError} onRetry={() => void reviewSources()} disabled={reviewing || session.status === 'retrieving'} />}
    {session.gaps.length > 0 && <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
      <label className="inline-flex items-center gap-2"><input type="checkbox" checked={savedOnly} onChange={(event) => setSavedOnly(event.target.checked)} /> Saved gaps</label>
      <label className="inline-flex items-center gap-2"><input type="checkbox" checked={showRejected} onChange={(event) => setShowRejected(event.target.checked)} /> Show rejected</label>
    </div>}
    {!gaps.length && <section className="result-rule">
      <h3 className="font-bold">{savedOnly || showRejected ? 'No gaps match these filters' : 'Where to look next'}</h3>
      {!savedOnly && !showRejected && <>
        <p className="workspace-description">{papers.length
          ? 'The available sources do not establish a gap. Check these papers for limitations, population coverage, or conflicting findings before framing a research question.'
          : 'Start with a topic search to find papers you can review.'}</p>
        <ul className="mt-3 space-y-2 text-sm">
          {papers.slice(0, 3).map((paper) => <li key={paper.id}>
            <SourceLink url={paperUrl(paper)}>{paper.title}</SourceLink>
          </li>)}
        </ul>
      </>}
    </section>}
    <VirtualList className="result-list" items={gaps.slice(0, limit)} itemKey={(gap) => gap.id} estimate={195} label="Research gap results">
    {(gap) => {
      const items = associatedEvidence(session, gap);
      const counter = session.evidence.filter(({ id }) => gap.counterEvidenceIds?.includes(id));
      const accepted = items.filter(({ validationStatus }) => validationStatus !== 'rejected');
      const supporters = new Set(accepted.filter(({ sourceUrl }) => externalUrl(sourceUrl)).map(({ paperId }) => paperId)).size;
      const saved = session.savedGapIds?.includes(gap.id);
      const observed = gap.id.startsWith('design-coverage:') || counter.length > 0;
      const claimType = observed ? 'Pattern across papers' : items[0]?.claimType;
      const heading = /^(?:Author-reported limitation|Author-reported future direction|Author-reported uncertainty) in /.test(gap.title)
        ? gap.category : gap.title;
      const preview = observed ? gap.description : accepted[0]?.excerpt;
      return <article key={gap.id} className="result-row">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3>{heading}</h3>
            <p className="result-meta">{[claimType, `${supporters} supporting ${supporters === 1 ? 'paper' : 'papers'}`,
              gap.evidenceIds.some((id) => highlighted.includes(id)) ? 'Selected by Ollama' : undefined,
              gap.status === 'reviewed' ? 'Reviewed' : gap.status === 'rejected' ? 'Rejected' : null].filter(Boolean).join(' · ')}</p>
          </div>
          <button className="see-more-link" type="button" aria-pressed={Boolean(saved)} onClick={() => void update((current) => {
            const ids = current.savedGapIds ?? [];
            return { savedGapIds: ids.includes(gap.id) ? ids.filter((id) => id !== gap.id) : [...ids, gap.id] };
          })}><Icon name={saved ? 'bookmark-fill' : 'bookmark-line'} /> {saved ? 'Saved' : 'Save gap'}</button>
        </div>
        {preview && <p className="text-sm leading-6 text-muted">{shortExtract(preview)}</p>}
        <details className="see-more">
          <summary>See more evidence <Icon name="arrow-down-s-line" /></summary>
          <div className="mt-2 space-y-3">
            <EvidenceList items={items} papers={papers} review={(id, validationStatus) =>
              void update((current) => ({ evidence: current.evidence.map((item) =>
                item.id === id ? { ...item, validationStatus } : item
              ) }))} />
            {counter.length > 0 && <div>
              <h4 className="mb-2">Potential counter-evidence</h4>
              <EvidenceList items={counter} papers={papers} />
            </div>}
            <div className="flex flex-wrap gap-3">
              <button className="btn-secondary" type="button" onClick={() => changeStatus(gap, 'reviewed')}>Mark gap reviewed</button>
              {gap.status === 'rejected'
                ? <button className="btn-secondary" type="button" onClick={() => changeStatus(gap, supporters ? 'source_linked' : 'retrieved')}>Restore gap</button>
                : <button className="btn-secondary" type="button" onClick={() => changeStatus(gap, 'rejected')}>Reject gap</button>}
            </div>
          </div>
        </details>
      </article>;
    }}
    </VirtualList>
    {gaps.length > limit && <button className="btn-secondary mt-3 gap-2" type="button" onClick={() => setLimit(limit + 6)}>
      See more gaps <Icon name="arrow-down-s-line" />
    </button>}
  </>;
}

export function shortExtract(value: string, max = 245): string {
  const line = value.trim().replace(/\s+/g, ' ');
  if (line.length <= max) return line;
  const end = line.lastIndexOf(' ', max);
  return `${line.slice(0, end > max / 2 ? end : max).trimEnd()}…`;
}

function dimensionEvidence(session: ResearchSession, paper: CorpusPaper, field: string) {
  const claimType = field === 'Limitations' ? 'Author-reported limitation'
    : field === 'Future work' ? 'Author-reported future direction' : field;
  return session.evidence.filter((item) => item.paperId === paper.id &&
    item.claimType === claimType && item.validationStatus !== 'rejected');
}

function comparisonValue(session: ResearchSession, paper: CorpusPaper, field: string): string {
  if (field === 'Year') return paper.year?.toString() ?? '';
  if (field === 'Venue') return paper.venue ?? '';
  return [...new Set(dimensionEvidence(session, paper, field).flatMap(({ excerpt }) => excerpt ? [excerpt] : []))].join(' ');
}

function csvCell(value: string) {
  const sanitized = /^\s*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${sanitized.replace(/"/g, '""')}"`;
}

function comparisonCsv(session: ResearchSession, papers: CorpusPaper[]) {
  const rows = [
    ['Dimension', ...papers.map(({ title }) => title)],
    ['Source', ...papers.map((paper) => paperUrl(paper) ?? 'Unknown')],
    ...COMPARISON_FIELDS.flatMap((field) => [
      [field, ...papers.map((paper) => comparisonValue(session, paper, field) || 'Unknown')],
      [`${field} sources`, ...papers.map((paper) =>
        [...new Set(dimensionEvidence(session, paper, field).flatMap(({ sourceUrl }) => externalUrl(sourceUrl) || []))].join(' ')
      )],
    ]),
  ];
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
}

export function Comparison({ session, update }: { session: ResearchSession; update: AnalysisUpdate }) {
  const papers = session.corpus?.papers ?? [];
  const [year, setYear] = useState('');
  const [sort, setSort] = useState('relevance');
  const [allFields, setAllFields] = useState(false);
  const [detail, setDetail] = useState<CorpusPaper | null>(null);
  const selectedIds = session.selectedPaperIds ?? papers.slice(0, 2).map(({ id }) => id);
  const selected = selectedIds.flatMap((id) => {
    const paper = papers.find((item) => item.id === id);
    return paper ? [paper] : [];
  });
  const years = [...new Set(papers.flatMap((paper) => paper.year ? [paper.year] : []))].sort((a, b) => b - a);
  const choices = papers.filter((paper) => !year || String(paper.year) === year);
  if (sort === 'newest') choices.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  if (!papers.length) return <p className="text-sm text-muted">Retrieve papers to build a comparison.</p>;

  const mainFields = ['Research objective', 'Methodology', 'Findings', 'Limitations', 'Year', 'Venue'];
  const fields = allFields ? COMPARISON_FIELDS : mainFields.filter((field) =>
    selected.some((paper) => comparisonValue(session, paper, field)));
  return <div className="space-y-4">
    <p className="workspace-description">Compare what the selected studies report.</p>
    {selected.length >= 2 && <div className="compare-coverage" aria-label="Available comparison evidence">
      <h3>What you can compare</h3>
      <p>Source coverage across {selected.length} selected papers</p>
      <ul>
        {['Methodology', 'Findings', 'Limitations'].map((field) => {
          const count = selected.filter((paper) => dimensionEvidence(session, paper, field).length).length;
          return <li key={field}><span>{field}</span>
            <meter min={0} max={selected.length} value={count} aria-label={`${field}: ${count} of ${selected.length} papers`} />
            <span>{count}/{selected.length}</span></li>;
        })}
      </ul>
    </div>}
    <details className="see-more">
      <summary><Icon name="list-check-2" /> Select papers ({selected.length}/6) <Icon name="arrow-down-s-line" /></summary>
    <div className="mt-2 flex flex-wrap gap-4">
      <label className="text-sm">Publication year
        <select className="field-input mt-1" value={year} onChange={(event) => setYear(event.target.value)}>
          <option value="">All years</option>{years.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
      <label className="text-sm">Sort papers
        <select className="field-input mt-1" value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="relevance">Relevance</option><option value="newest">Newest first</option>
        </select>
      </label>
    </div>
      <ul className="mt-2 max-h-52 space-y-2 overflow-auto text-sm">
        {choices.map((paper) => <li key={paper.id}><label>
          <input type="checkbox" checked={selectedIds.includes(paper.id)}
            disabled={!selectedIds.includes(paper.id) && selectedIds.length >= 6}
            onChange={() => void update((current) => {
              const ids = current.selectedPaperIds ?? papers.slice(0, 2).map(({ id }) => id);
              return { selectedPaperIds: ids.includes(paper.id) ? ids.filter((id) => id !== paper.id) : [...ids, paper.id].slice(0, 6) };
            })} />{' '}{paper.title} ({paper.year ?? 'Unknown'})
        </label></li>)}
      </ul>
    </details>
    {selected.length < 2 ? <p className="text-sm text-muted">Select at least two papers to compare.</p> : <>
      <div className="comparison-scroll overflow-x-auto" tabIndex={0} role="region" aria-label="Comparison matrix">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-canvas"><tr>
            <th scope="col" className="p-3">Dimension</th>
            {selected.map((paper) => <th key={paper.id} scope="col" className="min-w-48 p-3 align-top">
              <button type="button" className="text-left font-bold text-primary underline" onClick={() => setDetail(paper)}>{paper.title}</button>
              <button type="button" className="mt-2 block text-xs text-muted underline" onClick={() => void update((current) => ({
                selectedPaperIds: (current.selectedPaperIds ?? selectedIds).filter((id) => id !== paper.id),
              }))}>Remove from comparison</button>
            </th>)}
          </tr></thead>
          <tbody>{fields.map((field) => {
            const values = selected.map((paper) => comparisonValue(session, paper, field));
            const known = values.filter(Boolean);
            const distinct = new Set(known.map((value) => value.toLocaleLowerCase())).size;
            const selectedPaperIds = new Set(selected.map(({ id }) => id));
            const opposite = field === 'Findings' && session.gaps.some((gap) => gap.status !== 'rejected' &&
              gap.category === 'Research Contradiction' &&
              session.evidence.some((item) => gap.evidenceIds.includes(item.id) && selectedPaperIds.has(item.paperId)) &&
              session.evidence.some((item) => gap.counterEvidenceIds?.includes(item.id) && selectedPaperIds.has(item.paperId)));
            const label = opposite ? 'Potentially conflicting findings' : '';
            return <tr key={field} className="border-t border-line">
              <th scope="row" className="p-3 align-top">{field}{label && <span className="block text-xs font-normal text-muted">{label}</span>}</th>
              {selected.map((paper, index) => {
                const refs = dimensionEvidence(session, paper, field);
                return <td key={paper.id} className={`p-3 align-top ${values[index] ? distinct === 1 && known.length > 1 ? 'bg-primary-soft' : '' : 'text-muted'}`}>
                  {values[index].length > 230
                    ? <details className="see-more"><summary>Read excerpt <Icon name="arrow-down-s-line" /></summary><p>{values[index]}</p></details>
                    : values[index] || 'Not reported'}
                  {Boolean(refs.length) && <div className="mt-1 flex flex-wrap gap-2 text-xs">
                    {refs.map((item) => <SourceLink key={item.id} url={item.sourceUrl}>{item.locator ?? 'Source'}</SourceLink>)}
                  </div>}
                  {!refs.length && values[index] && <div className="mt-1 text-xs"><SourceLink url={paperUrl(paper)}>Source</SourceLink></div>}
                </td>;
              })}
            </tr>;
          })}</tbody>
        </table>
      </div>
      <button className="see-more-link" type="button" onClick={() => setAllFields(!allFields)} aria-expanded={allFields}>
        {allFields ? 'Show fewer comparison fields' : 'See more comparison fields'} <Icon name={allFields ? 'arrow-up-s-line' : 'arrow-down-s-line'} />
      </button>
      <div className="flex flex-wrap gap-2">
        <button className="btn-secondary gap-2" type="button" onClick={() => downloadText('awork-comparison.csv', comparisonCsv(session, selected), 'text/csv')}><Icon name="download-2-line" /> Export comparison CSV</button>
        <button className="btn-secondary" type="button" onClick={() => void update((current) => ({
          comparisons: [...current.comparisons, {
            id: createLocalId('comparison'), title: `${selected.length}-paper comparison`,
            paperIds: selected.map(({ id }) => id), createdAt: new Date().toISOString(),
            summary: comparisonCsv(session, selected),
          }],
        }))}>Save comparison report</button>
      </div>
    </>}
    {session.comparisons.length > 0 && <ul className="space-y-1 text-sm">{session.comparisons.map((report) =>
      <li key={report.id}><button className="text-primary underline" type="button" onClick={() =>
        downloadText('awork-saved-comparison.csv', report.summary, 'text/csv')}>{report.title} · {new Date(report.createdAt).toLocaleString()}</button></li>
    )}</ul>}
    {detail && <PaperDetailDialog paper={detail} onClose={() => setDetail(null)} />}
  </div>;
}

export function PaperIntelligence({ session, update, paperId }: { session: ResearchSession; update: AnalysisUpdate; paperId?: string | null }) {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(8);
  const [year, setYear] = useState('');
  const selectedRow = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (paperId) selectedRow.current?.scrollIntoView?.({ block: 'start' });
  }, [paperId]);
  const [detail, setDetail] = useState<CorpusPaper | null>(null);
  const [loadingPaper, setLoadingPaper] = useState('');
  const [loadingError, setLoadingError] = useState<{ paperId: string; message: string }>();
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), [session.id, session.corpus?.corpusId]);

  async function inspectOpenText(paper: CorpusPaper) {
    if (!paper.pmcid || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLoadingPaper(paper.id);
    setLoadingError(undefined);
    try {
      const openText = await fetchOpenText(paper.pmcid, controller.signal);
      if (controller.signal.aborted) return;
      await update((current) => {
        if (!current.corpus) return {};
        const openTexts = { ...current.openTexts, [paper.id]: openText };
        const result = analyzeCorpus(current.corpus, openTexts);
        const evidence = new Map(current.evidence.map((item) => [item.id, item]));
        const gaps = new Map(current.gaps.map((gap) => [gap.id, gap]));
        return {
          openTexts,
          ...result,
          evidence: result.evidence.map((item) => {
            const prior = evidence.get(item.id);
            return prior && prior.excerpt === item.excerpt
              ? { ...item, validationStatus: prior.validationStatus } : item;
          }),
          gaps: result.gaps.map((gap) => ({ ...gap, status: gaps.get(gap.id)?.status ?? gap.status })),
        };
      });
    } catch (error) {
      if (!controller.signal.aborted) setLoadingError({
        paperId: paper.id, message: error instanceof Error ? error.message : 'Open text is unavailable.',
      });
    } finally {
      if (request.current === controller) {
        request.current = null;
        setLoadingPaper('');
      }
    }
  }

  const papers = session.corpus?.papers;
  const years = [...new Set(papers?.flatMap(({ year }) => year ? [year] : []) ?? [])].sort((a, b) => b - a);
  const filtered = useMemo(() => (papers ?? []).filter((paper) =>
    (!year || String(paper.year) === year) && [paper.title, paper.doi, ...paper.authors.map(({ name }) => name)]
      .join(' ').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())), [papers, query, year]);
  const pinned = paperId ? filtered.find((paper) => paper.id === paperId) : undefined;
  const visible = pinned ? [pinned, ...filtered.filter((paper) => paper.id !== pinned.id)].slice(0, limit) : filtered.slice(0, limit);

  return <>
    {Boolean(papers?.length) && <div className="my-4 flex flex-wrap items-end gap-3">
      <label className="min-w-[170px] flex-1 text-sm">Find in papers
        <input className="field-input mt-1" type="search" value={query} placeholder="Title, author, or DOI"
          onChange={(event) => { setQuery(event.target.value); setLimit(8); }} />
      </label>
      <label className="text-sm">Year
        <select className="field-input mt-1" value={year} onChange={(event) => { setYear(event.target.value); setLimit(8); }}>
          <option value="">All years</option>{years.map((value) => <option value={value} key={value}>{value}</option>)}
        </select>
      </label>
    </div>}
    {!filtered.length && <p className="app-empty">{papers?.length ? 'No papers match these filters.' : 'No close matches were found. Broader results are available under Search details.'}</p>}
    <VirtualList className="result-list" items={visible} itemKey={(paper) => paper.id} estimate={212} label="Research paper results">
    {(paper) => {
      const openText = session.openTexts?.[paper.id];
      const entries = session.evidence.filter((item) => item.paperId === paper.id && item.validationStatus !== 'rejected');
      const groups = [...new Set(entries.map(({ claimType }) => claimType))];
      const finding = entries.find(({ claimType }) => claimType === 'Findings')?.excerpt;
      const preview = finding ?? (paper.abstract ? selectTopicExcerpt(paper.abstract, session.corpus?.queryPlan) : null);
      const author = paper.authors[0]?.name;
      const meta = [author && (paper.authors.length > 1 ? `${author} et al.` : author), paper.year, paper.venue].filter(Boolean).join(' · ');
      return <article className="result-row scroll-mt-36" key={paper.id} ref={pinned?.id === paper.id ? selectedRow : undefined}>
        <h3>{paper.title}</h3>
        {meta && <p className="result-meta">{meta}</p>}
        {preview && <p className="text-sm leading-6 text-muted"><strong className="text-ink">{finding ? 'Reported finding' : 'Abstract excerpt'}</strong> {shortExtract(preview)}</p>}
        <div className="mt-2">
          <div className="text-sm"><SourceLink url={paperUrl(paper)}>Open paper <Icon name="external-link-line" /></SourceLink></div>
          <details className="see-more" open={pinned?.id === paper.id ? true : undefined}>
            <summary>See more <Icon name="arrow-down-s-line" /></summary>
            <div className="mt-2 space-y-3 text-sm">
              {paper.relevance.matchedConcepts.length > 0 && <p className="text-muted"><strong className="text-ink">Why it matched</strong> {paper.relevance.matchedConcepts.slice(0, 8).join(', ')}</p>}
              {paper.abstract && <details className="see-more"><summary>Read the abstract <Icon name="arrow-down-s-line" /></summary><p className="mt-2 max-w-3xl leading-6">{paper.abstract}</p></details>}
              {groups.map((group) => <details key={group} className="see-more">
                <summary>{group} <Icon name="arrow-down-s-line" /></summary>
                <div className="mt-2"><EvidenceList items={entries.filter(({ claimType }) => claimType === group)} papers={[paper]} /></div>
              </details>)}
              <div className="flex flex-wrap items-center gap-4">
                {openText && <SourceLink url={openText.sourceUrl}>Licensed full text</SourceLink>}
                {paper.pmcid && !openText && <button type="button" className="see-more-link" disabled={Boolean(loadingPaper)}
                  onClick={() => void inspectOpenText(paper)}>{loadingPaper === paper.id ? 'Checking source…' : 'Check licensed full text'}</button>}
                <button type="button" className="see-more-link" onClick={() => setDetail(paper)}>Citation and provider details</button>
              </div>
              {loadingError?.paperId === paper.id && <RetryNotice message={loadingError.message} onRetry={() => void inspectOpenText(paper)} disabled={Boolean(loadingPaper)} />}
            </div>
          </details>
        </div>
      </article>;
    }}
    </VirtualList>
    {filtered.length > limit && <button className="btn-secondary mt-4 gap-2" type="button" onClick={() => setLimit(limit + 8)}>
      See more papers <Icon name="arrow-down-s-line" />
    </button>}
    {detail && <PaperDetailDialog paper={detail} onClose={() => setDetail(null)} />}
  </>;
}
