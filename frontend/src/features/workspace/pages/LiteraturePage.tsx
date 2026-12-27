import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Filter,
  FolderPlus,
  GitCompare,
  Search,
  Star,
} from 'lucide-react';
import type { SearchPaperResult, SearchResponse, SavedPaper } from '../../../types/workspace';
import { workspaceApi, workspaceErrorMessage } from '../../../services/workspaceApi';
import { useWorkspace } from '../useWorkspace';
import { useWorkspaceOutlet } from '../useWorkspaceOutlet';
import {
  Alert,
  Badge,
  EmptyState,
  ErrorPanel,
  InlineSpinner,
  Modal,
  PageHeader,
  SectionCard,
} from '../components/WorkspaceUi';

interface ProviderOption {
  id: string;
  name: string;
  description?: string;
  configured?: boolean;
  state?: string;
  state_label?: string;
}

interface LastSearch {
  q: string;
  providers: string;
  year_from?: number;
  year_to?: number;
  author?: string;
  open_access: boolean;
  sort: 'relevance' | 'year_desc' | 'citations_desc';
}

const PAGE_SIZE = 10;

function normalizeTitle(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function findSavedMatch(result: SearchPaperResult, saved: SavedPaper[]): SavedPaper | undefined {
  const doi = result.doi?.trim().toLowerCase();
  const titleKey = normalizeTitle(result.title);
  return saved.find(
    (paper) =>
      (doi && paper.doi?.trim().toLowerCase() === doi) ||
      normalizeTitle(paper.title) === titleKey
  );
}

export function LiteraturePage({
  defaultProjectId,
  embedded = false,
}: {
  defaultProjectId?: string;
  embedded?: boolean;
} = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { setRightPanel } = useWorkspaceOutlet();
  const { projects, papers, savePaper, updatePaper } = useWorkspace();

  const initialQuery = searchParams.get('q') ?? '';
  const [query, setQuery] = useState(initialQuery);
  const [providers, setProviders] = useState<ProviderOption[]>([]);
  const [providerId, setProviderId] = useState('');
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');
  const [author, setAuthor] = useState('');
  const [openAccess, setOpenAccess] = useState(false);
  const [sort, setSort] = useState<'relevance' | 'year_desc' | 'citations_desc'>('relevance');
  const [lastSearch, setLastSearch] = useState<LastSearch | null>(null);
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [page, setPage] = useState(1);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [providerLoadError, setProviderLoadError] = useState<string | null>(null);
  const [targetByResult, setTargetByResult] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [compareList, setCompareList] = useState<SearchPaperResult[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const toggleCompare = (paper: SearchPaperResult) => {
    setCompareList((prev) => {
      if (prev.some((item) => item.id === paper.id)) {
        return prev.filter((item) => item.id !== paper.id);
      }
      if (prev.length >= 3) return prev;
      return [...prev, paper];
    });
  };

  const activeProjects = useMemo(
    () => projects.filter((project) => project.status !== 'Archived'),
    [projects]
  );
  const defaultProject = defaultProjectId
    ? projects.find((project) => project.id === defaultProjectId)
    : undefined;
  const projectOptions = useMemo(
    () =>
      defaultProjectId
        ? projects.filter((project) => project.id === defaultProjectId)
        : activeProjects,
    [activeProjects, defaultProjectId, projects]
  );

  useEffect(() => {
    let alive = true;
    workspaceApi
      .listProviders()
      .then((list) => {
        if (!alive) return;
        setProviders(list);
        setProviderLoadError(null);
      })
      .catch((err) => {
        if (!alive) return;
        setProviders([]);
        setProviderLoadError(workspaceErrorMessage(err, 'Academic sources could not be listed.'));
      });
    return () => {
      alive = false;
    };
  }, []);

  const executeSearch = useCallback(async (search: LastSearch, pageNumber: number) => {
    setSearching(true);
    setError(null);
    setActionMessage(null);
    setActionError(null);
    try {
      const result = await workspaceApi.searchPapers({
        q: search.q,
        providers: search.providers || undefined,
        year_from: search.year_from,
        year_to: search.year_to,
        author: search.author || undefined,
        open_access: search.open_access || undefined,
        sort: search.sort,
        page: pageNumber,
        page_size: PAGE_SIZE,
      });
      setResponse(result);
      setPage(pageNumber);
    } catch (err) {
      setError(workspaceErrorMessage(err, 'Academic search could not be completed.'));
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    const qParam = searchParams.get('q')?.trim() ?? '';
    if (qParam.length >= 2 && !lastSearch) {
      const initial: LastSearch = {
        q: qParam,
        providers: '',
        open_access: false,
        sort: 'relevance',
      };
      setLastSearch(initial);
      void executeSearch(initial, 1);
    }
    // Only run once for an incoming ?q= link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setRightPanel(
      <div className="ws-right-section">
        <div className="ws-eyebrow">Academic sources</div>
        <h2 className="mt-1.5 text-sm font-bold text-[var(--ws-ink)]">Provider status</h2>
        {providerLoadError ? (
          <p className="mt-2 text-[11.5px] leading-relaxed text-[var(--ws-red)]">
            {providerLoadError}
          </p>
        ) : providers.length === 0 ? (
          <p className="mt-2 text-[11.5px] leading-relaxed text-[var(--ws-muted)]">
            Loading configured providers…
          </p>
        ) : (
          <ul className="mt-2.5 space-y-2.5">
            {providers.map((provider) => (
              <li key={provider.id} className="text-[11.5px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--ws-ink-soft)]">{provider.name}</span>
                  <Badge
                    tone={
                      provider.configured === false || provider.state === 'not_configured'
                        ? 'slate'
                        : provider.state === 'available'
                          ? 'green'
                          : 'amber'
                    }
                  >
                    {provider.state_label ||
                      (provider.configured === false ? 'Not configured' : provider.state || 'Ready')}
                  </Badge>
                </div>
                {provider.description && (
                  <p className="mt-0.5 text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
                    {provider.description}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
          Search results come from the live provider adapters. Incomplete provider responses are
          reported per source rather than filled in.
        </p>
      </div>
    );
    return () => setRightPanel(null);
  }, [providers, providerLoadError, setRightPanel]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const q = query.trim();
    if (q.length < 2) {
      setFormError('Enter at least 2 characters to search academic sources.');
      return;
    }
    const from = yearFrom.trim() ? Number(yearFrom) : undefined;
    const to = yearTo.trim() ? Number(yearTo) : undefined;
    if (from !== undefined && (!Number.isInteger(from) || from < 1800 || from > 2100)) {
      setFormError('Year from must be a whole year between 1800 and 2100.');
      return;
    }
    if (to !== undefined && (!Number.isInteger(to) || to < 1800 || to > 2100)) {
      setFormError('Year to must be a whole year between 1800 and 2100.');
      return;
    }
    if (from !== undefined && to !== undefined && from > to) {
      setFormError('Year from cannot be later than year to.');
      return;
    }
    const next: LastSearch = {
      q,
      providers: providerId,
      year_from: from,
      year_to: to,
      author: author.trim() || undefined,
      open_access: openAccess,
      sort,
    };
    setLastSearch(next);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('q', q);
    setSearchParams(nextParams, { replace: true });
    void executeSearch(next, 1);
  };

  const resetFilters = () => {
    setProviderId('');
    setYearFrom('');
    setYearTo('');
    setAuthor('');
    setOpenAccess(false);
    setSort('relevance');
  };

  const handleSave = async (result: SearchPaperResult) => {
    setActionError(null);
    setActionMessage(null);
    const targetProject = targetByResult[result.id] ?? defaultProject?.id ?? '';
    const existing = findSavedMatch(result, papers);

    if (existing) {
      if (!targetProject) {
        setActionMessage('This paper is already in your Reference Library.');
        return;
      }
      if (existing.project_ids.includes(targetProject)) {
        setActionMessage('This paper is already linked to that project.');
        return;
      }
      setSavingId(result.id);
      try {
        await updatePaper(existing.id, {
          project_ids: [...existing.project_ids, targetProject],
        });
        const project = projects.find((item) => item.id === targetProject);
        setActionMessage(
          `Linked “${result.title.slice(0, 60)}${result.title.length > 60 ? '…' : ''}” to ${project?.title ?? 'the project'}.`
        );
      } catch (err) {
        setActionError(workspaceErrorMessage(err, 'The paper could not be linked to the project.'));
      } finally {
        setSavingId(null);
      }
      return;
    }

    setSavingId(result.id);
    try {
      await savePaper({
        title: result.title,
        abstract: result.abstract ?? null,
        authors: result.authors ?? [],
        publication_year: result.publication_year ?? null,
        doi: result.doi ?? null,
        source: result.source,
        journal: result.journal ?? null,
        citation_count: result.citation_count ?? null,
        url: result.url ?? null,
        pdf_url: result.pdf_url ?? null,
        is_open_access: result.is_open_access ?? null,
        topics: result.topics ?? [],
        project_ids: targetProject ? [targetProject] : [],
      });
      const project = projects.find((item) => item.id === targetProject);
      setActionMessage(
        targetProject
          ? `Saved paper to Reference Library and linked it to ${project?.title ?? 'the project'}.`
          : 'Saved paper to Reference Library.'
      );
    } catch (err) {
      setActionError(workspaceErrorMessage(err, 'The paper could not be saved.'));
    } finally {
      setSavingId(null);
    }
  };

  const results = response?.results ?? [];
  const totalPages = response ? Math.max(1, Math.ceil(response.total / response.page_size)) : 1;

  return (
    <>
      {!embedded && (
        <PageHeader
          eyebrow={<><Search className="h-3.5 w-3.5" aria-hidden="true" /> Discover literature</>}
          title="Literature Discovery"
          description="Search real academic sources with supported filters, inspect provenance, and save papers into your Reference Library or directly into a project."
          actions={
            <Link to="/library" className="ws-btn ws-btn-outline">
              <BookOpen aria-hidden="true" /> Reference Library
            </Link>
          }
        />
      )}

      {embedded && defaultProject && (
        <div className="mb-4">
          <Alert tone="info">
            Results are saved to your Reference Library and linked directly to{' '}
            <strong>{defaultProject.title}</strong>. Papers already saved to this project are
            labelled “Saved”.
          </Alert>
        </div>
      )}

      <SectionCard className={`ws-search-console ${embedded ? 'mb-4' : 'mb-5'}`}>
        <form onSubmit={submit} noValidate>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="flex-1">
              <label className="ws-label" htmlFor="literature-query">
                Topic, title, or keywords
              </label>
              <input
                id="literature-query"
                className="ws-input"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="e.g. full-text access and research gap identification"
                maxLength={300}
              />
            </div>
            <div className="sm:self-end">
              <button type="submit" className="ws-btn ws-btn-primary w-full sm:w-auto" disabled={searching}>
                {searching ? <InlineSpinner label="Searching…" /> : <><Search aria-hidden="true" /> Search sources</>}
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-3 xl:grid-cols-[1.45fr_0.65fr_0.65fr_1.05fr_0.95fr_1.1fr]">
            <div>
              <label className="ws-label" htmlFor="literature-provider">
                Source
              </label>
              <select
                id="literature-provider"
                className="ws-select"
                value={providerId}
                onChange={(event) => setProviderId(event.target.value)}
              >
                <option value="">All queried sources</option>
                {providers.map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {provider.name}
                    {provider.configured === false ? ' (not configured)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="ws-label" htmlFor="literature-year-from">
                Year from
              </label>
              <input
                id="literature-year-from"
                className="ws-input"
                type="number"
                min={1800}
                max={2100}
                value={yearFrom}
                onChange={(event) => setYearFrom(event.target.value)}
                placeholder="Any"
              />
            </div>
            <div>
              <label className="ws-label" htmlFor="literature-year-to">
                Year to
              </label>
              <input
                id="literature-year-to"
                className="ws-input"
                type="number"
                min={1800}
                max={2100}
                value={yearTo}
                onChange={(event) => setYearTo(event.target.value)}
                placeholder="Any"
              />
            </div>
            <div>
              <label className="ws-label" htmlFor="literature-author">
                Author (where supported)
              </label>
              <input
                id="literature-author"
                className="ws-input"
                value={author}
                onChange={(event) => setAuthor(event.target.value)}
                placeholder="e.g. Smith"
                maxLength={150}
              />
            </div>
            <div>
              <label className="ws-label" htmlFor="literature-sort">
                Sort by
              </label>
              <select
                id="literature-sort"
                className="ws-select"
                value={sort}
                onChange={(event) =>
                  setSort(event.target.value as 'relevance' | 'year_desc' | 'citations_desc')
                }
              >
                <option value="relevance">Relevance</option>
                <option value="year_desc">Newest first</option>
                <option value="citations_desc">Most cited</option>
              </select>
            </div>
            <div className="flex flex-col justify-end">
              <span className="ws-label">Access</span>
              <label className="flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[9px] border border-[var(--ws-line-strong)] bg-white px-2.5 text-[11.5px] font-medium text-[var(--ws-ink-soft)]">
                <input
                  type="checkbox"
                  checked={openAccess}
                  onChange={(event) => setOpenAccess(event.target.checked)}
                  className="h-4 w-4 accent-[var(--ws-accent)]"
                />
                Open access only
              </label>
            </div>
          </div>

          {formError && (
            <p className="mt-3 text-xs font-semibold text-[var(--ws-red)]" role="alert">
              {formError}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] leading-relaxed text-[var(--ws-muted)]">
              <Filter className="mr-1 inline h-3 w-3" aria-hidden="true" />
              Provider filters apply only where the source adapter supports them. Provider errors
              are surfaced below the results.
            </p>
            <button type="button" className="ws-btn ws-btn-ghost ws-btn-sm" onClick={resetFilters}>
              Reset filters
            </button>
          </div>
        </form>
      </SectionCard>

      {providerLoadError && (
        <div className="mb-4">
          <Alert tone="warn">{providerLoadError} Searches will use default configured sources.</Alert>
        </div>
      )}

      {actionMessage && (
        <div className="mb-4">
          <Alert tone="success">{actionMessage}</Alert>
        </div>
      )}
      {actionError && (
        <div className="mb-4">
          <Alert tone="error">{actionError}</Alert>
        </div>
      )}

      {searching && !response ? (
        <SectionCard>
          <div className="flex items-center gap-2 text-xs text-[var(--ws-muted)]" role="status">
            <InlineSpinner label="Querying academic sources…" />
          </div>
        </SectionCard>
      ) : error ? (
        <ErrorPanel
          title="Literature search failed"
          message={error}
          onRetry={() => lastSearch && void executeSearch(lastSearch, page)}
        />
      ) : !response ? (
        <EmptyState
          icon={Search}
          title="Search academic literature"
          description="Enter a topic or question above. Results come from real provider adapters; saving a paper stores it in your isolated workspace library."
          action={
            <Link to="/projects" className="ws-btn ws-btn-outline ws-btn-sm">
              <FolderPlus aria-hidden="true" /> Review projects
            </Link>
          }
        />
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[var(--ws-muted)]" role="status">
              <strong className="text-[var(--ws-ink)]">{response.total}</strong> result
              {response.total === 1 ? '' : 's'} for “{response.query}” · page {response.page} of{' '}
              {totalPages}
              {response.providers_queried.length > 0 && (
                <> · sources: {response.providers_queried.join(', ')}</>
              )}
            </p>
            {(response.ranking_method || response.unrelated_results_filtered) && (
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--ws-muted)]">
                {response.ranking_method === 'deterministic_lexical'
                  ? 'Ranking: deterministic lexical relevance (title, topics, abstract; no semantic model).'
                  : response.ranking_method
                    ? `Ranking: ${response.ranking_method.replace(/_/g, ' ')}.`
                    : ''}
                {response.unrelated_results_filtered
                  ? ` ${response.unrelated_results_filtered} unrelated result(s) filtered from this relevance view.`
                  : ''}
              </p>
            )}
            <div className="flex items-center gap-2">
              {compareList.length > 0 && (
                <button
                  type="button"
                  className="ws-btn ws-btn-outline ws-btn-sm"
                  disabled={compareList.length < 2}
                  onClick={() => setCompareOpen(true)}
                >
                  <GitCompare aria-hidden="true" /> Compare ({compareList.length}/3)
                </button>
              )}
              {searching && <InlineSpinner label="Updating results…" />}
            </div>
          </div>

          {response.provider_errors.length > 0 && (
            <div className="mb-4 space-y-2">
              {response.provider_errors.map((providerError) => (
                <Alert key={providerError.provider} tone="warn">
                  <strong>{providerError.provider}:</strong> {providerError.message} Results from
                  other sources are shown unchanged.
                </Alert>
              ))}
            </div>
          )}

          {results.length === 0 ? (
            <EmptyState
              icon={AlertCircle}
              title="No papers matched this search"
              description="No records were returned for the query and filters. Try broader keywords, remove the author filter, widen the year range, or disable open-access only."
              action={
                <button
                  type="button"
                  className="ws-btn ws-btn-outline ws-btn-sm"
                  onClick={() => {
                    resetFilters();
                    setQuery(response.query);
                  }}
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <div className="space-y-3">
              {results.map((result) => {
                const saved = findSavedMatch(result, papers);
                const selectedProject = targetByResult[result.id] ?? defaultProject?.id ?? '';
                const saving = savingId === result.id;
                return (
                  <article key={result.id} className="ws-card ws-result-card p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone="blue">{result.source}</Badge>
                          {saved && <Badge tone="green">Saved</Badge>}
                          {result.is_open_access === true && <Badge tone="green">Open access</Badge>}
                          {result.is_open_access === false && (
                            <Badge tone="slate">Not reported open access</Badge>
                          )}
                          {result.publication_year && (
                            <span className="text-[11px] font-semibold text-[var(--ws-muted)]">
                              {result.publication_year}
                            </span>
                          )}
                          {typeof result.citation_count === 'number' && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ws-muted)]">
                              <Star className="h-3 w-3" aria-hidden="true" />
                              {result.citation_count} citations reported
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2 text-[14px] font-bold leading-snug text-[var(--ws-ink)]">
                          {result.title}
                        </h3>
                        <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--ws-muted)]">
                          {result.authors?.length
                            ? result.authors.slice(0, 5).join(', ') +
                              (result.authors.length > 5 ? ' et al.' : '')
                            : 'Authors not reported'}
                          {result.journal ? ` · ${result.journal}` : ''}
                        </p>
                        {result.abstract ? (
                          <p className="mt-2 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
                            {result.abstract}
                          </p>
                        ) : (
                          <p className="mt-2 text-[11.5px] italic text-[var(--ws-muted)]">
                            No abstract was provided by the source. Metadata only.
                          </p>
                        )}
                        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                          {result.doi && (
                            <a
                              className="ws-link inline-flex items-center gap-1"
                              href={`https://doi.org/${result.doi}`}
                              target="_blank"
                              rel="noreferrer noopener"
                            >
                              DOI {result.doi} <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                          {result.url && (
                            <a
                              className="ws-link inline-flex items-center gap-1"
                              href={result.url}
                              target="_blank"
                              rel="noreferrer noopener"
                            >
                              Source record <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                          {result.pdf_url && (
                            <a
                              className="ws-link inline-flex items-center gap-1"
                              href={result.pdf_url}
                              target="_blank"
                              rel="noreferrer noopener"
                            >
                              <FileText className="h-3 w-3" aria-hidden="true" /> PDF
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-[var(--ws-line)] pt-3">
                      <div>
                        <label
                          className="ws-label"
                          htmlFor={`target-project-${result.id}`}
                        >
                          Save to
                        </label>
                        <select
                          id={`target-project-${result.id}`}
                          className="ws-select min-w-[200px] py-1.5 text-xs"
                          value={selectedProject}
                          disabled={Boolean(defaultProjectId)}
                          onChange={(event) =>
                            setTargetByResult((prev) => ({
                              ...prev,
                              [result.id]: event.target.value,
                            }))
                          }
                        >
                          {!defaultProjectId && (
                            <option value="">Reference Library only</option>
                          )}
                          {projectOptions.map((project) => (
                            <option key={project.id} value={project.id}>
                              Project: {project.title}
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="button"
                        className="ws-btn ws-btn-primary ws-btn-sm"
                        onClick={() => void handleSave(result)}
                        disabled={saving}
                      >
                        {saving ? (
                          <InlineSpinner label="Saving…" />
                        ) : saved ? (
                          selectedProject && !saved.project_ids.includes(selectedProject) ? (
                            <>Link to project</>
                          ) : (
                            <>
                              <BookOpen aria-hidden="true" /> Saved
                            </>
                          )
                        ) : (
                          <>
                            <BookOpen aria-hidden="true" /> Save paper
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        className="ws-btn ws-btn-outline ws-btn-sm"
                        aria-pressed={compareList.some((item) => item.id === result.id)}
                        disabled={!compareList.some((item) => item.id === result.id) && compareList.length >= 3}
                        onClick={() => toggleCompare(result)}
                      >
                        <GitCompare aria-hidden="true" />{' '}
                        {compareList.some((item) => item.id === result.id) ? 'Selected' : 'Compare'}
                      </button>
                      {!defaultProjectId && activeProjects.length === 0 && (
                        <span className="text-[11px] text-[var(--ws-muted)]">
                          <Link to="/projects?new=1" className="ws-link">
                            Create a project
                          </Link>{' '}
                          to link papers while saving.
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {response.total > response.page_size && (
            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                type="button"
                className="ws-btn ws-btn-outline ws-btn-sm"
                disabled={page <= 1 || searching}
                onClick={() => lastSearch && void executeSearch(lastSearch, page - 1)}
              >
                <ChevronLeft aria-hidden="true" /> Previous
              </button>
              <span className="text-[11.5px] text-[var(--ws-muted)]">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="ws-btn ws-btn-outline ws-btn-sm"
                disabled={!response.has_more || searching}
                onClick={() => lastSearch && void executeSearch(lastSearch, page + 1)}
              >
                Next <ChevronRight aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      )}

      {compareOpen && compareList.length >= 2 && (
        <Modal
          title="Compare Retrieved Papers"
          description="Side-by-side comparison using only metadata and abstracts reported by the scholarly sources."
          onClose={() => setCompareOpen(false)}
          wide
        >
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {compareList.map((paper) => (
              <div key={paper.id} className="ws-card p-3.5 text-xs">
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="blue">{paper.source}</Badge>
                  {paper.publication_year && <Badge tone="slate">{paper.publication_year}</Badge>}
                  {paper.is_open_access === true && <Badge tone="green">Open access</Badge>}
                </div>
                <h4 className="mt-2 text-sm font-bold text-[var(--ws-ink)]">{paper.title}</h4>
                <p className="mt-1 text-[11px] text-[var(--ws-muted)]">
                  {paper.authors?.slice(0, 4).join(', ') || 'Authors not reported'}
                  {paper.journal ? ` · ${paper.journal}` : ''}
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-[var(--ws-ink-soft)]">
                  <span>Citations: {typeof paper.citation_count === 'number' ? paper.citation_count : 'Not reported'}</span>
                  {paper.doi && <span>DOI: {paper.doi}</span>}
                </div>
                <p className="mt-2.5 max-h-48 overflow-y-auto leading-relaxed text-[var(--ws-ink-soft)]">
                  {paper.abstract || 'No abstract reported (metadata only).'}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              className="ws-btn ws-btn-outline ws-btn-sm"
              onClick={() => {
                setCompareList([]);
                setCompareOpen(false);
              }}
            >
              Clear selection
            </button>
            <button
              type="button"
              className="ws-btn ws-btn-primary ws-btn-sm"
              onClick={() => setCompareOpen(false)}
            >
              Done
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
