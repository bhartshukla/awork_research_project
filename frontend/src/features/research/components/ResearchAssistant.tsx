import { useEffect, useId, useRef, useState, type FormEvent } from 'react';

import { Icon } from '../../../components/ui/Icon';
import { RetryNotice } from '../../../components/feedback/RetryNotice';
import { getAssistantStatus, rankEvidence } from '../api/assistantApi';
import { answerFromSession, assistantIntent, isChatGreeting } from '../assistant';
import { datasetProviderResponded, mergeDatasetResults } from '../datasetResults';
import { searchDatasets } from '../api/datasetApi';
import { retrieveReviewSources } from '../sourceReview';
import { createLocalId } from '../session/sessionFactory';
import { activeTopicResults } from '../session/topicResults';
import type { ResearchSession } from '../session/types';
import { SourceLink } from './CoreAnalysis';
import { paperUrl, type AnalysisUpdate } from './analysisHelpers';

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
      const { gapQuestion, datasetQuestion } = assistantIntent(session, trimmed);
      const needsLiveSearch = !isChatGreeting(trimmed) && (fresh || !local.sourceIds.length);
      const [review, datasetResult] = await Promise.all([
        !datasetQuestion && needsLiveSearch ? retrieveReviewSources(session, controller.signal, gapQuestion ? 'gaps' : 'topic') : undefined,
        datasetQuestion && needsLiveSearch ? searchDatasets(session, 1, controller.signal).catch(() => undefined) : undefined,
      ]);
      if (controller.signal.aborted) return;
      function sourcesFor(current: ResearchSession): Partial<ResearchSession> {
        if (review) return review.apply(current);
        return datasetResult?.state.statuses.some(datasetProviderResponded)
          ? mergeDatasetResults(current, datasetResult) : {};
      }
      const prepared = activeTopicResults({ ...session, ...sourcesFor(session) });
      let selectedIds: string[] = [];
      const useModel = !datasetQuestion && !gapQuestion && !isChatGreeting(trimmed) && runtime?.available && (runtime.provider === 'ollama' || remoteOptIn);
      if (useModel) {
        try {
          const grounded = answerFromSession(prepared, trimmed);
          const rejected = new Set(prepared.gaps.filter(({ status }) => status === 'rejected').flatMap(({ evidenceIds }) => evidenceIds));
          const terms = trimmed.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? [];
          const rankedItems = prepared.evidence.filter(({ id, excerpt, sourceUrl, validationStatus }) =>
            excerpt && sourceUrl && validationStatus !== 'rejected' && !rejected.has(id) &&
            (grounded.sourceIds.includes(id) || terms.some((term) => excerpt.toLowerCase().includes(term))))
            .map((item) => ({
              item, score: Number(grounded.sourceIds.includes(item.id)) * 10 +
                terms.filter((term) => item.excerpt?.toLowerCase().includes(term)).length,
            }))
            .sort((a, b) => b.score - a.score);
          const byPaper = new Map<string, number>();
          const selected = [];
          for (const { item } of rankedItems) {
            const count = byPaper.get(item.paperId) ?? 0;
            if (count >= 2) continue;
            byPaper.set(item.paperId, count + 1);
            selected.push(item);
            if (selected.length >= 8) break;
          }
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
          const providers = datasetResult?.state.statuses.filter(datasetProviderResponded).length ?? review?.providers ?? 0;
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
