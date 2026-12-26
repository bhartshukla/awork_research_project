import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { ActivityRecord } from '../types/workspace';
import { ApplicationShell } from '../features/workspace/ApplicationShell';
import { WorkspaceProvider } from '../features/workspace/WorkspaceProvider';
import { DashboardPage } from '../features/workspace/pages/DashboardPage';
import { ProjectsPage } from '../features/workspace/pages/ProjectsPage';
import { ProjectWorkspacePage } from '../features/workspace/pages/ProjectWorkspacePage';
import { DiscoverPage } from '../features/workspace/pages/DiscoverPage';
import { LiteraturePage } from '../features/workspace/pages/LiteraturePage';
import { LandscapePage } from '../features/workspace/pages/LandscapePage';
import { LibraryPage } from '../features/workspace/pages/LibraryPage';
import { ActivityPage } from '../features/workspace/pages/ActivityPage';
import { SettingsPage } from '../features/workspace/pages/SettingsPage';
import {
  makeEvidenceIntegrityAnalysis,
  makeLinkedAnalysis,
  makeProject,
  makeSavedPaper,
  makeTask,
  makeWorkspace,
} from './workspaceFixtures';
import { mockBackend, seedMockBackend } from './workspaceApiMock';

vi.mock('../services/workspaceApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/workspaceApi')>();
  const { workspaceApiMock } = await import('./workspaceApiMock');
  return { ...actual, workspaceApi: workspaceApiMock };
});

function WorkspaceLayout() {
  return (
    <WorkspaceProvider>
      <ApplicationShell />
    </WorkspaceProvider>
  );
}

function renderDiscover() {
  return render(
    <MemoryRouter initialEntries={['/discover']}>
      <Routes>
        <Route element={<WorkspaceLayout />}>
          <Route path="/discover" element={<DiscoverPage />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

function LocationProbe({ label }: { label: string }) {
  const location = useLocation();
  return (
    <div>
      {label}:{location.pathname}
      {location.search}
    </div>
  );
}

function renderWorkspace(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<div>Public landing page</div>} />
        <Route element={<WorkspaceLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/discover" element={<LocationProbe label="Discover route" />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:projectId" element={<ProjectWorkspacePage />} />
          <Route path="/literature" element={<LiteraturePage />} />
          <Route path="/gap-explorer" element={<LocationProbe label="Gap explorer route" />} />
          <Route path="/landscape" element={<LandscapePage />} />
          <Route path="/saved" element={<LocationProbe label="Saved route" />} />
          <Route path="/assistant" element={<LocationProbe label="Assistant route" />} />
          <Route path="/copilot" element={<LocationProbe label="Copilot route" />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/activity" element={<ActivityPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

const NAV_LABELS = [
  'Home',
  'Discover Research',
  'My Projects',
  'Research Library',
  'Research Planning',
  'Saved Items',
  'Recent Activity',
  'Settings',
];

describe('workspace shell and dashboard', () => {
  it('renders the connected shell, live dashboard metrics, context panel and mobile navigation', async () => {
    const project = makeProject();
    const analysis = makeEvidenceIntegrityAnalysis();
    const activity: ActivityRecord = {
      id: 'act-1',
      type: 'gap_analysis_completed',
      title: 'Gap analysis completed for Evidence access and gap verification',
      entityId: project.id,
      createdAt: '2026-01-04T12:10:00Z',
    };
    const workspace = makeWorkspace({
      tasks: [makeTask(), makeTask({ id: 'task-2', title: 'Draft methods note', status: 'done' })],
      decisions: [
        {
          id: 'dec-1',
          recommendation: 'Narrow the corpus to full-text reviews',
          evidence: [],
          reasoning: 'Pending review',
          alternatives: '',
          benefits: '',
          limitations: '',
          confidence_explanation: '',
          unverified: '',
          suggested_next_action: '',
          status: 'suggested',
          source: 'ai_copilot',
          created_at: '2026-01-04T12:00:00Z',
        },
      ],
    });
    seedMockBackend({
      projects: [project],
      papers: [makeSavedPaper()],
      analyses: [analysis],
      workspaces: { [project.id]: workspace },
      activities: [activity],
    });

    renderWorkspace('/dashboard');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'What are you researching today?' })
    ).toBeInTheDocument();

    const desktopNav = screen.getByRole('navigation', { name: 'Workspace navigation' });
    for (const label of NAV_LABELS) {
      expect(within(desktopNav).getByRole('link', { name: label })).toBeInTheDocument();
    }

    expect(screen.getByRole('link', { name: new RegExp(project.title) })).toHaveAttribute(
      'href',
      `/projects/${project.id}`
    );
    expect(screen.getByText('Start from a topic, research problem, or academic question')).toBeInTheDocument();
    expect(screen.getByText(/1 total · 0 archived/)).toBeInTheDocument();
    expect(screen.getByText('AI offline · optional')).toBeInTheDocument();

    const panel = screen.getByLabelText('Context panel');
    expect(within(panel).getByText('Session context')).toBeInTheDocument();
    expect(within(panel).getByText('Connected records')).toBeInTheDocument();
    expect(within(panel).getByText(/Local AI off by default/)).toBeInTheDocument();

    // Sidebar collapse preference is persisted.
    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
    expect(localStorage.getItem('awork.workspace.sidebar.collapsed.v1')).toBe('true');

    // Context panel toggles off and on.
    fireEvent.click(screen.getByLabelText('Hide context panel'));
    expect(screen.queryByLabelText('Context panel')).not.toBeInTheDocument();
    expect(localStorage.getItem('awork.workspace.rightpanel.open.v1')).toBe('false');
    fireEvent.click(screen.getByLabelText('Show context panel'));
    expect(screen.getByLabelText('Context panel')).toBeInTheDocument();

    // Notifications dropdown shows recorded activity only.
    fireEvent.click(screen.getByRole('button', { name: 'Recent activity notifications (1)' }));
    const region = screen.getByRole('region', { name: 'Recent activity' });
    expect(within(region).getByText(activity.title)).toBeInTheDocument();

    // Mobile navigation drawer opens and closes.
    fireEvent.click(screen.getByLabelText('Open navigation menu'));
    const drawer = screen.getByRole('dialog', { name: 'Workspace navigation' });
    expect(within(drawer).getByRole('link', { name: 'Discover Research' })).toHaveAttribute(
      'href',
      '/discover'
    );
    fireEvent.click(within(drawer).getByRole('button', { name: 'Close navigation menu' }));
    expect(
      screen.queryByRole('dialog', { name: 'Workspace navigation' })
    ).not.toBeInTheDocument();
  });

  it('shows honest empty states and validates the continue-research topic input', async () => {
    seedMockBackend();
    renderWorkspace('/dashboard');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'What are you researching today?' })
    ).toBeInTheDocument();
    expect(screen.getByText('No active research projects yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Create your first project/ })).toHaveAttribute(
      'href',
      '/projects?new=1'
    );

    fireEvent.click(screen.getByRole('button', { name: /Discover Gaps/ }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a topic of at least 3 characters to continue.'
    );

    fireEvent.change(screen.getByLabelText('Research topic or question'), {
      target: { value: 'full-text access' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Discover Gaps/ }));

    expect(
      await screen.findByText(
        'Discover route:/discover?tab=gaps&topic=full-text+access'
      )
    ).toBeInTheDocument();
  });

  it('renders the discover workspace with literature and gap analysis modes', async () => {
    seedMockBackend();
    renderDiscover();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Discover Research' })
    ).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Literature Search/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Gap & Intelligence Analysis/ })).toBeInTheDocument();
  });

  it('surfaces a fatal workspace error with a working retry', async () => {
    seedMockBackend();
    mockBackend.failListProjects = true;
    renderWorkspace('/dashboard');

    expect(await screen.findByText('Workspace service unavailable')).toBeInTheDocument();
    expect(
      screen.getByText('The workspace service is unavailable.')
    ).toBeInTheDocument();

    mockBackend.failListProjects = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'What are you researching today?' })
    ).toBeInTheDocument();
  });

  it('keeps loaded records visible with a partial-sync warning when one source fails', async () => {
    const project = makeProject();
    seedMockBackend({ projects: [project] });
    mockBackend.failListPapers = true;
    renderWorkspace('/dashboard');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'What are you researching today?' })
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/Saved papers could not be loaded\. Showing the records that loaded successfully\./)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Refresh data' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: new RegExp(project.title) })).toBeInTheDocument();
  });
});

describe('project portfolio CRUD', () => {
  it('filters, edits, archives and deletes a project with confirmation', async () => {
    const project = makeProject();
    seedMockBackend({ projects: [project] });
    renderWorkspace('/projects');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'My Research Projects' })
    ).toBeInTheDocument();
    expect(screen.getByText(/Showing 1 of 1 project/)).toBeInTheDocument();

    // Search that matches nothing, then clear filters.
    fireEvent.change(screen.getByLabelText('Search projects'), {
      target: { value: 'no matching project' },
    });
    expect(screen.getByText('No projects match these filters')).toBeInTheDocument();
    expect(screen.getByText(/Showing 0 of 1 project/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByText(/Showing 1 of 1 project/)).toBeInTheDocument();

    // Status filter that excludes the project.
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Planning' } });
    expect(screen.getByText('No projects match these filters')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

    // View toggle.
    const viewGroup = screen.getByRole('group', { name: 'Project view' });
    fireEvent.click(within(viewGroup).getByRole('button', { name: /List/ }));
    expect(within(viewGroup).getByRole('button', { name: /List/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    fireEvent.click(within(viewGroup).getByRole('button', { name: /Grid/ }));

    // Edit.
    fireEvent.click(screen.getByRole('button', { name: `Edit project ${project.title}` }));
    const editDialog = screen.getByRole('dialog', { name: 'Edit research project' });
    fireEvent.change(within(editDialog).getByLabelText(/Project title/), {
      target: { value: 'Updated evidence review project' },
    });
    fireEvent.click(within(editDialog).getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Updated “Updated evidence review project”.')).toBeInTheDocument();
    expect(mockBackend.projects[0].title).toBe('Updated evidence review project');

    // Archive via confirmation.
    fireEvent.click(
      screen.getByRole('button', { name: 'Archive project Updated evidence review project' })
    );
    const archiveDialog = screen.getByRole('dialog', {
      name: 'Archive this research project?',
    });
    fireEvent.click(within(archiveDialog).getByRole('button', { name: 'Archive project' }));
    expect(
      await screen.findByText(/Archived “Updated evidence review project”\./)
    ).toBeInTheDocument();
    expect(mockBackend.projects[0].status).toBe('Archived');
    expect(
      screen.queryByRole('button', {
        name: 'Archive project Updated evidence review project',
      })
    ).not.toBeInTheDocument();

    // Delete via confirmation.
    fireEvent.click(
      screen.getByRole('button', { name: 'Delete project Updated evidence review project' })
    );
    const deleteDialog = screen.getByRole('dialog', {
      name: 'Delete this research project?',
    });
    fireEvent.click(within(deleteDialog).getByRole('button', { name: 'Delete permanently' }));
    expect(await screen.findByText('Start your first research project')).toBeInTheDocument();
    expect(mockBackend.projects).toHaveLength(0);
  });

  it('validates and creates a project, then opens its workspace', async () => {
    seedMockBackend();
    renderWorkspace('/projects');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'My Research Projects' })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Create research project' }));

    const dialog = screen.getByRole('dialog', { name: 'Create a research project' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create project' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent('A project title is required.');

    fireEvent.change(within(dialog).getByLabelText(/Project title/), {
      target: { value: 'New evidence synthesis project' },
    });
    fireEvent.change(within(dialog).getByLabelText('Year from'), { target: { value: '2030' } });
    fireEvent.change(within(dialog).getByLabelText('Year to'), { target: { value: '2020' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create project' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'Year from cannot be later than year to.'
    );

    fireEvent.change(within(dialog).getByLabelText('Year from'), { target: { value: '2018' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create project' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'New evidence synthesis project' })
    ).toBeInTheDocument();
    expect(mockBackend.projects).toHaveLength(1);
    expect(mockBackend.projects[0]).toMatchObject({
      title: 'New evidence synthesis project',
      year_from: 2018,
      year_to: 2020,
    });
  });
});

describe('project workspace', () => {
  it('wires all nine tabs, deep links, keyboard navigation and shared project context', async () => {
    const project = makeProject();
    const paper = makeSavedPaper();
    const analysis = makeEvidenceIntegrityAnalysis();
    const workspace = makeWorkspace();
    seedMockBackend({
      projects: [project],
      papers: [paper],
      analyses: [analysis],
      workspaces: { [project.id]: workspace },
    });

    renderWorkspace(`/projects/${project.id}?tab=evidence`);

    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(8);
    expect(screen.getByRole('tab', { name: /03 Evidence/ })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(document.getElementById('project-panel-evidence')).toBeInTheDocument();

    // Evidence integrity: truncated/abstract excerpt labelled, contrary evidence shown.
    expect(screen.getByRole('heading', { name: 'Contrary multi-site trial' })).toBeInTheDocument();
    expect(screen.getByText('Contrary to gap candidate:')).toBeInTheDocument();
    expect(screen.getByText('Has counter-evidence')).toBeInTheDocument();
    expect(screen.getByText(/Needs verification · truncated/)).toBeInTheDocument();
    expect(screen.getByText(/The multi-site trial documents the practice/)).toBeInTheDocument();

    const panel = screen.getByLabelText('Context panel');
    expect(within(panel).getByText('Project context')).toBeInTheDocument();
    expect(within(panel).getByText('Evidence scope')).toBeInTheDocument();
    expect(within(panel).getByText(/Absence from the corpus is not proof/)).toBeInTheDocument();
    expect(within(panel).getByText('03 Evidence')).toBeInTheDocument();

    // Open provenance drawer for the truncated abstract-only excerpt.
    const truncatedHeading = screen.getByRole('heading', {
      name: 'Abstract-only study of writing support',
    });
    const truncatedCard = truncatedHeading.closest('article');
    expect(truncatedCard).not.toBeNull();
    fireEvent.click(
      within(truncatedCard as HTMLElement).getByRole('button', {
        name: /Inspect provenance and source/,
      })
    );
    const drawer = screen.getByRole('dialog', { name: 'Evidence excerpt details' });
    expect(within(drawer).getByText(/This excerpt is marked as truncated/)).toBeInTheDocument();
    expect(within(drawer).getByText('Evidence provenance')).toBeInTheDocument();
    expect(within(drawer).getByRole('link', { name: /DOI record/ })).toHaveAttribute(
      'href',
      'https://doi.org/10.1000/abc'
    );
    fireEvent.click(within(drawer).getByRole('button', { name: 'Close evidence details' }));
    expect(
      screen.queryByRole('dialog', { name: 'Evidence excerpt details' })
    ).not.toBeInTheDocument();

    // Switch to overview tab; shared project context remains.
    fireEvent.click(screen.getByRole('tab', { name: /01 Overview/ }));
    expect(screen.getByRole('tab', { name: /01 Overview/ })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(document.getElementById('project-panel-overview')).toBeInTheDocument();
    expect(within(panel).getByText('01 Overview')).toBeInTheDocument();

    // Keyboard navigation on the tablist (End jumps to the last tab).
    const tablist = screen.getByRole('tablist', { name: 'Project workspace sections' });
    fireEvent.keyDown(tablist, { key: 'End' });
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: /08 Research Plan/ })).toHaveAttribute(
        'aria-selected',
        'true'
      )
    );
    expect(document.getElementById('project-panel-plan')).toBeInTheDocument();
    expect(within(panel).getByText('08 Research Plan')).toBeInTheDocument();

    fireEvent.keyDown(tablist, { key: 'Home' });
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: /01 Overview/ })).toHaveAttribute(
        'aria-selected',
        'true'
      )
    );
  });

  it('falls back to the overview tab for an unknown tab value', async () => {
    const project = makeProject();
    seedMockBackend({
      projects: [project],
      workspaces: { [project.id]: makeWorkspace() },
    });

    renderWorkspace(`/projects/${project.id}?tab=not-a-real-tab`);

    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /01 Overview/ })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(document.getElementById('project-panel-overview')).toBeInTheDocument();
  });

  it('explains the insufficient-evidence case without inventing excerpts or gaps', async () => {
    const project = makeProject();
    const base = makeLinkedAnalysis({ id: 'analysis-insufficient' });
    const analysis = {
      ...base,
      status: 'partial',
      gap_status: 'insufficient_evidence',
      gaps: [],
      questions: [],
      evidence: [],
      limitations: [],
      future_work: [],
      evidence_status_message:
        'Insufficient evidence was extracted for gap candidates. This is not proof that no gap exists.',
    };
    seedMockBackend({
      projects: [project],
      analyses: [analysis],
      workspaces: { [project.id]: makeWorkspace() },
    });

    renderWorkspace(`/projects/${project.id}?tab=evidence`);

    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();
    expect(screen.getByText('Insufficient evidence for gap candidates')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Insufficient evidence was extracted for gap candidates. This is not proof that no gap exists.'
      )
    ).toBeInTheDocument();
    expect(screen.getByText('No evidence excerpts were recorded')).toBeInTheDocument();
    expect(
      screen.getByText(/it is not proof that no relevant research exists/)
    ).toBeInTheDocument();
  });

  it('handles a missing or foreign project without exposing other project data', async () => {
    seedMockBackend();
    renderWorkspace('/projects/unknown-project');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Project not found' })
    ).toBeInTheDocument();
    expect(screen.getByText('This research project could not be loaded')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Back to My Research Projects/ })
    ).toHaveAttribute('href', '/projects');
  });

  it('archives and permanently deletes a project from the workspace header', async () => {
    const project = makeProject();
    seedMockBackend({
      projects: [project],
      workspaces: { [project.id]: makeWorkspace() },
    });

    renderWorkspace(`/projects/${project.id}`);
    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Archive' }));
    const archiveDialog = screen.getByRole('dialog', {
      name: 'Archive this research project?',
    });
    fireEvent.click(within(archiveDialog).getByRole('button', { name: 'Archive project' }));
    expect(await screen.findByText(/Project archived\./)).toBeInTheDocument();
    expect(mockBackend.projects[0].status).toBe('Archived');
    expect(screen.queryByRole('button', { name: 'Archive' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    const deleteDialog = screen.getByRole('dialog', {
      name: 'Permanently delete this research project?',
    });
    fireEvent.click(
      within(deleteDialog).getByRole('button', { name: 'Delete project permanently' })
    );
    expect(await screen.findByText('Start your first research project')).toBeInTheDocument();
    expect(mockBackend.projects).toHaveLength(0);
  });
});

describe('project workspace connected panels', () => {
  it('scopes gap analysis to the project, locks the project target and validates input', async () => {
    const project = makeProject();
    const analysis = makeEvidenceIntegrityAnalysis();
    seedMockBackend({
      projects: [project],
      analyses: [analysis],
      workspaces: { [project.id]: makeWorkspace() },
    });

    renderWorkspace(`/projects/${project.id}?tab=gaps`);

    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Gap analysis for this project' })
    ).toBeInTheDocument();
    expect(screen.getByText('Project analyses')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /New analysis/ }));
    const projectSelect = screen.getByLabelText('Project') as HTMLSelectElement;
    expect(projectSelect).toBeDisabled();
    expect(projectSelect.value).toBe(project.id);
    expect(screen.getByLabelText(/Optional AI interpretation/)).toBeDisabled();
    expect(screen.getByText(/local AI offline — unavailable/)).toBeInTheDocument();

    const topic = screen.getByLabelText(/Research topic/);
    expect(topic).toHaveValue(project.title);
    fireEvent.change(topic, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /Run gap analysis/ }));
    expect(
      await screen.findByText('Enter a research topic of at least 3 characters.')
    ).toBeInTheDocument();

    fireEvent.change(topic, { target: { value: 'Evidence access' } });
    fireEvent.change(screen.getByLabelText('Maximum papers (1–25)'), {
      target: { value: '0' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Run gap analysis/ }));
    expect(
      await screen.findByText('Maximum papers must be a whole number between 1 and 25.')
    ).toBeInTheDocument();
    expect(mockBackend.calls.some((call) => call.startsWith('startGapAnalysis'))).toBe(false);
  });

  it('manages dataset candidates, verifies status and treats observed mentions as review-only', async () => {
    const project = makeProject();
    const analysis = makeEvidenceIntegrityAnalysis();
    const withDatasetFacet = {
      ...analysis,
      coverage_analysis: {
        ...analysis.coverage_analysis!,
        datasets: [
          {
            id: 'facet-dataset-1',
            label: 'National Household Survey 2023',
            facet_type: 'dataset',
            paper_count: 1,
            paper_ids: ['openalex:W1'],
            basis: 'Observed dataset name in the retrieved abstract.',
            explanation: 'Mentioned in the retrieved corpus text only.',
          },
        ],
      },
    };
    seedMockBackend({
      projects: [project],
      analyses: [withDatasetFacet],
      workspaces: { [project.id]: makeWorkspace() },
    });

    renderWorkspace(`/projects/${project.id}?tab=datasets`);

    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Dataset names observed in retrieved corpus text')
    ).toBeInTheDocument();
    const mentionHeading = screen.getByRole('heading', {
      name: 'National Household Survey 2023',
    });
    const mentionCard = mentionHeading.closest('li') as HTMLElement;
    expect(within(mentionCard).getByText('Observed mention')).toBeInTheDocument();
    expect(
      within(mentionCard).getByText(/Mentioned in the retrieved corpus text only\./)
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Availability, licensing and access requirements are never inferred from a mention\./
      )
    ).toBeInTheDocument();
    expect(screen.getByText('No dataset candidates recorded')).toBeInTheDocument();

    // Add candidate validation.
    fireEvent.click(
      screen.getAllByRole('button', { name: /Add dataset candidate/ })[0]
    );
    let dialog = screen.getByRole('dialog', { name: 'Add dataset candidate' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add candidate' }));
    expect(
      within(dialog).getByText('Enter a dataset title of at least 2 characters.')
    ).toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText(/Dataset title/), {
      target: { value: 'Survey of doctoral writing support' },
    });
    fireEvent.change(within(dialog).getByLabelText('Source URL'), {
      target: { value: 'ftp://example.org/data' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add candidate' }));
    expect(
      within(dialog).getByText('Dataset URL must start with http:// or https://.')
    ).toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText('Source URL'), {
      target: { value: 'https://data.example.org/survey' },
    });
    fireEvent.change(within(dialog).getByLabelText('Source / provider / institution'), {
      target: { value: 'National data archive' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add candidate' }));

    expect(
      await screen.findByText(
        'Added “Survey of doctoral writing support” as a dataset candidate. Nothing about its availability is assumed until you verify it.'
      )
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].datasets).toHaveLength(1);
    expect(mockBackend.workspaces[project.id].datasets[0]).toMatchObject({
      title: 'Survey of doctoral writing support',
      availability: '',
      status: 'candidate',
      origin: 'manual',
    });

    // Mark verified by researcher (explicit researcher assertion).
    fireEvent.click(screen.getByRole('button', { name: /Mark verified by me/ }));
    expect(
      await screen.findByText(/Marked “Survey of doctoral writing support” as verified by you\./)
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].datasets[0].status).toBe('verified');
    expect(screen.getByText('Verified by researcher')).toBeInTheDocument();

    // Reject and restore candidate.
    fireEvent.click(screen.getByRole('button', { name: /Reject/ }));
    expect(
      await screen.findByText(/Rejected “Survey of doctoral writing support”\./)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Restore candidate/ }));
    expect(
      await screen.findByText(/Restored “Survey of doctoral writing support” to candidate status\./)
    ).toBeInTheDocument();

    // Delete with confirmation.
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Delete dataset candidate Survey of doctoral writing support',
      })
    );
    dialog = screen.getByRole('dialog', { name: 'Delete this dataset candidate?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete candidate' }));
    expect(
      await screen.findByText(
        'Removed “Survey of doctoral writing support” from the project dataset candidates.'
      )
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].datasets).toHaveLength(0);

    // Promote a corpus-observed mention to a candidate, preserving its derived origin.
    const reviewButton = screen.getByRole('button', { name: /Review as candidate/ });
    fireEvent.click(reviewButton);
    dialog = screen.getByRole('dialog', { name: 'Add dataset candidate' });
    expect(within(dialog).getByLabelText(/Dataset title/)).toHaveValue(
      'National Household Survey 2023'
    );
    expect(
      within(dialog).getByText(/Seeded from an observed corpus mention\./)
    ).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add candidate' }));

    expect(
      await screen.findByText(/Derived from retrieved corpus text/)
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].datasets[0]).toMatchObject({
      title: 'National Household Survey 2023',
      origin: 'analysis_facet',
      availability: 'unknown',
    });
    expect(screen.getByText('Already in candidates')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /In candidates/ })).toBeDisabled();
  });

  it('validates questions, never auto-saves suggestions and requires confirmations for removal', async () => {
    const project = makeProject();
    const analysis = makeEvidenceIntegrityAnalysis();
    seedMockBackend({
      projects: [project],
      analyses: [analysis],
      workspaces: { [project.id]: makeWorkspace() },
    });

    renderWorkspace(`/projects/${project.id}?tab=questions`);

    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();

    const input = screen.getByLabelText(/^Research question/);
    fireEvent.click(screen.getByRole('button', { name: /Add question/ }));
    expect(
      screen.getByText(/Write a specific question of at least 20 characters\./)
    ).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'What is the research gap?' } });
    fireEvent.click(screen.getByRole('button', { name: /Add question/ }));
    expect(
      screen.getByText(/This question is too generic to investigate\./)
    ).toBeInTheDocument();

    const manualQuestion =
      'How does full-text access shape author-reported limitations in education technology reviews?';
    fireEvent.change(input, { target: { value: manualQuestion } });
    fireEvent.click(screen.getByRole('button', { name: /Add question/ }));
    expect(
      await screen.findByText('Added the research question to the project.')
    ).toBeInTheDocument();
    expect(mockBackend.projects[0].research_questions).toContain(manualQuestion);

    // Suggestion is shown but not saved until reviewed.
    expect(screen.getByText('Suggestion · not saved')).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].selected_questions).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: /Review and save question/ }));

    let dialog = screen.getByRole('dialog', {
      name: 'Review and save evidence-backed question',
    });
    expect(within(dialog).getByText(/Rationale from the analysis/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: /Save to project/ }));
    expect(
      within(dialog).getByText(
        'Explain briefly why you are selecting this question (at least 5 characters).'
      )
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].selected_questions).toHaveLength(0);

    fireEvent.change(within(dialog).getByLabelText(/Why are you selecting this question/), {
      target: { value: 'Directly grounded in the limitation reported by the retrieved paper.' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: /Save to project/ }));

    expect(
      await screen.findByText('Saved the evidence-backed question to the project.')
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].selected_questions).toHaveLength(1);
    expect(mockBackend.workspaces[project.id].selected_questions[0]).toMatchObject({
      reason_for_selection:
        'Directly grounded in the limitation reported by the retrieved paper.',
      evidence_ids: ['ev-fulltext'],
    });

    // Remove selected evidence-backed question with confirmation.
    fireEvent.click(screen.getByRole('button', { name: /Remove from project/ }));
    dialog = screen.getByRole('dialog', { name: 'Remove this selected question?' });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Remove selected question' })
    );
    expect(
      await screen.findByText(
        'Removed the selected evidence-backed question from the project.'
      )
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].selected_questions).toHaveLength(0);

    // Remove project metadata question with confirmation.
    const projectQuestionCard = screen
      .getByText('How does full-text access affect reported limitations?')
      .closest('li') as HTMLElement;
    fireEvent.click(
      within(projectQuestionCard).getByRole('button', { name: /Remove project question/ })
    );
    dialog = screen.getByRole('dialog', { name: 'Remove this project question?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove question' }));
    expect(
      await screen.findByText('Removed the question from the project.')
    ).toBeInTheDocument();
    expect(mockBackend.projects[0].research_questions).toEqual([manualQuestion]);
  });

  it('shows an honest no-suggestions state when analysis evidence did not yield questions', async () => {
    const project = makeProject();
    const base = makeEvidenceIntegrityAnalysis();
    seedMockBackend({
      projects: [project],
      analyses: [{ ...base, questions: [] }],
      workspaces: { [project.id]: makeWorkspace() },
    });

    renderWorkspace(`/projects/${project.id}?tab=questions`);
    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();
    expect(
      screen.getByText('No questions suggested from current evidence')
    ).toBeInTheDocument();
    expect(
      screen.getByText(/The system does not invent questions when evidence is insufficient\./)
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Review and save question/ })).not.toBeInTheDocument();
  });

  it('supports methodology editing, discarding, saving and AI-unavailable honesty', async () => {
    const project = makeProject();
    seedMockBackend({
      projects: [project],
      workspaces: { [project.id]: makeWorkspace() },
    });

    renderWorkspace(`/projects/${project.id}?tab=methodology`);
    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();

    const saveButton = screen.getByRole('button', { name: /Save methodology/ });
    expect(saveButton).toBeDisabled();
    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ask for methodology considerations/ })).toBeDisabled();
    expect(
      screen.getAllByText(/Local AI is unavailable or off by default\./).length
    ).toBeGreaterThan(0);

    fireEvent.change(screen.getByLabelText('Research design'), {
      target: { value: 'Cross-sectional survey' },
    });
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument();
    expect(saveButton).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: /Discard unsaved changes/ }));
    expect(screen.getByLabelText('Research design')).toHaveValue('');
    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(saveButton).toBeDisabled();

    fireEvent.change(screen.getByLabelText('Research approach'), {
      target: { value: 'mixed' },
    });
    fireEvent.change(screen.getByLabelText('Research design'), {
      target: { value: 'Explanatory sequential mixed-methods design' },
    });
    fireEvent.change(screen.getByLabelText('Population / setting'), {
      target: { value: 'Postgraduate researchers in Kenya' },
    });
    fireEvent.change(screen.getByLabelText('Analysis plan'), {
      target: { value: 'Thematic analysis followed by descriptive statistics' },
    });
    fireEvent.click(saveButton);

    expect(
      await screen.findByText('Methodology saved to the project workspace.')
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].methodology).toMatchObject({
      approach: 'mixed',
      design: 'Explanatory sequential mixed-methods design',
      population: 'Postgraduate researchers in Kenya',
      analysis: 'Thematic analysis followed by descriptive statistics',
    });
    expect(screen.getByText('Stage evidenced')).toBeInTheDocument();
  });

  it('labels AI methodology advice as a suggestion and never applies it automatically', async () => {
    const project = makeProject();
    const workspace = makeWorkspace();
    seedMockBackend({
      projects: [project],
      workspaces: { [project.id]: workspace },
      aiAvailable: true,
      aiChatHandler: async () => ({
        available: true,
        model: 'local-test-model',
        content: 'Consider a stratified sampling frame and document ethics approval steps.',
      }),
    });

    renderWorkspace(`/projects/${project.id}?tab=methodology`);
    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Ask for methodology considerations/ })
    );
    expect(
      await screen.findByText(
        'Consider a stratified sampling frame and document ethics approval steps.'
      )
    ).toBeInTheDocument();
    expect(screen.getByText('AI suggestion · not evidence')).toBeInTheDocument();
    expect(
      screen.getByText(/Not applied to your methodology automatically\./)
    ).toBeInTheDocument();

    // The stored methodology remains untouched and no save was performed.
    expect(mockBackend.savedWorkspaces).toHaveLength(0);
    expect(mockBackend.workspaces[project.id].methodology).toEqual(workspace.methodology);
    expect(screen.getByLabelText('Research design')).toHaveValue('');
    expect(mockBackend.calls).toContain('aiChat:methodology_advice');

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss advice' }));
    expect(
      screen.queryByText(
        'Consider a stratified sampling frame and document ethics approval steps.'
      )
    ).not.toBeInTheDocument();
  });

  it(
    'creates milestones, tasks with prerequisites, cycles task status and logs decisions',
    { timeout: 15000 },
    async () => {
    const project = makeProject();
    const workspace = makeWorkspace();
    seedMockBackend({
      projects: [project],
      workspaces: { [project.id]: workspace },
    });

    renderWorkspace(`/projects/${project.id}?tab=plan`);
    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();
    expect(screen.getByText('Tasks done')).toBeInTheDocument();
    expect(screen.getByText('No tasks yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Suggest plan steps/ })).toBeDisabled();
    expect(screen.getByText(/no request will be sent/)).toBeInTheDocument();

    // Milestone validation and creation.
    fireEvent.click(screen.getByRole('button', { name: /Add milestone/ }));
    let dialog = screen.getByRole('dialog', { name: 'Add milestone' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add milestone' }));
    expect(within(dialog).getByText('Enter a milestone title.')).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText(/Milestone title/), {
      target: { value: 'Literature screening complete' },
    });
    fireEvent.change(within(dialog).getByLabelText('Due date (optional)'), {
      target: { value: '2030-01-15' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add milestone' }));
    expect(
      await screen.findByRole('heading', { level: 3, name: 'Literature screening complete' })
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].milestones).toHaveLength(1);
    const milestoneId = mockBackend.workspaces[project.id].milestones[0].id;

    // Task validation and creation with milestone and due date.
    fireEvent.click(screen.getAllByRole('button', { name: /Add task/ })[0]);
    dialog = screen.getByRole('dialog', { name: 'Add task' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add task' }));
    expect(within(dialog).getByText('Enter a task title.')).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText(/Task title/), {
      target: { value: 'Screen full-text papers' },
    });
    fireEvent.change(within(dialog).getByLabelText('Priority'), {
      target: { value: 'high' },
    });
    fireEvent.change(within(dialog).getByLabelText('Due date (optional)'), {
      target: { value: '2030-02-01' },
    });
    fireEvent.change(within(dialog).getByLabelText('Linked milestone (optional)'), {
      target: { value: milestoneId },
    });
    fireEvent.change(within(dialog).getByLabelText('Notes (optional)'), {
      target: { value: 'Check methods sections against the protocol.' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add task' }));

    const firstHeading = await screen.findByRole('heading', {
      level: 3,
      name: 'Screen full-text papers',
    });
    let firstCard = firstHeading.closest('li') as HTMLElement;
    expect(within(firstCard).getByText('High priority')).toBeInTheDocument();
    expect(within(firstCard).getByText(/Literature screening complete/)).toBeInTheDocument();
    expect(
      within(firstCard).getByText(/Check methods sections against the protocol\./)
    ).toBeInTheDocument();
    const firstTaskId = mockBackend.workspaces[project.id].tasks[0].id;
    expect(mockBackend.workspaces[project.id].tasks[0]).toMatchObject({
      title: 'Screen full-text papers',
      priority: 'high',
      status: 'todo',
      due_date: '2030-02-01',
      milestone_id: milestoneId,
      depends_on: [],
    });

    // Second task depends on the first.
    fireEvent.click(screen.getByRole('button', { name: 'Add task' }));
    dialog = screen.getByRole('dialog', { name: 'Add task' });
    fireEvent.change(within(dialog).getByLabelText(/Task title/), {
      target: { value: 'Draft synthesis memo' },
    });
    fireEvent.click(
      within(dialog).getByRole('checkbox', { name: /Screen full-text papers/ })
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add task' }));
    const secondHeading = await screen.findByRole('heading', {
      level: 3,
      name: 'Draft synthesis memo',
    });
    const secondCard = secondHeading.closest('li') as HTMLElement;
    expect(within(secondCard).getByText('Waiting on 1 prerequisite')).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].tasks[1].depends_on).toEqual([firstTaskId]);

    // Status cycling.
    firstCard = (
      await screen.findByRole('heading', { level: 3, name: 'Screen full-text papers' })
    ).closest('li') as HTMLElement;
    fireEvent.click(within(firstCard).getByRole('button', { name: /Start task/ }));
    expect(
      await screen.findByText('Started “Screen full-text papers”.')
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].tasks[0].status).toBe('in_progress');

    firstCard = screen
      .getByRole('heading', { level: 3, name: 'Screen full-text papers' })
      .closest('li') as HTMLElement;
    fireEvent.click(within(firstCard).getByRole('button', { name: /Mark done/ }));
    expect(
      await screen.findByText('Marked “Screen full-text papers” as done.')
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].tasks[0].status).toBe('done');

    firstCard = screen
      .getByRole('heading', { level: 3, name: 'Screen full-text papers' })
      .closest('li') as HTMLElement;
    fireEvent.click(within(firstCard).getByRole('button', { name: /Reopen/ }));
    expect(
      await screen.findByText('Reopened “Screen full-text papers”.')
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].tasks[0].status).toBe('todo');

    // Manual decision log flow.
    fireEvent.click(screen.getByRole('button', { name: /Log a decision/ }));
    dialog = screen.getByRole('dialog', { name: 'Log a decision' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save decision' }));
    expect(
      within(dialog).getByText('Describe the recommendation or decision.')
    ).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText(/Recommendation or decision/), {
      target: { value: 'Focus the study on full-text open-access reviews' },
    });
    fireEvent.change(within(dialog).getByLabelText('Reasoning'), {
      target: { value: 'Only full-text records expose author-reported limitations.' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save decision' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Log a decision' })
      ).not.toBeInTheDocument()
    );
    expect(
      await screen.findByText('Focus the study on full-text open-access reviews')
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].decisions[0]).toMatchObject({
      status: 'saved',
      source: 'user',
    });

    fireEvent.click(screen.getByRole('button', { name: /Accept as my decision/ }));
    expect(
      await screen.findByText(
        'Accepted the decision. It is now recorded as your researcher decision.'
      )
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].decisions[0].status).toBe('accepted');

    fireEvent.click(screen.getByRole('button', { name: 'Reset to saved' }));
    expect(
      await screen.findByText('Updated the decision status.')
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].decisions[0].status).toBe('saved');

    fireEvent.click(screen.getByLabelText('Delete decision record'));
    dialog = screen.getByRole('dialog', { name: 'Delete this decision record?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete decision record' }));
    expect(
      await screen.findByText('Removed the decision record.')
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].decisions).toHaveLength(0);
  });

  it('requires explicit approval before AI-suggested plan steps are added', async () => {
    const project = makeProject();
    seedMockBackend({
      projects: [project],
      workspaces: { [project.id]: makeWorkspace() },
      aiAvailable: true,
      aiChatHandler: async () => ({
        available: true,
        model: 'local-test-model',
        content: [
          '1. Screen saved papers for author-reported limitations',
          '2. Extract methodology and access details',
          '3. Draft a synthesis memo with unverified claims flagged',
          'Not a list line that should be ignored',
        ].join('\n'),
      }),
    });

    renderWorkspace(`/projects/${project.id}?tab=plan`);
    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Suggest plan steps/ }));

    expect(
      await screen.findByRole('heading', { name: /AI-suggested plan steps · local-test-model/ })
    ).toBeInTheDocument();
    expect(screen.getByText('AI suggestion · not evidence')).toBeInTheDocument();
    expect(mockBackend.calls).toContain('aiChat:research_plan');

    // Nothing is saved merely because the AI returned suggestions.
    expect(mockBackend.savedWorkspaces).toHaveLength(0);
    expect(mockBackend.workspaces[project.id].tasks).toHaveLength(0);
    expect(screen.getByText(/not part of your\s+plan/)).toBeInTheDocument();

    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(3);
    // Deselect the second step; only selected steps should be added.
    fireEvent.click(checkboxes[1]);
    fireEvent.click(
      screen.getByRole('button', { name: /Approve and add 2 selected tasks/ })
    );

    expect(
      await screen.findByText(
        'Approved and added 2 AI-suggested task(s) as ordinary editable tasks.'
      )
    ).toBeInTheDocument();
    const savedTasks = mockBackend.workspaces[project.id].tasks;
    expect(savedTasks).toHaveLength(2);
    expect(savedTasks.map((task) => task.title)).toEqual([
      'Screen saved papers for author-reported limitations',
      'Draft a synthesis memo with unverified claims flagged',
    ]);
    expect(savedTasks[0].notes).toContain('AI-suggested plan step.');
    expect(savedTasks[0].notes).toContain('Suggested by local model: local-test-model.');
    expect(savedTasks[0].status).toBe('todo');
    expect(screen.queryByText('AI suggestion · not evidence')).not.toBeInTheDocument();
  });
});

describe('copilot and literature workflows', () => {
  it('keeps the copilot local and honest when AI is unavailable', async () => {
    const project = makeProject();
    seedMockBackend({
      projects: [project],
      workspaces: { [project.id]: makeWorkspace() },
    });

    renderWorkspace(`/projects/${project.id}?tab=copilot`);
    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();

    const modeGroup = screen.getByRole('group', { name: 'Copilot mode' });
    expect(within(modeGroup).getAllByRole('button')).toHaveLength(7);
    expect(within(modeGroup).getByRole('button', { name: /Evaluate topic & objective/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByRole('button', { name: /Send to AI/ })).toBeDisabled();

    const input = screen.getByLabelText(/Your question for/);
    fireEvent.change(input, { target: { value: 'Is this topic scoped narrowly enough?' } });
    fireEvent.submit(input.closest('form') as HTMLFormElement);
    expect(
      await screen.findByText(
        'Local AI is unavailable or off by default. No request was sent and nothing in your project changed. You can keep using evidence, gap and planning tools without AI.'
      )
    ).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'no' } });
    fireEvent.submit(input.closest('form') as HTMLFormElement);
    expect(
      await screen.findByText('Write a question or request of at least 3 characters.')
    ).toBeInTheDocument();

    expect(mockBackend.calls.some((call) => call.startsWith('aiChat'))).toBe(false);
    expect(mockBackend.calls.some((call) => call.startsWith('saveProjectWorkspace'))).toBe(false);
    expect(mockBackend.savedWorkspaces).toHaveLength(0);
  });

  it('blocks literature intelligence until a paper is linked to the project', async () => {
    const project = makeProject();
    seedMockBackend({
      projects: [project],
      workspaces: { [project.id]: makeWorkspace() },
      aiAvailable: true,
    });

    renderWorkspace(`/projects/${project.id}?tab=copilot`);
    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();

    const modeGroup = screen.getByRole('group', { name: 'Copilot mode' });
    fireEvent.click(within(modeGroup).getByRole('button', { name: /Literature intelligence/ }));
    expect(
      screen.getByText(/No papers are linked to this project yet\./)
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Your question for/), {
      target: { value: 'Group the linked papers by method.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send to AI/ }));
    expect(
      await screen.findByText(
        'Link at least one saved paper to this project before asking for literature intelligence. No request was sent.'
      )
    ).toBeInTheDocument();
    expect(mockBackend.calls).not.toContain('aiLiteratureReview');
    expect(mockBackend.savedWorkspaces).toHaveLength(0);
  });

  it('saves copilot recommendations only as pending decisions and persists conversations explicitly', async () => {
    const project = makeProject();
    const paper = makeSavedPaper();
    const analysis = makeEvidenceIntegrityAnalysis();
    let capturedTaskType = '';
    let capturedContext = '';
    let capturedMessages: { role: string; content: string }[] = [];
    seedMockBackend({
      projects: [project],
      papers: [paper],
      analyses: [analysis],
      workspaces: { [project.id]: makeWorkspace() },
      aiAvailable: true,
      aiChatHandler: async (payload) => {
        capturedTaskType = payload.task_type ?? '';
        capturedContext = payload.context_text ?? '';
        capturedMessages = payload.messages;
        return {
          available: true,
          model: 'local-test-model',
          content:
            '**Recommendation:** Prioritise full-text verification for abstract-only papers before selecting a question.\n\nEvidence from project context: one linked paper and one gap analysis with 2 evidence excerpts.',
        };
      },
    });

    renderWorkspace(`/projects/${project.id}?tab=copilot`);
    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();
    expect(screen.getByText('1 linked paper(s)')).toBeInTheDocument();
    expect(screen.getByText('1 gap analysis/es')).toBeInTheDocument();

    const modeGroup = screen.getByRole('group', { name: 'Copilot mode' });
    fireEvent.click(within(modeGroup).getByRole('button', { name: /Structured recommendation/ }));
    expect(within(modeGroup).getByRole('button', { name: /Structured recommendation/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    fireEvent.change(screen.getByLabelText(/Your question for/), {
      target: { value: 'Recommend the next research decision for this project.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send to AI/ }));

    expect(
      await screen.findByText(/Prioritise full-text verification for abstract-only papers/)
    ).toBeInTheDocument();
    expect(capturedTaskType).toBe('recommendations');
    expect(capturedMessages).toHaveLength(1);
    expect(capturedContext).toContain(`PROJECT: ${project.title}`);
    expect(capturedContext).toContain('LINKED SAVED PAPERS (1)');
    expect(capturedContext).toContain(paper.title);
    expect(capturedContext).toContain('INTEGRITY NOTE');
    expect(capturedContext).toContain('is not proof that a gap or study does not exist');
    expect(screen.getByText('AI suggestion · not evidence')).toBeInTheDocument();

    // A response alone never mutates project records.
    expect(mockBackend.savedWorkspaces).toHaveLength(0);
    expect(mockBackend.workspaces[project.id].decisions).toHaveLength(0);
    expect(mockBackend.calls.some((call) => call.startsWith('saveProjectWorkspace'))).toBe(false);

    // Explicit action saves a pending decision; it is not accepted or applied.
    fireEvent.click(
      screen.getByRole('button', { name: /Save as pending decision \(needs approval\)/ })
    );
    expect(
      await screen.findByText(/Saved as a pending AI decision suggestion\./)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Open decision log' })
    ).toHaveAttribute('href', `/projects/${project.id}?tab=plan`);
    const savedWorkspace = mockBackend.workspaces[project.id];
    expect(savedWorkspace.decisions).toHaveLength(1);
    expect(savedWorkspace.decisions[0]).toMatchObject({
      status: 'suggested',
      source: 'ai_copilot',
      recommendation:
        'Recommendation: Prioritise full-text verification for abstract-only papers before selecting a question.',
      evidence: [],
    });
    expect(savedWorkspace.decisions[0].confidence_explanation).toContain(
      'not calibrated'
    );
    expect(savedWorkspace.decisions[0].unverified).toContain('Not verified against original sources');
    expect(savedWorkspace.tasks).toHaveLength(0);
    expect(savedWorkspace.selected_questions).toHaveLength(0);
    expect(
      screen.getByRole('button', { name: /Saved as pending decision/ })
    ).toBeDisabled();

    // Conversation remains local until explicitly saved.
    expect(savedWorkspace.copilot_threads).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: /Save conversation to project/ }));
    expect(
      await screen.findByText('Saved this conversation to the project workspace.')
    ).toBeInTheDocument();
    const savedThreads = mockBackend.workspaces[project.id].copilot_threads;
    expect(savedThreads).toHaveLength(1);
    expect(savedThreads[0]).toMatchObject({
      title: 'Recommend the next research decision for this project.',
      mode: 'recommendations',
    });
    expect(savedThreads[0].messages).toHaveLength(2);
    expect(savedThreads[0].messages[1].role).toBe('assistant');

    // Deleting the saved conversation requires confirmation and keeps the decision.
    fireEvent.click(screen.getByRole('button', { name: /Delete saved conversation/ }));
    const dialog = screen.getByRole('dialog', { name: 'Delete this saved conversation?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete conversation' }));
    expect(
      await screen.findByText('Deleted the saved conversation from this project workspace.')
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].copilot_threads).toHaveLength(0);
    expect(mockBackend.workspaces[project.id].decisions).toHaveLength(1);
  });

  it('uses only linked papers as literature intelligence context', async () => {
    const project = makeProject();
    const linkedPaper = makeSavedPaper({ id: 'paper-linked', title: 'Linked access study' });
    const unrelatedPaper = makeSavedPaper({
      id: 'paper-other',
      title: 'Unlinked paper on another topic',
      project_ids: [],
    });
    const captured: {
      review: { topic: string; papers: { id?: string; title: string }[] } | null;
    } = { review: null };
    seedMockBackend({
      projects: [project],
      papers: [linkedPaper, unrelatedPaper],
      workspaces: { [project.id]: makeWorkspace() },
      aiAvailable: true,
      aiReviewHandler: async (payload) => {
        captured.review = payload;
        return {
          available: true,
          model: 'local-test-model',
          content: 'The linked paper reports access limits but does not establish wider patterns.',
        };
      },
    });

    renderWorkspace(`/projects/${project.id}?tab=copilot`);
    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();

    const modeGroup = screen.getByRole('group', { name: 'Copilot mode' });
    fireEvent.click(within(modeGroup).getByRole('button', { name: /Literature intelligence/ }));
    fireEvent.change(screen.getByLabelText(/Your question for/), {
      target: { value: 'What does the linked evidence establish?' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send to AI/ }));

    expect(
      await screen.findByText(
        'The linked paper reports access limits but does not establish wider patterns.'
      )
    ).toBeInTheDocument();
    expect(mockBackend.calls).toContain('aiLiteratureReview');
    expect(captured.review?.papers.map((paper) => paper.title)).toEqual(['Linked access study']);
    expect(mockBackend.savedWorkspaces).toHaveLength(0);
  });

  it('searches real providers with validated filters and saves papers to the library', async () => {
    const project = makeProject();
    seedMockBackend({
      projects: [project],
      providers: [
        {
          id: 'openalex',
          name: 'OpenAlex',
          description: 'Scholarly works metadata.',
          configured: true,
          state: 'available',
          state_label: 'Available',
        },
      ],
      searchResponse: {
        query: 'evidence access',
        total: 1,
        page: 1,
        page_size: 10,
        providers_queried: ['openalex'],
        provider_errors: [{ provider: 'crossref', message: 'Rate limited (HTTP 429).' }],
        results: [
          {
            id: 'openalex:W9',
            title: 'Full-text access and reported study limitations',
            abstract: 'A study of limitation reporting in open-access articles.',
            authors: ['Ada Researcher'],
            publication_year: 2024,
            doi: '10.1000/xyz',
            source: 'openalex',
            journal: 'Journal of Evidence',
            citation_count: 12,
            url: 'https://example.org/record',
            pdf_url: null,
            is_open_access: true,
            topics: ['Evidence synthesis'],
          },
        ],
        has_more: false,
      },
    });

    renderWorkspace('/literature');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Literature Discovery' })
    ).toBeInTheDocument();
    expect(screen.getByText('Search academic literature')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Search sources/ }));
    expect(
      screen.getByText('Enter at least 2 characters to search academic sources.')
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Topic, title, or keywords/), {
      target: { value: 'evidence access' },
    });
    fireEvent.change(screen.getByLabelText('Year from'), { target: { value: '2030' } });
    fireEvent.change(screen.getByLabelText('Year to'), { target: { value: '2020' } });
    fireEvent.click(screen.getByRole('button', { name: /Search sources/ }));
    expect(screen.getByText('Year from cannot be later than year to.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Year from'), { target: { value: '2018' } });
    fireEvent.change(screen.getByLabelText('Year to'), { target: { value: '2026' } });
    fireEvent.change(screen.getByLabelText('Source'), { target: { value: 'openalex' } });
    fireEvent.change(screen.getByLabelText('Author (where supported)'), {
      target: { value: 'Ada' },
    });
    fireEvent.change(screen.getByLabelText('Sort by'), {
      target: { value: 'citations_desc' },
    });
    fireEvent.click(screen.getByLabelText('Open access only'));
    fireEvent.click(screen.getByRole('button', { name: /Search sources/ }));

    expect(
      await screen.findByRole('heading', {
        level: 3,
        name: 'Full-text access and reported study limitations',
      })
    ).toBeInTheDocument();
    expect(mockBackend.lastSearchPayload).toMatchObject({
      q: 'evidence access',
      providers: 'openalex',
      year_from: 2018,
      year_to: 2026,
      author: 'Ada',
      open_access: true,
      sort: 'citations_desc',
      page: 1,
      page_size: 10,
    });
    expect(screen.getByText(/result for “evidence access”/)).toHaveTextContent(
      '1 result for “evidence access”'
    );
    expect(screen.getByText(/crossref:/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /DOI 10.1000\/xyz/ })).toHaveAttribute(
      'href',
      'https://doi.org/10.1000/xyz'
    );

    fireEvent.click(screen.getByRole('button', { name: /Save paper/ }));
    expect(
      await screen.findByText('Saved paper to Reference Library.')
    ).toBeInTheDocument();
    expect(mockBackend.papers).toHaveLength(1);
    expect(mockBackend.papers[0]).toMatchObject({
      title: 'Full-text access and reported study limitations',
      doi: '10.1000/xyz',
      source: 'openalex',
    });

    fireEvent.click(screen.getByRole('button', { name: /Saved/ }));
    expect(
      await screen.findByText('This paper is already in your Reference Library.')
    ).toBeInTheDocument();
    expect(mockBackend.papers).toHaveLength(1);
  });

  it('links a search result to the embedded project and avoids duplicate links', async () => {
    const project = makeProject();
    seedMockBackend({
      projects: [project],
      providers: [{ id: 'openalex', name: 'OpenAlex', configured: true, state: 'available' }],
      searchResponse: {
        query: 'evidence access',
        total: 1,
        page: 1,
        page_size: 10,
        providers_queried: ['openalex'],
        provider_errors: [],
        results: [
          {
            id: 'openalex:W9',
            title: 'Full-text access and reported study limitations',
            abstract: null,
            authors: [],
            publication_year: 2024,
            doi: null,
            source: 'openalex',
            journal: null,
            citation_count: null,
            url: null,
            pdf_url: null,
            is_open_access: false,
            topics: [],
          },
        ],
        has_more: false,
      },
    });

    renderWorkspace(`/projects/${project.id}?tab=literature`);
    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Results are saved to your Reference Library and linked directly to/)
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Topic, title, or keywords/), {
      target: { value: 'evidence access' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Search sources/ }));
    expect(
      await screen.findByText('No abstract was provided by the source. Metadata only.')
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Save to')).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /Save paper/ }));
    expect(
      await screen.findByText(
        `Saved paper to Reference Library and linked it to ${project.title}.`
      )
    ).toBeInTheDocument();
    expect(mockBackend.papers[0].project_ids).toEqual([project.id]);

    fireEvent.click(screen.getByRole('button', { name: /Saved/ }));
    expect(
      await screen.findByText('This paper is already linked to that project.')
    ).toBeInTheDocument();
    expect(mockBackend.papers[0].project_ids).toEqual([project.id]);
  });
});

describe('research landscape real-data charts', () => {
  it('renders counts, bases, filters and honest empty states only from retrieved corpus data', async () => {
    const project = makeProject();
    const analysis = makeEvidenceIntegrityAnalysis();
    const enriched = {
      ...analysis,
      coverage_analysis: {
        ...analysis.coverage_analysis!,
        methods: [
          {
            id: 'facet-method-1',
            label: 'think-aloud protocol',
            facet_type: 'method',
            paper_count: 1,
            paper_ids: ['openalex:W1'],
            basis: 'Named in retrieved full text.',
            explanation: 'Observed in one retrieved paper.',
          },
        ],
        populations: [],
        publication_trends: [
          { year: 2023, paper_count: 1 },
          { year: 2024, paper_count: 2 },
        ],
        publication_trend_note: 'Counts reflect retrieved records only.',
        underrepresented_areas: [
          {
            id: 'facet-method-1',
            label: 'think-aloud protocol',
            facet_type: 'method',
            paper_count: 1,
            paper_ids: ['openalex:W1'],
            basis: 'Named in retrieved full text.',
            explanation: 'Observed in one retrieved paper.',
          },
        ],
      },
      questions: [
        {
          ...analysis.questions![0],
          research_direction:
            'Compare limitation reporting across full-text and abstract-only corpora.',
        },
      ],
    };
    seedMockBackend({
      projects: [project],
      analyses: [enriched],
      workspaces: { [project.id]: makeWorkspace() },
    });

    renderWorkspace('/landscape');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Research Landscape' })
    ).toBeInTheDocument();
    expect(screen.getByText('1 retrieved paper')).toBeInTheDocument();
    expect(screen.getByText('1 evidence excerpts')).toBeInTheDocument();
    expect(screen.getByText('1 gap candidates')).toBeInTheDocument();
    expect(screen.getByText('1 question suggestions')).toBeInTheDocument();

    const yearChart = screen.getByRole('img', {
      name: /Publication year distribution for 1 retrieved papers\. 2023: 1, 2024: 2\./,
    });
    expect(yearChart).toBeInTheDocument();
    expect(screen.getByText('Counts reflect retrieved records only.')).toBeInTheDocument();

    const methodBar = screen.getByLabelText(/think-aloud protocol: 1 paper/);
    expect(methodBar).toHaveAttribute('title', expect.stringContaining('Named in retrieved full text.'));
    expect(
      screen.getByText('No population terms were observed in the retrieved corpus.')
    ).toBeInTheDocument();
    expect(screen.getByText(/Suggested direction/)).toBeInTheDocument();
    expect(
      screen.getByText(
        'Compare limitation reporting across full-text and abstract-only corpora.'
      )
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: /Retrieved papers by access level: Full text retrieved 1, Abstract only 0, Metadata only 0/,
      })
    ).toBeInTheDocument();
    expect(screen.getByText('Under-represented areas within this corpus')).toBeInTheDocument();

    // Restricting the chart to years with no records yields an honest empty chart state.
    fireEvent.change(screen.getByLabelText('Limit year chart from'), {
      target: { value: '2030' },
    });
    expect(
      screen.getByText(
        'No publication years were reported by the retrieved papers, so no trend can be shown.'
      )
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear year limits' }));
    expect(screen.getByRole('img', { name: /Publication year distribution/ })).toBeInTheDocument();
  });

  it('shows an empty state instead of fabricated charts when no analysis exists', async () => {
    seedMockBackend();
    renderWorkspace('/landscape');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Research Landscape' })
    ).toBeInTheDocument();
    expect(screen.getByText('No analysed corpus to visualise yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Run a gap analysis/ })).toHaveAttribute(
      'href',
      '/gap-explorer'
    );
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});

describe('gap explorer connected run', () => {
  it('runs a project-scoped analysis and converts findings into notes, reports and questions', async () => {
    const project = makeProject();
    const analysis = makeEvidenceIntegrityAnalysis(project.id);
    const workspace = makeWorkspace();
    seedMockBackend({
      projects: [project],
      workspaces: { [project.id]: workspace },
      gapAnalysisResult: analysis,
    });

    renderWorkspace(`/projects/${project.id}?tab=gaps`);
    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();

    const topic = screen.getByLabelText(/Research topic/);
    const runTopic = 'Evidence access and reported limitations';
    fireEvent.change(topic, { target: { value: runTopic } });
    fireEvent.change(screen.getByLabelText('Research question (optional)'), {
      target: { value: 'How does full-text access affect reported limitations?' },
    });
    fireEvent.change(screen.getByLabelText('Maximum papers (1–25)'), {
      target: { value: '12' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Run gap analysis/ }));

    expect(
      await screen.findByText(
        'Analysis completed: 1 potential gap candidate(s) from 1 retrieved paper(s).'
      )
    ).toBeInTheDocument();
    expect(mockBackend.lastGapPayload).toMatchObject({
      topic: runTopic,
      research_question: 'How does full-text access affect reported limitations?',
      max_papers: 12,
      project_id: project.id,
      use_ai: false,
    });
    expect(mockBackend.calls).toContain(`startGapAnalysis:${runTopic}`);
    expect(mockBackend.gapAnalyses[analysis.id]).toBeDefined();

    expect(
      screen.getByRole('heading', { level: 2, name: runTopic })
    ).toBeInTheDocument();
    expect(screen.getByText('Potential research gaps')).toBeInTheDocument();
    expect(screen.getByText(analysis.gaps[0].title)).toBeInTheDocument();
    expect(screen.getByText('Gaps supported in corpus')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: analysis.questions[0].question })
    ).toBeInTheDocument();

    // Save findings as a note.
    fireEvent.click(screen.getByRole('button', { name: /Save findings as note/ }));
    expect(
      await screen.findByText(
        'Saved 1 gap finding as a research note with source excerpts.'
      )
    ).toBeInTheDocument();
    expect(mockBackend.notes).toHaveLength(1);
    expect(mockBackend.notes[0]).toMatchObject({
      title: `Gap analysis findings: ${runTopic}`,
      project_id: project.id,
      tags: ['gap-analysis'],
    });
    expect(mockBackend.notes[0].content).toContain(analysis.gaps[0].title);

    // Create a project-linked report from findings.
    fireEvent.click(screen.getByRole('button', { name: /Create report from findings/ }));
    expect(
      await screen.findByText(/Created report “Gap analysis report:/)
    ).toBeInTheDocument();
    expect(screen.getByText(/It is linked to the project workspace\./)).toBeInTheDocument();
    expect(mockBackend.reports).toHaveLength(1);
    expect(mockBackend.reports[0]).toMatchObject({
      title: `Gap analysis report: ${runTopic}`,
      project_id: project.id,
    });
    expect(
      screen.getByRole('link', { name: /Open project workspace/ })
    ).toHaveAttribute('href', `/projects/${project.id}?tab=overview`);

    // Save a suggested question only on explicit click.
    expect(mockBackend.workspaces[project.id].selected_questions).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: /Save question to project/ }));
    expect(
      await screen.findByText('Saved the evidence-linked question to the project workspace.')
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].selected_questions).toHaveLength(1);
    expect(mockBackend.workspaces[project.id].selected_questions[0]).toMatchObject({
      question: analysis.questions[0].question,
      evidence_ids: ['ev-fulltext'],
      ai_assisted: false,
    });

    // Refresh uses the real refresh endpoint and updates counts.
    fireEvent.click(screen.getByRole('button', { name: /Refresh from sources/ }));
    expect(
      await screen.findByText(
        'Refreshed from the live sources: 1 paper(s), 1 gap candidate(s).'
      )
    ).toBeInTheDocument();
    expect(mockBackend.calls).toContain(`refreshGapAnalysis:${analysis.id}`);
    expect(mockBackend.gapAnalyses[analysis.id].refresh_count).toBe(1);
  });
});

describe('reference library, activity and settings', () => {
  it('filters, updates, edits, cites and deletes saved papers with honest provenance', async () => {
    const project = makeProject();
    const unread = makeSavedPaper({
      id: 'paper-unread',
      title: 'Unread access study',
      is_read: false,
      is_important: false,
      project_ids: [project.id],
      notes: '',
      tags: ['access'],
      citation_count: 12,
    });
    const important = makeSavedPaper({
      id: 'paper-important',
      title: 'Important unlinked study',
      is_read: true,
      is_important: true,
      project_ids: [],
      notes: 'Already read carefully.',
    });
    seedMockBackend({
      projects: [project],
      papers: [unread, important],
      citationResponse: {
        citations: [
          {
            style: 'APA7',
            formatted: 'Researcher, A. (2023). Unread access study. Journal of Evidence.',
            is_complete: true,
            missing_fields: [],
          },
        ],
        warnings: [],
        missing_fields: [],
      },
    });

    renderWorkspace('/library');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Reference Library' })
    ).toBeInTheDocument();
    expect(screen.getByText(/Showing 2 of 2 saved papers/)).toBeInTheDocument();
    expect(screen.getByText('Important unlinked study')).toBeInTheDocument();
    expect(screen.getByText('Unread access study')).toBeInTheDocument();

    // Search, reading status and project filters act on local library state.
    fireEvent.change(screen.getByLabelText('Search library'), {
      target: { value: 'unlinked' },
    });
    expect(screen.getByText(/Showing 1 of 2 saved papers matching “unlinked”/)).toBeInTheDocument();
    expect(screen.queryByText('Unread access study')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Search library'), { target: { value: '' } });

    fireEvent.change(screen.getByLabelText('Reading status'), {
      target: { value: 'unread' },
    });
    expect(screen.getByText(/Showing 1 of 2 saved papers/)).toBeInTheDocument();
    expect(screen.queryByText('Important unlinked study')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Reading status'), { target: { value: 'all' } });

    fireEvent.change(screen.getByLabelText('Project link'), {
      target: { value: 'none' },
    });
    expect(screen.getByText('Important unlinked study')).toBeInTheDocument();
    expect(screen.queryByText('Unread access study')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Project link'), { target: { value: 'all' } });

    // Clear filters action appears only when no papers match.
    fireEvent.change(screen.getByLabelText('Search library'), {
      target: { value: 'nothing-matches-this' },
    });
    expect(screen.getByText('No saved papers match these filters')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByText(/Showing 2 of 2 saved papers/)).toBeInTheDocument();

    // Mark read and important are persisted through updatePaper.
    let unreadCard = screen
      .getByRole('heading', { level: 3, name: 'Unread access study' })
      .closest('article') as HTMLElement;
    fireEvent.click(
      within(unreadCard).getByRole('button', { name: 'Mark Unread access study read' })
    );
    expect(await screen.findByText('Marked paper as read.')).toBeInTheDocument();
    expect(mockBackend.papers.find((paper) => paper.id === 'paper-unread')?.is_read).toBe(true);
    expect(mockBackend.calls).toContain('updatePaper:paper-unread');

    unreadCard = screen
      .getByRole('heading', { level: 3, name: 'Unread access study' })
      .closest('article') as HTMLElement;
    fireEvent.click(
      within(unreadCard).getByRole('button', {
        name: 'Mark Unread access study as important',
      })
    );
    expect(await screen.findByText('Marked paper as important.')).toBeInTheDocument();
    expect(
      mockBackend.papers.find((paper) => paper.id === 'paper-unread')?.is_important
    ).toBe(true);

    // Edit notes, tags and project links.
    fireEvent.click(within(unreadCard).getByRole('button', { name: /Notes & links/ }));
    let dialog = screen.getByRole('dialog', { name: 'Personal notes, tags and project links' });
    fireEvent.change(within(dialog).getByLabelText('Personal notes'), {
      target: { value: 'Check the methods section for access limits.' },
    });
    fireEvent.change(within(dialog).getByLabelText('Tags (comma separated)'), {
      target: { value: 'access, limitations' },
    });
    fireEvent.click(within(dialog).getByRole('checkbox', { name: new RegExp(project.title) }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Personal notes, tags and project links' })
      ).not.toBeInTheDocument()
    );
    expect(
      mockBackend.papers.find((paper) => paper.id === 'paper-unread')
    ).toMatchObject({
      notes: 'Check the methods section for access limits.',
      tags: ['access', 'limitations'],
      project_ids: [],
    });
    expect(
      screen.getByText(/Check the methods section for access limits\./)
    ).toBeInTheDocument();

    // Generate formatted citations from stored metadata.
    unreadCard = screen
      .getByRole('heading', { level: 3, name: 'Unread access study' })
      .closest('article') as HTMLElement;
    fireEvent.click(within(unreadCard).getByRole('button', { name: /Cite/ }));
    dialog = screen.getByRole('dialog', { name: 'Generate citations' });
    expect(
      await within(dialog).findByText(
        'Researcher, A. (2023). Unread access study. Journal of Evidence.'
      )
    ).toBeInTheDocument();
    expect(mockBackend.calls).toContain('generateCitations');
    expect(within(dialog).getByText('APA 7')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close dialog' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Generate citations' })
      ).not.toBeInTheDocument()
    );

    // Delete requires confirmation and removes the record.
    unreadCard = screen
      .getByRole('heading', { level: 3, name: 'Unread access study' })
      .closest('article') as HTMLElement;
    fireEvent.click(
      within(unreadCard).getByRole('button', {
        name: 'Remove Unread access study from library',
      })
    );
    dialog = screen.getByRole('dialog', { name: 'Remove this paper from the library?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove paper' }));
    expect(
      await screen.findByText('Removed “Unread access study” from the Reference Library.')
    ).toBeInTheDocument();
    expect(mockBackend.papers.map((paper) => paper.id)).toEqual(['paper-important']);
    expect(
      screen.queryByRole('heading', { level: 3, name: 'Unread access study' })
    ).not.toBeInTheDocument();
  });

  it('shows an empty library state when no papers are saved', async () => {
    seedMockBackend();
    renderWorkspace('/library');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Reference Library' })
    ).toBeInTheDocument();
    expect(screen.getByText('Your reference library is empty')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Search academic sources/ })).toHaveAttribute(
      'href',
      '/literature'
    );
  });

  it('filters activity records, links to related records and refreshes from the backend', async () => {
    const project = makeProject();
    const activities: ActivityRecord[] = [
      {
        id: 'act-1',
        type: 'project_created',
        title: `Created research project ${project.title}`,
        entityId: project.id,
        createdAt: '2026-01-04T12:00:00Z',
      },
      {
        id: 'act-2',
        type: 'paper_saved',
        title: 'Saved paper Full-text access and reported limitations',
        entityId: 'paper-1',
        createdAt: '2026-01-03T12:00:00Z',
      },
    ];
    seedMockBackend({ projects: [project], papers: [makeSavedPaper()], activities });

    renderWorkspace('/activity');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Activity History' })
    ).toBeInTheDocument();
    expect(screen.getByText(/Showing 2 of the latest 2 recorded activities\./)).toBeInTheDocument();
    expect(screen.getByText(`Created research project ${project.title}`)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open project/ })).toHaveAttribute(
      'href',
      `/projects/${project.id}`
    );
    expect(screen.getByRole('link', { name: /Open Reference Library/ })).toHaveAttribute(
      'href',
      '/library'
    );

    // Filter by action type.
    fireEvent.change(screen.getByLabelText('Action type'), {
      target: { value: 'paper_saved' },
    });
    expect(screen.getByText(/Showing 1 of the latest 2 recorded activities\./)).toBeInTheDocument();
    expect(screen.queryByText(`Created research project ${project.title}`)).not.toBeInTheDocument();
    expect(screen.getByText('Saved paper Full-text access and reported limitations')).toBeInTheDocument();

    // Search with a conflicting filter shows the empty state and clear action.
    fireEvent.change(screen.getByLabelText('Search activity'), {
      target: { value: 'project' },
    });
    expect(screen.getByText('No activity matches these filters')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByText(/Showing 2 of the latest 2 recorded activities\./)).toBeInTheDocument();
    expect(screen.getByLabelText('Search activity')).toHaveValue('');

    // Refresh reloads the complete workspace.
    const before = mockBackend.calls.filter((call) => call === 'listActivity').length;
    fireEvent.click(screen.getByRole('button', { name: /Refresh activity/ }));
    await waitFor(() =>
      expect(
        mockBackend.calls.filter((call) => call === 'listActivity').length
      ).toBeGreaterThan(before)
    );
    expect(screen.getByText(/Showing 2 of the latest 2 recorded activities\./)).toBeInTheDocument();
  });

  it('shows an empty activity state when no actions are recorded', async () => {
    seedMockBackend();
    renderWorkspace('/activity');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Activity History' })
    ).toBeInTheDocument();
    expect(screen.getByText('No activity recorded yet')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Create a research project/ })
    ).toHaveAttribute('href', '/projects?new=1');
  });

  it('exports workspace data, rechecks AI status and resets to a fresh guest identity', async () => {
    const project = makeProject();
    const workspace = makeWorkspace({
      methodology: {
        approach: 'qualitative',
        design: 'Case study',
        variables: '',
        population: '',
        sampling: '',
        data_collection: '',
        analysis: '',
        feasibility_notes: '',
      },
      tasks: [makeTask()],
    });
    seedMockBackend({
      projects: [project],
      papers: [makeSavedPaper()],
      notes: [
        {
          id: 'note-1',
          title: 'Reading note',
          content: 'Keep track of reported limitations.',
          tags: [],
          project_id: project.id,
          paper_id: null,
          createdAt: '2026-01-04T09:00:00Z',
          updatedAt: '2026-01-04T09:00:00Z',
        },
      ],
      workspaces: { [project.id]: workspace },
      activities: [
        {
          id: 'act-1',
          type: 'project_created',
          title: `Created research project ${project.title}`,
          entityId: project.id,
          createdAt: '2026-01-04T12:00:00Z',
        },
      ],
    });
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    const createObjectURL = vi.fn(() => 'blob:workspace-export');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: revokeObjectURL,
    });
    const anchorClick = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    try {
      renderWorkspace('/settings');
      expect(
        await screen.findByRole('heading', { level: 1, name: 'Settings' })
      ).toBeInTheDocument();
      const initialIdentity = JSON.parse(
        window.localStorage.getItem('awork.workspace.identity.v1') ?? '{}'
      ) as { uid?: string };
      expect(initialIdentity.uid).toBeTruthy();
      expect(screen.getByText('Local guest session (development)')).toBeInTheDocument();
      expect(screen.getByText('Unavailable / not configured')).toBeInTheDocument();
      expect(screen.getByText('1 project(s)')).toBeInTheDocument();
      expect(screen.getByText('1 saved paper(s)')).toBeInTheDocument();
      expect(screen.getByText('1 populated workspace(s)')).toBeInTheDocument();

      // Recheck AI status hits the backend again.
      const aiCallsBefore = mockBackend.calls.filter((call) => call === 'aiStatus').length;
      fireEvent.click(screen.getByRole('button', { name: /Recheck AI availability/ }));
      await waitFor(() =>
        expect(mockBackend.calls.filter((call) => call === 'aiStatus').length).toBeGreaterThan(
          aiCallsBefore
        )
      );

      // Export downloads a JSON snapshot including workspace documents.
      fireEvent.click(screen.getByRole('button', { name: /Download JSON export/ }));
      expect(
        await screen.findByText(
          /Downloaded workspace export: 1 project\(s\), 1 saved paper\(s\), 1 note\(s\), 0 report\(s\), 0 gap analysis record\(s\), 1 workspace document\(s\), 1 activity record\(s\)\./
        )
      ).toBeInTheDocument();
      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(anchorClick).toHaveBeenCalledTimes(1);
      expect(mockBackend.calls).toContain('exportWorkspace');
      expect(mockBackend.projects).toHaveLength(1);

      // Reset requires confirmation, clears records and rotates the guest identity.
      fireEvent.click(screen.getByRole('button', { name: /Reset workspace and switch identity/ }));
      const dialog = screen.getByRole('dialog', {
        name: 'Reset the entire workspace for this identity?',
      });
      fireEvent.click(within(dialog).getByRole('button', { name: 'Reset workspace permanently' }));
      expect(
        await screen.findByText(/Workspace reset complete\. A new guest identity was created/)
      ).toBeInTheDocument();
      expect(mockBackend.calls).toContain('resetWorkspace');
      expect(mockBackend.projects).toHaveLength(0);
      expect(mockBackend.workspaces).toEqual({});
      expect(mockBackend.papers).toHaveLength(0);
      expect(mockBackend.activities).toHaveLength(0);
      const rotated = JSON.parse(
        window.localStorage.getItem('awork.workspace.identity.v1') ?? '{}'
      ) as { uid?: string };
      expect(rotated.uid).toBeTruthy();
      expect(rotated.uid).not.toBe(initialIdentity.uid);
    } finally {
      anchorClick.mockRestore();
      Object.defineProperty(URL, 'createObjectURL', {
        configurable: true,
        writable: true,
        value: originalCreate,
      });
      Object.defineProperty(URL, 'revokeObjectURL', {
        configurable: true,
        writable: true,
        value: originalRevoke,
      });
    }
  });
});
