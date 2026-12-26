import { createContext } from 'react';
import type {
  AIStatus,
  ActivityRecord,
  GapAnalysisRecord,
  GapAnalysisRequestPayload,
  ProjectPayload,
  ProjectWorkspaceData,
  ResearchNote,
  ResearchProject,
  ResearchReportRecord,
  SavedPaper,
  SavedPaperPayload,
} from '../../types/workspace';
import type { WorkspaceIdentity } from '../../services/workspaceIdentity';

export interface WorkspaceContextValue {
  identity: WorkspaceIdentity;
  initialLoading: boolean;
  refreshing: boolean;
  fatalError: string | null;
  syncWarning: string | null;
  projects: ResearchProject[];
  papers: SavedPaper[];
  notes: ResearchNote[];
  reports: ResearchReportRecord[];
  gapAnalyses: GapAnalysisRecord[];
  activities: ActivityRecord[];
  workspaces: Record<string, ProjectWorkspaceData>;
  aiStatus: AIStatus | null;
  reload: () => Promise<void>;
  reloadAiStatus: () => Promise<void>;
  createProject: (payload: ProjectPayload) => Promise<ResearchProject>;
  updateProject: (
    projectId: string,
    payload: Partial<ProjectPayload>
  ) => Promise<ResearchProject>;
  deleteProject: (projectId: string) => Promise<void>;
  savePaper: (payload: SavedPaperPayload) => Promise<SavedPaper>;
  updatePaper: (
    paperId: string,
    payload: Partial<SavedPaperPayload>
  ) => Promise<SavedPaper>;
  deletePaper: (paperId: string) => Promise<void>;
  createNote: (payload: Partial<ResearchNote>) => Promise<ResearchNote>;
  updateNote: (noteId: string, payload: Partial<ResearchNote>) => Promise<ResearchNote>;
  deleteNote: (noteId: string) => Promise<void>;
  createReport: (
    payload: Partial<ResearchReportRecord>
  ) => Promise<ResearchReportRecord>;
  updateReport: (
    reportId: string,
    payload: Partial<ResearchReportRecord>
  ) => Promise<ResearchReportRecord>;
  deleteReport: (reportId: string) => Promise<void>;
  runGapAnalysis: (
    payload: GapAnalysisRequestPayload
  ) => Promise<GapAnalysisRecord>;
  refreshGapAnalysis: (analysisId: string) => Promise<GapAnalysisRecord>;
  fetchGapAnalysis: (analysisId: string) => Promise<GapAnalysisRecord>;
  saveGapFindings: (
    analysisId: string,
    payload: {
      finding_ids?: string[];
      include_questions?: boolean;
      title?: string;
      project_id?: string | null;
    }
  ) => Promise<void>;
  createReportFromGap: (
    analysisId: string,
    payload: {
      finding_ids?: string[];
      include_questions?: boolean;
      title?: string;
      project_id?: string | null;
    }
  ) => Promise<ResearchReportRecord>;
  saveWorkspace: (
    projectId: string,
    data: ProjectWorkspaceData
  ) => Promise<ProjectWorkspaceData>;
  resetEverything: () => Promise<void>;
}

export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);
