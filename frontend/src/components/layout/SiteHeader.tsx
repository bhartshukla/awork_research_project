import { Link, useLocation } from 'react-router-dom';

import { Logo } from '../ui/Logo';
import { Icon } from '../ui/Icon';
import { MobileNavigation } from './MobileNavigation';

const navLinks = [
  { label: 'Home', to: '/' },
  { label: 'About us', to: '/#about' },
  { label: 'Contact', to: '/#contact' },
  { label: 'Find Research Gaps', to: '/research/gaps' },
  { label: 'Find Datasets', to: '/research/datasets' },
];

export function SiteHeader() {
  const location = useLocation();
  function isCurrent(target: string) {
    return target.startsWith('/#')
      ? location.pathname === '/' && location.hash === target.slice(1)
      : location.pathname === target && !location.hash;
  }

  return <header className="site-header sticky top-0 z-40 bg-surface">
    <div className="container-page site-header-row">
      <div className="flex min-w-0 items-center gap-1 sm:gap-3">
        <MobileNavigation className="lg:hidden">
          {navLinks.map(({ label, to }) => <Link key={to} to={to} aria-current={isCurrent(to) ? 'page' : undefined}>
            {label}<Icon name="arrow-right-line" />
          </Link>)}
        </MobileNavigation>
        <Logo />
      </div>
      <nav aria-label="Primary" className="hidden items-center gap-4 lg:flex xl:gap-6">
        {navLinks.map(({ label, to }) => <Link key={to} to={to}
          className={`text-sm font-medium ${isCurrent(to) ? 'text-primary' : 'text-muted hover:text-ink'}`}
          aria-current={isCurrent(to) ? 'page' : undefined}>{label}</Link>)}
      </nav>
      <Link to="/research/new" className="btn-primary site-research-button gap-2">
        Start Research <Icon name="arrow-right-line" />
      </Link>
    </div>
  </header>;
}
