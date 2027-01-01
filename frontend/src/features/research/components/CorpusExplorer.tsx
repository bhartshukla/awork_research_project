import { externalUrl } from './analysisHelpers';
import { useMemo, useState } from 'react';

import { formatDateTime } from '../../../utils/format';
import {
  accessFacts,
  doiUrl,
  formatAuthors,
  formatScore,
  providerLabel,
  PROVIDER_LABELS,
  RELEVANCE_TONES,
  truncateText,
} from '../corpusFormat';
import type {
  CorpusPaper,
  ProviderId,
  RelevanceCategory,
  ResearchCorpus,
  ResearchSession,
} from '../session/types';
import { PaperDetailDialog } from './PaperDetailDialog';

type AccessFilter = 'all' | 'verified_oa' | 'abstract' | 'metadata_only';
type SortOption =
  | 'relevance'
  | 'year_desc'
  | 'year_asc'
  | 'title_asc'
  | 'citations_desc';

const CATEGORY_OPTIONS: Array<{ value: RelevanceCategory; label: string }> = [
  { value: 'highly_relevant', label: 'Highly Relevant' },
  { value: 'relevant', label: 'Relevant' },
  { value: 'partially_relevant', label: 'Partially Relevant' },
  { value: 'weakly_relevant', label: 'Weakly Relevant' },
];

const PROVIDER_ORDER = Object.keys(PROVIDER_LABELS) as ProviderId[];

function paperMatchesText(paper: CorpusPaper, query: string): boolean {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .map((term) => term.trim())
    .filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = [
    paper.title,
    paper.abstract ?? '',
    paper.venue ?? '',
    paper.doi ?? '',
    paper.pmid ?? '',
    paper.arxivId ?? '',
    ...paper.authors.map((author) => author.name),
    ...paper.keywords,
    ...paper.concepts,
  ]
    .join(' ')
    .toLowerCase();
  return terms.every((term) => haystack.includes(term));
}

function compareRelevance(a: CorpusPaper, b: CorpusPaper): number {
  if (b.relevance.score !== a.relevance.score) {
    return b.relevance.score - a.relevance.score;
  }
  const yearDiff = (b.year ?? -1) - (a.year ?? -1);
  if (yearDiff !== 0) return yearDiff;
  const titleDiff = a.title.localeCompare(b.title);
  if (titleDiff !== 0) return titleDiff;
  return a.id.localeCompare(b.id);
}

function sortPapers(papers: CorpusPaper[], sort: SortOption): CorpusPaper[] {
  const list = [...papers];
  switch (sort) {
    case 'year_desc':
      return list.sort(
        (a, b) =>
          (b.year ?? -1) - (a.year ?? -1) || compareRelevance(a, b)
      );
    case 'year_asc':
      return list.sort((a, b) => {
        if (a.year === null && b.year === null) return compareRelevance(a, b);
        if (a.year === null) return 1;
        if (b.year === null) return -1;
        return a.year - b.year || compareRelevance(a, b);
      });
    case 'title_asc':
      return list.sort(
        (a, b) => a.title.localeCompare(b.title) || compareRelevance(a, b)
      );
    case 'citations_desc':
      return list.sort(
        (a, b) =>
          (b.metrics.citedByCount ?? -1) - (a.metrics.citedByCount ?? -1) ||
          compareRelevance(a, b)
      );
    case 'relevance':
    default:
      return list.sort(compareRelevance);
  }
}

export function CorpusExplorer({ corpus, openTexts }: { corpus: ResearchCorpus; openTexts?: ResearchSession['openTexts'] }) {
  const [query, setQuery] = useState('');
  const [provider, setProvider] = useState<'all' | ProviderId>('all');
  const [category, setCategory] = useState<'all' | RelevanceCategory>('all');
  const [access, setAccess] = useState<AccessFilter>('all');
  const [year, setYear] = useState('');
  const [subject, setSubject] = useState('');
  const [sort, setSort] = useState<SortOption>('relevance');
  const [pageSize, setPageSize] = useState(5);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const availableProviders = useMemo(() => {
    const present = new Set<ProviderId>();
    for (const paper of corpus.papers) {
      for (const id of paper.providers) present.add(id);
    }
    return PROVIDER_ORDER.filter((id) => present.has(id));
  }, [corpus.papers]);
  const years = useMemo(() => [...new Set(corpus.papers.flatMap(({ year }) => year ? [year] : []))]
    .sort((a, b) => b - a), [corpus.papers]);
  const subjects = useMemo(() => [...new Set(corpus.papers.flatMap(({ concepts }) =>
    concepts.map((concept) => concept.toLocaleLowerCase())))]
    .sort((a, b) => a.localeCompare(b)), [corpus.papers]);

  const filtered = useMemo(() => {
    const matches = corpus.papers.filter((paper) => {
      if (!paperMatchesText(paper, query)) return false;
      if (provider !== 'all' && !paper.providers.includes(provider)) return false;
      if (category !== 'all' && paper.relevance.category !== category) {
        return false;
      }
      if (access === 'verified_oa' && paper.access.verifiedOpenAccess !== true) {
        return false;
      }
      if (access === 'abstract' && !paper.access.abstractAvailable) {
        return false;
      }
      if (access === 'metadata_only' && paper.access.abstractAvailable) {
        return false;
      }
      if (year && String(paper.year) !== year) return false;
      if (subject && !paper.concepts.some((concept) => concept.toLocaleLowerCase() === subject)) return false;
      return true;
    });
    return sortPapers(matches, sort);
  }, [corpus.papers, query, provider, category, access, year, subject, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const visiblePapers = filtered.slice(startIndex, startIndex + pageSize);
  const selectedPaper =
    selectedId === null
      ? null
      : corpus.papers.find((paper) => paper.id === selectedId) ?? null;
  const hasActiveFilters =
    query.trim().length > 0 ||
    provider !== 'all' ||
    category !== 'all' ||
    access !== 'all' ||
    year !== '' ||
    subject !== '' ||
    sort !== 'relevance';

  function resetFilters() {
    setQuery('');
    setProvider('all');
    setCategory('all');
    setAccess('all');
    setYear('');
    setSubject('');
    setSort('relevance');
    setPage(1);
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-ink">Literature in the shared corpus</h3>
          <p className="mt-1 text-sm leading-6 text-muted">
            Explore the normalized, deduplicated and ranked papers. Relevance
            is deterministic and explainable; citation counts and recency do
            not drive the score.
          </p>
        </div>
      </div>

      <div
        className="mt-4 grid gap-3 rounded-md bg-canvas p-3 sm:grid-cols-2 lg:grid-cols-5"
        role="search"
        aria-label="Filter and sort corpus papers"
      >
        <div className="sm:col-span-2 lg:col-span-2">
          <label htmlFor="corpus-search" className="field-label">
            Search corpus
          </label>
          <input
            id="corpus-search"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            className="field-input mt-1"
            placeholder="Title, author, abstract, DOI or keyword"
          />
        </div>
        <div>
          <label htmlFor="corpus-provider" className="field-label">
            Provider
          </label>
          <select
            id="corpus-provider"
            value={provider}
            onChange={(event) => {
              setProvider(event.target.value as 'all' | ProviderId);
              setPage(1);
            }}
            className="field-input mt-1"
          >
            <option value="all">All providers</option>
            {availableProviders.map((id) => (
              <option key={id} value={id}>
                {PROVIDER_LABELS[id]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="corpus-category" className="field-label">
            Relevance
          </label>
          <select
            id="corpus-category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value as 'all' | RelevanceCategory);
              setPage(1);
            }}
            className="field-input mt-1"
          >
            <option value="all">All relevance levels</option>
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="corpus-access" className="field-label">
            Access status
          </label>
          <select
            id="corpus-access"
            value={access}
            onChange={(event) => {
              setAccess(event.target.value as AccessFilter);
              setPage(1);
            }}
            className="field-input mt-1"
          >
            <option value="all">All access statuses</option>
            <option value="verified_oa">Verified open access</option>
            <option value="abstract">Abstract available</option>
            <option value="metadata_only">Metadata only (no abstract)</option>
          </select>
        </div>
        <div>
          <label htmlFor="corpus-year" className="field-label">Publication year</label>
          <select id="corpus-year" value={year} className="field-input mt-1"
            onChange={(event) => { setYear(event.target.value); setPage(1); }}>
            <option value="">All years</option>
            {years.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="corpus-subject" className="field-label">Provider subject</label>
          <select id="corpus-subject" value={subject} className="field-input mt-1"
            onChange={(event) => { setSubject(event.target.value); setPage(1); }}>
            <option value="">All subjects</option>
            {subjects.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="corpus-sort" className="field-label">
            Sort by
          </label>
          <select
            id="corpus-sort"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as SortOption);
              setPage(1);
            }}
            className="field-input mt-1"
          >
            <option value="relevance">Relevance (highest first)</option>
            <option value="year_desc">Year (newest first)</option>
            <option value="year_asc">Year (oldest first)</option>
            <option value="title_asc">Title (A–Z)</option>
            <option value="citations_desc">
              Citations (provider-reported, highest first)
            </option>
          </select>
        </div>
        <div>
          <label htmlFor="corpus-page-size" className="field-label">
            Per page
          </label>
          <select
            id="corpus-page-size"
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value));
              setPage(1);
            }}
            className="field-input mt-1"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
          </select>
        </div>
        <div className="flex items-end sm:col-span-2 lg:col-span-2">
          {hasActiveFilters && (
            <button type="button" className="btn-secondary" onClick={resetFilters}>
              Clear search and filters
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <p role="status" aria-live="polite">
          {filtered.length === 0
            ? 'No papers match the current search and filters.'
            : `Showing ${startIndex + 1}–${startIndex + visiblePapers.length} of ${filtered.length} matching papers (${corpus.papers.length} in corpus).`}
        </p>
        <p>Sorted by {sort === 'relevance' ? 'relevance (highest first)' : 'your selected order'}.</p>
      </div>

      {visiblePapers.length === 0 ? (
        <div className="mt-4 rounded-md bg-canvas p-5 text-sm leading-6 text-muted">
          <p className="font-medium text-ink">
            {corpus.papers.length === 0
              ? 'No papers were returned for this topic by the configured providers.'
              : 'No papers match the current search and filters.'}
          </p>
          <p className="mt-1">
            {corpus.papers.length === 0
              ? 'Try broadening the topic or checking provider warnings above. No paper records are fabricated to fill the corpus.'
              : 'Adjust or clear the filters to see papers from the stored corpus.'}
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-4">
          {visiblePapers.map((paper) => (
            <li key={paper.id}>
              <article
                aria-labelledby={`paper-title-${paper.id}`}
                className="rounded-lg bg-surface p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h4
                    id={`paper-title-${paper.id}`}
                    className="min-w-0 flex-1 break-words text-base font-bold leading-6 text-ink"
                  >
                    {paper.title}
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${RELEVANCE_TONES[paper.relevance.category]}`}
                    >
                      {paper.relevance.label} ·{' '}
                      {formatScore(paper.relevance.score)}
                    </span>
                    {paper.isPreprint && (
                      <span className="inline-flex items-center rounded-full bg-warning-soft px-2 py-0.5 text-xs font-medium text-warning">
                        Preprint
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-1.5 text-sm leading-6 text-muted">
                  {formatAuthors(paper.authors)} ·{' '}
                  {paper.year ?? 'Year not reported'} ·{' '}
                  {paper.venue ?? 'Venue not reported'}
                </p>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {accessFacts(paper).map((fact) => (
                    <span
                      key={fact.label}
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${fact.tone}`}
                    >
                      {fact.label}
                    </span>
                  ))}
                </div>

                <p className="mt-3 text-sm leading-6 text-ink">
                  {paper.abstract
                    ? truncateText(paper.abstract, 320)
                    : 'No abstract available from the retrieved providers.'}
                </p>

                <p className="mt-2 text-xs leading-5 text-muted">
                  <span className="font-medium text-ink">DOI:</span>{' '}
                  {paper.doi ?? 'Not reported'} ·{' '}
                  <span className="font-medium text-ink">Providers:</span>{' '}
                  {paper.providers.length > 0
                    ? paper.providers.map(providerLabel).join(', ')
                    : 'Not reported'}
                  {paper.dedup.merged
                    ? ` · Merged from ${paper.dedup.mergedRecordCount} provider records`
                    : ''}
                </p>

                <p className="mt-1 text-xs leading-5 text-muted">
                  <span className="font-medium text-ink">Why relevant:</span>{' '}
                  {paper.relevance.explanation}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="btn-primary"
                    aria-label={`View details for ${paper.title}`}
                    onClick={() => setSelectedId(paper.id)}
                  >
                    View details
                  </button>
                  {paper.access.landingPageUrl && (
                    <a
                      href={externalUrl(paper.access.landingPageUrl) ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary no-underline"
                    >
                      Landing page
                    </a>
                  )}
                  {paper.access.pdfUrl && (
                    <a
                      href={externalUrl(paper.access.pdfUrl) ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary no-underline"
                    >
                      PDF link
                    </a>
                  )}
                  {paper.doi && (
                    <a
                      href={doiUrl(paper.doi)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary no-underline"
                    >
                      DOI
                    </a>
                  )}
                  <span className="text-xs text-muted">
                    Retrieved {formatDateTime(paper.processing.normalizedAt)}
                  </span>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      {filtered.length > pageSize && (
        <nav
          aria-label="Corpus pagination"
          className="mt-4 flex flex-wrap items-center justify-between gap-3"
        >
          <button
            type="button"
            className="btn-secondary"
            disabled={currentPage <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous page
          </button>
          <span className="text-xs text-muted">
            Page {currentPage} of {totalPages}
          </span>
          <button
            type="button"
            className="btn-secondary"
            disabled={currentPage >= totalPages}
            onClick={() =>
              setPage((current) => Math.min(totalPages, current + 1))
            }
          >
            Next page
          </button>
        </nav>
      )}

      {selectedPaper && (
        <PaperDetailDialog
          paper={selectedPaper}
          openText={openTexts?.[selectedPaper.id]}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
