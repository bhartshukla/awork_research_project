import type { ResearchRequest } from '../../types';

export interface ResearchFormState {
  topic: string;
  researchQuestion: string;
  domain: string;
  keywords: string;
  yearFrom: string;
  yearTo: string;
  maxPapers: string;
  includeFullText: boolean;
  useAi: boolean;
}

export const EMPTY_RESEARCH_FORM: ResearchFormState = {
  topic: '',
  researchQuestion: '',
  domain: '',
  keywords: '',
  yearFrom: '',
  yearTo: '',
  maxPapers: '12',
  includeFullText: true,
  useAi: false,
};

export function validateResearchForm(form: ResearchFormState): string | null {
  const topic = form.topic.trim();
  if (topic.length < 3) return 'Enter a research topic of at least 3 characters.';
  if (topic.length > 300) return 'Research topic must be 300 characters or fewer.';
  if (form.researchQuestion.trim().length > 1000) {
    return 'Research question must be 1000 characters or fewer.';
  }
  if (form.domain.trim().length > 120) return 'Academic discipline must be 120 characters or fewer.';
  const keywords = form.keywords
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (keywords.length > 20) return 'Enter at most 20 keywords.';

  const parseYear = (value: string, label: string): number | null | string => {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const parsed = Number(trimmed);
    if (!Number.isInteger(parsed) || parsed < 1800 || parsed > 2100) {
      return `${label} must be a whole year between 1800 and 2100.`;
    }
    return parsed;
  };
  const from = parseYear(form.yearFrom, 'Year from');
  if (typeof from === 'string') return from;
  const to = parseYear(form.yearTo, 'Year to');
  if (typeof to === 'string') return to;
  if (from !== null && to !== null && from > to) {
    return 'Year from must be less than or equal to Year to.';
  }

  const maxPapers = Number(form.maxPapers || 12);
  if (!Number.isFinite(maxPapers) || maxPapers < 1 || maxPapers > 25) {
    return 'Maximum papers must be between 1 and 25.';
  }
  return null;
}

export function buildResearchRequest(form: ResearchFormState): ResearchRequest {
  const keywords = form.keywords
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 20);
  const yearFrom = form.yearFrom.trim() ? Number(form.yearFrom) : null;
  const yearTo = form.yearTo.trim() ? Number(form.yearTo) : null;
  const maxPapers = Math.min(25, Math.max(1, Math.floor(Number(form.maxPapers || 12))));
  return {
    topic: form.topic.trim(),
    research_question: form.researchQuestion.trim() || null,
    domain: form.domain.trim() || null,
    keywords,
    year_from: yearFrom,
    year_to: yearTo,
    max_papers: maxPapers,
    include_full_text: form.includeFullText,
    use_ai: form.useAi,
  };
}
