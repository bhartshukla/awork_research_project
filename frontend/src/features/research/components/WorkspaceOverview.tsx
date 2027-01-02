import { currentDatasets } from '../datasetResults';
import { Link } from 'react-router-dom';

import { Icon } from '../../../components/ui/Icon';
import { describeGap } from '../gapPresentation';
import { createEvidenceContext } from '../gapEvidence';
import type { ResearchSession } from '../session/types';
import { workspacePath } from '../workspacePath';

function WorkspaceLink({ sessionId, view, children }: { sessionId: string; view: string; children: string }) {
  return <Link className="see-more-link" to={workspacePath(sessionId, { view })}>{children} <Icon name="arrow-right-line" /></Link>;
}

export function WorkspaceOverview({ session, retrievedCount }: { session: ResearchSession; retrievedCount: number }) {
  const corpus = session.corpus;
  if (!corpus) return null;

  const papers = corpus.papers;
  const legacySearch = papers.length > 0 && papers.every(({ relevance }) => relevance.topicMatch === undefined);
  const context = createEvidenceContext(corpus, session.openTexts);
  const gaps = session.gaps.filter((gap) => gap.status !== 'rejected' && describeGap(gap, session.evidence, context).studies.length);
  const withAbstract = papers.filter((paper) => paper.abstract).length;
  const withMethods = new Set(session.evidence.filter(({ claimType, validationStatus }) =>
    validationStatus !== 'rejected' && ['Methodology', 'Study design', 'Analysis techniques'].includes(claimType))
    .map(({ paperId }) => paperId)).size;
  const withFindings = new Set(session.evidence.filter(({ claimType, validationStatus }) =>
    validationStatus !== 'rejected' && claimType === 'Findings').map(({ paperId }) => paperId)).size;
  const dataMatches = !session.datasetSearch?.topic || session.datasetSearch.topic.trim() === session.input.topic.trim()
    ? currentDatasets(session).filter(({ topicMatch }) => topicMatch !== false).length : 0;
  const years = new Map<number, number>();
  for (const { year } of papers) {
    if (year) years.set(year, (years.get(year) ?? 0) + 1);
  }
  const recentYears = [...years].sort(([a], [b]) => a - b).slice(-7);
  const max = Math.max(1, ...recentYears.map(([, count]) => count));

  return <>
    <p className="workspace-description">
      {legacySearch ? 'This saved analysis used an earlier relevance check. Run the search again under Search details to apply close-topic screening.' : papers.length
        ? `We found ${papers.length} of ${retrievedCount} retrieved papers with a close topic match.`
        : corpus.partial ? 'The available search results contained no close matches.'
          : 'The search returned no close matches. Try a more specific phrase or another name for the topic.'}
    </p>
    <dl className="metric-strip metric-strip-expanded">
      <div><dt>{legacySearch ? 'Saved papers' : 'Matching papers'}</dt><dd>{papers.length}</dd></div>
      <div><dt>Abstracts available</dt><dd>{withAbstract}</dd></div>
      <div><dt>Gaps and questions</dt><dd>{gaps.length}</dd></div>
      <div><dt>Dataset matches</dt><dd>{session.datasetSearch ? dataMatches : '—'}</dd></div>
    </dl>

    {papers.length > 0 && <section className="result-rule overview-insights" aria-label="Evidence availability">
      <div>
        <h3 className="text-lg font-bold">What the papers report</h3>
        <p className="workspace-description">Counts show how many matching papers have text available for each part of the analysis.</p>
        <ul className="compare-coverage mt-3">
          {([['Abstracts', withAbstract], ['Methods', withMethods], ['Findings', withFindings]] as const).map(([label, count]) =>
            <li key={label}><span>{label}</span><meter min={0} max={papers.length} value={count} aria-label={`${label}: ${count} of ${papers.length}`} />
              <span>{count}/{papers.length}</span></li>)}
        </ul>
      </div>
      <div>
        <h3 className="text-lg font-bold">Continue your research</h3>
        <ul className="mt-2 space-y-1">
          <li><WorkspaceLink sessionId={session.id} view="gaps">Review unanswered questions</WorkspaceLink></li>
          <li><WorkspaceLink sessionId={session.id} view="compare">Compare how papers studied the question</WorkspaceLink></li>
          <li><WorkspaceLink sessionId={session.id} view="datasets">Find datasets for this topic</WorkspaceLink></li>
          <li><WorkspaceLink sessionId={session.id} view="assistant">Ask the research assistant</WorkspaceLink></li>
        </ul>
      </div>
    </section>}

    {papers.length > 0 && <section className="result-rule" aria-labelledby="top-papers-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-bold" id="top-papers-heading">Papers to start with</h3>
        <WorkspaceLink sessionId={session.id} view="papers">See all matching papers</WorkspaceLink>
      </div>
      <ol className="result-list">
        {papers.slice(0, 3).map((paper) => <li className="result-row" key={paper.id}>
          <h4><Link to={workspacePath(session.id, { view: 'papers', paper: paper.id })} className="hover:underline">{paper.title}</Link></h4>
          <p className="result-meta">{[paper.authors[0]?.name, paper.year, paper.venue].filter(Boolean).join(' · ') || 'Publication details unavailable'}</p>
          {paper.relevance.matchedConcepts.length > 0 && <p className="text-sm text-muted">
            <strong className="font-medium text-ink">Topic matches</strong> {paper.relevance.matchedConcepts.slice(0, 4).join(', ')}
          </p>}
        </li>)}
      </ol>
    </section>}

    <section className="result-rule grid gap-7 lg:grid-cols-2" aria-label="Research coverage">
      <div>
        <h3 className="text-lg font-bold">Gaps worth checking</h3>
        {gaps.length ? <>
          <p className="workspace-description">Open the gap candidates and study questions to check their evidence.</p>
          <WorkspaceLink sessionId={session.id} view="gaps">Review the evidence</WorkspaceLink>
        </> : <p className="app-empty">The available text did not support a gap candidate for this search.</p>}
      </div>
      {recentYears.length > 0 && <figure>
        <figcaption className="text-lg font-bold">Papers by year</figcaption>
        <p className="mt-1 text-xs text-muted">Most recent {recentYears.length} publication {recentYears.length === 1 ? 'year' : 'years'} in your matches</p>
        <ul className="scope-chart" aria-label="Paper counts by publication year">
          {recentYears.map(([year, count]) => <li key={year}>
            <span>{year}</span><span className="scope-chart-track" aria-hidden="true">
              <span className="scope-chart-value" style={{ width: `${count / max * 100}%` }} />
            </span><span aria-label={`${count} papers`}>{count}</span>
          </li>)}
        </ul>
      </figure>}
    </section>
  </>;
}
