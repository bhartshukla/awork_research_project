import type { UserProfile } from '../types';

export const DEV_USER_KEY = 'awork_dev_user';
export const GUEST_USER_KEY = 'awork_guest_user';
export const PROFILE_PREFS_KEY = 'awork_profile_prefs';
export const ACTIVE_SCOPE_KEY = 'awork_workspace_scope';

export function isGuestProfile(user: Pick<UserProfile, 'uid'> | null | undefined): boolean {
  return Boolean(user?.uid && user.uid.startsWith('guest-'));
}

export function isLocalProfile(user: Pick<UserProfile, 'isDevUser'> | null | undefined): boolean {
  return Boolean(user?.isDevUser);
}

function safeReadProfile(key: string): UserProfile | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    if (!parsed || typeof parsed.uid !== 'string' || !parsed.uid.trim()) return null;
    return {
      uid: parsed.uid,
      email: typeof parsed.email === 'string' ? parsed.email : null,
      displayName: typeof parsed.displayName === 'string' ? parsed.displayName : null,
      photoURL: typeof parsed.photoURL === 'string' ? parsed.photoURL : null,
      createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
      researchInterests: Array.isArray(parsed.researchInterests)
        ? parsed.researchInterests.filter((item): item is string => typeof item === 'string')
        : [],
      preferredDomains: Array.isArray(parsed.preferredDomains)
        ? parsed.preferredDomains.filter((item): item is string => typeof item === 'string')
        : [],
      isDevUser: Boolean(parsed.isDevUser),
    };
  } catch {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore storage access errors */
    }
    return null;
  }
}

function loadPreferences(uid: string): { researchInterests: string[]; preferredDomains: string[] } {
  try {
    const raw = localStorage.getItem(`${PROFILE_PREFS_KEY}_${uid}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<{ researchInterests: unknown; preferredDomains: unknown }>;
      return {
        researchInterests: Array.isArray(parsed.researchInterests)
          ? parsed.researchInterests.filter((item): item is string => typeof item === 'string')
          : [],
        preferredDomains: Array.isArray(parsed.preferredDomains)
          ? parsed.preferredDomains.filter((item): item is string => typeof item === 'string')
          : [],
      };
    }
  } catch {
    /* ignore malformed preferences */
  }
  return { researchInterests: [], preferredDomains: [] };
}

export function withStoredPreferences(profile: UserProfile): UserProfile {
  return { ...profile, ...loadPreferences(profile.uid), isDevUser: profile.isDevUser };
}

export function getStoredDevProfile(): UserProfile | null {
  return safeReadProfile(DEV_USER_KEY);
}

export function getStoredGuestProfile(): UserProfile | null {
  return safeReadProfile(GUEST_USER_KEY);
}

export function createGuestProfile(): UserProfile {
  const uid = `guest-${
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `g-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  }`;
  const profile: UserProfile = {
    uid,
    email: 'guest@awork.local',
    displayName: 'Guest Researcher',
    photoURL: null,
    createdAt: new Date().toISOString(),
    researchInterests: [],
    preferredDomains: [],
    isDevUser: true,
  };
  try {
    localStorage.setItem(GUEST_USER_KEY, JSON.stringify(profile));
  } catch {
    /* ignore storage quota errors; identity still works for this session */
  }
  setActiveScope(uid);
  return profile;
}

export function getOrCreateGuestProfile(): UserProfile {
  const stored = safeReadProfile(GUEST_USER_KEY);
  if (stored) {
    const profile = withStoredPreferences({ ...stored, isDevUser: true });
    setActiveScope(profile.uid);
    return profile;
  }
  return createGuestProfile();
}

export function persistProfile(key: 'guest' | 'dev', profile: UserProfile): void {
  try {
    localStorage.setItem(key === 'guest' ? GUEST_USER_KEY : DEV_USER_KEY, JSON.stringify(profile));
  } catch {
    /* ignore storage quota errors */
  }
}

export function persistPreferences(
  uid: string,
  prefs: Pick<UserProfile, 'researchInterests' | 'preferredDomains'>
): void {
  try {
    localStorage.setItem(
      `${PROFILE_PREFS_KEY}_${uid}`,
      JSON.stringify({
        researchInterests: prefs.researchInterests,
        preferredDomains: prefs.preferredDomains,
      })
    );
  } catch {
    /* ignore storage quota errors */
  }
}

export function setActiveScope(uid: string | null): void {
  try {
    if (uid) localStorage.setItem(ACTIVE_SCOPE_KEY, uid);
    else localStorage.removeItem(ACTIVE_SCOPE_KEY);
  } catch {
    /* ignore storage access errors */
  }
}

export function getActiveScope(): string {
  try {
    const explicit = localStorage.getItem(ACTIVE_SCOPE_KEY);
    if (explicit && explicit.trim()) return explicit.trim();
    const dev = getStoredDevProfile();
    if (dev?.uid) return dev.uid;
    const guest = getStoredGuestProfile();
    if (guest?.uid) return guest.uid;
  } catch {
    /* ignore storage access errors */
  }
  return getOrCreateGuestProfile().uid;
}
