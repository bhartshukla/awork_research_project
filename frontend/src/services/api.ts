import axios from 'axios';
import type {
  ExportFormat,
  PublicResearchJobStart,
  PublicResearchJobStatus,
  ResearchRequest,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

export const RESEARCH_SESSION_HEADER = 'X-Research-Session';

export function isApiNotFound(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404;
}

export function extractApiError(error: unknown, fallback = 'An unexpected error occurred'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { error?: { message?: string } | string; detail?: unknown; message?: string }
      | undefined;
    if (typeof data?.error === 'string' && data.error) return data.error;
    if (data?.error && typeof data.error === 'object' && data.error.message) {
      return data.error.message;
    }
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
    if (!error.response) {
      return 'Unable to reach the research service. Check your connection and try again.';
    }
    if (error.response.status === 429) {
      return 'Too many requests right now. Please wait briefly and try again.';
    }
    return error.message || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export interface ContactMessagePayload {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactMessageResponse {
  id: string;
  status: string;
  message: string;
}

export async function submitContactMessage(
  payload: ContactMessagePayload
): Promise<ContactMessageResponse> {
  const response = await api.post<ContactMessageResponse>('/contact', payload);
  return response.data;
}

export async function startResearchAnalysis(
  payload: ResearchRequest
): Promise<PublicResearchJobStart> {
  const response = await api.post<PublicResearchJobStart>(
    '/research-intelligence/analyses',
    payload
  );
  return response.data;
}

export async function getResearchAnalysis(
  analysisId: string,
  sessionToken: string
): Promise<PublicResearchJobStatus> {
  const response = await api.get<PublicResearchJobStatus>(
    `/research-intelligence/analyses/${encodeURIComponent(analysisId)}`,
    {
      headers: { [RESEARCH_SESSION_HEADER]: sessionToken },
      timeout: 15000,
    }
  );
  return response.data;
}

export async function exportResearchAnalysis(
  analysisId: string,
  sessionToken: string,
  format: ExportFormat
): Promise<Blob> {
  const response = await api.get<Blob>(
    `/research-intelligence/analyses/${encodeURIComponent(analysisId)}/export`,
    {
      params: { format },
      headers: { [RESEARCH_SESSION_HEADER]: sessionToken },
      responseType: 'blob',
      timeout: 60000,
    }
  );
  return response.data;
}
