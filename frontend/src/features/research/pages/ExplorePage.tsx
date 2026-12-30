import { TopicExplorer } from '../components/TopicExplorer';
import type { ExplorationView } from '../exploreTopic';

export function ExplorePage({ view }: { view: Extract<ExplorationView, 'gaps' | 'datasets'> }) {
  const gaps = view === 'gaps';
  return <section className="container-page py-12 sm:py-20">
    <h1 className="text-4xl font-bold tracking-tight">{gaps ? 'Find research gaps' : 'Find datasets'}</h1>
    <p className="mb-7 mt-3 max-w-xl text-muted">{gaps
      ? 'Search scholarly sources for limitations and open questions. Follow the excerpts back to the original studies.'
      : 'Search public repositories for a research topic and check the original records for access and licensing.'}</p>
    <div className="max-w-xl"><TopicExplorer view={view} /></div>
  </section>;
}
