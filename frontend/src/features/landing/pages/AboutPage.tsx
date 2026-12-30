import { Link } from 'react-router-dom';
import { Icon } from '../../../components/ui/Icon';

export function AboutPage() {
  return <div className="container-page py-12 sm:py-16">
    <article className="page-reading">
      <h1>About AWORK.RE</h1>
      <p className="workspace-description">AWORK.RE helps you find papers for a research question, understand what those studies report, and identify promising directions for further work.</p>
      <section className="result-rule">
        <h2 className="text-lg font-bold"><Icon name="file-search-line" /> Evidence you can check</h2>
        <p className="app-empty">Paper records and dataset links come from scholarly sources. Each extracted excerpt links to its source so you can read it in context. Coverage varies with the providers and accessible text.</p>
      </section>
      <section className="result-rule">
        <h2 className="text-lg font-bold"><Icon name="lock-2-line" /> Your research stays with you</h2>
        <p className="app-empty">Sessions and notes are saved in this browser. Export a session from Saved research to keep a backup or move it to another browser.</p>
      </section>
      <Link to="/how-it-works" className="see-more-link mt-3">See how it works <Icon name="arrow-right-line" /></Link>
    </article>
  </div>;
}
