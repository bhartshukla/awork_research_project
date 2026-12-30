import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

import { Icon } from '../../../components/ui/Icon';
import { useSession } from '../session/SessionProvider';
import { activeTopicResults } from '../session/topicResults';
import { TopicExplorer } from './TopicExplorer';
import { ResearchAssistant } from './ResearchAssistant';

const hints = ['Find research gaps', 'Explore papers on your topic', 'Find public datasets'];

export function AssistantLauncher() {
  const { activeSession, updateAnalysis } = useSession();
  const { pathname, search } = useLocation();
  const inWorkspace = pathname === '/research/workspace';
  const fullPage = inWorkspace && new URLSearchParams(search).get('view') === 'assistant';
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const [hint, setHint] = useState<number | null>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open || used || pathname !== '/' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let next = 0;
    let hide: number | undefined;
    const interval = window.setInterval(() => {
      if (document.hidden) return;
      setHint(next);
      next = (next + 1) % hints.length;
      hide = window.setTimeout(() => setHint(null), 2100);
    }, 2500);
    return () => { window.clearInterval(interval); window.clearTimeout(hide); };
  }, [open, used, pathname]);

  useEffect(() => {
    if (open && !fullPage) closeButton.current?.focus({ preventScroll: true });
  }, [open, fullPage]);

  function close() {
    setOpen(false);
    launcher.current?.focus({ preventScroll: true });
  }

  useEffect(() => { setOpen(false); setHint(null); }, [pathname]);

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
    {pathname === '/' && !open && hint !== null && !used && <span className="assistant-hint" aria-hidden="true">{hints[hint]}</span>}
    <button ref={launcher} type="button" className="assistant-toggle" aria-expanded={open}
      aria-controls={used ? 'floating-research-assistant' : undefined}
      aria-label={open ? 'Hide research assistant' : 'Open research assistant'} onClick={() => {
        if (open) close();
        else { setHint(null); setUsed(true); setOpen(true); }
      }}><Icon name={open ? 'close-line' : 'robot-line'} /></button>
  </div>;
}
