import axios from 'axios';
import { auth, isFirebaseConfigured } from '../integrations/firebase/config';
import { DEV_USER_KEY, GUEST_USER_KEY, getActiveScope } from './guestIdentity';
import type {
  CreateGapReportPayload,
  CreateReportResponse,
  GapAnalysisRequest,
  GapAnalysisResponse,
  GapAnalysisStatus,
  GapAnalysisSummary,
  GapProviderHealth,
  GapSupportingEvidence,
  SaveFindingsResponse,
  SaveGapFindingsPayload,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

function safeTokenPart(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(/[\r\n]/g, ' ').trim();
  return cleaned || fallback;
}

function storedProfile(key: string): Partial<{ uid: string; email: string; displayName: string }> | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed as Partial<{ uid: string; email: string; displayName: string }>;
  } catch {
    return null;
  }
}

function tokenFromProfile(
  profile: Partial<{ uid: string; email: string; displayName: string }> | null,
  fallbackEmail: string,
  fallbackName: string
): string | null {
  if (!profile) return null;
  const uid = safeTokenPart(profile.uid, '');
  if (!uid) return null;
  const email = safeTokenPart(profile.email, fallbackEmail);
  const name = safeTokenPart(profile.displayName, fallbackName);
  return `dev-local:${uid}:${email}:${name}`;
}

export function getStoredDevToken(): string | null {
  try {
    const scope = getActiveScope();
    const dev = storedProfile(DEV_USER_KEY);
    const guest = storedProfile(GUEST_USER_KEY);
    if (dev && dev.uid === scope) {
      return tokenFromProfile(dev, 'researcher@awork.local', 'Local Researcher');
    }
    if (guest && guest.uid === scope) {
      return tokenFromProfile(guest, 'guest@awork.local', 'Guest Researcher');
    }
    const devToken = tokenFromProfile(dev, 'researcher@awork.local', 'Local Researcher');
    if (devToken) return devToken;
    return tokenFromProfile(guest, 'guest@awork.local', 'Guest Researcher');
  } catch {
    return null;
  }
}

api.interceptors.request.use(async (config) => {
  if (isFirebaseConfigured && auth?.currentUser) {
    const token = await auth.currentUser.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    // Guest-first: signed-out users in a Firebase-configured frontend also use
    // the local guest/dev identity. The backend rejects dev tokens in
    // production or when Firebase Admin is configured, so this cannot bypass
    // production authentication.
    const devToken = getStoredDevToken();
    if (devToken) {
      config.headers.Authorization = `Bearer ${devToken}`;
    }
  }
  return config;
});

export function extractApiError(error: unknown, fallback = 'An unexpected error occurred'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { error?: { message?: string } | string; detail?: unknown; message?: string }
      | undefined;
    if (typeof data?.error === 'string' && data.error) return data.error;
    if (data?.error && typeof data.error === 'object' && data.error.message) return data.error.message;
    if (typeof data?.detail === 'string' && data.detail) return data.detail;
    if (Array.isArray(data?.detail)) {
      const messages = data.detail
        .map((item) =>
          item && typeof item === 'object' && 'msg' in item
            ? String((item as { msg?: unknown }).msg ?? '')
            : ''
        )
        .filter(Boolean);
      if (messages.length > 0) return messages.join('; ');
    }
    if (typeof data?.message === 'string' && data.message) return data.message;
    if (!error.response) return 'Unable to reach the backend service. Check that it is running and try again.';
    return error.message || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

// ---------------------------------------------------------------------------
// Phase 6A: Research Gap Explorer API
// ---------------------------------------------------------------------------

export async function getGapProviderHealth(probe = false): Promise<GapProviderHealth> {
  const response = await api.get<GapProviderHealth>('/gap-explorer/providers/health', {
    params: probe ? { probe: true } : undefined,
  });
  return response.data;
}

export async function startGapAnalysis(
  payload: GapAnalysisRequest
): Promise<GapAnalysisResponse> {
  const response = await api.post<GapAnalysisResponse>('/gap-explorer/analyses', payload);
  return response.data;
}

export async function listGapAnalyses(): Promise<GapAnalysisSummary[]> {
  const response = await api.get<GapAnalysisSummary[]>('/gap-explorer/analyses');
  return response.data;
}

export async function getGapAnalysis(analysisId: string): Promise<GapAnalysisResponse> {
  const response = await api.get<GapAnalysisResponse>(`/gap-explorer/analyses/${analysisId}`);
  return response.data;
}

export async function getGapAnalysisStatus(analysisId: string): Promise<GapAnalysisStatus> {
  const response = await api.get<GapAnalysisStatus>(
    `/gap-explorer/analyses/${analysisId}/status`
  );
  return response.data;
}

export async function getGapSupportingEvidence(
  analysisId: string
): Promise<GapSupportingEvidence> {
  const response = await api.get<GapSupportingEvidence>(
    `/gap-explorer/analyses/${analysisId}/evidence`
  );
  return response.data;
}

export async function refreshGapAnalysis(analysisId: string): Promise<GapAnalysisResponse> {
  const response = await api.post<GapAnalysisResponse>(
    `/gap-explorer/analyses/${analysisId}/refresh`
  );
  return response.data;
}

export async function saveGapFindingsToNotes(
  analysisId: string,
  payload: SaveGapFindingsPayload = {}
): Promise<SaveFindingsResponse> {
  const response = await api.post<SaveFindingsResponse>(
    `/gap-explorer/analyses/${analysisId}/save-notes`,
    payload
  );
  return response.data;
}

export async function createGapReport(
  analysisId: string,
  payload: CreateGapReportPayload = {}
): Promise<CreateReportResponse> {
  const response = await api.post<CreateReportResponse>(
    `/gap-explorer/analyses/${analysisId}/create-report`,
    payload
  );
  return response.data;
}
