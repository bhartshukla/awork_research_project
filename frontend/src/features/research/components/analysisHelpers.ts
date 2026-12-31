import type { CorpusPaper, ResearchSession } from '../session/types';

export type AnalysisUpdate = (update: (current: ResearchSession) => Partial<ResearchSession>, corpus?: ResearchSession['corpus']) => Promise<boolean>;

export function externalUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return ['https:', 'http:'].includes(parsed.protocol) && !parsed.username && !parsed.password ? parsed.href : null;
  } catch {
    return null;
  }
}

export function paperUrl(paper: CorpusPaper): string | null {
  return externalUrl(paper.access.landingPageUrl) ??
    (paper.doi ? externalUrl(`https://doi.org/${paper.doi}`) : null) ??
    paper.providerRecords.map(({ recordUrl }) => externalUrl(recordUrl)).find(Boolean) ?? null;
}

export function downloadText(filename: string, contents: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: `${type};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
