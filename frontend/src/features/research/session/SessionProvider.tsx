import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import {
  fetchProviderStatuses,
  isAbortError,
  LiteratureApiError,
  searchLiterature,
} from '../api/literatureApi';
import { analyzeCorpusForReview } from '../sourceReview';
import { migrateSession } from './sessionMigrations';
import {
  applyLiteratureResponse,
  markSessionCancelled,
  markSessionFailed,
  markSessionRetrieving,
  settleInterruptedRetrieval,
} from './corpusSession';
import {
  applyInputToDraft,
  createLocalId,
  createDraftSession,
  createSessionFromInput,
  hasResearchWork,
  isHistoryEligible,
  normalizeResearchInput,
} from './sessionFactory';
import {
  clearActiveSessionId,
  getActiveSessionId,
  loadPreferences,
  savePreferences,
  setActiveSessionId,
  type UserPreferences,
} from './localStorage';
import {
  clearStoredSessions,
  deleteStoredSession,
  getAllStoredSessions,
  getStoredSession,
  PersistenceError,
  putStoredSession,
} from './sessionDb';
import type {
  ProviderInfo,
  ResearchInput,
  ResearchSession,
} from './types';

export type RetrievalPhase =
  | 'idle'
  | 'starting'
  | 'retrieving'
  | 'complete'
  | 'error'
  | 'cancelled';

export interface RetrievalRuntime {
  phase: RetrievalPhase;
  message: string;
  startedAt: string | null;
  requestId: string | null;
  error: string | null;
  providerInfos: ProviderInfo[];
  providerInfosError: string | null;
}

interface SessionContextValue {
  ready: boolean;
  activeSession: ResearchSession | null;
  history: ResearchSession[];
  preferences: UserPreferences;
  error: string | null;
  retrieval: RetrievalRuntime;
  clearError: () => void;
  submitResearch: (input: Partial<ResearchInput>) => Promise<ResearchSession>;
  startNewAnalysis: () => Promise<ResearchSession>;
  openSession: (sessionId: string, signal?: AbortSignal) => Promise<ResearchSession | null>;
  deleteSavedSession: (sessionId: string) => Promise<void>;
  clearAllSessions: () => Promise<void>;
  updatePreferences: (patch: Partial<UserPreferences>) => boolean;
  runRetrieval: (expectedSessionId?: string) => Promise<ResearchSession | null>;
  cancelRetrieval: () => void;
  refreshProviderInfo: () => Promise<void>;
  saveExploration: (session: ResearchSession) => Promise<void>;
  importSession: (file: File) => Promise<ResearchSession>;
  updateAnalysis: (
    sessionId: string,
    update: (session: ResearchSession) => Partial<ResearchSession>,
    corpus?: ResearchSession['corpus']
  ) => Promise<boolean>;
}

const INITIAL_RETRIEVAL: RetrievalRuntime = {
  phase: 'idle',
  message: '',
  startedAt: null,
  requestId: null,
  error: null,
  providerInfos: [],
  providerInfosError: null,
};

const SessionContext = createContext<SessionContextValue | null>(null);

function messageForError(error: unknown, fallback: string): string {
  if (error instanceof PersistenceError) return error.message;
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}

function historyFor(
  sessions: ResearchSession[],
  activeSessionId: string | null
): ResearchSession[] {
  return sessions.filter(
    (session) =>
      isHistoryEligible(session) &&
      session.id !== activeSessionId
  );
}

function persistActiveSessionId(sessionId: string | null): boolean {
  return sessionId === null
    ? clearActiveSessionId()
    : setActiveSessionId(sessionId);
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [activeSession, setActiveSessionState] = useState<ResearchSession | null>(null);
  const [history, setHistory] = useState<ResearchSession[]>([]);
  const [preferences, setPreferencesState] = useState<UserPreferences>(() =>
    loadPreferences()
  );
  const [error, setError] = useState<string | null>(null);
  const [retrieval, setRetrieval] = useState<RetrievalRuntime>(INITIAL_RETRIEVAL);

  const activeSessionRef = useRef<ResearchSession | null>(null);
  const runningRef = useRef<{ sessionId: string; runId: number } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const runIdRef = useRef(0);
  const mountedRef = useRef(true);

  const setActiveSession = useCallback((session: ResearchSession | null) => {
    activeSessionRef.current = session;
    if (mountedRef.current) setActiveSessionState(session);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      runIdRef.current += 1;
      runningRef.current = null;
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      const storedPreferences = loadPreferences();
      if (!cancelled) setPreferencesState(storedPreferences);

      const activeId = getActiveSessionId();
      let restored: ResearchSession | null = null;
      if (activeId) {
        try {
          restored = await getStoredSession(activeId);
          if (!restored) {
            persistActiveSessionId(null);
          }
        } catch (restoreError) {
          if (!cancelled) {
            setError(
              messageForError(
                restoreError,
                'Could not restore the active research session from browser storage.'
              )
            );
          }
        }
      }

      let allSessions: ResearchSession[] = [];
      try {
        allSessions = await getAllStoredSessions();
      } catch (historyError) {
        if (!cancelled) {
          setError(
            messageForError(
              historyError,
              'Could not read saved research sessions from browser storage.'
            )
          );
        }
      }

      // A retrieval cannot survive a page reload. Settle any session that was
      // left in the transient "retrieving" state so refresh never reruns a
      // search silently or displays a stuck spinner.
      const now = new Date().toISOString();
      let settledRestored = restored;
      if (restored) {
        const upgraded = restored.corpus?.papers.length && (!restored.paperIntelligence.length ||
          restored.gaps.some(gap => !gap.origin && !gap.superseded))
          ? { ...restored, ...analyzeCorpusForReview(restored) } : restored;
        const settled = settleInterruptedRetrieval(upgraded, now);
        settledRestored = settled.session;
        if (settled.changed || upgraded !== restored) {
          try {
            await putStoredSession(settled.session, restored);
          } catch {
            // The in-memory settled state is still shown; persistence errors
            // surface on the next write attempt.
          }
        }
      }
      const settledAll: ResearchSession[] = [];
      for (const session of allSessions) {
        const settled = settleInterruptedRetrieval(session, now);
        settledAll.push(settled.session);
        if (settled.changed && session.id !== settledRestored?.id) {
          try {
            await putStoredSession(settled.session, session);
          } catch {
            // Best effort; the session remains readable with normalized state.
          }
        }
      }

      if (cancelled) return;
      setActiveSession(settledRestored);
      setHistory(historyFor(settledAll, settledRestored?.id ?? null));
      setReady(true);
    }

    void restoreSession();
    return () => {
      cancelled = true;
    };
  }, [setActiveSession]);

  const analysisWrites = useRef<Promise<unknown>>(Promise.resolve());
  const updateAnalysis = useCallback<SessionContextValue['updateAnalysis']>((sessionId, update, corpus) => {
    const write = analysisWrites.current.then(async () => {
      const current = activeSessionRef.current;
      if (!current || current.id !== sessionId || (corpus !== undefined && current.corpus !== corpus)
        || runningRef.current) return false;
      const changes = update(current);
      if (!Object.keys(changes).length) return false;
      const next = { ...current, ...changes, updatedAt: new Date().toISOString() };
      try {
        await putStoredSession(next, current);
        if (activeSessionRef.current === current) setActiveSession(next);
        return true;
      } catch (error) {
        setError(messageForError(error, 'Could not save this change in browser storage.'));
        return false;
      }
    });
    analysisWrites.current = write.catch(() => undefined);
    return write;
  }, [setActiveSession]);

  const refreshHistory = useCallback(async (activeId: string | null) => {
    const sessions = await getAllStoredSessions();
    setHistory(historyFor(sessions, activeId));
  }, []);

  const saveAsActive = useCallback(
    async (session: ResearchSession, signal?: AbortSignal, existing?: ResearchSession): Promise<boolean> => {
      if (session !== existing) await putStoredSession(session, existing);
      if (signal?.aborted) return false;
      const idStored = persistActiveSessionId(session.id);
      setActiveSession(session);
      if (!idStored && mountedRef.current) {
        setError(
          'This browser blocked lightweight session preferences. Your analysis is saved in IndexedDB, but it may not reopen automatically after a refresh.'
        );
      }
      return idStored;
    },
    [setActiveSession]
  );

  /** Aborts an in-flight retrieval, invalidates its result and settles its status. */
  const stopActiveRetrieval = useCallback(async (): Promise<void> => {
    await analysisWrites.current;
    const running = runningRef.current;
    if (running) {
      runIdRef.current += 1;
      runningRef.current = null;
      abortRef.current?.abort();
      abortRef.current = null;
      const current = activeSessionRef.current;
      if (current && current.id === running.sessionId && current.status === 'retrieving') {
        const settled = markSessionCancelled(current, new Date().toISOString());
        try {
          await putStoredSession(settled, current);
        } catch {
          // Keep going: switching sessions must not be blocked by this write.
        }
        setActiveSession(settled);
      }
    }
    if (mountedRef.current) setRetrieval(INITIAL_RETRIEVAL);
  }, [setActiveSession]);

  const cleanPreviousSession = useCallback(
    async (previous: ResearchSession | null) => {
      if (!previous) return;
      if (!preferences.keepSessionHistory || !isHistoryEligible(previous)) {
        await deleteStoredSession(previous.id);
      }
    },
    [preferences.keepSessionHistory]
  );

  const submitResearch = useCallback(
    async (rawInput: Partial<ResearchInput>): Promise<ResearchSession> => {
      const input = normalizeResearchInput(rawInput);
      if (!input.topic.trim()) {
        throw new Error('Enter a research topic to continue.');
      }
      await stopActiveRetrieval();
      const now = new Date().toISOString();
      const previous = activeSessionRef.current;
      const nextSession =
        previous && previous.status === 'draft'
          ? applyInputToDraft(previous, input, now)
          : createSessionFromInput(input, now);

      try {
        const activeRefSaved = await saveAsActive(nextSession);
        if (!previous || previous.status !== 'draft') {
          await cleanPreviousSession(previous);
        }
        await refreshHistory(nextSession.id);
        if (activeRefSaved) setError(null);
        return nextSession;
      } catch (saveError) {
        const message = messageForError(
          saveError,
          'Could not save this research session in browser storage.'
        );
        setError(message);
        throw new Error(message);
      }
    },
    [
      cleanPreviousSession,
      refreshHistory,
      saveAsActive,
      stopActiveRetrieval,
    ]
  );

  const startNewAnalysis = useCallback(async (): Promise<ResearchSession> => {
    await stopActiveRetrieval();
    const previous = activeSessionRef.current;
    const freshDraft = createDraftSession();
    try {
      const activeRefSaved = await saveAsActive(freshDraft);
      await cleanPreviousSession(previous);
      await refreshHistory(freshDraft.id);
      if (activeRefSaved) setError(null);
      return freshDraft;
    } catch (resetError) {
      const message = messageForError(
        resetError,
        'Could not create a fresh research session in browser storage.'
      );
      setError(message);
      throw new Error(message);
    }
  }, [
    cleanPreviousSession,
    refreshHistory,
    saveAsActive,
    stopActiveRetrieval,
  ]);

  const openSession = useCallback(
    async (sessionId: string, signal?: AbortSignal): Promise<ResearchSession | null> => {
      try {
        const target = await getStoredSession(sessionId);
        if (signal?.aborted) return null;
        if (!target) {
          setError('That research session was not found in this browser.');
          return null;
        }
        await stopActiveRetrieval();
        if (signal?.aborted) return null;
        const previous = activeSessionRef.current;
        const upgraded = target.corpus?.papers.length && (!target.paperIntelligence.length ||
          target.gaps.some(gap => !gap.origin && !gap.superseded))
          ? { ...target, ...analyzeCorpusForReview(target) } : target;
        const settled = settleInterruptedRetrieval(upgraded, new Date().toISOString());
        const session = settled.session;
        const activeRefSaved = await saveAsActive(session, signal, target);
        if (signal?.aborted) return null;
        if (previous && previous.id !== session.id && previous.status === 'draft') {
          await deleteStoredSession(previous.id);
        }
        await refreshHistory(session.id);
        if (activeRefSaved) setError(null);
        return session;
      } catch (openError) {
        if (signal?.aborted) return null;
        const message = messageForError(
          openError,
          'Could not open that research session from browser storage.'
        );
        setError(message);
        throw new Error(message);
      }
    },
    [refreshHistory, saveAsActive, stopActiveRetrieval]
  );

  const deleteSavedSession = useCallback(
    async (sessionId: string): Promise<void> => {
      try {
        if (activeSessionRef.current?.id === sessionId) {
          await stopActiveRetrieval();
        }
        await deleteStoredSession(sessionId);
        if (activeSessionRef.current?.id === sessionId) {
          persistActiveSessionId(null);
          setActiveSession(null);
          await refreshHistory(null);
        } else {
          await refreshHistory(activeSessionRef.current?.id ?? null);
        }
      } catch (deleteError) {
        const message = messageForError(
          deleteError,
          'Could not remove that saved session from browser storage.'
        );
        setError(message);
        throw new Error(message);
      }
    },
    [refreshHistory, setActiveSession, stopActiveRetrieval]
  );

  const clearAllSessions = useCallback(async (): Promise<void> => {
    try {
      await stopActiveRetrieval();
      await clearStoredSessions();
      persistActiveSessionId(null);
      setActiveSession(null);
      setHistory([]);
      setError(null);
    } catch (clearError) {
      const message = messageForError(
        clearError,
        'Could not clear saved research data from browser storage.'
      );
      setError(message);
      throw new Error(message);
    }
  }, [setActiveSession, stopActiveRetrieval]);

  const refreshProviderInfo = useCallback(async (): Promise<void> => {
    try {
      const providerInfos = await fetchProviderStatuses();
      if (!mountedRef.current) return;
      setRetrieval((current) => ({
        ...current,
        providerInfos,
        providerInfosError: null,
      }));
    } catch (statusError) {
      if (!mountedRef.current) return;
      const message =
        statusError instanceof Error && statusError.message.trim()
          ? statusError.message
          : 'Provider configuration status could not be loaded.';
      setRetrieval((current) => ({
        ...current,
        providerInfosError: message,
      }));
    }
  }, []);

  const saveExploration = useCallback(async (session: ResearchSession) => {
    await stopActiveRetrieval();
    const previous = activeSessionRef.current;
    const activeRefSaved = await saveAsActive(session);
    if (previous?.id !== session.id) await cleanPreviousSession(previous);
    await refreshHistory(session.id);
    if (activeRefSaved) setError(null);
  }, [cleanPreviousSession, refreshHistory, saveAsActive, stopActiveRetrieval]);

  const importSession = useCallback(async (file: File): Promise<ResearchSession> => {
    if (file.size > 20 * 1024 * 1024) throw new Error('The session file exceeds the 20 MB import limit.');
    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      throw new Error('Choose a valid AWORK.RE session JSON file.');
    }
    const session = migrateSession(parsed);
    if (!session || !session.input.topic.trim()) throw new Error('This file has no supported research session.');
    const now = new Date().toISOString();
    const restored = settleInterruptedRetrieval({
      ...session, id: createLocalId('session'),
      statusMessage: session.statusMessage || 'Restored from a local session export.',
    }, now).session;
    await putStoredSession(restored);
    await refreshHistory(activeSessionRef.current?.id ?? null);
    return restored;
  }, [refreshHistory]);

  const runRetrieval = useCallback(async (expectedSessionId?: string): Promise<ResearchSession | null> => {
    await analysisWrites.current;
    const current = activeSessionRef.current;
    if (!current || !current.input.topic.trim() || (expectedSessionId && current.id !== expectedSessionId)) return null;
    if (runningRef.current) return current;

    const controller = new AbortController();
    abortRef.current = controller;
    const runId = runIdRef.current + 1;
    runIdRef.current = runId;
    runningRef.current = { sessionId: current.id, runId };
    const startedAt = new Date().toISOString();

    setRetrieval({
      ...INITIAL_RETRIEVAL,
      phase: 'starting',
      message: 'Preparing the deterministic query plan and contacting providers…',
      startedAt,
    });

    let working: ResearchSession;
    try {
      working = markSessionRetrieving(current, startedAt);
      const write = putStoredSession(working, current);
      analysisWrites.current = write.catch(() => undefined);
      await write;
      if (runIdRef.current !== runId || activeSessionRef.current?.id !== current.id) return null;
      setActiveSession(working);
    } catch (storageError) {
      if (runIdRef.current !== runId) return null;
      runningRef.current = null;
      abortRef.current = null;
      const message = messageForError(
        storageError,
        'Could not save the retrieval state to browser storage.'
      );
      if (mountedRef.current) {
        setRetrieval({
          ...INITIAL_RETRIEVAL,
          phase: 'error',
          startedAt,
          message,
          error: message,
        });
      }
      setError(message);
      return null;
    }

    if (mountedRef.current) {
      setRetrieval((prevRuntime) => ({
        ...prevRuntime,
        phase: 'retrieving',
        message:
          'Searching academic providers in parallel, then normalizing, deduplicating and ranking results…',
      }));
    }

    // Provider configuration status is best effort and never blocks retrieval.
    void fetchProviderStatuses(controller.signal)
      .then((providerInfos) => {
        if (!mountedRef.current || runIdRef.current !== runId) return;
        setRetrieval((prevRuntime) => ({
          ...prevRuntime,
          providerInfos,
          providerInfosError: null,
        }));
      })
      .catch((statusError: unknown) => {
        if (!mountedRef.current || runIdRef.current !== runId) return;
        if (isAbortError(statusError)) return;
        const message =
          statusError instanceof Error && statusError.message.trim()
            ? statusError.message
            : 'Provider configuration status could not be loaded.';
        setRetrieval((prevRuntime) => ({
          ...prevRuntime,
          providerInfosError: message,
        }));
      });

    const finish = () => {
      if (runIdRef.current === runId) {
        runningRef.current = null;
        abortRef.current = null;
      }
    };

    const persistSettled = async (
      nextSession: ResearchSession
    ): Promise<ResearchSession | null> => {
      try {
        const write = putStoredSession(nextSession, working);
        analysisWrites.current = write.catch(() => undefined);
        await write;
      } catch (persistError) {
        if (mountedRef.current && runIdRef.current === runId) {
          setError(
            messageForError(
              persistError,
              'The retrieval state changed but could not be saved to browser storage. Your latest results are shown in this tab only.'
            )
          );
        }
        if (persistError instanceof PersistenceError && persistError.code === 'write_conflict') {
          if (runIdRef.current === runId && activeSessionRef.current?.id === nextSession.id) {
            setActiveSession(markSessionFailed(working, persistError.message, new Date().toISOString()));
            setRetrieval({ ...INITIAL_RETRIEVAL, phase: 'error', message: persistError.message, error: persistError.message });
          }
          finish();
          return null;
        }
      }
      if (
        runIdRef.current === runId &&
        activeSessionRef.current?.id === nextSession.id
      ) {
        if (mountedRef.current) setActiveSession(nextSession);
        else activeSessionRef.current = nextSession;
      }
      return nextSession;
    };

    try {
      const response = await searchLiterature({
        input: working.input,
        sessionId: working.id,
        signal: controller.signal,
      });
      if (runIdRef.current !== runId || activeSessionRef.current?.id !== working.id) {
        return null;
      }
      const now = new Date().toISOString();
      const updated = applyLiteratureResponse(working, response, now);
      if (!await persistSettled(updated)) return null;
      if (mountedRef.current && runIdRef.current === runId) {
        setRetrieval((prevRuntime) => ({
          ...prevRuntime,
          phase: updated.status === 'failed' ? 'error' : 'complete',
          message: updated.statusMessage,
          requestId: response.requestId,
          error: updated.status === 'failed' ? updated.statusMessage : null,
        }));
      }
      finish();
      return updated;
    } catch (searchError) {
      if (runIdRef.current !== runId) return null;
      if (isAbortError(searchError)) {
        const now = new Date().toISOString();
        const cancelled = markSessionCancelled(working, now);
        if (!await persistSettled(cancelled)) return null;
        if (mountedRef.current && runIdRef.current === runId) {
          setRetrieval((prevRuntime) => ({
            ...prevRuntime,
            phase: 'cancelled',
            message: cancelled.statusMessage,
            requestId: null,
            error: null,
          }));
        }
        finish();
        return cancelled;
      }
      const reason =
        searchError instanceof LiteratureApiError
          ? `${searchError.message}${
              searchError.requestId
                ? ` (request ID: ${searchError.requestId})`
                : ''
            }`
          : 'An unexpected client error occurred while requesting literature.';
      const now = new Date().toISOString();
      const failed = markSessionFailed(working, reason, now);
      if (!await persistSettled(failed)) return null;
      if (mountedRef.current && runIdRef.current === runId) {
        setRetrieval((prevRuntime) => ({
          ...prevRuntime,
          phase: 'error',
          message: failed.statusMessage,
          error: reason,
          requestId:
            searchError instanceof LiteratureApiError
              ? searchError.requestId
              : prevRuntime.requestId,
        }));
      }
      finish();
      return failed;
    }
  }, [setActiveSession]);

  const cancelRetrieval = useCallback((): void => {
    abortRef.current?.abort();
  }, []);

  const updatePreferences = useCallback(
    (patch: Partial<UserPreferences>): boolean => {
      const next = { ...preferences, ...patch };
      const written = savePreferences(next);
      setPreferencesState(next);
      if (!written) {
        setError(
          'This browser blocked saving preferences. The setting applies for this tab only.'
        );
      }
      return written;
    },
    [preferences]
  );

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<SessionContextValue>(
    () => ({
      ready,
      activeSession,
      history,
      preferences,
      error,
      retrieval,
      clearError,
      submitResearch,
      startNewAnalysis,
      openSession,
      deleteSavedSession,
      clearAllSessions,
      updatePreferences,
      runRetrieval,
      cancelRetrieval,
      refreshProviderInfo,
      saveExploration,
      importSession,
      updateAnalysis,
    }),
    [
      ready,
      activeSession,
      history,
      preferences,
      error,
      retrieval,
      clearError,
      submitResearch,
      startNewAnalysis,
      openSession,
      deleteSavedSession,
      clearAllSessions,
      updatePreferences,
      runRetrieval,
      cancelRetrieval,
      refreshProviderInfo,
      saveExploration,
      importSession,
      updateAnalysis,
    ]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used inside SessionProvider.');
  }
  return context;
}

export function activeSessionHasWork(session: ResearchSession | null): boolean {
  return hasResearchWork(session);
}
