import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { Icon } from '../../../components/ui/Icon';
import { useSession } from '../session/SessionProvider';
import { isHistoryEligible, normalizeResearchInput } from '../session/sessionFactory';
import type { ResearchInput } from '../session/types';
import { workspacePath } from '../workspacePath';

function emptyForm(topic = ''): ResearchInput {
  return {
    topic: topic.slice(0, 400),
    domain: '',
    objective: '',
    keywords: '',
    context: '',
  };
}

export function ResearchNewPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    ready,
    activeSession,
    preferences,
    submitResearch,
    runRetrieval,
  } = useSession();

  const [form, setForm] = useState<ResearchInput>(() =>
    emptyForm(searchParams.get('topic') ?? '')
  );
  const [error, setError] = useState<string | null>(null);
  const [topicInvalid, setTopicInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pendingInput, setPendingInput] = useState<ResearchInput | null>(null);
  const topicRef = useRef<HTMLTextAreaElement>(null);
  const submitting = useRef(false);

  const hasExistingAnalysis = Boolean(
    activeSession && isHistoryEligible(activeSession)
  );

  function updateField(field: keyof ResearchInput, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    if (field === 'topic' && topicInvalid) {
      setTopicInvalid(false);
      setError(null);
    }
  }

  async function saveInput(input: ResearchInput) {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    setTopicInvalid(false);
    try {
      const session = await submitResearch(input);
      navigate(workspacePath(session.id), { replace: true });
      void runRetrieval(session.id);
    } catch (submitError) {
      setError(
        submitError instanceof Error && submitError.message.trim()
          ? submitError.message
          : 'Could not save this research session in browser storage.'
      );
    } finally {
      submitting.current = false;
      setBusy(false);
      setPendingInput(null);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || submitting.current || pendingInput) return;
    const normalized = normalizeResearchInput(form);
    if (!normalized.topic.trim()) {
      setTopicInvalid(true);
      setError('Enter a research topic to continue.');
      topicRef.current?.focus();
      return;
    }

    if (hasExistingAnalysis) {
      setPendingInput(normalized);
      return;
    }
    void saveInput(normalized);
  }

  return <div className="container-page py-12 sm:py-16">
    <div className="page-reading">
      <h1>Define your research topic</h1>
      <p className="workspace-description">Enter a research question, a specific topic, or a DOI.</p>
      {hasExistingAnalysis && activeSession && <Link to={workspacePath(activeSession.id)} className="see-more-link mt-2">
        <Icon name="arrow-left-line" /> Return to current analysis
      </Link>}
      <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate aria-busy={busy}>
        <label htmlFor="research-topic" className="field-label">Research topic</label>
        <textarea id="research-topic" ref={topicRef} className="field-input" rows={3} maxLength={400}
          placeholder="For example, how does urban tree cover affect heat exposure?" value={form.topic}
          aria-invalid={topicInvalid} aria-describedby={topicInvalid ? 'topic-intake-error' : undefined}
          onChange={(event) => updateField('topic', event.target.value)} />
        {error && <p id="topic-intake-error" role="alert" className="text-sm text-danger">{error}</p>}
        <details className="see-more">
          <summary>See more search options <Icon name="arrow-down-s-line" /></summary>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {([
              ['domain', 'Research domain', 160], ['keywords', 'Keywords', 240],
              ['objective', 'Research objective', 500], ['context', 'Research context', 800],
            ] as const).map(([field, label, maxLength]) => <label key={field} className="block text-sm">
              {label} <span className="text-muted">(optional)</span>
              {field === 'objective' || field === 'context'
                ? <textarea className="field-input mt-1" rows={3} value={form[field]} maxLength={maxLength}
                    onChange={(event) => updateField(field, event.target.value)} />
                : <input className="field-input mt-1" value={form[field]} maxLength={maxLength}
                    onChange={(event) => updateField(field, event.target.value)} />}
            </label>)}
          </div>
        </details>
        <div className="flex flex-wrap items-center gap-4">
          <button className="btn-primary gap-2" type="submit" disabled={busy || !ready}>
            <Icon name="search-line" /> {busy ? 'Starting…' : 'Start Research Analysis'}
          </button>
          <Link to="/discover" className="see-more-link">Saved research</Link>
        </div>
      </form>
    </div>
    <ConfirmDialog open={pendingInput !== null} title="Start a new analysis?"
      description={preferences.keepSessionHistory ? 'Your previous results will remain in saved research.' : 'Session history is off. This will remove your previous session.'}
      confirmLabel="Start new analysis" cancelLabel="Keep current analysis" busy={busy}
      onCancel={() => setPendingInput(null)} onConfirm={() => { if (pendingInput) void saveInput(pendingInput); }} />
  </div>;
}
