import { Link, useLocation } from 'react-router-dom';

import { Logo } from '../ui/Logo';
import { Icon } from '../ui/Icon';
import { MobileNavigation } from './MobileNavigation';

const navLinks = [
  { label: 'Discover Research', to: '/discover' },
  { label: 'How It Works', to: '/#how-it-works' },
  { label: 'About', to: '/#about' },
  { label: 'Contact', to: '/#contact' },
];

export function SiteHeader() {
  const location = useLocation();
  function isCurrent(target: string) {
    return target.startsWith('/#')
      ? location.pathname === '/' && location.hash === target.slice(1)
      : location.pathname === target;
  }

  return <header className="site-header sticky top-0 z-40 border-b border-line bg-surface">
    <div className="container-page flex h-16 items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        <MobileNavigation>
          {navLinks.map(({ label, to }) => <Link key={to} to={to} aria-current={isCurrent(to) ? 'page' : undefined}>
            {label}<Icon name="arrow-right-line" />
          </Link>)}
          <Link to="/research/new">New analysis<Icon name="arrow-right-up-line" /></Link>
        </MobileNavigation>
        <Logo />
      </div>
      <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
        {navLinks.map(({ label, to }) => <Link key={to} to={to}
          className={`text-sm font-medium ${isCurrent(to) ? 'text-primary' : 'text-muted hover:text-ink'}`}
          aria-current={isCurrent(to) ? 'page' : undefined}>{label}</Link>)}
      </nav>
      <Link to="/research/new" className="btn-primary hidden gap-2 md:inline-flex">
        New analysis <Icon name="arrow-right-up-line" />
      </Link>
    </div>
  </header>;
}
