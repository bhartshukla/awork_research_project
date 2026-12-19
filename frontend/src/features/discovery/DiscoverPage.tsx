import { useState } from 'react';
import {
  BookmarkPlus,
  Compass,
  Copy,
  ExternalLink,
  FileText,
  Search,
} from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { createGuestRepository, localId, localTimestampFields } from '../../services/guestWorkspace';
import { useToast } from '../../context/ToastContext';
import type { NormalizedPaper, SavedPaper, SearchResponse } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/feedback/States';

const PROVIDERS = [
  { id: 'openalex', label: 'OpenAlex' },
  { id: 'semantic_scholar', label: 'Semantic Scholar' },
  { id: 'crossref', label: 'Crossref' },
  { id: 'arxiv', label: 'arXiv' },
];

const SUGGESTIONS = [
  'retrieval augmented generation',
  'transformer efficiency attention',
  'federated learning healthcare',
  'climate change machine learning',
];

const SOURCE_LABELS: Record<string, string> = {
  openalex: 'OpenAlex',
  semantic_scholar: 'Semantic Scholar',
  crossref: 'Crossref',
  arxiv: 'arXiv',
};

function formatSource(source: string | null | undefined): string {
  if (!source) return 'Unknown source';
  const key = source.toLowerCase().trim();
  return SOURCE_LABELS[key] || source;
}

function loadSearchHistory(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem('awork_search_history') || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, 6);
  } catch {
    return [];
  }
}

const paperRepo = createGuestRepository<SavedPaper>({
  store: 'papers',
  endpoint: '/papers',
  makeLocal: (payload) => ({
    ...(payload as unknown as SavedPaper),
    id: localId('paper'),
    userId: 'guest-local',
    ...localTimestampFields(),
  }),
});

export function DiscoverPage() {
  const { showToast } = useToast();
  const [query, setQuery] = useState('');
  const [selectedProviders, setSelectedProviders] = useState<string[]>([
    'openalex',
    'semantic_scholar',
    'crossref',
    'arxiv',
  ]);
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');
  const [author, setAuthor] = useState('');
  const [openAccess, setOpenAccess] = useState(false);
  const [sort, setSort] = useState<'relevance' | 'year_desc' | 'citations_desc'>('relevance');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<SearchResponse | null>(null);
  const [detailPaper, setDetailPaper] = useState<NormalizedPaper | null>(null);
  const [history, setHistory] = useState<string[]>(() => loadSearchHistory());

  const pageHasMore = Boolean(data && (data.has_more || data.page * data.page_size < data.total));

  const toggleProvider = (id: string) => {
    setSelectedProviders((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((p) => p !== id) : prev) : [...prev, id]
    );
  };

  const runSearch = async (searchQuery = query, targetPage = 1) => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      showToast('Enter at least 2 characters to search', 'info');
      return;
    }
    setLoading(true);
    setError(null);
    setPage(targetPage);

    const nextHistory = [q, ...history.filter((h) => h !== q)].slice(0, 6);
    setHistory(nextHistory);
    try {
      localStorage.setItem('awork_search_history', JSON.stringify(nextHistory));
    } catch {
      /* ignore storage quota errors */
    }

    try {
      const res = await api.get<SearchResponse>('/research/search', {
        params: {
          q,
          providers: selectedProviders.join(','),
          year_from: yearFrom ? Number(yearFrom) : undefined,
          year_to: yearTo ? Number(yearTo) : undefined,
          author: author.trim() || undefined,
          open_access: openAccess,
          sort,
          page: targetPage,
          page_size: 10,
        },
      });
      setData(res.data);
    } catch (err) {
      setError(extractApiError(err, 'Academic search failed'));
    } finally {
      setLoading(false);
    }
  };

  const handleSavePaper = async (paper: NormalizedPaper) => {
    try {
      await paperRepo.create({
        title: paper.title,
        abstract: paper.abstract,
        authors: paper.authors,
        publication_year: paper.publication_year,
        doi: paper.doi,
        source: paper.source,
        journal: paper.journal,
        citation_count: paper.citation_count,
        url: paper.url,
        pdf_url: paper.pdf_url,
        is_open_access: paper.is_open_access,
        topics: paper.topics,
      });
      showToast('Paper saved to your library', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to save paper'), 'error');
    }
  };

  const copyDoi = async (doi: string) => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(doi);
      showToast(`Copied DOI: ${doi}`, 'info');
    } catch {
      showToast('Unable to copy DOI to the clipboard', 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Discover Academic Papers"
        description="Search OpenAlex, Semantic Scholar, Crossref, and arXiv with automatic DOI deduplication."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Discover Papers' }]}
      />

      <Card className="mb-6">
        <CardContent className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch(query, 1);
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                aria-label="Search academic papers"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search papers by title, topic, DOI, or keyword..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <Button type="submit" size="lg" loading={loading}>
              Search Papers
            </Button>
          </form>

          {/* Suggestions & History */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-slate-500">Try:</span>
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setQuery(s);
                  runSearch(s, 1);
                }}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-600 hover:border-blue-400 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
              >
                {s}
              </button>
            ))}
            {history.length > 0 && (
              <>
                <span className="ml-2 font-medium text-slate-500">Recent:</span>
                {history.slice(0, 3).map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => {
                      setQuery(h);
                      runSearch(h, 1);
                    }}
                    className="rounded-full border border-blue-200 bg-blue-50/60 px-2.5 py-1 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300 cursor-pointer"
                  >
                    {h}
                  </button>
                ))}
              </>
            )}
          </div>

          {/* Filters */}
          <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-5 dark:border-slate-800">
            <Input
              label="Year From"
              type="number"
              placeholder="2020"
              value={yearFrom}
              onChange={(e) => setYearFrom(e.target.value)}
            />
            <Input
              label="Year To"
              type="number"
              placeholder="2026"
              value={yearTo}
              onChange={(e) => setYearTo(e.target.value)}
            />
            <Input
              label="Author Filter"
              placeholder="e.g., Vaswani"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
            />
            <Select label="Sort By" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
              <option value="relevance">Relevance</option>
              <option value="year_desc">Newest Year</option>
              <option value="citations_desc">Most Cited</option>
            </Select>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={openAccess}
                  onChange={(e) => setOpenAccess(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700"
                />
                Open Access Only
              </label>
            </div>
          </div>

          {/* Providers */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-medium text-slate-500">Providers:</span>
            {PROVIDERS.map((p) => (
              <label key={p.id} className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedProviders.includes(p.id)}
                  onChange={() => toggleProvider(p.id)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-blue-700"
                />
                <span>{p.label}</span>
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      {data && data.provider_errors.length > 0 && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          Some providers returned partial errors (results from other providers are shown):{' '}
          {data.provider_errors.map((e) => `${e.provider} (${e.message})`).join('; ')}
        </div>
      )}

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => runSearch(query, page)} />
      ) : !data ? (
        <EmptyState
          icon={<Compass className="h-6 w-6" />}
          title="Start your literature search"
          description="Query OpenAlex, Semantic Scholar, Crossref, and arXiv above to discover peer-reviewed papers and preprints."
        />
      ) : data.results.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No papers found"
          description="Try broadening your search terms or clearing year/author filters."
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              Showing {data.results.length} deduplicated results · Page {data.page}
              {pageHasMore ? '' : ' · Last page'}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={data.page <= 1}
                onClick={() => runSearch(query, data.page - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!pageHasMore}
                onClick={() => runSearch(query, data.page + 1)}
              >
                Next
              </Button>
            </div>
          </div>

          {data.results.map((paper) => (
            <Card key={paper.id}>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="blue">{formatSource(paper.source)}</Badge>
                  {paper.publication_year && <Badge variant="neutral">{paper.publication_year}</Badge>}
                  {paper.is_open_access && <Badge variant="green">Open Access</Badge>}
                  {paper.citation_count !== null && (
                    <Badge variant="neutral">{paper.citation_count} citations</Badge>
                  )}
                </div>

                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {paper.title}
                </h2>

                <p className="text-xs text-slate-500">
                  {paper.authors.length > 0 ? paper.authors.slice(0, 6).join(', ') : 'Authors unavailable'}
                  {paper.journal ? ` · ${paper.journal}` : ''}
                </p>

                {paper.abstract && (
                  <p className="line-clamp-3 text-sm text-slate-600 dark:text-slate-300">
                    {paper.abstract}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button size="sm" variant="primary" icon={<BookmarkPlus className="h-3.5 w-3.5" />} onClick={() => handleSavePaper(paper)}>
                    Save Paper
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setDetailPaper(paper)}>
                    View Details
                  </Button>
                  {paper.doi && (
                    <Button size="sm" variant="ghost" icon={<Copy className="h-3.5 w-3.5" />} onClick={() => copyDoi(paper.doi!)}>
                      Copy DOI
                    </Button>
                  )}
                  {paper.url && (
                    <a href={paper.url} target="_blank" rel="noreferrer">
                      <Button size="sm" variant="ghost" icon={<ExternalLink className="h-3.5 w-3.5" />}>
                        Source
                      </Button>
                    </a>
                  )}
                  {paper.pdf_url && (
                    <a href={paper.pdf_url} target="_blank" rel="noreferrer">
                      <Button size="sm" variant="ghost" icon={<FileText className="h-3.5 w-3.5" />}>
                        PDF
                      </Button>
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(detailPaper)}
        onClose={() => setDetailPaper(null)}
        title={detailPaper?.title || 'Paper Details'}
        maxWidth="max-w-2xl"
      >
        {detailPaper && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <Badge variant="blue">{formatSource(detailPaper.source)}</Badge>
              {detailPaper.publication_year && <Badge>{detailPaper.publication_year}</Badge>}
              {detailPaper.doi && <Badge variant="neutral">DOI: {detailPaper.doi}</Badge>}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Authors</p>
              <p className="mt-1">{detailPaper.authors.join(', ') || 'Unavailable'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Abstract</p>
              <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                {detailPaper.abstract || 'No abstract provided by this source.'}
              </p>
            </div>
            {detailPaper.topics.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">Topics</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {detailPaper.topics.map((t) => (
                    <Badge key={t}>{t}</Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

