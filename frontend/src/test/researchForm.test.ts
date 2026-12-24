import { describe, expect, it } from 'vitest';
import {
  EMPTY_RESEARCH_FORM,
  buildResearchRequest,
  validateResearchForm,
} from '../features/research/researchFormState';

describe('research form validation', () => {
  it('rejects a missing or too-short topic', () => {
    expect(validateResearchForm(EMPTY_RESEARCH_FORM)).toBe(
      'Enter a research topic of at least 3 characters.'
    );
    expect(
      validateResearchForm({ ...EMPTY_RESEARCH_FORM, topic: ' ab ' })
    ).toBe('Enter a research topic of at least 3 characters.');
  });

  it('rejects reversed years and out-of-range paper counts', () => {
    expect(
      validateResearchForm({
        ...EMPTY_RESEARCH_FORM,
        topic: 'Evidence grounding',
        yearFrom: '2025',
        yearTo: '2020',
      })
    ).toBe('Year from must be less than or equal to Year to.');

    expect(
      validateResearchForm({
        ...EMPTY_RESEARCH_FORM,
        topic: 'Evidence grounding',
        maxPapers: '100',
      })
    ).toBe('Maximum papers must be between 1 and 25.');

    expect(
      validateResearchForm({
        ...EMPTY_RESEARCH_FORM,
        topic: 'Evidence grounding',
        yearFrom: '1700',
      })
    ).toBe('Year from must be a whole year between 1800 and 2100.');
  });

  it('builds a public request without account or workspace fields', () => {
    const request = buildResearchRequest({
      ...EMPTY_RESEARCH_FORM,
      topic: '  Evidence grounding  ',
      researchQuestion: '  How are limitations extracted?  ',
      domain: ' Research Methods ',
      keywords: ' provenance, extraction , , provenance ',
      yearFrom: '2015',
      yearTo: '2025',
      maxPapers: '12',
      includeFullText: false,
    });

    expect(request).toEqual({
      topic: 'Evidence grounding',
      research_question: 'How are limitations extracted?',
      domain: 'Research Methods',
      keywords: ['provenance', 'extraction', 'provenance'],
      year_from: 2015,
      year_to: 2025,
      max_papers: 12,
      include_full_text: false,
    });
    expect(request).not.toHaveProperty('userId');
    expect(request).not.toHaveProperty('projectId');
    expect(request).not.toHaveProperty('use_ai');
  });
});
