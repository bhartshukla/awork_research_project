import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ApplicationShell } from '../features/workspace/ApplicationShell';
import { WorkspaceProvider } from '../features/workspace/WorkspaceProvider';
import { ProjectWorkspacePage } from '../features/workspace/pages/ProjectWorkspacePage';
import type { GapAnalysisRecord } from '../types/workspace';
import {
  makeCrossPaperAnalysis,
  makeEvidenceIntegrityAnalysis,
  makeProject,
  makeWorkspace,
} from './workspaceFixtures';
import { mockBackend, seedMockBackend } from './workspaceApiMock';

vi.mock('../services/workspaceApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/workspaceApi')>();
  const { workspaceApiMock } = await import('./workspaceApiMock');
  return { ...actual, workspaceApi: workspaceApiMock };
});

function renderProjectGapTab(projectId: string) {
  return render(
    <MemoryRouter initialEntries={[`/projects/${projectId}?tab=gaps`]}>
      <Routes>
        <Route
          element={
            <WorkspaceProvider>
              <ApplicationShell />
            </WorkspaceProvider>
          }
        >
          <Route path="/projects/:projectId" element={<ProjectWorkspacePage />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('cross-paper intelligence workspace experience', () => {
  it('renders structured comparisons, Unknown fields, contradictions and wording-only rejections with evidence inspection', async () => {
    const project = makeProject();
    const analysis = makeCrossPaperAnalysis(project.id);
    seedMockBackend({
      projects: [project],
      analyses: [analysis],
      workspaces: { [project.id]: makeWorkspace() },
    });

    renderProjectGapTab(project.id);

    expect(
      await screen.findByRole('heading', { level: 1, name: project.title })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Cross-paper intelligence' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Paper comparison (3)' })
    ).toBeInTheDocument();
    expect(screen.getByText('Papers compared')).toBeInTheDocument();
    expect(
      screen.getByText('Evaluate provenance-preserving extraction of research limitations.')
    ).toBeInTheDocument();

    // Metadata-only paper keeps every unreported field as Unknown.
    const expandMetadata = screen.getByRole('button', {
      name: 'Show comparison fields for Metadata-only record with no abstract',
    });
    const metadataCard = expandMetadata.closest('article') as HTMLElement;
    expect(within(metadataCard).getByText('8 fields Unknown')).toBeInTheDocument();
    fireEvent.click(expandMetadata);
    expect(
      within(metadataCard).getByRole('button', {
        name: 'Hide comparison fields for Metadata-only record with no abstract',
      })
    ).toHaveAttribute('aria-expanded', 'true');
    expect(within(metadataCard).getByText('Datasets / samples')).toBeInTheDocument();
    expect(
      within(metadataCard).getByText('Author-reported limitation')
    ).toBeInTheDocument();
    expect(
      within(metadataCard).getByText('Author-reported future direction')
    ).toBeInTheDocument();
    expect(within(metadataCard).getAllByText('Unknown').length).toBeGreaterThanOrEqual(8);

    // Potential contradiction with both exact findings, context and inspectable evidence.
    expect(
      screen.getByRole('heading', { name: 'Potential contradictions (1)' })
    ).toBeInTheDocument();
    const contradiction = screen.getByTestId('cross-paper-contradiction');
    expect(
      within(contradiction).getByText(
        'Whether full-text access improves reporting of study limitations'
      )
    ).toBeInTheDocument();
    expect(
      within(contradiction).getAllByText(
        '“Full-text access improved the reporting of study limitations.”'
      ).length
    ).toBeGreaterThan(0);
    expect(
      within(contradiction).getAllByText(
        '“Full-text access did not improve the reporting of study limitations.”'
      ).length
    ).toBeGreaterThan(0);
    expect(within(contradiction).getByText(/controlled trial/)).toBeInTheDocument();
    expect(within(contradiction).getByText(/Confidence explanation:/)).toBeInTheDocument();

    fireEvent.click(
      within(contradiction).getByRole('button', {
        name: 'Inspect excerpt from Evidence Grounding in Literature Reviews',
      })
    );
    const drawer = await screen.findByRole('dialog', { name: 'Evidence excerpt details' });
    expect(within(drawer).getByText('Evidence provenance')).toBeInTheDocument();
    expect(
      within(drawer).getByText('“Full-text access improved the reporting of study limitations.”')
    ).toBeInTheDocument();
    fireEvent.click(within(drawer).getByRole('button', { name: 'Close evidence details' }));

    // Wording-only pairs are shown as rejected and never counted as contradictions.
    expect(
      screen.getByRole('heading', { name: 'Rejected contradiction candidates (1)' })
    ).toBeInTheDocument();
    expect(screen.getByText('Wording-only difference — same stance')).toBeInTheDocument();
    expect(screen.getByText(/Both excerpts take the same stance/)).toBeInTheDocument();
    expect(
      screen.getAllByText('“The study is limited to English-language papers.”').length
    ).toBeGreaterThan(0);
    expect(
      screen.getByText('“Only English-language papers were evaluated.”')
    ).toBeInTheDocument();
    expect(screen.getAllByTestId('cross-paper-contradiction')).toHaveLength(1);
  });

  it('renders validated gap criteria, evidence traceability, linked questions and AI disclaimer, and saves a linked question', async () => {
    const project = makeProject();
    const analysis = makeCrossPaperAnalysis(project.id);
    seedMockBackend({
      projects: [project],
      analyses: [analysis],
      workspaces: { [project.id]: makeWorkspace() },
    });

    renderProjectGapTab(project.id);
    await screen.findByRole('heading', { level: 1, name: project.title });

    const validated = screen.getByTestId('validated-potential-gap');
    expect(
      within(validated).getByText('Potential gap in the retrieved literature')
    ).toBeInTheDocument();
    expect(within(validated).getByText('Why it matters')).toBeInTheDocument();
    expect(within(validated).getByText('Research opportunity')).toBeInTheDocument();
    expect(
      within(validated).getByText('Methodological and contextual observations')
    ).toBeInTheDocument();
    expect(
      within(validated).getByText(/Observed datasets\/samples: open-access corpus/)
    ).toBeInTheDocument();
    expect(within(validated).getByText('Validation criteria')).toBeInTheDocument();
    expect(
      within(validated).getByText('Independent supporting papers >= 2')
    ).toBeInTheDocument();
    expect(within(validated).getAllByText('Met')).toHaveLength(7);
    expect(within(validated).getByText('Linked contradictions (0)')).toBeInTheDocument();
    expect(
      within(validated).getByText(
        /No linked cross-paper contradiction finding or mapped contradictory excerpt/
      )
    ).toBeInTheDocument();
    expect(within(validated).getByText('Linked questions (1)')).toBeInTheDocument();
    expect(within(validated).getByText(analysis.questions[0].question)).toBeInTheDocument();

    // Supporting excerpt opens the shared provenance drawer.
    fireEvent.click(
      within(validated).getByRole('button', {
        name: 'Inspect excerpt from Evidence Grounding in Literature Reviews',
      })
    );
    const drawer = await screen.findByRole('dialog', { name: 'Evidence excerpt details' });
    expect(within(drawer).getByText(/English-language open-access papers/)).toBeInTheDocument();
    fireEvent.click(within(drawer).getByRole('button', { name: 'Close evidence details' }));

    // Validated AI interpretation keeps the distinct non-evidence label and disclaimer.
    const ai = screen.getByTestId('ai-cross-paper-interpretation');
    expect(within(ai).getByText('AI suggestion - not evidence')).toBeInTheDocument();
    expect(
      within(ai).getByText(/may disagree because they used different research designs/)
    ).toBeInTheDocument();
    expect(
      within(ai).getByText(/not a finding or evidence of a global gap or contradiction/)
    ).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: 'Gap validation screening (1 not validated)' })
    ).toBeInTheDocument();
    const screening = screen.getByTestId('gap-validation-screening');
    expect(
      within(screening).getByText('Weak evidence — not validated')
    ).toBeInTheDocument();
    expect(
      within(screening).getByText('Author-reported limitation: Single-journal sample')
    ).toBeInTheDocument();
    expect(
      within(screening).getByText(/Not met: Independent supporting papers >= 2/)
    ).toBeInTheDocument();
    expect(
      within(screening).getByText(/only 1 independent paper supports this candidate/)
    ).toBeInTheDocument();

    expect(mockBackend.workspaces[project.id].selected_questions).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: /Save linked question:/ }));
    expect(
      await screen.findByText('Saved the evidence-linked question to the project workspace.')
    ).toBeInTheDocument();
    expect(mockBackend.workspaces[project.id].selected_questions).toHaveLength(1);
    expect(mockBackend.workspaces[project.id].selected_questions[0]).toMatchObject({
      question: analysis.questions[0].question,
      gap_id: 'gap-1',
    });
  });

  it('renders legacy records without cross-paper fields gracefully and preserves existing sections', async () => {
    const project = makeProject();
    const base = makeEvidenceIntegrityAnalysis(project.id);
    const legacy: GapAnalysisRecord = { ...base };
    delete legacy.paper_comparisons;
    delete legacy.contradictions;
    delete legacy.rejected_contradiction_candidates;
    delete legacy.gap_validations;
    delete legacy.validated_gaps;
    delete legacy.cross_paper_summary;
    delete legacy.cross_paper_note;
    delete legacy.cross_paper_method_note;
    delete legacy.ai_cross_paper_interpretations;

    seedMockBackend({
      projects: [project],
      analyses: [legacy],
      workspaces: { [project.id]: makeWorkspace() },
    });

    renderProjectGapTab(project.id);
    await screen.findByRole('heading', { level: 1, name: project.title });

    expect(
      screen.getByRole('heading', { level: 2, name: 'Cross-paper intelligence' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Cross-paper comparison data was not included with this analysis record/)
    ).toBeInTheDocument();
    expect(screen.queryByTestId('validated-potential-gap')).not.toBeInTheDocument();
    expect(screen.queryByTestId('cross-paper-contradiction')).not.toBeInTheDocument();
    expect(screen.queryByTestId('ai-cross-paper-interpretation')).not.toBeInTheDocument();

    // Existing workspace headings and labels remain intact.
    expect(screen.getByRole('heading', { name: 'Potential research gaps' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Suggested research questions' })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Coverage and provenance' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Retrieved evidence excerpts' })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Retrieved papers' })).toBeInTheDocument();
    expect(screen.getByText('Project analyses')).toBeInTheDocument();
  });
});
