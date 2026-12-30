import { Link } from 'react-router-dom';

import { Logo } from '../ui/Logo';
import { Icon } from '../ui/Icon';

const linkGroups = [
  { title: 'Information', links: [['Home', '/'], ['About us', '/#about'], ['How to use', '/#how-it-works'], ['Research audiences', '/#for-you']] },
  { title: 'Helpful links', links: [['Discover Research', '/discover'], ['Find research gaps', '/research/gaps'], ['Find datasets', '/research/datasets'], ['FAQ', '/#faq'], ['Contact', '/#contact']] },
];

const externalProfiles = [
  ['GitHub', 'https://github.com/bhartshukla/awork_research_project', 'github-line'],
  ['Discord', import.meta.env.VITE_SOCIAL_DISCORD, 'discord-line', 'https://discord.com/'],
  ['X (Twitter)', import.meta.env.VITE_SOCIAL_X, 'twitter-x-line', 'https://x.com/'],
  ['LinkedIn', import.meta.env.VITE_SOCIAL_LINKEDIN, 'linkedin-line', 'https://www.linkedin.com/'],
  ['Instagram', import.meta.env.VITE_SOCIAL_INSTAGRAM, 'instagram-line'],
  ['YouTube', import.meta.env.VITE_SOCIAL_YOUTUBE, 'youtube-line'],
  ['Facebook', import.meta.env.VITE_SOCIAL_FACEBOOK, 'facebook-line'],
].flatMap(([label, configured, icon, fallback]) => {
  const profile = typeof configured === 'string' && /^https:\/\/[^\s]+$/.test(configured);
  const url = profile ? configured : fallback;
  return url ? [{ label: profile ? label : `${label} website`, url, icon }] : [];
});

export function SiteFooter() {
  function backToTop() {
    document.getElementById('main-content')?.focus({ preventScroll: true });
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'instant' : 'smooth' });
  }

  return <footer className="site-footer">
    <div className="container-page">
      <div className="footer-grid">
        <div className="footer-brand-details" data-landing-reveal>
          <div>
            <Logo />
            <p>Find the right research. See what’s missing.</p>
          </div>
          <div>
            <h2>About us</h2>
            <p>Explore public academic records and follow links to their original sources.</p>
          </div>
          <div>
            <h2>Contact us</h2>
            <Link to="/#contact" className="footer-contact"><Icon name="mail-line" /> Send us a message</Link>
          </div>
        </div>
        <nav className="footer-links" aria-label="Footer" data-landing-reveal>
          {linkGroups.map(({ title, links }) => <div key={title}>
            <h2>{title}</h2>
            <ul>{links.map(([label, path]) => <li key={path}><Link to={path}>{label}</Link></li>)}</ul>
          </div>)}
        </nav>
        <div className="footer-actions" data-landing-reveal>
          <div>
            <h2>Start your research</h2>
            <Link to="/research/new" className="btn-primary gap-2">Start research <Icon name="arrow-right-line" /></Link>
          </div>
          <button type="button" className="footer-back-to-top" onClick={backToTop} aria-label="Back to top" title="Back to top">
            <Icon name="arrow-up-s-line" />
          </button>
        </div>
      </div>
      <div className="footer-signoff">
        <nav className="footer-social" aria-label="Social media">
          {externalProfiles.map(({ label, url, icon }) => <a key={label} href={url} target="_blank" rel="noreferrer"
            aria-label={label} title={label}><Icon name={icon} /></a>)}
        </nav>
        <small>© {new Date().getFullYear()} Awork.Re</small>
      </div>
    </div>
  </footer>;
}
