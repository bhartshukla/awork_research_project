import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut, type User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../integrations/firebase/config';
import {
  DEV_USER_KEY,
  getOrCreateGuestProfile,
  getStoredDevProfile,
  isGuestProfile,
  persistPreferences,
  persistProfile,
  setActiveScope,
  withStoredPreferences,
} from '../services/guestIdentity';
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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      const storedDev = getStoredDevProfile();
      if (storedDev) {
        const profile = withStoredPreferences({ ...storedDev, isDevUser: true });
        setActiveScope(profile.uid);
        setUser(profile);
      } else {
        setUser(getOrCreateGuestProfile());
      }
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (fbUser: User | null) => {
      if (!fbUser) {
        // Guest-first: when Firebase is configured but nobody is signed in,
        // keep the workspace usable with the local guest identity.
        setUser(getOrCreateGuestProfile());
        setLoading(false);
        return;
      }
      try {
        const stored = withStoredPreferences({
          uid: fbUser.uid,
          email: fbUser.email,
          displayName: fbUser.displayName || 'Researcher',
          photoURL: fbUser.photoURL,
          createdAt: fbUser.metadata.creationTime || new Date().toISOString(),
          researchInterests: [],
          preferredDomains: [],
          isDevUser: false,
        });

        if (db) {
          const ref = doc(db, 'users', fbUser.uid);
          const snap = await getDoc(ref);
          if (!snap.exists()) {
            await setDoc(ref, {
              uid: fbUser.uid,
              email: fbUser.email,
              displayName: fbUser.displayName,
              photoURL: fbUser.photoURL,
              researchInterests: stored.researchInterests,
              preferredDomains: stored.preferredDomains,
              createdAt: stored.createdAt,
              updatedAt: new Date().toISOString(),
            });
          } else {
            const data = snap.data();
            stored.researchInterests = Array.isArray(data.researchInterests) ? data.researchInterests : stored.researchInterests;
            stored.preferredDomains = Array.isArray(data.preferredDomains) ? data.preferredDomains : stored.preferredDomains;
            if (typeof data.displayName === 'string' && data.displayName) {
              stored.displayName = data.displayName;
            }
          }
        }
        setActiveScope(fbUser.uid);
        setUser(stored);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load user profile');
        // Still keep the workspace usable in guest mode if profile loading fails.
        setUser(getOrCreateGuestProfile());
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
      researchInterests: [],
      preferredDomains: [],
      isDevUser: true,
    };
    const withPrefs = withStoredPreferences(profile);
    persistProfile('dev', withPrefs);
    setActiveScope(uid);
    setUser(withPrefs);
    setError(null);
  };

  const signOut = async () => {
    if (isFirebaseConfigured && auth) {
      await fbSignOut(auth);
    }
    try {
      localStorage.removeItem(DEV_USER_KEY);
    } catch {
      /* ignore */
    }
    const nextGuest = getOrCreateGuestProfile();
    setUser(nextGuest);
  };

  const updateProfilePreferences = async (
    updates: Partial<Pick<UserProfile, 'researchInterests' | 'preferredDomains' | 'displayName'>>
  ) => {
    if (!user) return;
    const next = { ...user, ...updates };
    setUser(next);
    persistPreferences(user.uid, next);
    if (isGuestProfile(user)) {
      // Guest preferences stay on the guest profile key only.
      persistProfile('guest', { ...next, isDevUser: true });
    } else if (user.isDevUser) {
      persistProfile('dev', next);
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
