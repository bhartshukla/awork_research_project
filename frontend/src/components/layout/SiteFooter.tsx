import { Link } from 'react-router-dom';

import { Logo } from '../ui/Logo';
import { Icon } from '../ui/Icon';

export function SiteFooter() {
  return <footer className="site-footer">
    <div className="container-page flex flex-wrap items-center justify-between gap-x-8 gap-y-5 py-7">
      <Logo compact />
      <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm" aria-label="Footer">
        <Link to="/discover">Discover Research</Link>
        <Link to="/#how-it-works">How it works</Link>
        <Link to="/#about">About</Link>
        <Link to="/#contact">Contact</Link>
      </nav>
      <span className="inline-flex items-center gap-2 text-sm text-muted"><Icon name="lock-2-line" /> Sessions saved in this browser</span>
    </div>
  </footer>;
}
