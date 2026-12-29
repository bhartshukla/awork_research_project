import {
  ACTIVE_SESSION_STORAGE_KEY,
  PREFERENCES_STORAGE_KEY,
} from './storageKeys';

export interface UserPreferences {
  keepSessionHistory: boolean;
  assistantCollapsed: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  keepSessionHistory: true,
  assistantCollapsed: true,
};

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function removeStorage(key: string): boolean {
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function getActiveSessionId(): string | null {
  const value = readStorage(ACTIVE_SESSION_STORAGE_KEY);
  return value && value.trim() ? value : null;
}

export function setActiveSessionId(sessionId: string): boolean {
  return writeStorage(ACTIVE_SESSION_STORAGE_KEY, sessionId);
}

export function clearActiveSessionId(): boolean {
  return removeStorage(ACTIVE_SESSION_STORAGE_KEY);
}

export function loadPreferences(): UserPreferences {
  const raw = readStorage(PREFERENCES_STORAGE_KEY);
  if (!raw) return { ...DEFAULT_PREFERENCES };
  try {
    const parsed = JSON.parse(raw) as Partial<UserPreferences> | null;
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_PREFERENCES };
    return {
      keepSessionHistory:
        typeof parsed.keepSessionHistory === 'boolean'
          ? parsed.keepSessionHistory
          : DEFAULT_PREFERENCES.keepSessionHistory,
      assistantCollapsed:
        typeof parsed.assistantCollapsed === 'boolean'
          ? parsed.assistantCollapsed
          : DEFAULT_PREFERENCES.assistantCollapsed,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(preferences: UserPreferences): boolean {
  return writeStorage(PREFERENCES_STORAGE_KEY, JSON.stringify(preferences));
}
