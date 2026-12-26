import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LandingPage } from '../features/landing/LandingPage';
import { AboutPage } from '../features/landing/pages/AboutPage';
import { ContactPage } from '../features/landing/pages/ContactPage';
import { HowItWorksPage } from '../features/landing/pages/HowItWorksPage';
import { ResearchPage } from '../features/research/ResearchPage';
import { PolicyPage } from '../features/policies/PolicyPage';
import { ApplicationShell } from '../features/workspace/ApplicationShell';
import { ActivityPage } from '../features/workspace/pages/ActivityPage';
import { CopilotPage } from '../features/workspace/pages/CopilotPage';
import { DashboardPage } from '../features/workspace/pages/DashboardPage';
import { DatasetsPage } from '../features/workspace/pages/DatasetsPage';
import { DiscoverPage } from '../features/workspace/pages/DiscoverPage';
import { LandscapePage } from '../features/workspace/pages/LandscapePage';
import { LibraryPage } from '../features/workspace/pages/LibraryPage';
import { LiteraturePage } from '../features/workspace/pages/LiteraturePage';
import { MethodologyPage } from '../features/workspace/pages/MethodologyPage';
import { PlanningPage } from '../features/workspace/pages/PlanningPage';
import { ProjectsPage } from '../features/workspace/pages/ProjectsPage';
import { ProjectWorkspacePage } from '../features/workspace/pages/ProjectWorkspacePage';
import { QuestionsPage } from '../features/workspace/pages/QuestionsPage';
import { SavedItemsPage } from '../features/workspace/pages/SavedItemsPage';
import { SettingsPage } from '../features/workspace/pages/SettingsPage';
import { WorkspaceProvider } from '../features/workspace/WorkspaceProvider';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route
          element={
            <WorkspaceProvider>
              <ApplicationShell />
            </WorkspaceProvider>
          }
        >
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:projectId" element={<ProjectWorkspacePage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/planning" element={<PlanningPage />} />
          <Route path="/saved" element={<SavedItemsPage />} />
          <Route path="/activity" element={<ActivityPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/assistant" element={<CopilotPage />} />
          <Route path="/literature" element={<LiteraturePage />} />
          <Route path="/landscape" element={<LandscapePage />} />
          <Route path="/datasets" element={<DatasetsPage />} />
          <Route path="/methodology" element={<MethodologyPage />} />
          <Route path="/questions" element={<QuestionsPage />} />
        </Route>
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/research" element={<ResearchPage />} />
        <Route path="/research-limitations" element={<PolicyPage kind="limitations" />} />
        <Route path="/privacy" element={<PolicyPage kind="privacy" />} />
        <Route path="/terms" element={<PolicyPage kind="terms" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
