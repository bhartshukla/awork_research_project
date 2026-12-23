export interface StoredResearchSession {
  analysisId: string;
  sessionToken: string;
  topic: string;
  startedAt: string;
}

const STORAGE_KEY = 'awork.research.session.v1';

export function loadResearchSession(): StoredResearchSession | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredResearchSession>;
    if (
      typeof parsed.analysisId !== 'string' ||
      typeof parsed.sessionToken !== 'string' ||
      !parsed.analysisId ||
      !parsed.sessionToken
    ) {
      return null;
    }
    return {
      analysisId: parsed.analysisId,
      sessionToken: parsed.sessionToken,
      topic: typeof parsed.topic === 'string' ? parsed.topic : '',
      startedAt: typeof parsed.startedAt === 'string' ? parsed.startedAt : '',
    };
  } catch {
    return null;
  }
}

export function saveResearchSession(session: StoredResearchSession): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    /* session storage may be unavailable; the in-memory session still works */
  }
}

export function clearResearchSession(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
