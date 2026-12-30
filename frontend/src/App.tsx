import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Route, Routes, useLocation } from 'react-router-dom';

import { ErrorBoundary } from './components/feedback/ErrorBoundary';
import { PublicLayout } from './components/layout/PublicLayout';
import { PageScroll } from './components/layout/PageScroll';
import { AboutPage } from './features/landing/pages/AboutPage';
import { ContactPage } from './features/landing/pages/ContactPage';
import { DiscoverPage } from './features/landing/pages/DiscoverPage';
import { HowItWorksPage } from './features/landing/pages/HowItWorksPage';
import { LandingPage } from './features/landing/pages/LandingPage';
import { NotFoundPage } from './features/landing/pages/NotFoundPage';
import { ExplorePage } from './features/research/pages/ExplorePage';
import { ResearchNewPage } from './features/research/pages/ResearchNewPage';
import { AssistantLauncher } from './features/research/components/AssistantLauncher';
import { WorkspacePage } from './features/research/pages/WorkspacePage';
import { SessionProvider } from './features/research/session/SessionProvider';

export function AppRoutes() {
  const { pathname } = useLocation();
  return (
    <><PageScroll /><ErrorBoundary key={pathname} region="Page">
    <Routes>
      <Route path="/" element={<PublicLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="discover" element={<DiscoverPage />} />
        <Route path="how-it-works" element={<HowItWorksPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="research/gaps" element={<ExplorePage key="gaps" view="gaps" />} />
        <Route path="research/datasets" element={<ExplorePage key="datasets" view="datasets" />} />
        <Route path="research/new" element={<ResearchNewPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="/research/workspace" element={<WorkspacePage />} />
    </Routes>
    </ErrorBoundary></>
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
          <ErrorBoundary region="Research assistant"><AssistantLauncher /></ErrorBoundary>
        </SessionProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
