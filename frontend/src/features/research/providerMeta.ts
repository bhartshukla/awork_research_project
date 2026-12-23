export const PROVIDER_NAMES: Record<string, string> = {
  openalex: 'OpenAlex',
  semantic_scholar: 'Semantic Scholar',
  crossref: 'Crossref',
  arxiv: 'arXiv',
  europe_pmc: 'Europe PMC',
  pubmed: 'PubMed',
  core: 'CORE',
  doaj: 'DOAJ',
  unpaywall: 'Unpaywall',
};

export function providerName(id: string): string {
  return PROVIDER_NAMES[id] || id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function providerStateLabel(provider: { id: string; state: string; state_label?: string }): string {
  if (provider.state_label) return provider.state_label;
  return provider.state.replace(/_/g, ' ');
}

export function providerStateVariant(
  state: string
): 'green' | 'amber' | 'red' | 'neutral' | 'blue' {
  switch (state) {
    case 'available':
      return 'green';
    case 'rate_limited':
    case 'temporarily_unavailable':
    case 'partial_results':
      return 'amber';
    case 'request_failed':
      return 'red';
    case 'no_results':
      return 'blue';
    default:
      return 'neutral';
  }
}

export function analysisLevelLabel(level: string): string {
  if (level === 'full_text') return 'Full text analysed';
  if (level === 'abstract') return 'Abstract analysed';
  return 'Metadata only';
}

export function fullTextStatusLabel(status: string): string {
  return status.replace(/_/g, ' ');
}

export function referenceLabel(index: number): string {
  return `R${index + 1}`;
}
