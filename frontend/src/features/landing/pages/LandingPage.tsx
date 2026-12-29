import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { Icon } from '../../../components/ui/Icon';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { ContactForm } from './ContactForm';
import { useSession } from '../../research/session/SessionProvider';

const examples = [
  'Crop yield prediction',
  'Urban trees and heat exposure',
  'Retrieval-augmented generation evaluation',
];

const steps = [
  { icon: 'file-search-line', title: 'Find the papers that fit', text: 'Search scholarly sources and see why each paper matches your topic.' },
  { icon: 'focus-3-line', title: 'See what needs more research', text: 'Read reported limitations and follow the evidence back to the original papers.' },
  { icon: 'scales-3-line', title: 'Compare and explore', text: 'Compare studies side by side and find datasets for your next question.' },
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
        <form className="hero-search" onSubmit={start}>
          <label htmlFor="hero-topic" className="sr-only">Research topic</label>
          <Icon name="search-line" className="hero-search-icon" />
          <input id="hero-topic" value={topic} onChange={(event) => setTopic(event.target.value)} required maxLength={400}
            placeholder="What would you like to research?" />
          <button className="btn-primary" type="submit" disabled={!ready || busy}>
            {busy ? 'Starting…' : 'Start Research Analysis'} <Icon name="arrow-right-line" />
          </button>
        </form>
        {error && <p className="mt-2 text-sm text-danger" role="alert">{error}</p>}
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

    <section id="how-it-works" className="container-page landing-workflow landing-anchor" aria-labelledby="workflow-heading">
      <div>
        <h2 id="workflow-heading">How it works</h2>
        <p className="workflow-intro">Follow the literature, understand where studies differ, and decide what to investigate next.</p>
        <ul className="workflow-list">
          {steps.map((step) => <li key={step.title}>
            <span className="workflow-icon"><Icon name={step.icon} /></span>
            <div><h3>{step.title}</h3><p>{step.text}</p></div>
          </li>)}
        </ul>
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
    <section id="about" className="landing-about landing-anchor" aria-labelledby="about-heading">
      <div className="container-page landing-about-grid">
        <div>
          <h2 id="about-heading">About Awork.Re</h2>
          <p>Awork.Re helps students and researchers move from a question to a set of papers and datasets they can verify. Each workspace keeps its sources, comparisons, and notes together.</p>
        </div>
        <ul className="audience-list">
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
