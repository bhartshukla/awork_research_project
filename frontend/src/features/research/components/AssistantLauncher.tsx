import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

import { Icon } from '../../../components/ui/Icon';
import { useSession } from '../session/SessionProvider';
import { activeTopicResults } from '../session/topicResults';
import { TopicExplorer } from './TopicExplorer';
import { ResearchAssistant } from './ResearchAssistant';

const hints = ['Hi!', 'Find research gaps', 'Public sources', 'Explore papers'];

export function AssistantLauncher() {
  const { activeSession, updateAnalysis } = useSession();
  const { pathname, search } = useLocation();
  const inWorkspace = pathname === '/research/workspace';
  const fullPage = inWorkspace && new URLSearchParams(search).get('view') === 'assistant';
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const [hint, setHint] = useState(0);
  const launcher = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open || pathname !== '/') return;
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let interval: number | undefined;
    function configureHints() {
      window.clearInterval(interval);
      if (motion?.matches) {
        setHint(1);
        return;
      }
      setHint(0);
      interval = window.setInterval(() => {
        if (!document.hidden) setHint((current) => (current + 1) % hints.length);
      }, 2800);
    }
    configureHints();
    motion?.addEventListener?.('change', configureHints);
    return () => {
      window.clearInterval(interval);
      motion?.removeEventListener?.('change', configureHints);
    };
  }, [open, pathname]);

  useEffect(() => {
    if (open && !fullPage) closeButton.current?.focus({ preventScroll: true });
  }, [open, fullPage]);

  function close() {
    setOpen(false);
    launcher.current?.focus({ preventScroll: true });
  }

  useEffect(() => { setOpen(false); }, [pathname]);

  if (fullPage) return null;
  const session = inWorkspace && activeSession?.input.topic.trim() ? activeTopicResults(activeSession) : null;
  return <div className="assistant-launcher">
    {used && <section key={pathname} id="floating-research-assistant" role="dialog" aria-labelledby="floating-research-title" hidden={!open}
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
          <TopicExplorer onNavigate={close} />}
      </div>
    </section>}
    <button ref={launcher} type="button" className="assistant-toggle" aria-expanded={open}
      aria-controls={used ? 'floating-research-assistant' : undefined}
      aria-label={open ? 'Hide research assistant' : 'Open research assistant'} onClick={() => {
        if (open) close();
        else { setUsed(true); setOpen(true); }
      }}>
      {open ? <Icon name="close-line" /> : (
        <span className="assistant-robot" aria-hidden="true">
          <span className="assistant-robot-antenna" />
          <span className="assistant-robot-body" />
          <span className="assistant-robot-head"><span className="assistant-robot-visor" /></span>
        </span>
      )}
      {pathname === '/' && !open && (
        <span className="assistant-hint" aria-hidden="true"><span key={hint}>{hints[hint]}</span></span>
      )}
    </button>
  </div>;
}
