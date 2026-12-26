import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  emptyWorkspaceData,
  normalizeWorkspace,
  workspaceApi,
  workspaceErrorMessage,
} from '../../services/workspaceApi';
import {
  getWorkspaceIdentity,
  rotateWorkspaceIdentity,
  type WorkspaceIdentity,
} from '../../services/workspaceIdentity';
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
import { WorkspaceContext, type WorkspaceContextValue } from './workspaceContext';

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [identity, setIdentity] = useState<WorkspaceIdentity>(() => getWorkspaceIdentity());
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [syncWarning, setSyncWarning] = useState<string | null>(null);
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [papers, setPapers] = useState<SavedPaper[]>([]);
  const [notes, setNotes] = useState<ResearchNote[]>([]);
  const [reports, setReports] = useState<ResearchReportRecord[]>([]);
  const [gapAnalyses, setGapAnalyses] = useState<GapAnalysisRecord[]>([]);
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [workspaces, setWorkspaces] = useState<Record<string, ProjectWorkspaceData>>({});
  const [aiStatus, setAiStatus] = useState<AIStatus | null>(null);
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const loadWorkspaces = useCallback(async (projectList: ResearchProject[]) => {
    if (projectList.length === 0) {
      setWorkspaces({});
      return;
    }
    const results = await Promise.allSettled(
      projectList.map((project) => workspaceApi.getProjectWorkspace(project.id))
    );
    const map: Record<string, ProjectWorkspaceData> = {};
    results.forEach((result, index) => {
      const project = projectList[index];
      map[project.id] =
        result.status === 'fulfilled'
          ? normalizeWorkspace(result.value)
          : emptyWorkspaceData();
    });
    if (aliveRef.current) setWorkspaces(map);
  }, []);

  const reloadActivity = useCallback(async () => {
    try {
      const next = await workspaceApi.listActivity();
      if (aliveRef.current) setActivities(next);
    } catch {
      /* activity refresh is best-effort */
    }
  }, []);

  const reload = useCallback(async () => {
    setRefreshing(true);
    const results = await Promise.allSettled([
      workspaceApi.listProjects(),
      workspaceApi.listPapers(),
      workspaceApi.listNotes(),
      workspaceApi.listReports(),
      workspaceApi.listGapAnalyses(),
      workspaceApi.listActivity(),
      workspaceApi.aiStatus(),
    ]);
    if (!aliveRef.current) return;
    const [
      projectsResult,
      papersResult,
      notesResult,
      reportsResult,
      analysesResult,
      activityResult,
      aiResult,
    ] = results;

    const failures: string[] = [];
    const nextProjects =
      projectsResult.status === 'fulfilled' ? projectsResult.value : [];
    if (projectsResult.status === 'rejected') {
      failures.push(workspaceErrorMessage(projectsResult.reason));
    }
    if (projectsResult.status === 'fulfilled') setProjects(projectsResult.value);
    if (papersResult.status === 'fulfilled') setPapers(papersResult.value);
    else failures.push('Saved papers could not be loaded.');
    if (notesResult.status === 'fulfilled') setNotes(notesResult.value);
    else failures.push('Notes could not be loaded.');
    if (reportsResult.status === 'fulfilled') setReports(reportsResult.value);
    else failures.push('Reports could not be loaded.');
    if (activityResult.status === 'fulfilled') setActivities(activityResult.value);
    else failures.push('Activity could not be loaded.');
    if (aiResult.status === 'fulfilled') setAiStatus(aiResult.value);
    else {
      setAiStatus({
        available: false,
        model: '',
        details: 'Local AI status could not be checked. Evidence and project tools remain available.',
      });
    }

    if (analysesResult.status === 'fulfilled') {
      const summaries = analysesResult.value;
      const detailResults = await Promise.allSettled(
        summaries.map((summary) => workspaceApi.getGapAnalysis(summary.id))
      );
      if (!aliveRef.current) return;
      const detailed = detailResults
        .filter(
          (result): result is PromiseFulfilledResult<GapAnalysisRecord> =>
            result.status === 'fulfilled'
        )
        .map((result) => result.value);
      setGapAnalyses(detailed);
      if (detailResults.some((result) => result.status === 'rejected')) {
        failures.push('Some archived analysis details could not be loaded.');
      }
    } else {
      failures.push('Gap analyses could not be loaded.');
    }

    await loadWorkspaces(nextProjects);
    if (!aliveRef.current) return;

    const coreFailed = projectsResult.status === 'rejected';
    if (coreFailed) {
      setFatalError(
        workspaceErrorMessage(
          projectsResult.reason,
          'The workspace service is unavailable.'
        )
      );
    } else {
      setFatalError(null);
    }
    setSyncWarning(
      failures.length > 0 ? Array.from(new Set(failures)).join(' ') : null
    );
    setInitialLoading(false);
    setRefreshing(false);
  }, [loadWorkspaces]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const reloadAiStatus = useCallback(async () => {
    try {
      const status = await workspaceApi.aiStatus();
      if (aliveRef.current) setAiStatus(status);
    } catch {
      if (aliveRef.current) {
        setAiStatus({
          available: false,
          model: '',
          details: 'Local AI status could not be checked.',
        });
      }
    }
  }, []);

  const createProject = useCallback(async (payload: ProjectPayload) => {
    const created = await workspaceApi.createProject(payload);
    setProjects((prev) => [created, ...prev]);
    setWorkspaces((prev) => ({ ...prev, [created.id]: emptyWorkspaceData() }));
    void reloadActivity();
    return created;
  }, [reloadActivity]);

  const updateProject = useCallback(
    async (projectId: string, payload: Partial<ProjectPayload>) => {
      const updated = await workspaceApi.updateProject(projectId, payload);
      setProjects((prev) =>
        prev.map((project) => (project.id === projectId ? updated : project))
      );
      void reloadActivity();
      return updated;
    },
    [reloadActivity]
  );

  const deleteProject = useCallback(
    async (projectId: string) => {
      await workspaceApi.deleteProject(projectId);
      setProjects((prev) => prev.filter((project) => project.id !== projectId));
      setWorkspaces((prev) => {
        const next = { ...prev };
        delete next[projectId];
        return next;
      });
      setPapers((prev) =>
        prev.map((paper) =>
          paper.project_ids.includes(projectId)
            ? {
                ...paper,
                project_ids: paper.project_ids.filter((id) => id !== projectId),
              }
            : paper
        )
      );
      void reloadActivity();
    },
    [reloadActivity]
  );

  const savePaper = useCallback(
    async (payload: SavedPaperPayload) => {
      const created = await workspaceApi.savePaper(payload);
      setPapers((prev) => [created, ...prev]);
      void reloadActivity();
      return created;
    },
    [reloadActivity]
  );

  const updatePaper = useCallback(
    async (paperId: string, payload: Partial<SavedPaperPayload>) => {
      const updated = await workspaceApi.updatePaper(paperId, payload);
      setPapers((prev) =>
        prev.map((paper) => (paper.id === paperId ? updated : paper))
      );
      return updated;
    },
    []
  );

  const deletePaper = useCallback(async (paperId: string) => {
    await workspaceApi.deletePaper(paperId);
    setPapers((prev) => prev.filter((paper) => paper.id !== paperId));
  }, []);

  const createNote = useCallback(
    async (payload: Partial<ResearchNote>) => {
      const created = await workspaceApi.createNote(payload);
      setNotes((prev) => [created, ...prev]);
      void reloadActivity();
      return created;
    },
    [reloadActivity]
  );

  const updateNote = useCallback(
    async (noteId: string, payload: Partial<ResearchNote>) => {
      const updated = await workspaceApi.updateNote(noteId, payload);
      setNotes((prev) => prev.map((note) => (note.id === noteId ? updated : note)));
      return updated;
    },
    []
  );

  const deleteNote = useCallback(async (noteId: string) => {
    await workspaceApi.deleteNote(noteId);
    setNotes((prev) => prev.filter((note) => note.id !== noteId));
  }, []);

  const createReport = useCallback(
    async (payload: Partial<ResearchReportRecord>) => {
      const created = await workspaceApi.createReport(payload);
      setReports((prev) => [created, ...prev]);
      void reloadActivity();
      return created;
    },
    [reloadActivity]
  );

  const updateReport = useCallback(
    async (reportId: string, payload: Partial<ResearchReportRecord>) => {
      const updated = await workspaceApi.updateReport(reportId, payload);
      setReports((prev) =>
        prev.map((report) => (report.id === reportId ? updated : report))
      );
      return updated;
    },
    []
  );

  const deleteReport = useCallback(async (reportId: string) => {
    await workspaceApi.deleteReport(reportId);
    setReports((prev) => prev.filter((report) => report.id !== reportId));
  }, []);

  const runGapAnalysis = useCallback(
    async (payload: GapAnalysisRequestPayload) => {
      const record = await workspaceApi.startGapAnalysis({ use_ai: false, ...payload });
      setGapAnalyses((prev) => [
        record,
        ...prev.filter((analysis) => analysis.id !== record.id),
      ]);
      void reloadActivity();
      return record;
    },
    [reloadActivity]
  );

  const refreshGapAnalysis = useCallback(async (analysisId: string) => {
    const record = await workspaceApi.refreshGapAnalysis(analysisId);
    setGapAnalyses((prev) =>
      prev.map((analysis) => (analysis.id === analysisId ? record : analysis))
    );
    return record;
  }, []);

  const fetchGapAnalysis = useCallback(async (analysisId: string) => {
    const record = await workspaceApi.getGapAnalysis(analysisId);
    setGapAnalyses((prev) => {
      const exists = prev.some((analysis) => analysis.id === record.id);
      return exists
        ? prev.map((analysis) => (analysis.id === record.id ? record : analysis))
        : [record, ...prev];
    });
    return record;
  }, []);

  const saveGapFindings = useCallback(
    async (
      analysisId: string,
      payload: {
        finding_ids?: string[];
        include_questions?: boolean;
        title?: string;
        project_id?: string | null;
      }
    ) => {
      const response = await workspaceApi.saveGapFindings(analysisId, payload);
      setNotes((prev) => [response.note, ...prev]);
      void reloadActivity();
    },
    [reloadActivity]
  );

  const createReportFromGap = useCallback(
    async (
      analysisId: string,
      payload: {
        finding_ids?: string[];
        include_questions?: boolean;
        title?: string;
        project_id?: string | null;
      }
    ) => {
      const response = await workspaceApi.createReportFromGap(analysisId, payload);
      setReports((prev) => [response.report, ...prev]);
      void reloadActivity();
      return response.report;
    },
    [reloadActivity]
  );

  const saveWorkspace = useCallback(
    async (projectId: string, data: ProjectWorkspaceData) => {
      const saved = await workspaceApi.saveProjectWorkspace(projectId, data);
      const normalized = normalizeWorkspace(saved);
      setWorkspaces((prev) => ({ ...prev, [projectId]: normalized }));
      void reloadActivity();
      return normalized;
    },
    [reloadActivity]
  );

  const resetEverything = useCallback(async () => {
    await workspaceApi.resetWorkspace();
    const nextIdentity = rotateWorkspaceIdentity();
    setIdentity(nextIdentity);
    await reload();
  }, [reload]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      identity,
      initialLoading,
      refreshing,
      fatalError,
      syncWarning,
      projects,
      papers,
      notes,
      reports,
      gapAnalyses,
      activities,
      workspaces,
      aiStatus,
      reload,
      reloadAiStatus,
      createProject,
      updateProject,
      deleteProject,
      savePaper,
      updatePaper,
      deletePaper,
      createNote,
      updateNote,
      deleteNote,
      createReport,
      updateReport,
      deleteReport,
      runGapAnalysis,
      refreshGapAnalysis,
      fetchGapAnalysis,
      saveGapFindings,
      createReportFromGap,
      saveWorkspace,
      resetEverything,
    }),
    [
      identity,
      initialLoading,
      refreshing,
      fatalError,
      syncWarning,
      projects,
      papers,
      notes,
      reports,
      gapAnalyses,
      activities,
      workspaces,
      aiStatus,
      reload,
      reloadAiStatus,
      createProject,
      updateProject,
      deleteProject,
      savePaper,
      updatePaper,
      deletePaper,
      createNote,
      updateNote,
      deleteNote,
      createReport,
      updateReport,
      deleteReport,
      runGapAnalysis,
      refreshGapAnalysis,
      fetchGapAnalysis,
      saveGapFindings,
      createReportFromGap,
      saveWorkspace,
      resetEverything,
    ]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
