import type {
  Author,
  CorpusPaper,
  ProviderId,
  ProviderRunStatus,
  RelevanceCategory,
} from './session/types';

export const PROVIDER_LABELS: Record<ProviderId, string> = {
  openalex: 'OpenAlex',
  crossref: 'Crossref',
  semantic_scholar: 'Semantic Scholar',
  arxiv: 'arXiv',
  pubmed: 'PubMed',
  europe_pmc: 'Europe PMC',
  unpaywall: 'Unpaywall',
};

export const RELEVANCE_TONES: Record<RelevanceCategory, string> = {
  highly_relevant: 'border-success/25 bg-success-soft text-success',
  relevant: 'border-primary/25 bg-primary-soft text-primary-dark',
  partially_relevant: 'border-warning/25 bg-warning-soft text-warning',
  weakly_relevant: 'border-line bg-canvas text-muted',
};

export const PROVIDER_STATUS_COPY: Record<
  ProviderRunStatus,
  { label: string; tone: string }
> = {
  ok: { label: 'OK', tone: 'border-success/25 bg-success-soft text-success' },
  partial: {
    label: 'Partial',
    tone: 'border-warning/25 bg-warning-soft text-warning',
  },
  error: {
    label: 'Error',
    tone: 'border-danger/25 bg-danger-soft text-danger',
  },
  timeout: {
    label: 'Timed out',
    tone: 'border-warning/25 bg-warning-soft text-warning',
  },
  rate_limited: {
    label: 'Rate limited',
    tone: 'border-warning/25 bg-warning-soft text-warning',
  },
  cancelled: {
    label: 'Cancelled',
    tone: 'border-line bg-canvas text-muted',
  },
  skipped: {
    label: 'Skipped',
    tone: 'border-line bg-canvas text-muted',
  },
  not_configured: {
    label: 'Not configured',
    tone: 'border-line bg-canvas text-muted',
  },
};

export function providerLabel(id: string): string {
  return PROVIDER_LABELS[id as ProviderId] ?? id;
}

export function formatAuthors(authors: Author[], max = 3): string {
  const names = authors.map((author) => author.name).filter(Boolean);
  if (names.length === 0) return 'Authors not reported';
  if (names.length <= max) return names.join(', ');
  return `${names.slice(0, max).join(', ')} et al.`;
}

export function formatAuthorList(authors: Author[]): string {
  const names = authors.map((author) => author.name).filter(Boolean);
  return names.length > 0 ? names.join(', ') : 'Authors not reported';
}

export function formatScore(score: number): string {
  return Number.isInteger(score) ? String(score) : score.toFixed(1);
}

export function truncateText(text: string, maxLength: number): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength).trimEnd()}…`;
}

export function doiUrl(doi: string): string {
  return `https://doi.org/${doi}`;
}

export interface AccessFact {
  label: string;
  tone: string;
}

/**
 * Builds honest access indicators. A PDF link alone never implies verified
 * open access, and full text is never marked as retrieved in Phase 2.
 */
export function accessFacts(paper: CorpusPaper): AccessFact[] {
  const facts: AccessFact[] = [];
  facts.push({
    label: paper.access.abstractAvailable
      ? 'Abstract available'
      : 'Metadata only',
    tone: paper.access.abstractAvailable
      ? 'border-primary/20 bg-primary-soft text-primary-dark'
      : 'border-line bg-canvas text-muted',
  });
  if (paper.access.verifiedOpenAccess === true) {
    facts.push({
      label: 'Verified open access',
      tone: 'border-success/25 bg-success-soft text-success',
    });
  } else if (paper.access.verifiedOpenAccess === false) {
    facts.push({
      label: 'Closed access (provider claim)',
      tone: 'border-line bg-canvas text-muted',
    });
  } else {
    facts.push({
      label: 'Open access not verified',
      tone: 'border-line bg-canvas text-muted',
    });
  }
  if (paper.access.pdfUrl && paper.access.verifiedOpenAccess !== true) {
    facts.push({
      label: 'PDF link present (OA unverified)',
      tone: 'border-warning/20 bg-warning-soft text-warning',
    });
  }
  return facts;
}

/** True when the paper has any landing page, PDF or provider record URL. */
export function hasAnySourceLink(paper: CorpusPaper): boolean {
  return Boolean(
    paper.access.landingPageUrl ||
      paper.access.pdfUrl ||
      paper.doi ||
      paper.providerRecords.some((record) => record.recordUrl)
  );
}
