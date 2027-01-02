import { requestJson } from './literatureApi';
import type { EvidenceRecord } from '../session/types';

export async function rankEvidence(question: string, evidence: EvidenceRecord[], signal: AbortSignal) {
  const citations = evidence.filter((item) => item.excerpt && item.sourceUrl && item.validationStatus !== 'rejected')
    .slice(0, 12).map((item) => ({ id: item.id, excerpt: item.excerpt!.slice(0, 800) }));
  if (!citations.length) return { ids: [], status: 'no_match' };
  const { body } = await requestJson('/api/v1/assistant/evidence', {
    method: 'POST', body: { question, citations }, signal, timeoutMs: 45_000,
  });
  if (!body || typeof body !== 'object' || !('status' in body) || !('citationIds' in body) || !Array.isArray(body.citationIds)) {
    return { ids: [], status: 'unavailable' };
  }
  const allowed = new Set(citations.map(({ id }) => id));
  const ids = body.citationIds.filter((id): id is string => typeof id === 'string' && allowed.has(id)).slice(0, 4);
  return { ids, status: typeof body.status === 'string' ? body.status : 'unavailable' };
}

export async function getAssistantStatus(signal: AbortSignal) {
  const { body } = await requestJson('/api/v1/assistant/status', { method: 'GET', signal, timeoutMs: 5_000 });
  if (!body || typeof body !== 'object' || !('available' in body) || !('provider' in body) || !('model' in body)) {
    throw new Error('Assistant status is unavailable.');
  }
  return {
    available: body.available === true,
    provider: body.provider === 'ollama' ? 'ollama' : body.provider === 'configured' ? 'configured' : 'local_evidence',
    model: typeof body.model === 'string' ? body.model : null,
  } as const;
}

export async function draftStudyQuestions(
  topic: string, focus: string, citations: { id: string; study: string; title: string; excerpt: string }[],
  existingQuestions: string[], signal: AbortSignal,
) {
  const { body } = await requestJson('/api/v1/assistant/study-questions', {
    method: 'POST', body: { topic, focus, citations, existingQuestions }, signal, timeoutMs: 52_000,
  });
  if (!body || typeof body !== 'object' || !('questions' in body) || !Array.isArray(body.questions)) return [];
  const allowed = new Map(citations.map(({ id, study }) => [id, study]));
  return body.questions.slice(0, 2).flatMap((item: unknown) => {
    if (!item || typeof item !== 'object' || !('question' in item) || !('citationIds' in item) ||
        typeof item.question !== 'string' || !Array.isArray(item.citationIds)) return [];
    const question = item.question.trim();
    if (question.length < 20 || question.length > 190 || !question.endsWith('?')) return [];
    if (!item.citationIds.every((id): id is string => typeof id === 'string' && allowed.has(id))) return [];
    const ids = [...new Set(item.citationIds)];
    if (ids.length !== item.citationIds.length) return [];
    if (ids.length < 2 || ids.length > 3 || new Set(ids.map((id) => allowed.get(id))).size !== ids.length) return [];
    return [{ question, ids }];
  });
}
