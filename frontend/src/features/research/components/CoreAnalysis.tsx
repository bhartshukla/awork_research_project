import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { workspacePath } from '../workspacePath';

import { Icon } from '../../../components/ui/Icon';
import { VirtualList } from '../../../components/ui/VirtualList';
import { RetryNotice } from '../../../components/feedback/RetryNotice';
import type { CorpusPaper, EvidenceRecord, GapReviewState, ResearchGapRecord, ResearchSession } from '../session/types';
import { isHeadingFragment, selectComparisonPapers, selectTopicExcerpt } from '../evidence';
import { fetchOpenText } from '../api/openTextApi';
import { analyzeCorpusForReview, mergeStudyQuestions, retrieveReviewSources, reviewStudyQuestions } from '../sourceReview';
import { describeGap, gapHeading } from '../gapPresentation';
import { createEvidenceContext, traceEvidence } from '../gapEvidence';
import { decideGap, gapOrigins } from '../gapReasoning';
import { PaperDetailDialog } from './PaperDetailDialog';
import { externalUrl, paperUrl, type AnalysisUpdate } from './analysisHelpers';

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
          {selectComparisonPapers(papers, session.evidence, session.corpus?.queryPlan, 3).map((paper) => <li key={paper.id}>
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
