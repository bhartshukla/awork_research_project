import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut, type User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../integrations/firebase/config';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  error: string | null;
  isFirebaseConfigured: boolean;
  signInWithGoogle: () => Promise<void>;
  signInDevMode: (name?: string, email?: string) => void;
  signOut: () => Promise<void>;
  updateProfilePreferences: (updates: Partial<Pick<UserProfile, 'researchInterests' | 'preferredDomains' | 'displayName'>>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const DEV_USER_KEY = 'awork_dev_user';
const GUEST_USER_KEY = 'awork_guest_user';
const PROFILE_PREFS_KEY = 'awork_profile_prefs';

function loadPrefs(uid: string): { researchInterests: string[]; preferredDomains: string[] } {
  try {
    const raw = localStorage.getItem(`${PROFILE_PREFS_KEY}_${uid}`);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return { researchInterests: [], preferredDomains: [] };
}

function getOrCreateGuestProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(GUEST_USER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserProfile;
      const prefs = loadPrefs(parsed.uid);
      return { ...parsed, ...prefs, isDevUser: true };
    }
  } catch {
    localStorage.removeItem(GUEST_USER_KEY);
  }
  const uid = `guest-${crypto.randomUUID ? crypto.randomUUID() : `g-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`}`;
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
  localStorage.setItem(GUEST_USER_KEY, JSON.stringify(profile));
  return profile;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      try {
        const rawDev = localStorage.getItem(DEV_USER_KEY);
        if (rawDev) {
          const parsed = JSON.parse(rawDev) as UserProfile;
          const prefs = loadPrefs(parsed.uid);
          setUser({ ...parsed, ...prefs, isDevUser: true });
          setLoading(false);
          return;
        }
      } catch {
        localStorage.removeItem(DEV_USER_KEY);
      }
      setUser(getOrCreateGuestProfile());
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (fbUser: User | null) => {
      if (!fbUser) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const baseProfile: UserProfile = {
          uid: fbUser.uid,
          email: fbUser.email,
          displayName: fbUser.displayName || 'Researcher',
          photoURL: fbUser.photoURL,
          createdAt: fbUser.metadata.creationTime || new Date().toISOString(),
          ...loadPrefs(fbUser.uid),
          isDevUser: false,
        };

        if (db) {
          const ref = doc(db, 'users', fbUser.uid);
          const snap = await getDoc(ref);
          if (!snap.exists()) {
            await setDoc(ref, {
              uid: fbUser.uid,
              email: fbUser.email,
              displayName: fbUser.displayName,
              photoURL: fbUser.photoURL,
              researchInterests: [],
              preferredDomains: [],
              createdAt: baseProfile.createdAt,
              updatedAt: new Date().toISOString(),
            });
          } else {
            const data = snap.data();
            baseProfile.researchInterests = data.researchInterests || [];
            baseProfile.preferredDomains = data.preferredDomains || [];
          }
        }
        setUser(baseProfile);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load user profile');
      } finally {
        setLoading(false);
      }
    });

    return () => unsub();
  }, []);

  const signInWithGoogle = async () => {
    setError(null);
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setError('Firebase is not configured. Add VITE_FIREBASE_* variables or use Local Development Mode.');
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed');
    }
  };

  const signInDevMode = (name = 'Dr. Alex Rivera', email = 'researcher@awork.local') => {
    if (isFirebaseConfigured) {
      setError('Development sign-in is disabled when Firebase is configured.');
      return;
    }
    const uid = 'dev-researcher-001';
    const profile: UserProfile = {
      uid,
      email,
      displayName: name,
      photoURL: null,
      createdAt: new Date().toISOString(),
      ...loadPrefs(uid),
      isDevUser: true,
    };
    localStorage.setItem(DEV_USER_KEY, JSON.stringify(profile));
    setUser(profile);
    setError(null);
  };

  const signOut = async () => {
    if (isFirebaseConfigured && auth) {
      await fbSignOut(auth);
    }
    localStorage.removeItem(DEV_USER_KEY);
    try {
      localStorage.removeItem(GUEST_USER_KEY);
    } catch {
      /* ignore */
    }
    setUser(getOrCreateGuestProfile());
  };

  const updateProfilePreferences = async (
    updates: Partial<Pick<UserProfile, 'researchInterests' | 'preferredDomains' | 'displayName'>>
  ) => {
    if (!user) return;
    const next = { ...user, ...updates };
    setUser(next);
    localStorage.setItem(
      `${PROFILE_PREFS_KEY}_${user.uid}`,
      JSON.stringify({
        researchInterests: next.researchInterests,
        preferredDomains: next.preferredDomains,
      })
    );
    if (user.isDevUser) {
      localStorage.setItem(DEV_USER_KEY, JSON.stringify(next));
    } else if (db) {
      await setDoc(
        doc(db, 'users', user.uid),
        {
          ...updates,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        isFirebaseConfigured,
        signInWithGoogle,
        signInDevMode,
        signOut,
        updateProfilePreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

