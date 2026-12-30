import { Link } from 'react-router-dom';

import { Logo } from '../ui/Logo';
import { Icon } from '../ui/Icon';

const siteLinks = [
  ['Home', '/'], ['About us', '/#about'], ['How to use', '/#how-it-works'],
  ['For you', '/#for-you'], ['Contact', '/#contact'], ['Discover Research', '/discover'], ['Start research', '/research/new'],
];

const externalProfiles = [
  ['GitHub', 'https://github.com/bhartshukla/awork_research_project'],
  ['LinkedIn', import.meta.env.VITE_SOCIAL_LINKEDIN],
  ['Instagram', import.meta.env.VITE_SOCIAL_INSTAGRAM],
  ['YouTube', import.meta.env.VITE_SOCIAL_YOUTUBE],
  ['Facebook', import.meta.env.VITE_SOCIAL_FACEBOOK],
  ['X', import.meta.env.VITE_SOCIAL_X],
].filter((entry): entry is [string, string] => typeof entry[1] === 'string' && /^https:\/\/[^\s]+$/.test(entry[1]));

export function SiteFooter() {
  return <footer className="site-footer">
    <div className="container-page footer-grid">
      <div><Logo compact /><p className="mt-3 text-sm text-muted">We use publicly available research data and link to its original sources.</p></div>
      <nav className="footer-links" aria-label="Footer">
        {siteLinks.map(([label, path]) => <Link key={path} to={path}>{label}</Link>)}
      </nav>
      <div>
        <nav className="footer-links" aria-label="Social media">{externalProfiles.map(([label, url]) =>
          <a key={label} href={url} target="_blank" rel="noreferrer">{label}<Icon name="arrow-right-up-line" /></a>)}</nav>
        <p className="mt-3 inline-flex items-center gap-2 text-sm text-muted"><Icon name="lock-2-line" /> Sessions saved in this browser</p>
      </div>
    </div>
  </footer>;
}
