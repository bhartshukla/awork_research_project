import { Link } from 'react-router-dom';
import { Icon } from '../../../components/ui/Icon';

const workflow = [
  ['search-line', 'Enter your topic', 'Use a phrase, question or DOI. Add a research domain in Search options if you want to narrow the results.'],
  ['file-search-line', 'Start with matching papers', 'Read the overview and open a paper to see why it matched. Broader records are available under Search details.'],
  ['focus-3-line', 'Check gaps against the sources', 'Expand supporting excerpts before drawing a conclusion. Gaps describe only the literature found for your search.'],
  ['database-2-line', 'Compare and plan your next step', 'Compare reported methods and findings, look for relevant datasets, or export your session.'],
] as const;

export function HowItWorksPage() {
  return <div className="container-page py-12 sm:py-16">
    <div className="page-reading">
      <h1>How it works</h1>
      <p className="workspace-description">Go from a research question to papers and evidence you can check yourself.</p>
      <ol className="workflow-list">
        {workflow.map(([icon, title, body]) => <li key={title}>
          <span className="workflow-icon"><Icon name={icon} /></span>
          <div><h2 className="font-bold">{title}</h2><p>{body}</p></div>
        </li>)}
      </ol>
      <details className="see-more">
        <summary>See more about search and evidence <Icon name="arrow-down-s-line" /></summary>
        <p className="app-empty">The workspace combines records from multiple scholarly providers. It ranks papers using title and abstract matches, then links excerpts to their sources. Some records may have limited text or come from a provider that temporarily restricts access.</p>
      </details>
      <div className="mt-6"><Link className="btn-primary gap-2" to="/research/new">Start research <Icon name="arrow-right-line" /></Link></div>
    </div>
  </div>;
}
