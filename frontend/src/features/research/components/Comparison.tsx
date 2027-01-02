import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { fetchOpenText } from '../api/openTextApi';
import { buildComparison, type ComparisonAnalysis } from '../comparisonEngine';
import { comparisonCsv } from '../comparisonExport';
import { comparisonGroups, comparisonPaperLimit, comparisonStatus, type ComparisonCell } from '../comparisonSchema';
import { selectComparisonPapers } from '../evidence';
import { analyzeCorpusForReview } from '../sourceReview';
import { createLocalId } from '../session/sessionFactory';
import type { ComparisonReport, ComparisonView, CorpusPaper, ResearchSession } from '../session/types';
import { EvidenceList, SourceLink } from './CoreAnalysis';
import { PaperDetailDialog } from './PaperDetailDialog';
import { downloadText, paperUrl, type AnalysisUpdate } from './analysisHelpers';

const defaultView: ComparisonView = { group: '', showMissing: true, hiddenFields: [] };
const empty: CorpusPaper[] = [];
const withoutDuplicates = (ids: string[], available: Set<string>) =>
  [...new Set(ids.filter(id => available.has(id)))].slice(0, comparisonPaperLimit);

function PaperLabel({ paper }: { paper: CorpusPaper }) {
  return <div className="min-w-0 break-words">
    <p className="font-medium">{paper.title}</p>
    <p className="result-meta">{paper.authors.map(({ name }) => name).join(', ') || 'Authors unavailable'} · {paper.year ?? 'Year unavailable'}{paper.isPreprint && ' · Preprint'}</p>
    <SourceLink url={paperUrl(paper)}>{paper.doi || 'Original source'}</SourceLink>
  </div>;
}

const Cell = memo(function Cell({ cell, paper }: { cell: ComparisonCell; paper: CorpusPaper }) {
  return <td className="p-3 align-top">
    <p className="result-meta font-medium">{comparisonStatus[cell.state]}</p>
    <p className="whitespace-pre-line">{cell.state === 'reported' ? cell.value : cell.reason}</p>
    {!!cell.citations.length && <details className="see-more mt-2">
      <summary>Source evidence<span className="sr-only"> for {paper.title}</span></summary>
      <EvidenceList items={cell.citations.map(({ evidence }) => evidence)} papers={[paper]} />
      <p className="text-xs text-muted">
        {cell.citations[0].publicationId === paper.id ? 'Canonical publication record' : 'Provider-linked publication family'}
      </p>
    </details>}
  </td>;
});

const Matrix = memo(function Matrix({ analysis, view, inspect }: {
  analysis: ComparisonAnalysis; view: ComparisonView; inspect: (paper: CorpusPaper) => void;
}) {
  const hidden = new Set(view.hiddenFields);
  return <section className="result-rule min-w-0" aria-labelledby="comparison-matrix-title">
    <h3 id="comparison-matrix-title" className="font-bold">Comparison matrix</h3>
    <div>
      {comparisonGroups.filter(group => !view.group || view.group === group.id).map(group => {
        const fields = group.fields.filter(([field]) => !hidden.has(field) &&
          (view.showMissing || analysis.profiles.some(profile => profile.cells[field].state !== 'not_reported')));
        return <details key={group.id} className="see-more mt-3"
          open={Boolean(view.group) || group.id === 'methods' || group.id === 'findings'}>
          <summary>{group.label}</summary>
          {!fields.length ? <p className="mt-2 text-sm text-muted">No fields match the current display settings.</p> :
            <div className="comparison-scroll mt-2 max-w-full overflow-x-auto" role="region" aria-label={group.label} tabIndex={0}>
              <table className="w-full border-collapse text-left text-sm"
                style={{ minWidth: 9 + 13 * analysis.profiles.length + 'rem' }}>
                <thead className="bg-canvas"><tr>
                  <th className="p-3" scope="col">Dimension</th>
                  {analysis.profiles.map(({ paper }) => <th className="p-3 align-top" key={paper.id} scope="col">
                    <button type="button" className="text-left font-bold text-primary underline" onClick={() => inspect(paper)}>{paper.title}</button>
                  </th>)}
                </tr></thead>
                <tbody>{fields.map(([id, label]) => <tr key={id}>
                  <th scope="row" className="p-3 align-top">{label}</th>
                  {analysis.profiles.map(profile => <Cell key={profile.paper.id} cell={profile.cells[id]} paper={profile.paper} />)}
                </tr>)}</tbody>
              </table>
            </div>}
        </details>;
      })}
    </div>
  </section>;
});

export function Comparison({ session, update }: { session: ResearchSession; update: AnalysisUpdate }) {
  const papers = session.corpus?.papers ?? empty;
  const byId = useMemo(() => new Map(papers.map(paper => [paper.id, paper])), [papers]);
  const available = useMemo(() => new Set(byId.keys()), [byId]);
  const defaults = useMemo(() => selectComparisonPapers(papers.filter(paper => paper.relevance.topicMatch !== false),
    session.evidence, session.corpus?.queryPlan).map(paper => paper.id), [papers, session.evidence, session.corpus?.queryPlan]);
  const selectedIds = useMemo(() => withoutDuplicates(session.selectedPaperIds ?? defaults, available),
    [session.selectedPaperIds, defaults, available]);
  const analysis = useMemo(() => buildComparison({ corpus: session.corpus, evidence: session.evidence, openTexts: session.openTexts },
    selectedIds.flatMap(id => byId.get(id) ?? [])), [selectedIds, byId, session.corpus, session.evidence, session.openTexts]);
  const [search, setSearch] = useState('');
  const [scope, setScope] = useState('all');
  const [limit, setLimit] = useState(20);
  const query = useDeferredValue(search.trim().toLowerCase());
  const choices = useMemo(() => papers.filter(paper =>
    (scope === 'all' || (scope === 'selected' ? selectedIds.includes(paper.id) : paper.relevance.topicMatch !== false)) &&
    (!query || [paper.title, paper.doi, paper.year, ...paper.authors.map(author => author.name),
      ...paper.providers].join(' ').toLowerCase().includes(query))), [papers, query, scope, selectedIds]);
  const active = session.comparisons.find(report => report.id === session.activeComparisonId);
  const [view, setView] = useState<ComparisonView>(active?.view ?? defaultView);
  const [fieldsOpen, setFieldsOpen] = useState(false);
  const [detail, setDetail] = useState<CorpusPaper | null>(null);
  const [removeId, setRemoveId] = useState<string>();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadingText, setLoadingText] = useState('');
  const pendingWrite = useRef(false);
  const textRequest = useRef<AbortController | null>(null);
  useEffect(() => () => textRequest.current?.abort(), []);
  const staleReport = Boolean(active?.evidenceSignature && active.evidenceSignature !== analysis.signature);
  const missingSaved = active?.paperIds.filter(id => !available.has(id)).length ?? 0;

  async function write(change: Parameters<AnalysisUpdate>[0], success?: string) {
    if (pendingWrite.current) return false;
    pendingWrite.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (!await update(change)) {
        setError('This change could not be saved. Reopen the latest session from Saved research and try again.');
        return false;
      }
      if (success) setMessage(success);
      return true;
    } finally {
      pendingWrite.current = false;
      setBusy(false);
    }
  }

  function togglePaper(id: string) {
    void write(current => {
      const ids = withoutDuplicates(current.selectedPaperIds ?? defaults, available);
      return { selectedPaperIds: ids.includes(id) ? ids.filter(previous => previous !== id)
        : [...ids, id].slice(0, comparisonPaperLimit) };
    });
  }

  async function checkText(paper: CorpusPaper) {
    if (!paper.pmcid || textRequest.current || session.openTexts?.[paper.id]) return;
    const controller = new AbortController();
    textRequest.current = controller;
    setLoadingText(paper.id);
    setMessage('');
    setError('');
    try {
      const openText = await fetchOpenText(paper.pmcid, controller.signal);
      if (controller.signal.aborted) return;
      const saved = await update(current => {
        if (controller.signal.aborted || !current.corpus?.papers.some(item => item.id === paper.id && item.pmcid === openText.pmcid)) return {};
        const openTexts = { ...current.openTexts, [paper.id]: openText };
        return { openTexts, ...analyzeCorpusForReview({ ...current, openTexts }) };
      });
      if (!controller.signal.aborted) {
        if (saved) setMessage('Licensed sections added to the shared research session.');
        else setError('The research session changed during retrieval. Reopen Saved research and retry the source request.');
      }
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Licensed sections could not be retrieved. Existing sources are still available.');
    } finally {
      if (textRequest.current === controller) textRequest.current = null;
      if (!controller.signal.aborted) setLoadingText('');
    }
  }

  async function openReport(report: ComparisonReport) {
    const saved = await write(current => current.comparisons.some(item => item.id === report.id)
      ? { activeComparisonId: report.id, selectedPaperIds: withoutDuplicates(report.paperIds, available) } : {},
    'Saved comparison opened with the currently retained sources.');
    if (saved) setView(report.view ?? defaultView);
  }

  function saveReport(asNew: boolean) {
    const now = new Date().toISOString();
    const id = !asNew && active ? active.id : createLocalId('comparison');
    const summary = comparisonCsv(analysis);
    void write(current => {
      const currentIds = withoutDuplicates(current.selectedPaperIds ?? defaults, available);
      if (JSON.stringify(currentIds) !== JSON.stringify(selectedIds) || current.evidence !== session.evidence ||
        current.openTexts !== session.openTexts || (!asNew && active && !current.comparisons.some(item => item.id === id))) return {};
      const title = active && !asNew && !/^\d+-paper comparison$/.test(active.title)
        ? active.title : selectedIds.length + '-paper comparison';
      const report: ComparisonReport = { id, title,
        paperIds: selectedIds, createdAt: asNew ? now : active?.createdAt ?? now, updatedAt: now, summary, view,
        evidenceSignature: analysis.signature };
      return { activeComparisonId: id, comparisons: current.comparisons.some(item => item.id === id)
        ? current.comparisons.map(item => item.id === id ? report : item) : [...current.comparisons, report] };
    }, 'Comparison saved in this browser.');
  }

  function removeReport(id: string) {
    void write(current => ({ comparisons: current.comparisons.filter(report => report.id !== id),
      ...(current.activeComparisonId === id ? { activeComparisonId: undefined } : {}) }), 'Saved comparison removed.')
      .then(saved => { if (saved) setRemoveId(undefined); });
  }

  return <div className="space-y-4 min-w-0 comparison-workspace">
    <p className="workspace-description">Compare reports in your shared corpus. Numerical interpretation requires aligned measurements and study conditions.</p>
    {message && <p role="status" className="text-sm">{message}</p>}
    {error && <p role="alert" className="text-sm text-warning break-words">{error} Existing comparison evidence remains available.</p>}
    {session.corpus?.partial && <p className="text-sm text-muted">Some providers were unavailable. This comparison uses the retained sources.</p>}
    {active && <p className="text-sm"><strong>{active.title}</strong> · {missingSaved ? missingSaved + ' saved papers are missing from this corpus. ' : ''}
      {staleReport ? 'The selection or evidence differs from the saved report. Review it before updating.' : 'Saved comparison is open.'}</p>}
    {papers.length ? <details className="see-more" open={selectedIds.length < 2}>
      <summary>Select papers ({selectedIds.length}/{comparisonPaperLimit})</summary>
      <div className="mt-3 flex flex-wrap gap-3">
        <label className="block min-w-0 text-sm">Search corpus
          <input className="field-input mt-1" type="search" value={search} onChange={event => { setSearch(event.target.value); setLimit(20); }} />
        </label>
        <label className="block text-sm">Paper filter
          <select className="field-input mt-1" value={scope} onChange={event => { setScope(event.target.value); setLimit(20); }}>
            <option value="all">All retained papers</option><option value="topic">Topic matches</option><option value="selected">Selected papers</option>
          </select>
        </label>
      </div>
      {!choices.length && <p className="mt-2 text-sm text-muted" role="status">No papers match this search.</p>}
      <ul className="mt-3 space-y-2">
        {choices.slice(0, limit).map(paper => <li key={paper.id} className="flex items-start gap-2">
          <input className="mt-1" type="checkbox" aria-label={'Select ' + paper.title}
            checked={selectedIds.includes(paper.id)} disabled={busy || (!selectedIds.includes(paper.id) && selectedIds.length >= comparisonPaperLimit)}
            onChange={() => togglePaper(paper.id)} />
          <PaperLabel paper={paper} />
        </li>)}
      </ul>
      {choices.length > limit && <button type="button" className="btn-secondary mt-3" onClick={() => setLimit(limit + 20)}>Show more papers</button>}
    </details> : <p className="text-sm text-muted">Retrieve papers from the workspace to build a comparison.</p>}

    {!!analysis.profiles.length && <section className="result-rule" aria-labelledby="comparison-selected-title">
      <h3 id="comparison-selected-title" className="font-bold">Selected papers</h3>
      <ul className="mt-3 space-y-3">
        {analysis.profiles.map(profile => <li key={profile.paper.id} className="min-w-0">
          <PaperLabel paper={profile.paper} />
          <p className="text-sm text-muted">{profile.coverage === 'licensed_sections' ? 'Validated licensed full-text sections retained'
            : profile.coverage === 'abstract_only' ? 'Abstract evidence only' : 'Metadata only · no attributable text'} · {profile.reportedCount} reported fields
            {profile.cells.methodology.state !== 'reported' && profile.cells.design.state !== 'reported' && ' · Methods are missing or unclear.'}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" aria-label={'Remove ' + profile.paper.title}
              disabled={busy} onClick={() => togglePaper(profile.paper.id)}>Remove</button>
            {profile.paper.pmcid && !session.openTexts?.[profile.paper.id] &&
              <button type="button" className="btn-secondary" disabled={Boolean(loadingText)}
                onClick={() => void checkText(profile.paper)}>
                {loadingText === profile.paper.id ? 'Checking licensed text…' : 'Check licensed text'}
              </button>}
          </div>
        </li>)}
      </ul>
    </section>}

    {analysis.profiles.length < 2 ? <p className="text-sm text-muted">Select at least two papers to compare.</p> : <>
      <section className="result-rule" aria-labelledby="comparison-overview-title">
        <h3 id="comparison-overview-title" className="font-bold">Comparison overview</h3>
        <p className="text-sm">{analysis.profiles.length} publication records · {analysis.profiles.filter(profile => profile.reportedCount > 0).length} with at least one supported field.</p>
        <p className="text-sm text-muted">Publication IDs and different DOI values do not establish independent studies. Abstracts and licensed sections cover only the retained text.</p>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <label>Comparison dimension
            <select className="field-input mt-1" value={view.group} onChange={event => setView({ ...view, group: event.target.value })}>
              <option value="">All dimensions</option>
              {comparisonGroups.map(group => <option key={group.id} value={group.id}>{group.label}</option>)}
            </select>
          </label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={view.showMissing}
            onChange={event => setView({ ...view, showMissing: event.target.checked })} /> Show missing fields</label>
        </div>
        <details className="see-more mt-3" onToggle={event => setFieldsOpen(event.currentTarget.open)}>
          <summary>Choose visible fields</summary>
          {fieldsOpen && <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {comparisonGroups.filter(group => !view.group || group.id === view.group).map(group => <fieldset key={group.id}>
              <legend className="text-sm font-medium">{group.label}</legend>
              {group.fields.map(([field, label]) => <label key={field} className="block text-sm">
                <input type="checkbox" checked={!view.hiddenFields.includes(field)} onChange={event => setView({
                  ...view, hiddenFields: event.target.checked ? view.hiddenFields.filter(item => item !== field) : [...view.hiddenFields, field],
                })} /> {label}
              </label>)}
            </fieldset>)}
            <button type="button" className="btn-secondary" onClick={() => setView({ ...view, hiddenFields: [] })}>Show all fields</button>
          </div>}
        </details>
      </section>
      <Matrix analysis={analysis} view={view} inspect={setDetail} />
      <section className="result-rule" aria-labelledby="comparison-numeric-title">
        <h3 id="comparison-numeric-title" className="font-bold">Numerical comparability</h3>
        {analysis.numerical.map(pair => <details className="see-more mt-2" key={pair.paperIds.join(':')}>
          <summary>{pair.directlyComparable ? 'Comparable as reported' : 'Not directly comparable'}<span className="sr-only"> · {pair.paperIds.map(id => byId.get(id)?.title).join(' / ')}</span></summary>
          <p className="break-words text-sm">{pair.paperIds.map(id => byId.get(id)?.title).join(' / ')}</p>
          {pair.directlyComparable ? <p className="text-sm">The retained reports align on the checked measurement and study fields. Check the original protocols before interpreting the result.</p>
            : <ul className="list-disc pl-5 text-sm">
              {pair.reasons.map(reason => <li key={reason}>{reason}</li>)}
            </ul>}
          {pair.relationship?.sources.map((source, index) => <p key={index} className="text-sm break-words">
            <SourceLink url={source.sourceUrl}>Publication or study relationship source</SourceLink> · {source.signal}
          </p>)}
          <EvidenceList items={pair.citations.map(({ evidence }) => evidence)} papers={papers} />
        </details>)}
      </section>
      <section className="result-rule" aria-labelledby="comparison-insights-title">
        <h3 id="comparison-insights-title" className="font-bold">Agreements, differences and limitations</h3>
        {!analysis.insights.length && <p className="text-sm text-muted">The retained evidence does not support a cross-paper finding. Inspect the individual reports and missing comparison dimensions.</p>}
        {analysis.insights.map(insight => <details className="see-more mt-2" key={insight.id}>
          <summary>{insight.title}</summary>
          <p className="text-sm">{insight.text}</p>
          <p className="text-xs text-muted">{new Set([...insight.citations, ...(insight.counterEvidence ?? [])].map(({ evidence }) => evidence.paperId)).size} cited publication records</p>
          <EvidenceList items={insight.citations.map(({ evidence }) => evidence)} papers={papers} />
          {!!insight.counterEvidence?.length && <>
            <h4 className="mt-2 text-sm font-medium">Counter-evidence</h4>
            <EvidenceList items={insight.counterEvidence.map(({ evidence }) => evidence)} papers={papers} />
          </>}
        </details>)}
      </section>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary" onClick={() => downloadText('awork-comparison.csv', comparisonCsv(analysis), 'text/csv')}>Export comparison CSV</button>
        <button type="button" className="btn-secondary" disabled={busy} onClick={() => saveReport(!active)}>
          {active ? 'Update saved comparison' : 'Save comparison report'}
        </button>
        {active && <button type="button" className="btn-secondary" disabled={busy} onClick={() => saveReport(true)}>Save as new comparison</button>}
      </div>
    </>}

    {!!session.comparisons.length && <section className="result-rule" aria-labelledby="comparison-saved-title">
      <h3 id="comparison-saved-title" className="font-bold">Saved comparisons</h3>
      <ul className="mt-2 space-y-3">
        {session.comparisons.map(report => <li key={report.id}>
          <p className="text-sm font-medium">{report.title} · {(report.updatedAt ?? report.createdAt).slice(0, 10)}</p>
          <div className="mt-1 flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" disabled={busy} onClick={() => void openReport(report)}>Open comparison</button>
            <button type="button" className="btn-secondary" onClick={() => downloadText(
              report.evidenceSignature ? 'awork-saved-comparison.csv' : 'awork-legacy-comparison.txt',
              report.summary, report.evidenceSignature ? 'text/csv' : 'text/plain')}>
              {report.evidenceSignature ? 'Download saved export' : 'Download legacy text'}
            </button>
            {removeId === report.id ? <>
              <button type="button" className="btn-secondary" disabled={busy} onClick={() => removeReport(report.id)}>Confirm removal</button>
              <button type="button" className="btn-secondary" onClick={() => setRemoveId(undefined)}>Cancel</button>
            </> : <button type="button" className="btn-secondary" disabled={busy} onClick={() => setRemoveId(report.id)}>Remove saved comparison</button>}
          </div>
        </li>)}
      </ul>
    </section>}
    {detail && <PaperDetailDialog paper={detail} openText={session.openTexts?.[detail.id]} onClose={() => setDetail(null)} />}
  </div>;
}
