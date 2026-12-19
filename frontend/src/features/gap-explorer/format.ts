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
