import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Compass,
  FileSearch,
  FolderKanban,
  Lightbulb,
  ListChecks,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import type { GapEvidenceExcerpt, GapFinding } from '../../../types';
import { useWorkspace } from '../useWorkspace';
import {
  activityMeta,
  computeResearchProgress,
  formatDate,
  formatRelative,
  nextRecommendedAction,
  projectAnalyses,
  projectPapers,
} from '../workspaceMetrics';
import {
  Alert,
  Badge,
  EmptyState,
  PageHeader,
  ProgressBar,
  SectionCard,
} from '../components/WorkspaceUi';
import { ResearchMetrics } from '../components/ResearchMetrics';
import { AIInsightCard } from '../components/AIInsightCard';
import { EvidenceDrawer } from '../components/EvidenceDrawer';
import { gapStatusLabel, gapTone } from '../workspaceHelpers';

const TOPIC_SUGGESTIONS = [
  'Impact of AI on higher education',
  'Machine learning for early disease detection',
  'Cybersecurity challenges in cloud computing',
  'Sustainable agriculture using IoT',
];

const RECENT_SEARCHES_KEY = 'awork.recent.searches.v1';

function readRecentSearches(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(query: string): string[] {
  const cleaned = query.trim();
  if (!cleaned) return readRecentSearches();
  const next = [cleaned, ...readRecentSearches().filter((item) => item.toLowerCase() !== cleaned.toLowerCase())].slice(0, 5);
  try {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    /* ignore storage limits */
  }
  return next;
}

export function DashboardPage() {
  const navigate = useNavigate();
  const {
    identity,
    projects,
    papers,
    notes,
    reports,
    gapAnalyses,
    activities,
    workspaces,
    aiStatus,
  } = useWorkspace();
  const [topic, setTopic] = useState('');
  const [topicError, setTopicError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [domainFilter, setDomainFilter] = useState('');
  const [yearFromFilter, setYearFromFilter] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => readRecentSearches());
  const [excerpt, setExcerpt] = useState<GapEvidenceExcerpt | null>(null);

  const aggregate = useMemo(() => {
    const activeProjects = projects.filter((project) => project.status !== 'Archived');
    const completedAnalyses = gapAnalyses.filter((analysis) =>
      ['completed', 'partial', 'no_results'].includes(analysis.status)
    );
    const evidenceCount = completedAnalyses.reduce(
      (sum, analysis) => sum + (analysis.evidence?.length ?? 0),
      0
    );
    const gaps = completedAnalyses.flatMap((analysis) =>
      (analysis.gaps ?? []).map((gap) => ({ gap, analysis }))
    );
    const gapSuggestions = completedAnalyses.reduce(
      (sum, analysis) => sum + (analysis.questions?.length ?? 0),
      0
    );
    const selectedQuestions = Object.values(workspaces).reduce(
      (sum, workspace) => sum + workspace.selected_questions.length,
      0
    );
    const projectQuestions = projects.reduce(
      (sum, project) => sum + project.research_questions.length,
      0
    );
    const tasks = Object.values(workspaces).flatMap((workspace) => workspace.tasks);
    const tasksDone = tasks.filter((task) => task.status === 'done').length;
    const fullTextEvidence = completedAnalyses.reduce(
      (sum, analysis) => sum + (analysis.coverage?.evidence_full_text ?? 0),
      0
    );
    return {
      activeProjects,
      completedAnalyses,
      evidenceCount,
      fullTextEvidence,
      gaps,
      gapSuggestions,
      questionCount: projectQuestions + selectedQuestions,
      projectQuestions,
      selectedQuestions,
      tasks,
      tasksDone,
    };
  }, [projects, gapAnalyses, workspaces]);

  const projectProgress = useMemo(
    () =>
      new Map(
        projects.map((project) => [
          project.id,
          computeResearchProgress(
            project,
            papers,
            gapAnalyses,
            notes,
            reports,
            workspaces[project.id]
          ),
        ])
      ),
    [projects, papers, gapAnalyses, notes, reports, workspaces]
  );

  const recentProjects = useMemo(
    () =>
      [...projects]
        .filter((project) => project.status !== 'Archived')
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 4),
    [projects]
  );

  const recentActivity = useMemo(
    () =>
      [...activities]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5),
    [activities]
  );

  const evidenceInsights = useMemo(() => {
    const candidates = aggregate.gaps
      .filter(({ gap }) => (gap.evidence?.length ?? 0) > 0)
      .sort((a, b) => (b.gap.support_count ?? 0) - (a.gap.support_count ?? 0));
    const seen = new Set<string>();
    const picked: { gap: GapFinding; analysisId: string; topic: string; corpusSize: number }[] = [];
    for (const item of candidates) {
      const key = item.gap.title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      picked.push({
        gap: item.gap,
        analysisId: item.analysis.id,
        topic: item.analysis.request?.topic ?? 'Untitled analysis',
        corpusSize: item.analysis.papers?.length ?? 0,
      });
      if (picked.length >= 3) break;
    }
    return picked;
  }, [aggregate.gaps]);

  const submitTopic = (destination: 'literature' | 'gaps', overrideTopic?: string) => {
    const trimmed = (overrideTopic ?? topic).trim();
    if (trimmed.length < 3) {
      setTopicError('Enter a topic of at least 3 characters to continue.');
      return;
    }
    setTopicError(null);
    setRecentSearches(saveRecentSearch(trimmed));
    const params = new URLSearchParams();
    if (destination === 'literature') {
      params.set('tab', 'literature');
      params.set('q', trimmed);
    } else {
      params.set('tab', 'gaps');
      params.set('topic', trimmed);
    }
    if (domainFilter.trim()) params.set('domain', domainFilter.trim());
    if (yearFromFilter.trim()) params.set('yearFrom', yearFromFilter.trim());
    navigate(`/discover?${params.toString()}`);
  };

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Welcome back, {identity.name}
          </>
        }
        title="What are you researching today?"
        description="Search real academic literature, inspect author-reported limitations, and continue your evidence-backed research projects."
        actions={
          <Link to="/projects?new=1" className="ws-btn ws-btn-primary">
            <FolderKanban aria-hidden="true" /> New research project
          </Link>
        }
      />

      {/* Main Research Search — Visual Hero Focus */}
      <section className="ws-hero ws-dash-command mb-6" aria-labelledby="main-research-search">
        <div className="ws-eyebrow ws-hero-eyebrow">Discover &amp; Gap Intelligence</div>
        <h2 id="main-research-search" className="mt-1.5">
          Start from a topic, research problem, or academic question
        </h2>
        <p>
          Every search retrieves real scholarly metadata and traces potential gaps directly to
          author-reported limitations and evidence excerpts.
        </p>

        <form
          className="ws-command-form"
          onSubmit={(event) => {
            event.preventDefault();
            submitTopic('gaps');
          }}
        >
          <label htmlFor="journey-topic" className="sr-only">
            Research topic or question
          </label>
          <div className="ws-command-field">
            <Search aria-hidden="true" />
            <input
              id="journey-topic"
              type="text"
              value={topic}
              onChange={(event) => {
                setTopic(event.target.value);
                if (topicError) setTopicError(null);
              }}
              placeholder="Search a topic, research problem, methodology or academic question..."
            />
          </div>
          <button type="submit" className="ws-btn ws-btn-gold">
            <Compass aria-hidden="true" /> Discover Gaps
          </button>
          <button
            type="button"
            className="ws-btn ws-btn-ghost-dark"
            onClick={() => submitTopic('literature')}
          >
            <BookOpen aria-hidden="true" /> Search Papers
          </button>
          <button
            type="button"
            className="ws-btn ws-btn-ghost-dark"
            aria-expanded={showFilters}
            onClick={() => setShowFilters((prev) => !prev)}
          >
            <SlidersHorizontal aria-hidden="true" /> Filters
          </button>
        </form>

        {showFilters && (
          <div className="mt-3 grid gap-3 rounded-lg border border-white/15 bg-white/5 p-3 sm:grid-cols-2">
            <div>
              <label htmlFor="dash-domain" className="block text-[11px] font-semibold uppercase tracking-wider text-[#d8d3c4]">
                Academic field / domain
              </label>
              <input
                id="dash-domain"
                type="text"
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value)}
                placeholder="e.g. Computer Science, Education, Healthcare"
                className="mt-1 w-full rounded-md border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs text-white placeholder:text-white/50"
              />
            </div>
            <div>
              <label htmlFor="dash-year-from" className="block text-[11px] font-semibold uppercase tracking-wider text-[#d8d3c4]">
                Published from year
              </label>
              <input
                id="dash-year-from"
                type="number"
                min={1950}
                max={2030}
                value={yearFromFilter}
                onChange={(e) => setYearFromFilter(e.target.value)}
                placeholder="e.g. 2020"
                className="mt-1 w-full rounded-md border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs text-white placeholder:text-white/50"
              />
            </div>
          </div>
        )}

        {topicError && (
          <Alert tone="error" icon={<Lightbulb aria-hidden="true" />}>
            {topicError}
          </Alert>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[#d8d3c4]">Suggested topics:</span>
          {TOPIC_SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => {
                setTopic(suggestion);
                setTopicError(null);
              }}
              className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11.5px] text-[#f4efe2] transition hover:bg-white/20"
            >
              {suggestion}
            </button>
          ))}
        </div>

        {recentSearches.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[#d8d3c4]">Recent searches:</span>
            {recentSearches.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => submitTopic('gaps', item)}
                className="rounded-md border border-white/15 bg-black/20 px-2 py-0.5 text-[11px] text-[#d8d3c4] hover:text-white"
              >
                {item}
              </button>
            ))}
          </div>
        )}
      </section>

      <ResearchMetrics
        items={[
          {
            label: 'Active projects',
            value: aggregate.activeProjects.length,
            note: `${projects.length} total · ${projects.filter((p) => p.status === 'Archived').length} archived`,
            tone: 'green',
          },
          {
            label: 'Saved papers',
            value: papers.length,
            note: `${papers.filter((p) => p.is_read).length} marked as read`,
            tone: 'blue',
          },
          {
            label: 'Evidence excerpts',
            value: aggregate.evidenceCount,
            note:
              aggregate.evidenceCount > 0
                ? `${aggregate.fullTextEvidence} full-text verified`
                : 'Run an analysis to extract evidence',
            tone: 'purple',
          },
          {
            label: 'Potential gaps & questions',
            value: aggregate.gaps.length,
            note: `${aggregate.questionCount} saved questions · ${aggregate.gapSuggestions} suggested`,
            tone: 'amber',
          },
        ]}
      />

      {/* Continue Your Research */}
      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <SectionCard
          className="lg:col-span-2"
          title="Continue your research"
          description="Active projects with live paper counts, verified vs. unverified evidence, and your next recommended step."
          action={
            <Link to="/projects" className="ws-link text-xs">
              All projects <ArrowRight className="inline h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
        >
          {recentProjects.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No active research projects yet"
              description="Create a project to organize retrieved papers, inspect evidence, track gaps, and plan your methodology."
              action={
                <Link to="/projects?new=1" className="ws-btn ws-btn-primary">
                  Create your first project
                </Link>
              }
            />
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2">
              {recentProjects.map((project) => {
                const progress = projectProgress.get(project.id);
                const linkedPapers = projectPapers(project.id, papers);
                const linkedAnalyses = projectAnalyses(project.id, gapAnalyses);
                const verifiedEvidence = linkedAnalyses.reduce(
                  (sum, a) => sum + (a.coverage?.evidence_full_text ?? 0),
                  0
                );
                const totalEvidence = linkedAnalyses.reduce(
                  (sum, a) => sum + (a.evidence?.length ?? 0),
                  0
                );
                const unverifiedEvidence = Math.max(0, totalEvidence - verifiedEvidence);
                const nextAction = nextRecommendedAction(
                  project,
                  papers,
                  gapAnalyses,
                  notes,
                  reports,
                  workspaces[project.id]
                );

                return (
                  <Link
                    key={project.id}
                    to={`/projects/${project.id}`}
                    className="ws-dash-project flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Badge tone="blue">{project.status}</Badge>
                        <span className="text-[11px] text-[var(--ws-muted)]">
                          Updated {formatDate(project.updatedAt)}
                        </span>
                      </div>
                      <h3 className="mt-2 font-bold text-[var(--ws-ink)]">{project.title}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--ws-muted)]">
                        {project.research_domain || project.research_objective || project.description || 'No topic summary yet.'}
                      </p>

                      <div className="mt-3">
                        <div className="mb-1 flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-[var(--ws-ink-soft)]">Research progress</span>
                          <span className="tabular-nums text-[var(--ws-muted)]">
                            {progress?.completed ?? 0}/{progress?.total ?? 8} stages ({progress?.percent ?? 0}%)
                          </span>
                        </div>
                        <ProgressBar percent={progress?.percent ?? 0} />
                      </div>
                    </div>

                    <div className="mt-3 border-t border-[var(--ws-line)] pt-2.5 text-[11.5px]">
                      <div className="flex flex-wrap gap-3 text-[var(--ws-muted)]">
                        <span>{linkedPapers.length} papers</span>
                        <span>{verifiedEvidence} verified</span>
                        <span>{unverifiedEvidence} needs check</span>
                      </div>
                      <p className="mt-1.5 font-semibold text-[var(--ws-accent)]">
                        Next: {nextAction.title} <ArrowUpRight className="inline h-3 w-3" aria-hidden="true" />
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </SectionCard>

        {/* Quick Actions & Activity */}
        <div className="flex flex-col gap-5">
          <SectionCard title="Quick actions" description="Jump directly into your research workflow.">
            <div className="grid gap-2">
              <Link to="/projects?new=1" className="ws-btn ws-btn-outline justify-start">
                <FolderKanban aria-hidden="true" /> Start a new research project
              </Link>
              <Link to="/discover?tab=literature" className="ws-btn ws-btn-outline justify-start">
                <BookOpen aria-hidden="true" /> Explore academic literature
              </Link>
              <Link to="/saved" className="ws-btn ws-btn-outline justify-start">
                <FileSearch aria-hidden="true" /> Review saved evidence &amp; gaps
              </Link>
              <Link to="/planning" className="ws-btn ws-btn-outline justify-start">
                <ListChecks aria-hidden="true" /> Continue research planning
              </Link>
            </div>
          </SectionCard>

          <SectionCard
            title="Recent activity"
            action={
              <Link to="/activity" className="ws-link text-xs">
                History
              </Link>
            }
          >
            {recentActivity.length === 0 ? (
              <p className="text-xs text-[var(--ws-muted)]">
                No activity recorded yet. Search papers or create a project to begin.
              </p>
            ) : (
              <ul className="ws-list">
                {recentActivity.map((item) => {
                  const meta = activityMeta(item.type);
                  return (
                    <li key={item.id} className="ws-dash-activity-item">
                      <span className="ws-dash-activity-dot" aria-hidden="true" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--ws-ink)]">{item.title}</div>
                        <div className="mt-0.5 text-[11px] text-[var(--ws-muted)]">
                          {meta.label} · {formatRelative(item.createdAt)}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionCard>
        </div>
      </div>

      {/* Research Intelligence Insights */}
      <SectionCard
        className="mt-6"
        title="Research intelligence insights"
        description="Observations derived strictly from your retrieved corpora and saved evidence — never fabricated statistics."
      >
        {evidenceInsights.length === 0 ? (
          <EmptyState
            icon={Lightbulb}
            title="No intelligence insights yet"
            description="Run a gap analysis in Discover Research to surface author-reported limitations, recurring themes, and candidate research gaps."
            action={
              <Link to="/discover?tab=gaps" className="ws-btn ws-btn-primary">
                Run gap analysis
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {evidenceInsights.map(({ gap, analysisId, topic: analysisTopic, corpusSize }) => {
              const firstExcerpt = gap.evidence?.[0] ?? null;
              return (
                <div key={`${analysisId}:${gap.id}`} className="ws-card ws-card-pad flex flex-col justify-between bg-[var(--ws-panel-soft)]">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={gapTone(gap)}>{gapStatusLabel(gap)}</Badge>
                      <span className="text-[11px] text-[var(--ws-muted)]">
                        {corpusSize} papers
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-[var(--ws-ink)]">{gap.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ws-muted)]">
                      {gap.description}
                    </p>
                    <p className="mt-2 text-[11px] text-[var(--ws-ink-soft)]">
                      Corpus: <strong>{analysisTopic}</strong>
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--ws-line)] pt-2.5">
                    {firstExcerpt && (
                      <button
                        type="button"
                        className="ws-btn ws-btn-outline ws-btn-sm"
                        onClick={() => setExcerpt(firstExcerpt)}
                      >
                        <FileSearch aria-hidden="true" /> Inspect evidence
                      </button>
                    )}
                    <Link
                      to={`/discover?tab=gaps&analysis=${encodeURIComponent(analysisId)}`}
                      className="ws-btn ws-btn-ghost ws-btn-sm"
                    >
                      Open analysis <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      {aiStatus && (
        <div className="mt-6">
          <AIInsightCard
            title="Optional local AI decision support"
            aiAvailable={aiStatus.available}
            origin="system"
          >
            {aiStatus.available
              ? 'Contextual AI assistance is ready inside your project workflows and via the secondary AI Assistant in the top bar. Suggestions always require your explicit approval.'
              : 'All literature discovery, evidence extraction, gap analysis, and research planning work deterministically without AI.'}
          </AIInsightCard>
        </div>
      )}

      <EvidenceDrawer excerpt={excerpt} onClose={() => setExcerpt(null)} />
    </>
  );
}
