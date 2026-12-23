export const ACCESS_LEVEL_LABELS: Record<string, string> = {
  full_text: 'Full text',
  abstract: 'Abstract',
  metadata: 'Metadata',
};

const SECTION_LABELS: Record<string, string> = {
  abstract: 'Abstract',
  limitations: 'Limitations',
  future_scope: 'Future work',
  discussion: 'Discussion',
  conclusions: 'Conclusions',
  results: 'Results',
  methods: 'Methods',
  body: 'Full text',
};

export function accessLabel(level: string | null | undefined): string {
  if (!level) return 'Unknown';
  return ACCESS_LEVEL_LABELS[level] || level.replace(/_/g, ' ');
}

export function sectionLabel(section: string | null | undefined): string {
  if (!section) return 'Unknown section';
  return SECTION_LABELS[section] || section.replace(/_/g, ' ');
}

export function formatProvenanceTime(value: string | null | undefined): string {
  if (!value) return 'Unknown time';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

/** Only allow http(s) links from retrieved provider metadata. */
export function safeExternalUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    /* not a valid absolute URL */
  }
  return null;
}

export function doiUrl(doi: string | null | undefined): string | null {
  if (!doi) return null;
  const trimmed = doi.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return safeExternalUrl(trimmed);
  return safeExternalUrl(`https://doi.org/${encodeURI(trimmed)}`);
}

export function formatYear(value: number | null | undefined): string {
  return value != null ? String(value) : 'Year not available';
}

export function formatAuthors(authors: string[]): string {
  if (!authors || authors.length === 0) return 'Authors not available';
  if (authors.length <= 6) return authors.join(', ');
  return `${authors.slice(0, 6).join(', ')}, et al.`;
}
