import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { Icon } from '../../../components/ui/Icon';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { ContactSection } from './ContactSection';
import { FaqSection } from './FaqSection';
import { RetryNotice } from '../../../components/feedback/RetryNotice';
import { useSession } from '../../research/session/SessionProvider';
import { isHistoryEligible } from '../../research/session/sessionFactory';
import { workspacePath } from '../../research/workspacePath';
import '../landing.css';

const examples = [
  'Crop yield prediction',
  'Urban trees and heat exposure',
  'Retrieval-augmented generation evaluation',
];

const steps = [
  ['search-line', 'Start with a research question', 'Enter a topic. Use Search options to add keywords, a research objective, or a field of study.'],
  ['file-search-line', 'Discover and screen literature', 'Review abstracts and relevance, then open papers to inspect available study methods and findings.'],
  ['focus-3-line', 'Investigate potential research gaps', 'Check limitations, future directions, and patterns in the retrieved papers. Follow the supporting excerpts to their sources.'],
  ['scales-3-line', 'Compare studies and discover datasets', 'Compare methods and outcomes side by side. Review dataset documentation, access terms, and licenses before shortlisting.'],
  ['edit-2-line', 'Develop your research direction', 'Ask the research assistant about the evidence, export your comparison, or back up the session from Saved research.'],
];

const audiences = [
  ['book-open-line', 'Undergraduate students', 'Find relevant readings, understand how studies were conducted, and build a foundation for your first literature review.', examples[0]],
  ['scales-3-line', 'Graduate students', 'Compare methods and findings, narrow your research question, and evaluate datasets for your project.', examples[1]],
  ['focus-3-line', 'PhD students', 'Trace potential gaps to supporting studies and decide where a follow-up search or new study could help.', examples[2]],
];

const evidenceStages = ['Research question', 'Relevant papers', 'Supporting evidence', 'Potential research gap'];
const sources = ['OpenAlex', 'Crossref', 'PubMed', 'arXiv', 'Europe PMC'];

export function LandingPage() {
  const navigate = useNavigate();
  const { ready, activeSession, preferences, submitResearch, runRetrieval } = useSession();
  const [topic, setTopic] = useState('');
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const [topicError, setTopicError] = useState('');
  const searchForm = useRef<HTMLFormElement>(null);
  const topicInput = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);

  async function search(value: string) {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      const session = await submitResearch({ topic: value });
      navigate(workspacePath(session.id));
      void runRetrieval(session.id);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to start the search. Try again.');
    } finally {
      submitting.current = false;
      setBusy(false);
      setPending('');
    }
  }

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || submitting.current || pending) return;
    if (!topic.trim()) { setTopicError('Enter a research topic to continue.'); topicInput.current?.focus(); return; }
    if (!preferences.keepSessionHistory && activeSession && isHistoryEligible(activeSession)) setPending(topic);
    else void search(topic);
  }

  return <div className="editorial-landing">
    <section className="landing-hero" aria-labelledby="landing-heading">
      <div className="container-page relative">
        <p className="hero-label" data-landing-reveal>Academic research intelligence</p>
        <h1 id="landing-heading" data-landing-reveal>Find the right research.<br /><span>See what’s missing.</span></h1>
        <p className="hero-description" data-landing-reveal>Explore relevant academic papers, compare findings, and trace potential research gaps to the studies that support them.</p>
        <form ref={searchForm} className="hero-search" onSubmit={start} data-landing-reveal>
          <label htmlFor="hero-topic" className="sr-only">Research topic</label>
          <input ref={topicInput} id="hero-topic" value={topic} onChange={(event) => { setTopic(event.target.value); setTopicError(''); }} required maxLength={400}
            aria-invalid={Boolean(topicError)} aria-describedby={topicError ? 'hero-topic-error' : undefined}
            placeholder="What would you like to research?" />
          <button className="btn-primary hero-submit" type="submit" disabled={!ready || busy} aria-busy={busy}>
            <span className="sr-only">{busy ? 'Starting…' : 'Start Research Analysis'}</span>
            <Icon name={busy ? 'loader-4-line' : 'search-line'} className={busy ? 'animate-spin motion-reduce:animate-none' : ''} />
          </button>
        </form>
        {topicError && <p id="hero-topic-error" role="alert" className="mt-3 text-sm text-danger">{topicError}</p>}
        {error && <RetryNotice message={error} onRetry={() => searchForm.current?.requestSubmit()} disabled={busy} />}
        <div className="hero-examples" data-landing-reveal>
          {examples.map((example) => <button type="button" key={example} onClick={() => {
            setTopic(example);
            setTopicError('');
            topicInput.current?.focus();
          }}>{example}</button>)}
        </div>
        <div className="hero-links" data-landing-reveal>
          {activeSession?.input.topic && <Link to={workspacePath(activeSession.id)}>Resume your last analysis</Link>}
          <Link to={topic.trim() ? `/research/new?topic=${encodeURIComponent(topic)}` : '/research/new'}>Search options <Icon name="arrow-right-line" /></Link>
        </div>
      </div>
    </section>

    <section className="source-band" aria-labelledby="scholarly-sources">
      <div className="container-page source-inner">
        <h2 id="scholarly-sources" data-landing-reveal>Scholarly sources</h2>
        <p data-landing-reveal>Public academic records with links to original publications and available access information.</p>
        <div className="source-marquee" data-landing-reveal>
          <div className="source-track">
            <ul role="list">{sources.map((source) => <li key={source}>{source}</li>)}</ul>
            <ul aria-hidden="true">{sources.map((source) => <li key={source}>{source}</li>)}</ul>
          </div>
        </div>
      </div>
    </section>

    <section id="about" className="landing-about landing-anchor" aria-labelledby="about-heading">
      <div className="container-page landing-about-grid">
        <div data-landing-reveal><p className="editorial-label">About Awork.Re</p><h2 id="about-heading">Research is more than finding papers.</h2>
          <p>To decide what to study next, you need to know how earlier work was done, where findings differ, and which questions remain open. Awork.Re brings that work into one place.</p>
        </div>
        <dl className="research-map">
          <div data-landing-reveal><dt>Research Gap Explorer</dt><dd>Trace potential gaps to author-reported limitations and unresolved questions.</dd></div>
          <div data-landing-reveal><dt>Cross-Paper Comparison</dt><dd>Check where study methods, findings, and limitations differ.</dd></div>
          <div data-landing-reveal><dt>Research Paper Intelligence</dt><dd>Read abstracts, inspect available evidence, and follow the original sources.</dd></div>
          <div data-landing-reveal><dt>Dataset Discovery</dt><dd>Find and shortlist data for a follow-up study in the same workspace.</dd></div>
        </dl>
      </div>
    </section>
    <section id="how-it-works" className="landing-workflow landing-anchor" aria-labelledby="workflow-heading">
      <div className="container-page">
      <div className="workflow-introduction" data-landing-reveal>
        <div>
          <h2 id="workflow-heading">How to use Awork.Re</h2>
          <p>Go from your first search to a research plan with sources you can verify.</p>
        </div>
        <Link className="editorial-link" to="/how-it-works">Read the workflow guide <Icon name="arrow-right-line" /></Link>
      </div>
      <ol className="workflow-path" role="list">
        {steps.map(([icon, title, detail], index) => <li key={title}>
          <div className="workflow-card" data-landing-reveal>
            <span className="workflow-step-number" aria-hidden="true">Step 0{index + 1}</span>
            <div className="workflow-step-content">
              <h3><span className="workflow-step-icon"><Icon name={icon} /></span>{title}</h3>
              <p>{detail}</p>
            </div>
          </div>
        </li>)}
      </ol>
      </div>
    </section>
    <section className="landing-evidence" aria-labelledby="evidence-heading">
      <div className="container-page landing-evidence-grid">
        <div data-landing-reveal>
          <p className="editorial-label">Understand the evidence</p>
          <h2 id="evidence-heading">Every research direction needs evidence behind it.</h2>
          <p>See which limitations authors reported, which patterns appear across retrieved papers, and where the assistant helps interpret the evidence. Check the linked excerpts before deciding what to investigate.</p>
        </div>
        <figure className="evidence-figure" data-landing-reveal>
          <figcaption>How a gap candidate is formed</figcaption>
          <ol role="list">{evidenceStages.map((stage) => <li key={stage}>{stage}</li>)}</ol>
          <p>A candidate describes the papers reviewed. A wider search can uncover additional evidence.</p>
        </figure>
      </div>
    </section>
    <section id="for-you" className="landing-audience landing-anchor" aria-labelledby="audience-heading">
      <div className="container-page">
        <div className="audience-intro" data-landing-reveal>
          <h2 id="audience-heading">From a first review to a dissertation.</h2>
          <p>Choose an example topic to try the research workspace.</p>
        </div>
        <ul className="audience-list" role="list">
          {audiences.map(([icon, label, detail, topic]) => <li key={label} className="audience-card" data-landing-reveal>
            <Icon name={icon} className="audience-card-icon" />
            <h3>{label}</h3>
            <p>{detail}</p>
            <Link className="audience-action" to={`/research/new?topic=${encodeURIComponent(topic)}`}
              aria-label={`Try the ${topic} example for ${label.toLowerCase()}`} title={`Try ${topic}`}>
              <Icon name="arrow-right-up-line" />
            </Link>
          </li>)}
        </ul>
      </div>
    </section>
    <FaqSection />
    <ContactSection />
    <ConfirmDialog open={Boolean(pending)} title="New analysis?"
      description="History is off. Starting will remove your current results."
      confirmLabel="Start" cancelLabel="Cancel" busy={busy}
      onCancel={() => setPending('')} onConfirm={() => { if (pending) void search(pending); }} />
  </div>;
}
