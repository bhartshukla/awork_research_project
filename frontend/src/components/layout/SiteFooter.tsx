import { Link } from 'react-router-dom';

import { Logo } from '../ui/Logo';
import { Icon } from '../ui/Icon';

const linkGroups = [
  { title: 'Explore', links: [['Home', '/'], ['How to use', '/#how-it-works'], ['Discover Research', '/discover']] },
  { title: 'Awork.Re', links: [['About us', '/#about'], ['Research audiences', '/#for-you'], ['Contact', '/#contact']] },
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
  return <footer className="site-footer">
    <div className="container-page footer-grid">
      <div className="footer-brand-panel" data-landing-reveal>
        <Logo />
        <div>
          <p className="footer-brand-line">Find the right research.<br />See what’s missing.</p>
          <p className="footer-brand-description">Explore public academic records and follow links to their original sources.</p>
        </div>
        <nav className="footer-social" aria-label="Social media">
          {externalProfiles.map(({ label, url, icon }) => <a key={label} href={url} target="_blank" rel="noreferrer"
            aria-label={label} title={label}><Icon name={icon} /></a>)}
        </nav>
      </div>
      <div className="footer-info-panel" data-landing-reveal>
        <nav className="footer-links" aria-label="Footer">
          {linkGroups.map(({ title, links }) => <div key={title}>
            <p>{title}</p>
            <ul>{links.map(([label, path]) => <li key={path}><Link to={path}>{label}</Link></li>)}</ul>
          </div>)}
        </nav>
        <div className="footer-signoff">
          <small>© {new Date().getFullYear()} Awork.Re</small>
          <Link to="/research/new" className="btn-primary gap-2">Start research <Icon name="arrow-right-line" /></Link>
        </div>
      </div>
    </div>
  </footer>;
}
