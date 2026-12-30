import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { Icon } from '../../../components/ui/Icon';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { ContactForm } from './ContactForm';
import { RetryNotice } from '../../../components/feedback/RetryNotice';
import { useSession } from '../../research/session/SessionProvider';

const examples = [
  'Crop yield prediction',
  'Urban trees and heat exposure',
  'Retrieval-augmented generation evaluation',
];

const steps = [
  { icon: 'search-line', title: 'Start with a question', text: 'Enter a topic. Add keywords, a research objective, or a field of study in Search options if you want to narrow the search.' },
  { icon: 'file-search-line', title: 'Screen the papers', text: 'The workspace searches academic indexes, merges duplicates, and shows why each paper matches. Open a paper to review its abstract, methods, and available source material.' },
  { icon: 'focus-3-line', title: 'Check potential research gaps', text: 'Analyze sources to search for reviews and eligible full text. Inspect the excerpt behind each candidate and check what the study actually covers.' },
  { icon: 'scales-3-line', title: 'Compare findings and look for data', text: 'Compare study methods and outcomes side by side. Search dataset repositories by topic or gap, then check licenses and coverage before shortlisting.' },
  { icon: 'chat-3-line', title: 'Plan and save your next steps', text: 'Ask the cited assistant, draft review notes, research questions and methodology, then export a comparison or back up your browser session.' },
];

const audiences = [
  { label: 'Undergraduate students', icon: 'book-open-line', detail: 'Start a literature review, find accessible readings, and learn to tell a strong source from a weak match.' },
  { label: 'Graduate students', icon: 'file-search-line', detail: 'Compare study methods, narrow a research question, and find datasets that fit your project.' },
  { label: 'PhD students', icon: 'focus-3-line', detail: 'Audit what the field has studied, trace potential gaps to source excerpts, and plan follow-up searches.' },
];

export function LandingPage() {
  const navigate = useNavigate();
  const { ready, activeSession, preferences, submitResearch, runRetrieval } = useSession();
  const [topic, setTopic] = useState('');
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const searchForm = useRef<HTMLFormElement>(null);

  async function search(value: string) {
    setBusy(true);
    setError('');
    try {
      await submitResearch({ topic: value });
      navigate('/research/workspace');
      void runRetrieval();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to start the search. Try again.');
    } finally {
      setBusy(false);
      setPending('');
    }
  }

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = topic.trim();
    if (!value || !ready || busy) return;
    if (activeSession?.input.topic.trim()) setPending(value);
    else void search(value);
  }

  return <>
    <section className="landing-hero" aria-labelledby="landing-heading">
      <div className="container-page relative">
        <div className="hero-label"><Icon name="book-open-line" /> Academic research workspace</div>
        <h1 id="landing-heading">Find the right research.<br /><span>See what’s missing.</span></h1>
        <p className="hero-description">Explore relevant papers, compare findings, and trace research gaps back to the studies that reported them.</p>
        <form ref={searchForm} className="hero-search" onSubmit={start}>
          <label htmlFor="hero-topic" className="sr-only">Research topic</label>
          <Icon name="search-line" className="hero-search-icon" />
          <input id="hero-topic" value={topic} onChange={(event) => setTopic(event.target.value)} required maxLength={400}
            placeholder="What would you like to research?" />
          <button className="btn-primary" type="submit" disabled={!ready || busy} aria-busy={busy}>
            {busy ? 'Starting…' : 'Start Research Analysis'} <Icon name={busy ? 'loader-4-line' : 'arrow-right-line'} />
          </button>
        </form>
        {error && <RetryNotice message={error} onRetry={() => searchForm.current?.requestSubmit()} disabled={busy} />}
        <div className="hero-examples">
          <span>Try a topic</span>
          {examples.map((example) => <button type="button" key={example} onClick={() => {
            setTopic(example);
            document.getElementById('hero-topic')?.focus();
          }}>{example}<Icon name="arrow-up-line" /></button>)}
        </div>
        {activeSession?.input.topic && <Link className="hero-resume" to="/research/workspace">
          <Icon name="history-line" /> Resume your last analysis
        </Link>}
        <Link className="hero-resume ml-4" to={topic.trim() ? `/research/new?topic=${encodeURIComponent(topic.trim())}` : '/research/new'}>
          <Icon name="equalizer-2-line" /> Search options
        </Link>
      </div>
    </section>

    <section className="source-band" aria-label="Research sources">
      <div className="container-page source-inner">
        <span>Search across academic sources</span>
        <ul>
          <li>OpenAlex</li><li>Crossref</li><li>PubMed</li><li>arXiv</li><li>Europe PMC</li>
        </ul>
      </div>
    </section>

    <section id="about" className="landing-about landing-anchor" aria-labelledby="about-heading">
      <div className="container-page landing-about-grid">
        <div><h2 id="about-heading">About Awork.Re</h2>
          <p>Awork.Re brings literature search, evidence review and dataset discovery into one workspace. Start with a topic and follow the results back to the original studies.</p>
        </div>
        <div className="public-data-note">
          <Icon name="database-2-line" />
          <div><h3>Built on public research sources</h3>
            <p>We use publicly available research data, including scholarly records, dataset metadata and reusable open-access excerpts. The source link shows where a result came from and what access or license terms apply.</p>
          </div>
        </div>
      </div>
    </section>
    <section id="how-it-works" className="container-page landing-workflow landing-anchor" aria-labelledby="workflow-heading">
      <div>
        <h2 id="workflow-heading">How to use Awork.Re</h2>
        <p className="workflow-intro">Go from your first search to a research plan you can explain and verify.</p>
        <ol className="workflow-list">
          {steps.map((step) => <li key={step.title}>
            <span className="workflow-icon"><Icon name={step.icon} /></span>
            <div><h3>{step.title}</h3><p>{step.text}</p></div>
          </li>)}
        </ol>
        <Link className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline" to="/how-it-works">
          Learn more about the evidence <Icon name="arrow-right-line" />
        </Link>
      </div>
      <div className="evidence-visual" role="img" aria-label="Research workflow diagram. A research question leads to relevant papers, supporting excerpts, and a research gap to investigate.">
        <div className="evidence-track" aria-hidden="true">
          <div><Icon name="search-line" /><span>Research question</span></div>
          <div><Icon name="file-list-3-line" /><span>Relevant papers</span></div>
          <div><Icon name="double-quotes-l" /><span>Supporting excerpts</span></div>
          <div><Icon name="focus-3-line" /><span>Research gap</span></div>
        </div>
      </div>
    </section>
    <section id="for-you" className="landing-audience landing-anchor" aria-labelledby="audience-heading">
      <div className="container-page">
        <h2 id="audience-heading">For you</h2>
        <ul className="audience-list audience-grid">
          {audiences.map(({ label, icon, detail }) => <li key={label}>
            <span className="workflow-icon"><Icon name={icon} /></span>
            <div><h3>{label}</h3><p>{detail}</p></div>
          </li>)}
        </ul>
      </div>
    </section>
    <section id="contact" className="container-page landing-contact landing-anchor" aria-labelledby="contact-heading">
      <div>
        <h2 id="contact-heading">Contact us</h2>
        <p>Ask a question, suggest an improvement, or flag a source that needs review.</p>
      </div>
      <ContactForm idPrefix="home-contact" />
    </section>
    <ConfirmDialog open={Boolean(pending)} title="Start a new analysis?"
      description={preferences.keepSessionHistory ? 'Your current results will remain in saved research.' : 'Session history is off. This will remove your previous session.'}
      confirmLabel="Start new analysis" cancelLabel="Keep current analysis" busy={busy}
      onCancel={() => setPending('')} onConfirm={() => { if (pending) void search(pending); }} />
  </>;
}
