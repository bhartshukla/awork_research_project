import { Outlet, useLocation } from 'react-router-dom';
import { ErrorBoundary } from '../feedback/ErrorBoundary';

import { SessionErrorBanner } from '../feedback/SessionErrorBanner';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

export function PublicLayout() {
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <SiteHeader />
      <SessionErrorBanner />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <ErrorBoundary key={pathname} region="Page content"><Outlet /></ErrorBoundary>
      </main>
      <SiteFooter />
    </div>
  );
}
