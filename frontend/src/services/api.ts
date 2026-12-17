import axios from 'axios';
import { auth, isFirebaseConfigured } from '../integrations/firebase/config';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

const DEV_USER_KEY = 'awork_dev_user';
const GUEST_USER_KEY = 'awork_guest_user';

export function getStoredDevToken(): string | null {
  try {
    const rawDev = localStorage.getItem(DEV_USER_KEY);
    if (rawDev) {
      const parsed = JSON.parse(rawDev);
      return `dev-local:${parsed.uid}:${parsed.email || 'researcher@awork.local'}:${parsed.displayName || 'Local Researcher'}`;
    }
    const rawGuest = localStorage.getItem(GUEST_USER_KEY);
    if (rawGuest) {
      const parsed = JSON.parse(rawGuest);
      return `dev-local:${parsed.uid}:${parsed.email || 'guest@awork.local'}:${parsed.displayName || 'Guest Researcher'}`;
    }
  } catch {
    /* ignore */
  }
  return null;
}

api.interceptors.request.use(async (config) => {
  if (isFirebaseConfigured && auth?.currentUser) {
    const token = await auth.currentUser.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  } else if (!isFirebaseConfigured) {
    const devToken = getStoredDevToken();
    if (devToken) {
      config.headers.Authorization = `Bearer ${devToken}`;
    }
  }
  return config;
});

export function extractApiError(error: unknown, fallback = 'An unexpected error occurred'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { error?: { message?: string }; detail?: string } | undefined;
    if (data?.error?.message) return data.error.message;
    if (typeof data?.detail === 'string') return data.detail;
    if (error.message) return error.message;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}

