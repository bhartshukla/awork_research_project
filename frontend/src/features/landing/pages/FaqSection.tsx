import { Link } from 'react-router-dom';

import { Icon } from '../../../components/ui/Icon';

const questions = [
  {
    question: 'What can I do with Awork.Re?',
    answer: 'Enter a research topic to find papers, compare reported methods and findings, explore possible research gaps, and discover datasets. Start with the search box or choose what to find in the research assistant.',
  },
  {
    question: 'Where do the papers and datasets come from?',
    answer: 'Awork.Re searches public academic indexes and dataset repositories. Results link to original records where available. Check each record for full-text access, dataset restrictions, and licensing.',
  },
  {
    question: 'How should I interpret a suggested research gap?',
    answer: 'A gap is a candidate based on the sources reviewed. Open its supporting excerpts, check for opposing evidence, and use Check more studies to look for corroboration before making a novelty claim.',
  },
  {
    question: 'Can I return to a previous analysis?',
    answer: 'Yes. Open Saved research in the same browser to resume an analysis. You can also export a session as a JSON backup and import it later.',
  },
];

export function FaqSection() {
  return (
    <section id="faq" className="landing-faq landing-anchor" aria-labelledby="faq-heading">
      <div className="container-page faq-layout">
        <div className="faq-intro" data-landing-reveal>
          <p className="editorial-label">FAQ</p>
          <h2 id="faq-heading">Questions, <span>answered.</span></h2>
          <p>Find out how Awork.Re searches, evaluates, and saves your research.</p>
        </div>
        <div className="faq-questions">
          {questions.map(({ question, answer }, index) => (
            <details className="faq-item" name="landing-faq" key={question} open={index === 0 || undefined} data-landing-reveal>
              <summary>
                {question}
                <span className="faq-indicator">
                  <Icon name="add-line" className="faq-expand" />
                  <Icon name="subtract-line" className="faq-collapse" />
                </span>
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
        <div className="faq-contact" data-landing-reveal>
          <h3>Still have questions?</h3>
          <p>Send us a message if you need help with your research workflow or have feedback about Awork.Re.</p>
          <Link className="btn-primary gap-2" to="/#contact">Contact us <Icon name="arrow-right-line" /></Link>
        </div>
      </div>
    </section>
  );
}
