import { useLayoutEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Route, Routes, useLocation } from 'react-router-dom';

import { ErrorBoundary } from './components/feedback/ErrorBoundary';
import { PublicLayout } from './components/layout/PublicLayout';
import { AboutPage } from './features/landing/pages/AboutPage';
import { ContactPage } from './features/landing/pages/ContactPage';
import { DiscoverPage } from './features/landing/pages/DiscoverPage';
import { HowItWorksPage } from './features/landing/pages/HowItWorksPage';
import { LandingPage } from './features/landing/pages/LandingPage';
import { NotFoundPage } from './features/landing/pages/NotFoundPage';
import { ResearchNewPage } from './features/research/pages/ResearchNewPage';
import { AssistantLauncher } from './features/research/components/AssistantLauncher';
import { WorkspacePage } from './features/research/pages/WorkspacePage';
import { SessionProvider } from './features/research/session/SessionProvider';

export function AppRoutes() {
  const { pathname, hash } = useLocation();
  useLayoutEffect(() => {
    if (hash) {
      const frame = window.requestAnimationFrame(() => {
        const section = document.getElementById(hash.slice(1));
        section?.scrollIntoView?.({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      });
      return () => window.cancelAnimationFrame(frame);
    }
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return (
    <Routes>
      <Route path="/" element={<PublicLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="discover" element={<DiscoverPage />} />
        <Route path="how-it-works" element={<HowItWorksPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="research/new" element={<ResearchNewPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="/research/workspace" element={<WorkspacePage />} />
    </Routes>
  );
}

export default function App() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <AppRoutes />
          <AssistantLauncher />
        </SessionProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
