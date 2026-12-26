import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  CalendarClock,
  History,
  RefreshCw,
  Search,
} from 'lucide-react';
import type { ActivityRecord, ResearchProject } from '../../../types/workspace';
import { useWorkspace } from '../useWorkspace';
import { useWorkspaceOutlet } from '../useWorkspaceOutlet';
import {
  activityMeta,
  formatDate,
  formatRelative,
} from '../workspaceMetrics';
import {
  Badge,
  EmptyState,
  ErrorPanel,
  PageHeader,
  SectionCard,
  type BadgeTone,
} from '../components/WorkspaceUi';

function toneOf(tone: string): BadgeTone {
  if (tone === 'green' || tone === 'amber' || tone === 'red' || tone === 'blue' || tone === 'purple' || tone === 'slate') {
    return tone;
  }
  return 'slate';
}

function activityTypeLabel(type: string): string {
  return type
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function activityLink(
  activity: ActivityRecord,
  projects: ResearchProject[]
): { to: string; label: string } | null {
  if (
    ['project_created', 'project_updated', 'workspace_updated'].includes(activity.type) &&
    activity.entityId &&
    projects.some((project) => project.id === activity.entityId)
  ) {
    return activity.type === 'workspace_updated'
      ? { to: `/projects/${activity.entityId}?tab=overview`, label: 'Open project workspace' }
      : { to: `/projects/${activity.entityId}`, label: 'Open project' };
  }
  if (activity.type === 'paper_saved' || activity.type === 'paper_analyzed') {
    return { to: '/library', label: 'Open Reference Library' };
  }
  return null;
}

export function ActivityPage() {
  const { setRightPanel } = useWorkspaceOutlet();
  const { activities, projects, refreshing, reload } = useWorkspace();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const sorted = useMemo(
    () =>
      [...activities].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [activities]
  );

  const typeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const activity of activities) {
      counts.set(activity.type, (counts.get(activity.type) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [activities]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sorted.filter((activity) => {
      if (typeFilter !== 'all' && activity.type !== typeFilter) return false;
      if (!q) return true;
      return [activity.title, activity.type, activityTypeLabel(activity.type), activity.entityId ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [sorted, query, typeFilter]);

  useEffect(() => {
    setRightPanel(
      <>
        <div className="ws-right-section">
          <div className="ws-eyebrow">Activity summary</div>
          <h2 className="mt-1.5 text-sm font-bold text-[var(--ws-ink)]">
            {activities.length} recorded action{activities.length === 1 ? '' : 's'}
          </h2>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--ws-muted)]">
            The workspace returns the latest 20 activity records for your session identity.
          </p>
          {typeCounts.length > 0 && (
            <div className="mt-2.5 space-y-1.5 text-xs text-[var(--ws-ink-soft)]">
              {typeCounts.map(([type, count]) => (
                <div
                  key={type}
                  className="flex items-center justify-between gap-2 border-b border-dotted border-[var(--ws-line-strong)] pb-1"
                >
                  <span>{activityMeta(type).label}</span>
                  <strong className="tabular-nums text-[var(--ws-ink)]">{count}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="ws-right-section">
          <div className="ws-eyebrow">What is recorded</div>
          <p className="mt-2 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
            Project creation and edits, saved papers, workspace saves, and other supported actions
            are appended to your private activity history. Activities are tied to your workspace
            identity and cannot be seen by other identities.
          </p>
        </div>
      </>
    );
    return () => setRightPanel(null);
  }, [activities.length, setRightPanel, typeCounts]);

  return (
    <>
      <PageHeader
        eyebrow={<><History className="h-3.5 w-3.5" aria-hidden="true" /> Session trail</>}
        title="Activity History"
        description="A chronological record of actions taken in your workspace identity — project changes, saved literature and workspace updates. It is a record of actions, not an audit of research quality."
        actions={
          <button
            type="button"
            className="ws-btn ws-btn-outline"
            onClick={() => void reload()}
            disabled={refreshing}
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {refreshing ? 'Refreshing…' : 'Refresh activity'}
          </button>
        }
      />

      {activities.length === 0 ? (
        <EmptyState
          icon={History}
          title="No activity recorded yet"
          description="Create a project, save a paper, or save a workspace section and the action will appear here with its timestamp."
          action={
            <Link to="/projects?new=1" className="ws-btn ws-btn-primary ws-btn-sm">
              Create a research project
            </Link>
          }
        />
      ) : (
        <>
          <SectionCard className="mb-4">
            <div className="grid gap-3 md:grid-cols-[minmax(0,1.6fr)_minmax(0,0.9fr)]">
              <div>
                <label className="ws-label" htmlFor="activity-search">
                  Search activity
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ws-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id="activity-search"
                    className="ws-input pl-9"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Title, action type, record ID…"
                  />
                </div>
              </div>
              <div>
                <label className="ws-label" htmlFor="activity-type-filter">
                  Action type
                </label>
                <select
                  id="activity-type-filter"
                  className="ws-select"
                  value={typeFilter}
                  onChange={(event) => setTypeFilter(event.target.value)}
                >
                  <option value="all">All action types ({activities.length})</option>
                  {typeCounts.map(([type, count]) => (
                    <option key={type} value={type}>
                      {activityMeta(type).label} ({count})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="mt-3 text-[11.5px] text-[var(--ws-muted)]" role="status">
              Showing {filtered.length} of the latest {activities.length} recorded act
              {activities.length === 1 ? 'ivity' : 'ivities'}
              {query.trim() ? ` matching “${query.trim()}”` : ''}.
            </p>
          </SectionCard>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No activity matches these filters"
              description="Try a different search term or action type to see more of your recent activity."
              action={
                <button
                  type="button"
                  className="ws-btn ws-btn-outline ws-btn-sm"
                  onClick={() => {
                    setQuery('');
                    setTypeFilter('all');
                  }}
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <ol className="space-y-2.5">
              {filtered.map((activity) => {
                const meta = activityMeta(activity.type);
                const link = activityLink(activity, projects);
                return (
                  <li
                    key={activity.id}
                    className="ws-card flex flex-wrap items-start justify-between gap-3 p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={toneOf(meta.tone)}>{meta.label}</Badge>
                        <span className="text-[10.5px] font-medium text-[var(--ws-muted)]">
                          {activityTypeLabel(activity.type)}
                        </span>
                        {activity.entityId && (
                          <span
                            className="text-[10px] text-[var(--ws-muted)]"
                            title={`Related record ID: ${activity.entityId}`}
                          >
                            · ref {activity.entityId.slice(0, 10)}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-[13px] font-semibold leading-snug text-[var(--ws-ink)]">
                        {activity.title}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--ws-muted)]">
                        <span
                          className="inline-flex items-center gap-1"
                          title={formatDate(activity.createdAt)}
                        >
                          <CalendarClock className="h-3 w-3" aria-hidden="true" />
                          {formatDate(activity.createdAt)} · {formatRelative(activity.createdAt)}
                        </span>
                        {activity.updatedAt && activity.updatedAt !== activity.createdAt && (
                          <span>Last updated {formatRelative(activity.updatedAt)}</span>
                        )}
                      </div>
                    </div>
                    {link && (
                      <Link to={link.to} className="ws-btn ws-btn-outline ws-btn-sm">
                        {link.label} <ArrowUpRight aria-hidden="true" />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </>
      )}

      {refreshing && activities.length === 0 && (
        <ErrorPanel
          title="Still refreshing"
          message="Activity could not be loaded yet. Use refresh to try again."
          onRetry={() => void reload()}
        />
      )}
    </>
  );
}
