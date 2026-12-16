import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { AppLayout } from '../components/layout/AppLayout';
import { LandingPage } from '../features/landing/LandingPage';
import { LoginPage } from '../features/auth/LoginPage';

const DashboardPage = lazy(() =>
  import('../features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ProjectsPage = lazy(() =>
  import('../features/projects/ProjectsPage').then((m) => ({ default: m.ProjectsPage }))
);
const DiscoverPage = lazy(() =>
  import('../features/discovery/DiscoverPage').then((m) => ({ default: m.DiscoverPage }))
);
const LibraryPage = lazy(() =>
  import('../features/library/LibraryPage').then((m) => ({ default: m.LibraryPage }))
);
const PdfWorkspacePage = lazy(() =>
  import('../features/pdf-reader/PdfWorkspacePage').then((m) => ({ default: m.PdfWorkspacePage }))
);
const PaperAnalysisPage = lazy(() =>
  import('../features/paper-analysis/PaperAnalysisPage').then((m) => ({ default: m.PaperAnalysisPage }))
);
const ComparePapersPage = lazy(() =>
  import('../features/comparison/ComparePapersPage').then((m) => ({ default: m.ComparePapersPage }))
);
const AIAssistantPage = lazy(() =>
  import('../features/ai-assistant/AIAssistantPage').then((m) => ({ default: m.AIAssistantPage }))
);
const CitationsPage = lazy(() =>
  import('../features/citations/CitationsPage').then((m) => ({ default: m.CitationsPage }))
);
const NotesPage = lazy(() =>
  import('../features/notes/NotesPage').then((m) => ({ default: m.NotesPage }))
);
const ReportsPage = lazy(() =>
  import('../features/reports/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);
const ProfilePage = lazy(() =>
  import('../features/profile/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const SettingsPage = lazy(() =>
  import('../features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function PageLoader() {
  return (
    <div className="flex h-64 items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
    </div>
  );
}

function LazyWrap({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />

        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<LazyWrap><DashboardPage /></LazyWrap>} />
          <Route path="/projects" element={<LazyWrap><ProjectsPage /></LazyWrap>} />
          <Route path="/discover" element={<LazyWrap><DiscoverPage /></LazyWrap>} />
          <Route path="/library" element={<LazyWrap><LibraryPage /></LazyWrap>} />
          <Route path="/pdf-workspace" element={<LazyWrap><PdfWorkspacePage /></LazyWrap>} />
          <Route path="/analysis" element={<LazyWrap><PaperAnalysisPage /></LazyWrap>} />
          <Route path="/compare" element={<LazyWrap><ComparePapersPage /></LazyWrap>} />
          <Route path="/ai-assistant" element={<LazyWrap><AIAssistantPage /></LazyWrap>} />
          <Route path="/citations" element={<LazyWrap><CitationsPage /></LazyWrap>} />
          <Route path="/notes" element={<LazyWrap><NotesPage /></LazyWrap>} />
          <Route path="/reports" element={<LazyWrap><ReportsPage /></LazyWrap>} />
          <Route path="/profile" element={<LazyWrap><ProfilePage /></LazyWrap>} />
          <Route path="/settings" element={<LazyWrap><SettingsPage /></LazyWrap>} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

