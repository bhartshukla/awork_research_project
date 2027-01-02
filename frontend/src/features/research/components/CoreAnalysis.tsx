import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { workspacePath } from '../workspacePath';

import { Icon } from '../../../components/ui/Icon';
import { VirtualList } from '../../../components/ui/VirtualList';
import { RetryNotice } from '../../../components/feedback/RetryNotice';
import type { CorpusPaper, EvidenceRecord, GapReviewState, ResearchGapRecord, ResearchSession } from '../session/types';
import { COMPARISON_FIELDS, isHeadingFragment, selectComparisonPapers, selectTopicExcerpt } from '../evidence';
import { fetchOpenText } from '../api/openTextApi';
import { analyzeCorpusForReview, mergeStudyQuestions, retrieveReviewSources, reviewStudyQuestions } from '../sourceReview';
import { createLocalId } from '../session/sessionFactory';
import { describeGap, gapHeading } from '../gapPresentation';
import { createEvidenceContext, traceEvidence } from '../gapEvidence';
import { decideGap, gapOrigins } from '../gapReasoning';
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
    {items.filter(({ excerpt }) => !isHeadingFragment(excerpt)).map((item) => {
      const paper = papers.find(({ id }) => id === item.paperId);
      return <li key={item.id} className="pl-3 text-sm">
        {item.excerpt && <blockquote className="leading-6 text-ink">{item.excerpt}</blockquote>}
        <p className="result-meta mt-1">
          <SourceLink url={item.sourceUrl}>{paper?.title ?? 'Paper source'}</SourceLink>
          {!externalUrl(item.sourceUrl) && (paper?.title ?? 'Source link unavailable')}
          {paper?.year && ` · ${paper.year}`}{item.section && ` · ${item.section}`}
          {item.locator && item.locator !== item.section && ` · ${item.locator}`}
          {item.provider && ` · ${item.provider}`}{item.providerRecordId && ` · Record ${item.providerRecordId}`}
          {item.retrievedAt && ` · Retrieved ${item.retrievedAt.slice(0, 10)}`}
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

export function GapExplorer({ session, update }: { session: ResearchSession; update: AnalysisUpdate }) {
  const [showRejected, setShowRejected] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [gapType, setGapType] = useState('');
  const [decisionFilter, setDecisionFilter] = useState('');
  const [sortBy, setSortBy] = useState('support');
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [savingReview, setSavingReview] = useState<string>();
  const [decisionError, setDecisionError] = useState('');
  const [limit, setLimit] = useState(6);
  const [reviewState, setReviewState] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [lastReviewTerms, setLastReviewTerms] = useState<string>();
  const analysisRequest = useRef<AbortController | null>(null);
  const rejectedFilterRef = useRef<HTMLInputElement>(null);
  useEffect(() => () => analysisRequest.current?.abort(), [session.id]);
  const papers = session.corpus?.papers ?? [];
  const context = useMemo(() => createEvidenceContext(session.corpus, session.openTexts), [session.corpus, session.openTexts]);
  const allRows = useMemo(() => session.gaps.map((gap) => ({ gap, detail: describeGap(gap, session.evidence, context) })),
    [session.gaps, session.evidence, context]);
  const gapTypes = [...new Set(allRows.filter(({ detail }) => detail.studies.length).map(({ gap }) => gap.category))].sort();
  const rows = allRows.filter(({ gap, detail }) => (showRejected || gap.status !== 'rejected') &&
    (!savedOnly || session.savedGapIds?.includes(gap.id)) &&
    (gap.status === 'rejected' || detail.support.length > 0 || gap.review || session.savedGapIds?.includes(gap.id)) &&
    (!decisionFilter || decisionFilter === detail.outcome || (decisionFilter === 'under_review' && gap.review?.state === 'under_review')) &&
    (!gapType || gapType === detail.origin || gapType === gap.category || (gapType === 'study-questions' && detail.question) ||
      (gapType === 'main' && detail.main) || (gapType === 'partial' && !detail.main && !detail.question)))
    .sort((a, b) => (sortBy === 'reviewed'
      ? (b.gap.review?.updatedAt ?? '').localeCompare(a.gap.review?.updatedAt ?? '') : 0) ||
      b.detail.rank - a.detail.rank || a.gap.title.localeCompare(b.gap.title));
  const assessed = allRows.filter(({ gap, detail }) => gap.status !== 'rejected' && detail.studies.length > 0 && !detail.question);
  const mainCount = assessed.filter(({ detail }) => detail.main).length;
  const coverage = session.gapSearchCoverage;
  const statuses = coverage?.providers ?? session.corpus?.providerStatuses ?? [];
  const attempted = statuses.filter(({ role, requestCount, queriesExecuted }) => role === 'search' && (requestCount || queriesExecuted.length));
  const responded = statuses.filter(({ role, status }) => role === 'search' && (status === 'ok' || status === 'partial'));
  const linked = useMemo(() => session.evidence.filter(item => traceEvidence(item, context)), [session.evidence, context]);

  async function reviewSources(evidenceTerms?: string) {
    if (analysisRequest.current || session.status === 'retrieving') return;
    const controller = new AbortController();
    analysisRequest.current = controller;
    setReviewing(true);
    setLastReviewTerms(evidenceTerms);
    setReviewError('');
    setReviewState('Searching academic sources and checking available full text…');
    try {
      const review = await retrieveReviewSources(session, controller.signal, 'gaps', undefined, evidenceTerms);
      let reviewedSession = session;
      const saved = await update((current) => {
        if (controller.signal.aborted) return {};
        const changes = review.apply(current);
        reviewedSession = { ...current, ...changes };
        return changes;
      });
      if (controller.signal.aborted) return;
      if (!saved) { setReviewState(''); setReviewError('The results could not be saved.'); return; }
      setReviewState('Checking whether the studies support a testable follow-up question…');
      const questions = await reviewStudyQuestions(reviewedSession, controller.signal, evidenceTerms);
      if (controller.signal.aborted) return;
      if (questions.length) {
        const savedQuestions = await update((current) => {
          if (controller.signal.aborted) return {};
          const gaps = mergeStudyQuestions(current, questions);
          reviewedSession = { ...current, gaps };
          return { gaps };
        }, reviewedSession.corpus);
        if (!savedQuestions) setReviewError('The follow-up questions could not be saved. The source review is still available.');
      }
      const updatedContext = createEvidenceContext(reviewedSession.corpus, reviewedSession.openTexts);
      const gapsAvailable = reviewedSession.gaps.filter((gap) => gap.status !== 'rejected')
        .map(gap => describeGap(gap, reviewedSession.evidence, updatedContext)).filter(detail => detail.support.length > 0);
      const message = review.sourceSearchFailed ? 'The live search was unavailable. Saved sources were reviewed.'
        : `Providers reached: ${review.providers}. Licensed full texts checked: ${review.fullTexts}.`;
      if (review.sourceSearchFailed) setReviewError('The live source search could not finish. Any saved evidence is still available.');
      const gapCount = gapsAvailable.filter(detail => !detail.question).length;
      if (!controller.signal.aborted) setReviewState(gapCount
        ? `Found ${gapCount} gap ${gapCount === 1 ? 'candidate' : 'candidates'} with source excerpts. ${message}`
        : gapsAvailable.length ? `The review surfaced source-linked study questions. ${message}`
        : `No gap was supported by this search. ${message}`);
    } catch {
      if (!controller.signal.aborted) { setReviewState(''); setReviewError('The review could not finish. Your existing evidence is still available.'); }
    } finally {
      if (analysisRequest.current === controller) analysisRequest.current = null;
      if (!controller.signal.aborted) setReviewing(false);
    }
  }

  async function changeStatus(gap: ResearchGapRecord, state: GapReviewState) {
    if (savingReview) return;
    setSavingReview(gap.id);
    setDecisionError('');
    let applied = false;
    const notes = reviewNotes[gap.id] ?? gap.review?.notes ?? '';
    const expected = describeGap(gap, session.evidence, context).evidenceKey;
    try {
      const saved = await update((current) => {
        const evidenceContext = createEvidenceContext(current.corpus, current.openTexts);
        const item = current.gaps.find(candidate => candidate.id === gap.id);
        if (!item || describeGap(item, current.evidence, evidenceContext).evidenceKey !== expected ||
          item.review?.updatedAt !== gap.review?.updatedAt || item.status !== gap.status) return {};
        const next = decideGap(item, current.evidence, evidenceContext, state, notes, new Date().toISOString());
        if (!next) return {};
        applied = true;
        return { gaps: current.gaps.map(candidate => candidate.id === item.id ? next : candidate) };
      });
      if (!saved || !applied) setDecisionError('The review could not be saved. Reopen the latest session from Saved research, check the evidence, and try again.');
      else if (state === 'rejected' && !showRejected) rejectedFilterRef.current?.focus();
    } finally {
      setSavingReview(undefined);
    }
  }

  return <>
    <p className="workspace-description">Find open questions and limitations reported in relevant studies.</p>
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button className="btn-primary gap-2" type="button" aria-busy={reviewing} disabled={reviewing || session.status === 'retrieving'} onClick={() => void reviewSources()}>
        <Icon name={reviewing ? 'loader-4-line' : 'file-search-line'} /> {reviewing ? 'Reviewing sources…' : 'Analyze sources'}
      </button>
      {reviewing && <button type="button" className="btn-secondary" onClick={() => {
        analysisRequest.current?.abort(); analysisRequest.current = null;
        setReviewing(false); setReviewState('Source search stopped.');
      }}>Stop search</button>}
      <Link className="see-more-link" to={workspacePath(session.id, { view: 'assistant' })}><Icon name="chat-3-line" /> Ask the assistant</Link>
    </div>
    {reviewState && <p className="mt-2 text-sm text-muted" role="status">{reviewState}</p>}
    {reviewError && <RetryNotice message={reviewError} onRetry={() => void reviewSources(lastReviewTerms)} disabled={reviewing || session.status === 'retrieving'} />}
    {decisionError && <p role="alert" className="mt-2 text-sm text-warning">{decisionError}</p>}
    <p className="mt-3 text-sm text-muted">Candidates describe the retrieved corpus. A broader literature review is needed to establish novelty.</p>
    <details className="see-more mt-3">
      <summary>What was searched</summary>
      <div className="mt-2 space-y-2 text-sm">
        <p>{attempted.length} search providers attempted · {responded.length} responded fully or partially · Last search {(coverage?.searchedAt ?? session.search.retrievedAt)?.slice(0, 10) ?? 'unavailable'}</p>
        <p>{papers.length} saved paper records · {new Set(linked.map(({ paperId }) => paperId)).size} with traceable excerpts · {linked.filter(({ accessLevel }) => accessLevel === 'abstract').length} abstract excerpts · {linked.filter(({ accessLevel }) => accessLevel === 'partial').length} licensed section excerpts</p>
        <p>{papers.filter(paper => !paper.abstract).length} papers without an available abstract. Missing text and unavailable services limit coverage.</p>
        {coverage && <p>Latest source review checked up to {coverage.licensedChecks} eligible articles and retained {coverage.licensedRetrieved} licensed responses. {coverage.unavailable && 'No search provider completed this review. Earlier results were kept.'}</p>}
        <ul className="space-y-1">
          {statuses.map(status => <li key={status.provider} className="break-words">
            {status.label} · {status.status.replace(/_/g, ' ')} · {status.resultCount} records
            {status.errorCode && ` · ${status.errorCode.replace(/_/g, ' ')}`}
          </li>)}
        </ul>
        {(coverage?.warnings ?? session.corpus?.warnings ?? []).map((warning, index) => <p key={index} className="break-words">{warning}</p>)}
        <p>Searches use bounded provider results. A source review adds up to 48 close publications and checks up to six eligible full-text records.</p>
      </div>
    </details>
    {session.gaps.length > 0 && <div className="gap-filters mt-4 flex flex-wrap items-center gap-4 text-sm">
      <label className="inline-flex items-center gap-2"><input type="checkbox" checked={savedOnly} onChange={(event) => setSavedOnly(event.target.checked)} /> Saved gaps</label>
      <label className="inline-flex items-center gap-2"><input ref={rejectedFilterRef} type="checkbox" checked={showRejected} onChange={(event) => setShowRejected(event.target.checked)} /> Show rejected</label>
      <label className="inline-flex items-center gap-2">Evidence type
        <select className="field-input" value={gapType} onChange={(event) => { setGapType(event.target.value); setLimit(6); }}>
          <option value="">All types</option>
          <option value="main">Main gaps</option>
          <option value="partial">Partial gaps</option>
          <option value="study-questions">Study questions</option>
          {Object.entries(gapOrigins).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          {gapTypes.map((type) => <option key={type} value={type}>{type}</option>)}
        </select>
      </label>
      <label className="inline-flex flex-wrap items-center gap-2">Validation status
        <select className="field-input" value={decisionFilter} onChange={(event) => { setDecisionFilter(event.target.value); setLimit(6); }}>
          <option value="">All statuses</option>
          <option value="under_review">Under review</option>
          {[...new Set(allRows.map(({ detail }) => detail.outcome))].sort().map(value => <option key={value}>{value}</option>)}
        </select>
      </label>
      <label className="inline-flex items-center gap-2">Sort by
        <select className="field-input" value={sortBy} onChange={event => setSortBy(event.target.value)}>
          <option value="support">Evidence strength</option>
          <option value="reviewed">Latest review</option>
        </select>
      </label>
    </div>}
    {!rows.length && <section className="result-rule">
      <h3 className="font-bold">{savedOnly || showRejected || gapType || decisionFilter ? 'No gaps match these filters' : 'Where to look next'}</h3>
      {!savedOnly && !showRejected && !gapType && !decisionFilter && <>
        <p className="workspace-description">{papers.length
          ? 'No candidate had enough traceable evidence for this review. Review the closest papers or focus on a specific population, setting, or method.'
          : 'Analyze sources to look for reviews and limitations, or refine your topic from the Papers tab.'}</p>
        <ul className="mt-3 space-y-2 text-sm">
          {defaultComparisonPapers(session, papers, 3).map((paper) => <li key={paper.id}>
            <SourceLink url={paperUrl(paper)}>{paper.title}</SourceLink>
          </li>)}
        </ul>
      </>}
    </section>}
    {rows.length > 0 && <ol className="gap-results" aria-label="Research gap results">
      {rows.slice(0, limit).map(({ gap, detail }) => {
      const counter = detail.opposing;
      const saved = session.savedGapIds?.includes(gap.id);
      const heading = gapHeading(gap, detail.studies[0]?.excerpt);
      const preview = !detail.support.length ? 'The available sources no longer support displaying this claim. The saved review remains available.'
        : detail.conflicting || detail.question || detail.origin === 'corpus_pattern' ? gap.description : detail.studies[0]?.excerpt;
      return <li key={gap.id} className="result-row">
        <div className="gap-result-header">
          <div className="min-w-0 break-words"><p className="result-meta">{detail.origin ? gapOrigins[detail.origin] : 'Unclassified saved candidate'} · {detail.publicationCount} cited publication records</p>
            <h3>{detail.support.length ? heading : 'Saved candidate requiring review'}</h3></div>
          <button className="see-more-link mt-2" type="button" aria-pressed={Boolean(saved)} onClick={() => void update((current) => {
            const ids = current.savedGapIds ?? [];
            return { savedGapIds: ids.includes(gap.id) ? ids.filter((id) => id !== gap.id) : [...ids, gap.id] };
          })}><Icon name={saved ? 'bookmark-fill' : 'bookmark-line'} /> {saved ? 'Saved' : 'Save gap'}</button>
        </div>
        <p className="font-medium text-sm">{detail.outcome}</p>
        {gap.proposedBy === 'model' && <p className="text-sm">AI-suggested study question</p>}
        {gap.proposedBy === 'deterministic' && <p className="text-sm">Suggested study question from a reported limitation</p>}
        <p className="leading-6 text-muted break-words">{shortExtract(preview ?? '')}</p>
        {detail.origin === 'corpus_pattern' && counter.length > 0 && <p className="text-sm">
          Other retrieved reports describe carrying out the omitted action under the same stated conditions. Compare how they measured it before treating the limitation as unresolved.
        </p>}
        <p className="text-sm leading-6"><strong>How to investigate</strong> {detail.opportunity}</p>
          {detail.studies.slice(0, 2).map((item) => <p className="text-sm" key={item.paperId}><SourceLink url={item.sourceUrl}>
            {shortExtract(papers.find(({ id }) => id === item.paperId)?.title ?? 'Open study', 95)}
          </SourceLink></p>)}
          <details className="see-more mt-2">
            <summary>See more evidence <Icon name="arrow-down-s-line" /></summary>
            <div className="mt-2 space-y-3">
            <p className="result-meta">{detail.confidence} · {detail.linkedFullText ? 'Includes licensed full-text excerpts' : 'Abstract-level evidence where available'}</p>
            <p className="text-sm">{detail.support.length} supporting excerpts · {detail.publicationCount} publication records · {detail.knownFamilies} known version-linked publication families · {detail.possibleRelationships.length} possible shared-study or version relationships</p>
            <p className="text-sm">{detail.independence}</p>
            {!!gap.dimensions && detail.support.length > 0 && <dl className="grid gap-2 text-sm sm:grid-cols-2">
              {Object.entries(gap.dimensions).map(([name, value]) => <div key={name} className="min-w-0 break-words"><dt className="font-medium capitalize">{name}</dt><dd>{value}</dd></div>)}
            </dl>}
            {detail.possibleRelationships.map(({ first, second, link }, index) => <p className="break-words text-sm" key={index}>
              {first} and {second} · {link.kind.replace(/_/g, ' ')} · <SourceLink url={link.sources[0]?.sourceUrl}>Relationship source</SourceLink>
            </p>)}
            {detail.support.length > 0 && <h4 className="font-medium">Supporting evidence</h4>}
            <EvidenceList items={detail.support} papers={papers} review={(id, validationStatus) =>
              void update((current) => ({ evidence: current.evidence.map((item) =>
                item.id === id ? { ...item, validationStatus } : item
              ) }))} />
            {counter.length > 0 && <div>
              <h4 className="mb-2">Potential counter-evidence</h4>
              <EvidenceList items={counter} papers={papers} />
            </div>}
            {gap.review && <p className="text-sm" role="status">
              {detail.decisionCurrent ? `Reviewer decision · ${gap.review.state.replace(/_/g, ' ')}` : 'Evidence changed or became unavailable. Review the sources again.'}
              {gap.review.updatedAt && ` · ${gap.review.updatedAt.slice(0, 10)}`}
            </p>}
            <label className="block text-sm">Reviewer notes or rejection reason
              <textarea className="field-input mt-1 w-full" rows={2} maxLength={2000}
                value={reviewNotes[gap.id] ?? gap.review?.notes ?? ''}
                onChange={event => setReviewNotes(current => ({ ...current, [gap.id]: event.target.value }))} />
            </label>
            <div className="flex flex-wrap gap-3">
              {gap.status !== 'rejected' && <button className="btn-secondary" type="button"
                disabled={reviewing || session.status === 'retrieving'}
                onClick={() => void reviewSources(heading.slice(0, 120))}>Check more studies</button>}
              {gap.status !== 'rejected' && <Link className="btn-secondary" to={workspacePath(session.id, { view: 'datasets', gap: gap.id })}>Find data for this gap</Link>}
              <button className="btn-secondary" type="button" disabled={Boolean(savingReview)}
                onClick={() => void changeStatus(gap, 'under_review')}>
                {gap.status === 'rejected' || gap.review?.state === 'confirmed' ? 'Reopen review' : gap.review?.state === 'under_review' ? 'Save review notes' : 'Mark under review'}
              </button>
              {gap.status !== 'rejected' && <>
                <button className="btn-secondary" type="button" disabled={Boolean(savingReview) || !detail.confirmable}
                  onClick={() => void changeStatus(gap, 'confirmed')}>Confirm within this corpus</button>
                <button className="btn-secondary" type="button" disabled={Boolean(savingReview)}
                  onClick={() => void changeStatus(gap, 'rejected')}>Reject gap</button>
              </>}
            </div>
            </div>
          </details>
      </li>;
    })}</ol>}
    {assessed.length > 0 && <section className="result-rule" aria-labelledby="gap-coverage-heading">
      <h3 id="gap-coverage-heading" className="font-bold">Evidence coverage</h3>
      <p className="workspace-description">Main gaps show compatible limitations in the retrieved publications. Partial gaps include single-source statements and incomplete or conflicting evidence.</p>
      <div className="gap-coverage mt-3 grid max-w-lg gap-2">
        {[['Main gaps', mainCount], ['Partial gaps', assessed.length - mainCount]].map(([label, count]) =>
          <label key={label} className="grid grid-cols-[6rem_1fr_auto] items-center gap-3 text-sm">
            {label}<meter className="w-full" min={0} max={assessed.length} value={Number(count)} />{count}
          </label>)}
      </div>
    </section>}
    {rows.length > limit && <button className="btn-secondary mt-3 gap-2" type="button" onClick={() => setLimit(limit + 6)}>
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
    item.claimType === claimType && item.validationStatus !== 'rejected' && !isHeadingFragment(item.excerpt));
}

function comparisonValue(session: ResearchSession, paper: CorpusPaper, field: string): string {
  if (field === 'Year') return paper.year?.toString() ?? '';
  if (field === 'Venue') return paper.venue ?? '';
  return [...new Set(dimensionEvidence(session, paper, field).flatMap(({ excerpt }) => excerpt ? [excerpt] : []))].join(' ');
}

const keyComparisonFields = ['Methodology', 'Findings', 'Limitations'];

function defaultComparisonPapers(session: ResearchSession, papers: CorpusPaper[], limit = 2) {
  return selectComparisonPapers(papers, session.evidence, session.corpus?.queryPlan, limit);
}

function comparisonMissing(session: ResearchSession, paper: CorpusPaper, field: string) {
  if (field === 'Year' || field === 'Venue') return 'Unreported in source metadata';
  return paper.abstract || session.openTexts?.[paper.id]?.sections.length
    ? 'Not found in available text' : 'Source text unavailable';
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
      [field, ...papers.map((paper) => comparisonValue(session, paper, field) || comparisonMissing(session, paper, field))],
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
  const defaultIds = defaultComparisonPapers(session, papers).map(({ id }) => id);
  const selectedIds = session.selectedPaperIds ?? defaultIds;
  const selected = selectedIds.flatMap((id) => {
    const paper = papers.find((item) => item.id === id);
    return paper ? [paper] : [];
  });
  const years = [...new Set(papers.flatMap((paper) => paper.year ? [paper.year] : []))].sort((a, b) => b - a);
  const choices = papers.filter((paper) => !year || String(paper.year) === year);
  if (sort === 'newest') choices.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  if (!papers.length) return <p className="text-sm text-muted">Retrieve papers to build a comparison.</p>;

  const mainFields = ['Research objective', 'Methodology', 'Study design', 'Dataset', 'Findings', 'Limitations'];
  const availableFields = COMPARISON_FIELDS.filter((field) =>
    selected.some((paper) => comparisonValue(session, paper, field)));
  const coreFields = availableFields.filter((field) => mainFields.includes(field));
  const fields = allFields ? availableFields : coreFields.length ? coreFields :
    availableFields.filter((field) => field === 'Year' || field === 'Venue');
  const coverage = keyComparisonFields.map((field) => ({
    field, count: selected.filter((paper) => dimensionEvidence(session, paper, field).length).length,
  }));
  const designs = new Map<string, Set<string>>();
  for (const paper of selected) {
    for (const { excerpt } of dimensionEvidence(session, paper, 'Study design')) {
      const matches = excerpt?.match(/\b(?:cross-sectional|case-control|cohort study|randomi[sz]ed controlled trial|longitudinal study|systematic review|meta-analysis)\b/gi) ?? [];
      for (const match of matches) {
        const name = match.toLowerCase().replace('randomised', 'randomized');
        const citing = designs.get(name) ?? new Set<string>();
        citing.add(paper.id);
        designs.set(name, citing);
      }
    }
  }
  const sharedDesigns = [...designs].filter(([, ids]) => ids.size > 1);
  return <div className="space-y-4">
    <p className="workspace-description">Compare what the selected studies report.</p>
    {selected.length >= 2 && <details className="compare-coverage see-more">
      <summary>Evidence coverage <Icon name="arrow-down-s-line" /></summary>
      <ul>
        {coverage.map(({ field, count }) => <li key={field}><span>{field}</span>
            <meter min={0} max={selected.length} value={count} aria-label={`${field}: ${count} of ${selected.length} papers`} />
            <span>{count}/{selected.length}</span></li>)}
      </ul>
    </details>}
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
              const ids = current.selectedPaperIds ?? defaultIds;
              return { selectedPaperIds: ids.includes(paper.id) ? ids.filter((id) => id !== paper.id) : [...ids, paper.id].slice(0, 6) };
            })} />{' '}{paper.title} ({paper.year ?? 'Unknown'})
        </label></li>)}
      </ul>
    </details>
    {selected.length < 2 ? <p className="text-sm text-muted">Select at least two papers to compare.</p> : <>
      <section className="result-rule" aria-labelledby="compare-excerpt-heading">
        <h3 id="compare-excerpt-heading" className="font-bold">Comparison overview</h3>
        {coverage.every(({ count }) => !count) && <p className="workspace-description">These sources lack comparable excerpts. Select papers with abstracts or check licensed full text in Papers.</p>}
        {sharedDesigns.length > 0 && <p className="workspace-description">
          Shared study designs include {sharedDesigns.map(([name, ids]) => `${name} (${ids.size} papers)`).join(', ')}.
        </p>}
        {coverage.some(({ count }) => count && count < selected.length) && <p className="workspace-description">
          Evidence coverage differs across these papers. Compare details only where the source text supports them.
        </p>}
        <ul className="mt-3 space-y-3 text-sm">
          {selected.map((paper) => {
            const method = dimensionEvidence(session, paper, 'Methodology')[0];
            const finding = dimensionEvidence(session, paper, 'Findings')[0];
            return <li key={paper.id}>
              <p className="font-medium">{paper.title}</p>
              {method?.excerpt && <p><strong>Method</strong> {shortExtract(method.excerpt, 160)} <SourceLink url={method.sourceUrl}>Source</SourceLink></p>}
              {finding?.excerpt && <p><strong>Finding</strong> {shortExtract(finding.excerpt, 185)} <SourceLink url={finding.sourceUrl}>Source</SourceLink></p>}
              {!method?.excerpt && !finding?.excerpt && paper.abstract && <p className="text-muted">
                <strong>Abstract excerpt</strong> {shortExtract(selectTopicExcerpt(paper.abstract, session.corpus?.queryPlan), 185)} <SourceLink url={paperUrl(paper)}>Source</SourceLink>
              </p>}
            </li>;
          })}
        </ul>
      </section>
      {fields.length > 0 && <div className="comparison-scroll overflow-x-auto" tabIndex={0} role="region" aria-label="Comparison matrix">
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
            return <tr key={field}>
              <th scope="row" className="p-3 align-top">{field}{label && <span className="block text-xs font-normal text-muted">{label}</span>}</th>
              {selected.map((paper, index) => {
                const refs = dimensionEvidence(session, paper, field);
                return <td key={paper.id} className={`p-3 align-top ${values[index] ? distinct === 1 && known.length > 1 ? 'bg-primary-soft' : '' : 'text-muted'}`}>
                  {values[index].length > 230
                    ? <details className="see-more"><summary>Read excerpt <Icon name="arrow-down-s-line" /></summary><p>{values[index]}</p></details>
                    : values[index] || comparisonMissing(session, paper, field)}
                  {Boolean(refs.length) && <div className="mt-1 flex flex-wrap gap-2 text-xs">
                    {refs.map((item) => <SourceLink key={item.id} url={item.sourceUrl}>{item.locator ?? 'Source'}</SourceLink>)}
                  </div>}
                  {!refs.length && values[index] && <div className="mt-1 text-xs"><SourceLink url={paperUrl(paper)}>Source</SourceLink></div>}
                </td>;
              })}
            </tr>;
          })}</tbody>
        </table>
      </div>}
      {availableFields.length > fields.length || allFields ? <button className="see-more-link" type="button" onClick={() => setAllFields(!allFields)} aria-expanded={allFields}>
        {allFields ? 'Show fewer comparison fields' : 'See more comparison fields'} <Icon name={allFields ? 'arrow-up-s-line' : 'arrow-down-s-line'} />
      </button> : null}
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
    {detail && <PaperDetailDialog paper={detail} openText={session.openTexts?.[detail.id]} onClose={() => setDetail(null)} />}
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
        if (!current.corpus?.papers.some(item => item.id === paper.id && item.pmcid === openText.pmcid)) return {};
        const openTexts = { ...current.openTexts, [paper.id]: openText };
        return { openTexts, ...analyzeCorpusForReview({ ...current, openTexts }) };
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
      const entries = session.evidence.filter((item) => item.paperId === paper.id && item.validationStatus !== 'rejected'
        && !isHeadingFragment(item.excerpt));
      const groups = [...new Set(entries.map(({ claimType }) => claimType))];
      const finding = entries.find(({ claimType }) => claimType === 'Findings')?.excerpt;
      const preview = finding ?? (paper.abstract ? selectTopicExcerpt(paper.abstract, session.corpus?.queryPlan) : null);
      const authors = paper.authors.slice(0, 3).map(({ name }) => name).join(', ');
      const access = openText?.sections.length ? 'Licensed full-text excerpts'
        : paper.abstract ? 'Abstract available' : 'Metadata only';
      const meta = [authors && (paper.authors.length > 3 ? `${authors}, et al.` : authors),
        paper.year, paper.venue, paper.isPreprint && 'Preprint', access].filter(Boolean).join(' · ');
      return <article className="result-row scroll-mt-36" key={paper.id} ref={pinned?.id === paper.id ? selectedRow : undefined}>
        <h3>{paper.title}</h3>
        {meta && <p className="result-meta">{meta}</p>}
        {paper.relevance.matchedConcepts.length > 0 && <p className="result-meta">
          Matched {paper.relevance.matchedConcepts.slice(0, 3).join(', ')}
        </p>}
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
    {detail && <PaperDetailDialog paper={detail} openText={session.openTexts?.[detail.id]} onClose={() => setDetail(null)} />}
  </>;
}
