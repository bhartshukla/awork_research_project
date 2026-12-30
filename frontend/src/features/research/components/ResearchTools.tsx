import { useEffect, useId, useRef, useState, type FormEvent } from 'react';

import { Icon } from '../../../components/ui/Icon';
import { RetryNotice } from '../../../components/feedback/RetryNotice';
import { getAssistantStatus, rankEvidence } from '../api/assistantApi';
import { answerFromSession, asksAboutGaps, isChatGreeting } from '../assistant';
import { searchDatasets } from '../api/datasetApi';
import { retrieveReviewSources } from '../sourceReview';
import { createLocalId } from '../session/sessionFactory';
import { activeTopicResults } from '../session/topicResults';
import type { ResearchSession } from '../session/types';
import { EvidenceList, SourceLink } from './CoreAnalysis';
import { downloadText, paperUrl, type AnalysisUpdate } from './analysisHelpers';

const prompts = ['Find research gaps', 'Compare the study methods', 'Find relevant datasets'];

export function ResearchAssistant({ session, update }: {
  session: ResearchSession; update: AnalysisUpdate;
}) {
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [runtime, setRuntime] = useState<Awaited<ReturnType<typeof getAssistantStatus>>>();
  const [modelStatus, setModelStatus] = useState('');
  const [failedQuestion, setFailedQuestion] = useState('');
  const [remoteOptIn, setRemoteOptIn] = useState(false);
  const [pending, setPending] = useState('');
  const inputId = useId();
  const request = useRef<AbortController | null>(null);
  const latest = useRef<HTMLDivElement>(null);
  const retrieving = session.status === 'retrieving';
  const papers = session.corpus?.papers ?? [];

  useEffect(() => {
    const controller = new AbortController();
    void getAssistantStatus(controller.signal).then((result) => {
      if (!controller.signal.aborted) setRuntime(result);
    }).catch(() => undefined);
    return () => { controller.abort(); request.current?.abort(); };
  }, [session.id]);

  useEffect(() => {
    if (busy || session.chat.length) {
      const behavior = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
      const panel = latest.current?.closest<HTMLElement>('.assistant-panel-body');
      if (panel) panel.scrollTo?.({ top: panel.scrollHeight, behavior });
      else latest.current?.scrollIntoView?.({ block: 'nearest', behavior });
    }
  }, [busy, session.chat.length]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || request.current || retrieving) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setPending(trimmed);
    setFailedQuestion('');
    setModelStatus('');
    setPrompt('');
    try {
      const local = answerFromSession(session, trimmed);
      const fresh = /\b(?:find|search|look up|look for|refresh|check online)\b/i.test(trimmed);
      const gapQuestion = asksAboutGaps(trimmed);
      const datasetQuestion = /\bdatasets?\b/i.test(trimmed) && !gapQuestion;
      const needsLiveSearch = !isChatGreeting(trimmed) && (fresh || !local.sourceIds.length);
      const [review, datasetResult] = await Promise.all([
        !datasetQuestion && needsLiveSearch ? retrieveReviewSources(session, controller.signal, gapQuestion ? 'gaps' : 'topic') : undefined,
        datasetQuestion && needsLiveSearch ? searchDatasets(session, 1, controller.signal).catch(() => undefined) : undefined,
      ]);
      if (controller.signal.aborted) return;
      function sourcesFor(current: ResearchSession): Partial<ResearchSession> {
        if (review) return review.apply(current);
        if (!datasetResult) return {};
        const records = new Map(current.datasets.map((dataset) => [dataset.doi ?? dataset.id, dataset]));
        for (const dataset of datasetResult.datasets) {
          const key = dataset.doi ?? dataset.id;
          const existing = records.get(key);
          records.set(key, existing ? { ...dataset, id: existing.id } : dataset);
        }
        return { datasets: [...records.values()], datasetSearch: datasetResult.state };
      }
      const prepared = activeTopicResults({ ...session, ...sourcesFor(session) });
      let selectedIds: string[] = [];
      const useModel = !isChatGreeting(trimmed) && runtime?.available && (runtime.provider === 'ollama' || remoteOptIn);
      if (useModel) {
        try {
          const grounded = answerFromSession(prepared, trimmed);
          const rejected = new Set(prepared.gaps.filter(({ status }) => status === 'rejected').flatMap(({ evidenceIds }) => evidenceIds));
          const terms = trimmed.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? [];
          const selected = prepared.evidence.filter(({ id, claimType }) => !rejected.has(id) &&
            (!gapQuestion || claimType.startsWith('Author-reported')))
            .map((item) => ({
              item, score: Number(grounded.sourceIds.includes(item.id)) * 10 +
                terms.filter((term) => item.excerpt?.toLowerCase().includes(term)).length,
            }))
            .sort((a, b) => b.score - a.score).map(({ item }) => item);
          const result = await rankEvidence(trimmed, selected, controller.signal);
          selectedIds = result.ids;
          if (['unavailable', 'busy', 'model_missing'].includes(result.status)) {
            setModelStatus('Model selection was unavailable. Showing evidence from the session.');
          }
        } catch {
          if (!controller.signal.aborted) setModelStatus('Model selection was unavailable. Showing evidence from the session.');
        }
      }
      if (controller.signal.aborted) return;
      const saved = await update((current) => {
        const changes = sourcesFor(current);
        const context = activeTopicResults({ ...current, ...changes });
        const answer = answerFromSession(context, trimmed);
        if (needsLiveSearch) {
          const providers = datasetResult?.state.statuses.filter(({ status }) => status === 'ok').length ?? review?.providers ?? 0;
          const coverage = providers ? `Live search: ${providers} ${datasetQuestion ? 'dataset repositories' : 'academic providers'} responded.`
            : 'The live search returned no provider responses. The answer uses available session evidence.';
          answer.content += `\n\n${coverage}`;
        }
        const excerpts = selectedIds.flatMap((id) => {
          const item = context.evidence.find((entry) => entry.id === id && entry.validationStatus !== 'rejected');
          const paper = context.corpus?.papers.find((entry) => entry.id === item?.paperId);
          return item?.excerpt && item.sourceUrl && paper ? [{ item, paper }] : [];
        }).filter(({ item }) => !answer.sourceIds.includes(item.id));
        if (excerpts.length) {
          answer.content += '\n\nAdditional evidence from the retrieved papers\n' +
            excerpts.map(({ item, paper }) => `${paper.title}\n“${item.excerpt}”`).join('\n\n');
          answer.sourceIds = [...new Set([...answer.sourceIds, ...excerpts.map(({ item }) => item.id)])];
        }
        return {
          ...changes,
          chat: [...current.chat, {
            id: createLocalId('message'), role: 'user' as const, content: trimmed,
            createdAt: new Date().toISOString(), sourceIds: [],
          }, answer].slice(-100),
        };
      });
      if (!saved) {
        setFailedQuestion(trimmed);
        setPrompt((current) => current || trimmed);
      }
    } catch {
      if (!controller.signal.aborted) {
        setFailedQuestion(trimmed);
        setPrompt((current) => current || trimmed);
      }
    } finally {
      if (request.current === controller) request.current = null;
      if (!controller.signal.aborted) { setBusy(false); setPending(''); }
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void send(prompt);
  }

  return <section aria-label="Session conversation" className="research-chat">
    <div className="chat-runtime">
      <Icon name="chat-3-line" />
      {runtime?.available && runtime.provider === 'ollama' ? `Ollama · ${runtime.model}` : 'Session evidence'}
    </div>
    {!session.chat.length && <div className="chat-empty">
      <h3>What would you like to explore?</h3>
      <p>Ask about the current topic. I can search academic sources and link the evidence I use.</p>
      <div className="chat-prompts">
        {prompts.map((item) => <button type="button" key={item} disabled={busy || retrieving}
          className="btn-secondary" onClick={() => void send(item)}>{item}</button>)}
      </div>
    </div>}
    {session.chat.length > 0 && <ol className="chat-messages" aria-label="Conversation" aria-live="polite">
      {session.chat.map((message) => <li key={message.id}
        className={`chat-turn ${message.role === 'user' ? 'chat-question' : 'chat-answer'}`}>
        <p className="text-xs font-bold">{message.role === 'user' ? 'You' : 'Awork.Re'}</p>
        <p className="mt-2 whitespace-pre-wrap break-words leading-7">{message.content}</p>
        {message.sourceIds.length > 0 && <details className="see-more">
          <summary>See sources <Icon name="arrow-down-s-line" /></summary>
          <ul className="mt-2 space-y-1 text-sm">
            {Array.from(new Map(message.sourceIds.flatMap((id) => {
              const evidence = session.evidence.find((item) => item.id === id);
              const paper = papers.find((item) => item.id === (evidence?.paperId ?? id));
              const dataset = session.datasets.find((item) => item.id === id);
              const url = evidence?.sourceUrl ?? (paper ? paperUrl(paper) : dataset?.sourceUrl);
              return url ? [[url, paper?.title ?? dataset?.name ?? 'Source'] as const] : [];
            })), ([url, title]) => <li key={url}><SourceLink url={url}>{title}</SourceLink></li>)}
          </ul>
        </details>}
      </li>)}
    </ol>}
    {busy && <><p className="chat-turn chat-question whitespace-pre-wrap break-words">{pending}</p>
      <p className="chat-progress" role="status"><Icon name="loader-4-line" className="animate-spin motion-reduce:animate-none" /> Searching and reviewing evidence…</p></>}
    <div ref={latest} className="chat-end" />
    <form onSubmit={submit} className="chat-composer">
      <div className="chat-composer-main">
        <label className="sr-only" htmlFor={inputId}>Ask about this session</label>
        <textarea id={inputId} rows={2} maxLength={1000} value={prompt} placeholder="Ask about this research…"
          onChange={(event) => setPrompt(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void send(prompt);
            }
          }} />
        {busy ? <button className="nav-icon-button" type="button" aria-label="Stop answer" onClick={() => {
          request.current?.abort();
          request.current = null;
          setBusy(false);
          setPrompt((current) => current || pending);
          setPending('');
        }}><Icon name="close-line" /></button> : <button className="btn-primary chat-send" type="submit"
          disabled={!prompt.trim() || retrieving} aria-label="Send question"><Icon name="arrow-up-line" /></button>}
      </div>
      {runtime?.provider === 'configured' && runtime.available && <label className="text-xs text-muted">
        <input type="checkbox" checked={remoteOptIn} onChange={(event) => setRemoteOptIn(event.target.checked)} /> Allow the configured provider to select excerpts for this conversation
      </label>}
      {modelStatus && <p className="text-xs text-muted" role="status">{modelStatus}</p>}
      {failedQuestion && <RetryNotice message="The answer could not be saved or completed. Your question is ready to retry."
        onRetry={() => void send(failedQuestion)} disabled={busy || retrieving} />}
    </form>
  </section>;
}

function frequencies(values: string[]) {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()].sort(([a, left], [b, right]) => right - left || a.localeCompare(b));
}

export function LiteratureReview({ session }: { session: ResearchSession }) {
  const papers = session.corpus?.papers ?? [];
  if (!papers.length) return <p className="text-sm text-muted">Retrieve papers to review the literature.</p>;
  const years = frequencies(papers.map(({ year }) => String(year ?? 'Unknown'))).sort(([a], [b]) => a.localeCompare(b));
  const methods = ['cross-sectional', 'case-control', 'cohort study', 'randomized', 'randomised',
    'longitudinal', 'systematic review', 'meta-analysis'];
  const designs = frequencies(session.paperIntelligence.flatMap(({ fields }) =>
    methods.filter((method) => fields['Study design']?.toLowerCase().includes(method))
      .map((method) => method === 'randomised' ? 'randomized' : method)
  ));
  const themes = frequencies(papers.flatMap((paper) =>
    [...new Set([...paper.keywords, ...paper.relevance.matchedConcepts].map((item) => item.toLowerCase()))]
  )).slice(0, 10);
  const findings = session.evidence.filter(({ claimType }) => claimType === 'Findings').slice(0, 6);
  const max = Math.max(...years.map(([, count]) => count));
  return <div className="space-y-5 text-sm">
    <div>
      <h3 className="mb-2 font-bold">Publications by year</h3>
      {years.map(([year, count]) => <div key={year} className="grid grid-cols-[4.5rem_1fr_2rem] items-center gap-2 py-0.5">
        <span>{year}</span><meter className="w-full" min={0} max={max} value={count} aria-label={`${year} paper count`} />
        <span>{count}</span>
      </div>)}
    </div>
    <div>
      <h3 className="font-bold">Recurring metadata terms</h3>
      <p className="mt-1 text-muted">{themes.map(([theme, count]) => `${theme} (${count})`).join(' · ') || 'No recurring terms available.'}</p>
    </div>
    <div>
      <h3 className="font-bold">Study designs mentioned in abstracts</h3>
      <p className="mt-1 text-muted">{designs.map(([name, count]) => `${name} (${count})`).join(' · ') || 'No design labels extracted.'}</p>
    </div>
    <div>
      <h3 className="mb-2 font-bold">Findings to synthesize</h3>
      {findings.length ? <EvidenceList items={findings} papers={papers} /> : <p className="text-muted">No findings were extracted from the available abstracts.</p>}
    </div>
    <div>
      <h3 className="font-bold">Review outline</h3>
      <ol className="ml-5 mt-1 list-decimal space-y-1 text-muted">
        <li>Define the scope of {session.input.topic} and record provider coverage.</li>
        <li>Group the literature by recurring terms and compare study designs and findings.</li>
        <li>Discuss author-reported limitations, future work, and coverage gaps with source links.</li>
        <li>Identify what evidence an independent search could add.</li>
      </ol>
    </div>
  </div>;
}

export function ResearchQuestions({ session, update }: { session: ResearchSession; update: AnalysisUpdate }) {
  const [gapId, setGapId] = useState('');
  const gaps = session.gaps.filter(({ status }) => status !== 'rejected');
  const gap = gaps.find(({ id }) => id === gapId) ?? gaps[0];
  const draft = session.questionDraft ?? '';
  return <div className="space-y-3 text-sm">
    {gap && <>
      <label className="block">Supporting gap
        <select className="field-input mt-1" value={gap.id} onChange={(event) => setGapId(event.target.value)}>
          {gaps.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
      </label>
      <EvidenceList items={session.evidence.filter(({ id }) => gap.evidenceIds.includes(id)).slice(0, 2)} papers={session.corpus?.papers ?? []} />
      <button className="btn-secondary" type="button" onClick={() => void update(() => ({
        questionDraft: `Evidence to investigate: ${gap.title}\n\nMain question (empirical): For [population] in [setting], how does [proposed approach] compare with [comparator] on [measurable outcome] when studying ${session.input.topic}?\n\nSupporting question (descriptive): What data and measures can address the selected limitation or future direction?\n\nSupporting question (validation): How sensitive are the results to the population, setting and measurement choices?`,
      }))}>{draft ? 'Replace with a gap-aligned draft' : 'Create a gap-aligned draft'}</button>
    </>}
    {!gap && <p className="text-muted">Review gap evidence before generating a gap-aligned draft. You can also write a question directly.</p>}
    <label className="block">Question draft
      <textarea className="field-input mt-1" rows={6} maxLength={8000}
        key={`${session.id}:${draft}`} defaultValue={draft}
        onBlur={(event) => {
          const questionDraft = event.currentTarget.value;
          if (questionDraft !== draft) void update(() => ({ questionDraft }));
        }} />
    </label>
    <p className="text-muted">Scope check · {draft.includes('[') ? 'Fill in the bracketed population, setting, approach and outcome.' : 'Check that the population, outcome and comparator are explicit.'} Confirm that the data and study design can answer the question.</p>
  </div>;
}

const methodologies: Record<string, string> = {
  'Qualitative': 'Use purposive sampling and interviews or observation to explore experiences. Document coding and reflexivity. Transferability depends on the setting and sampling choices.',
  'Quantitative': 'Define constructs, outcomes, covariates and the target effect before analysis. Model selection and sample size depend on the data distribution and plausible effect size.',
  'Mixed methods': 'Specify the role and timing of qualitative and quantitative evidence. Plan how results will be integrated and how conflicting findings will be interpreted.',
  'Experimental': 'Define comparison conditions, allocation and a prespecified outcome. Random allocation requires feasible and ethical assignment. Plan for attrition and uncertainty.',
  'Observational': 'Define the target population and comparison periods. Document confounders, selection effects and missingness. Interpret associations within the design assumptions.',
};

export function Methodology({ session, update }: { session: ResearchSession; update: AnalysisUpdate }) {
  const [mode, setMode] = useState('Observational');
  const draft = session.methodologyDraft ?? '';
  return <div className="space-y-3 text-sm">
    <label className="block">Study approach
      <select className="field-input mt-1" value={mode} onChange={(event) => setMode(event.target.value)}>
        {Object.keys(methodologies).map((item) => <option key={item}>{item}</option>)}
      </select>
    </label>
    <p className="leading-6">{methodologies[mode]}</p>
    <button type="button" className="btn-secondary" onClick={() => void update(() => ({
      methodologyDraft: `${mode} study for ${session.input.topic}\n\n${methodologies[mode]}\n\nDefine inclusion criteria, sampling frame, measurements and analysis before collection. Check practical access, ethics review, consent, missingness and threats to validity. Justify sample size with precision or power assumptions, or information needs for qualitative work.`,
    }))}>{draft ? 'Replace with approach draft' : 'Create methodology draft'}</button>
    <label className="block">Methodology draft
      <textarea className="field-input mt-1" rows={6} maxLength={12000} key={`${session.id}:${draft}`} defaultValue={draft}
        onBlur={(event) => {
          const methodologyDraft = event.currentTarget.value;
          if (methodologyDraft !== draft) void update(() => ({ methodologyDraft }));
        }} />
    </label>
  </div>;
}

export function ResearchNotes({ session, update }: { session: ResearchSession; update: AnalysisUpdate }) {
  const [notes, setNotes] = useState(session.notes);
  const [saved, setSaved] = useState(false);
  return <div className="space-y-3 text-sm">
    <label className="block">Session notes
      <textarea className="field-input mt-1" rows={7} maxLength={30000} value={notes} onChange={(event) => {
        setNotes(event.target.value);
        setSaved(false);
      }} />
    </label>
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="btn-primary" disabled={notes === session.notes} onClick={async () => {
        setSaved(await update(() => ({ notes })));
      }}>Save notes</button>
      <button type="button" className="btn-secondary" onClick={() =>
        downloadText('awork-session.json', JSON.stringify(session, null, 2), 'application/json')}>Export saved session</button>
      {saved && <p role="status" className="text-muted">Notes saved.</p>}
    </div>
  </div>;
}
