import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { Icon } from '../../../components/ui/Icon';
import { useSession } from '../session/SessionProvider';
import { activeTopicResults } from '../session/topicResults';
import { ResearchAssistant } from './ResearchTools';

export function AssistantLauncher() {
  const { activeSession, updateAnalysis } = useSession();
  const { pathname, search } = useLocation();
  const inWorkspace = pathname === '/research/workspace';
  const fullPage = inWorkspace && new URLSearchParams(search).get('view') === 'assistant';
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const [hint, setHint] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open || used || fullPage || !inWorkspace) return;
    let hide: number | undefined;
    const interval = window.setInterval(() => {
      if (document.hidden) return;
      setHint(true);
      hide = window.setTimeout(() => setHint(false), 2200);
    }, 4000);
    return () => { window.clearInterval(interval); window.clearTimeout(hide); };
  }, [open, used, fullPage, inWorkspace]);

  useEffect(() => {
    if (open && !fullPage) closeButton.current?.focus({ preventScroll: true });
  }, [open, fullPage]);

  function close() {
    setOpen(false);
    launcher.current?.focus({ preventScroll: true });
  }

  if (fullPage) return null;
  const session = activeSession?.input.topic.trim() ? activeTopicResults(activeSession) : null;
  return <div className="assistant-launcher">
    {open && <section id="floating-research-assistant" role="dialog" aria-labelledby="floating-research-title"
      className="assistant-panel" onKeyDown={(event) => {
        if (event.key === 'Escape') { event.stopPropagation(); close(); }
      }}>
      <header className="assistant-panel-header">
        <div><h2 id="floating-research-title">Research assistant</h2>
          {session && <p title={session.input.topic}>{session.input.topic}</p>}
        </div>
        <button ref={closeButton} type="button" className="nav-icon-button" onClick={close} aria-label="Close research assistant"><Icon name="close-line" /></button>
      </header>
      <div className="assistant-panel-body">
        {session && activeSession ? <ResearchAssistant key={session.id} session={session}
          update={(change) => updateAnalysis(session.id, change, activeSession.corpus)} /> :
          <div className="chat-empty">
            <h3>What are you researching?</h3>
            <p>Start with a topic to ask for research gaps, compare studies, or find datasets.</p>
            <Link to="/research/new" className="btn-primary" onClick={close}>Start research</Link>
          </div>}
      </div>
    </section>}
    {inWorkspace && !open && hint && !used && <span className="assistant-hint" aria-hidden="true">Find research gaps with the assistant</span>}
    <button ref={launcher} type="button" className="assistant-toggle" aria-expanded={open}
      aria-controls={open ? 'floating-research-assistant' : undefined}
      aria-label={open ? 'Hide research assistant' : 'Open research assistant'} onClick={() => {
        if (open) close();
        else { setHint(false); setUsed(true); setOpen(true); }
      }}><Icon name={open ? 'close-line' : 'chat-3-line'} /></button>
  </div>;
}
