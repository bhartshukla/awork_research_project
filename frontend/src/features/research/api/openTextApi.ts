import { requestJson } from './literatureApi';
import { readOpenText } from '../session/sessionMigrations';

export async function fetchOpenText(pmcid: string, signal: AbortSignal, timeoutMs?: number) {
  const { body } = await requestJson(`/api/v1/papers/open-text/${encodeURIComponent(pmcid)}`, { method: 'GET', signal, timeoutMs });
  const document = readOpenText(body);
  if (!document || document.pmcid !== pmcid) throw new Error('The open-text record could not be validated.');
  return { ...document, retrievedAt: new Date().toISOString() };
}
