import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  FolderPlus,
  Menu,
  PanelRight,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useWorkspace } from './useWorkspace';
import {
  NAV_GROUPS,
  ROUTE_META,
  WORKSPACE_NAV_ITEMS,
  type WorkspaceNavItem,
} from './workspaceNav';
import type { WorkspaceOutletContext } from './workspaceOutlet';
import { formatRelative } from './workspaceMetrics';
import { Alert, ErrorPanel, LoadingState } from './components/WorkspaceUi';
import './workspace.css';

const COLLAPSE_KEY = 'awork.workspace.sidebar.collapsed.v1';
const PANEL_KEY = 'awork.workspace.rightpanel.open.v1';
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

function readFlag(key: string, fallback: boolean): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    /* default */
  }
  return fallback;
}

function writeFlag(key: string, value: boolean) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    /* preference is non-critical */
  }
}

function initialsFor(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
  return initials || 'GR';
}

function SidebarNav({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  let itemNumber = 0;
  return (
    <nav aria-label="Workspace navigation" className="ws-sidebar-scroll">
      {NAV_GROUPS.map((group, groupIndex) => (
        <div className="ws-nav-group" key={group}>
          <div className="ws-nav-group-label">
            <span className="ws-nav-group-num" aria-hidden="true">
              {ROMAN[groupIndex] ?? String(groupIndex + 1)}
            </span>
            <span>{group}</span>
          </div>
          <ul className="ws-list">
            {WORKSPACE_NAV_ITEMS.filter((item) => item.group === group).map((item) => {
              itemNumber += 1;
              return (
                <SidebarLink
                  key={item.to}
                  item={item}
                  index={itemNumber}
                  collapsed={collapsed}
                  onNavigate={onNavigate}
                />
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarLink({
  item,
  index,
  collapsed,
  onNavigate,
}: {
  item: WorkspaceNavItem;
  index: number;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  return (
    <li>
      <NavLink
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        className="ws-nav-link"
        title={collapsed ? item.label : item.description}
      >
        <span className="ws-nav-index" aria-hidden="true">
          {String(index).padStart(2, '0')}
        </span>
        <Icon aria-hidden="true" />
        <span className={`ws-nav-label truncate ${collapsed ? 'sr-only' : ''}`}>{item.label}</span>
      </NavLink>
    </li>
  );
}

export function ApplicationShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = useParams();
  const {
    identity,
    initialLoading,
    refreshing,
    fatalError,
    syncWarning,
    projects,
    papers,
    notes,
    reports,
    gapAnalyses,
    activities,
    aiStatus,
    reload,
  } = useWorkspace();

  const [collapsed, setCollapsed] = useState(() => readFlag(COLLAPSE_KEY, false));
  const [panelOpen, setPanelOpen] = useState(() => readFlag(PANEL_KEY, true));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [rightPanel, setRightPanelState] = useState<ReactNode | null>(null);
  const notificationsRef = useRef<HTMLDivElement | null>(null);

  const setRightPanel = useCallback((node: ReactNode | null) => {
    setRightPanelState(node);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setNotificationsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setNotificationsOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!notificationsOpen) return;
    const onDown = (event: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [notificationsOpen]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      writeFlag(COLLAPSE_KEY, !prev);
      return !prev;
    });
  };

  const togglePanel = () => {
    setPanelOpen((prev) => {
      writeFlag(PANEL_KEY, !prev);
      return !prev;
    });
  };

  const routeKey = useMemo(() => {
    const path = location.pathname;
    if (path.startsWith('/projects/')) return '/projects/:id';
    return path;
  }, [location.pathname]);

  const meta = ROUTE_META[routeKey] ?? {
    title: 'Research Workspace',
    description: 'Connected research workflow.',
  };

  const activeProject = useMemo(() => {
    if (!params.projectId) return null;
    return projects.find((project) => project.id === params.projectId) ?? null;
  }, [params.projectId, projects]);

  const currentNav = WORKSPACE_NAV_ITEMS.find((item) => routeKey.startsWith(item.to));

  const sortedActivities = useMemo(
    () =>
      [...activities]
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .slice(0, 6),
    [activities]
  );

  const outletContext = useMemo<WorkspaceOutletContext>(
    () => ({ setRightPanel }),
    [setRightPanel]
  );

  const defaultRightPanel = (
    <>
      <div className="ws-folio-head">
        <span className="ws-folio-tab">Context folio</span>
        <h2 className="ws-folio-title">Working set</h2>
        <p>Everything in this research desk stays tied to your current workspace identity.</p>
      </div>

      <div className="ws-right-section">
        <div className="ws-eyebrow">Session context</div>
        <div className="ws-folio-identity">
          <span className="ws-avatar" aria-hidden="true">
            {initialsFor(identity.name)}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-[var(--ws-ink)]">{identity.name}</h2>
            <p className="mt-0.5 text-[11.5px] leading-relaxed text-[var(--ws-muted)]">
              {identity.mode === 'local-guest'
                ? 'Private local guest workspace. Data is isolated to this browser identity.'
                : 'Configured workspace identity.'}
            </p>
          </div>
        </div>
        <p className="mt-2 break-all font-mono text-[10px] text-[var(--ws-muted)]">
          ID: {identity.uid}
        </p>
      </div>

      <div className="ws-right-section">
        <div className="ws-eyebrow">Connected records</div>
        <div className="ws-folio-records">
          <PanelCount label="Projects" value={projects.length} />
          <PanelCount label="Saved papers" value={papers.length} />
          <PanelCount label="Gap analyses" value={gapAnalyses.length} />
          <PanelCount label="Notes" value={notes.length} />
          <PanelCount label="Reports" value={reports.length} />
        </div>
      </div>

      <div className="ws-right-section">
        <div className="ws-eyebrow">Decision support</div>
        <div className="ws-folio-ai">
          <span
            className={`ws-status-dot ${aiStatus?.available ? 'is-on' : ''}`}
            aria-hidden="true"
          />
          <div>
            <strong>Local AI {aiStatus?.available ? 'available' : 'off by default'}</strong>
            <p>
              {aiStatus?.available
                ? 'AI suggestions are optional and always labelled separately from evidence.'
                : 'Evidence search, gap analysis and planning work without AI.'}
            </p>
          </div>
        </div>
        <Link to="/assistant" className="ws-btn ws-btn-outline ws-btn-sm mt-3">
          <Sparkles aria-hidden="true" /> Open AI Assistant
        </Link>
      </div>

      <div className="ws-right-section">
        <div className="ws-eyebrow">Latest activity</div>
        {sortedActivities.length === 0 ? (
          <p className="mt-2 text-[11.5px] leading-relaxed text-[var(--ws-muted)]">
            No activity recorded yet.
          </p>
        ) : (
          <ul className="ws-folio-activity">
            {sortedActivities.slice(0, 4).map((activity) => (
              <li key={activity.id}>
                <span className="ws-folio-dot" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="font-semibold leading-snug text-[var(--ws-ink-soft)]">
                    {activity.title}
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-[var(--ws-muted)]">
                    {formatRelative(activity.createdAt)}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <Link to="/activity" className="ws-link mt-3 inline-block text-[11.5px]">
          View all activity
        </Link>
      </div>

      <div className="ws-right-section">
        <div className="ws-folio-integrity">
          <ShieldCheck aria-hidden="true" />
          <div>
            <strong>Scientific integrity</strong>
            <p>
              Gaps and questions are scoped to the retrieved corpus. Author-reported statements,
              system observations and AI suggestions are labelled separately.
            </p>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className="ws-app">
      <a
        href="#workspace-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--ws-ink)]"
      >
        Skip to main content
      </a>

      <header className="ws-masthead">
        <div className="ws-masthead-lead">
          <button
            type="button"
            className="ws-icon-btn ws-masthead-icon ws-mobile-only"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <Link to="/dashboard" className="ws-brand-link" aria-label="AWORK.RE dashboard">
            <img src="/logo.png" alt="" aria-hidden="true" />
          </Link>
          <div className="ws-brand-word">
            <strong>AWORK.RE</strong>
            <span>Research Intelligence Desk</span>
          </div>

          <span className="ws-masthead-rule" aria-hidden="true" />

          <div className="ws-topbar-title">
            <nav aria-label="Breadcrumb" className="ws-breadcrumb">
              <Link to="/dashboard">Workspace</Link>
              {routeKey === '/projects/:id' ? (
                <>
                  <span aria-hidden="true">/</span>
                  <Link to="/projects">My Projects</Link>
                  <span aria-hidden="true">/</span>
                  <span className="truncate font-medium text-[var(--ws-ink)]" aria-current="page">
                    {activeProject?.title ?? 'Project workspace'}
                  </span>
                </>
              ) : (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="font-medium text-[var(--ws-ink)]" aria-current="page">
                    {currentNav?.label ?? meta.title}
                  </span>
                </>
              )}
            </nav>
            <div className="ws-topbar-context">
              {routeKey === '/projects/:id' ? 'Project Workspace' : meta.title}
            </div>
          </div>
        </div>

        <div className="ws-topbar-actions">
          <form
            className="hidden lg:flex items-center rounded-lg border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] px-2.5 py-1.5 text-xs text-[var(--ws-ink)] focus-within:border-[var(--ws-accent)] focus-within:bg-white"
            onSubmit={(event) => {
              event.preventDefault();
              const q = globalQuery.trim();
              if (!q) return;
              navigate(`/discover?q=${encodeURIComponent(q)}`);
              setGlobalQuery('');
            }}
          >
            <Search className="mr-1.5 h-3.5 w-3.5 text-[var(--ws-muted)]" aria-hidden="true" />
            <label htmlFor="global-research-search" className="sr-only">
              Global research search
            </label>
            <input
              id="global-research-search"
              type="search"
              value={globalQuery}
              onChange={(event) => setGlobalQuery(event.target.value)}
              placeholder="Search topic, paper, DOI..."
              className="w-44 bg-transparent text-xs text-[var(--ws-ink)] placeholder:text-[var(--ws-muted)] focus:outline-none"
            />
          </form>

          <Link
            to="/assistant"
            className="ws-ai-pill"
            title="Secondary contextual AI Assistant"
          >
            <span
              className={`ws-status-dot ${aiStatus?.available ? 'is-on' : ''}`}
              aria-hidden="true"
            />
            {aiStatus?.available ? 'AI Assistant' : 'AI offline · optional'}
          </Link>

          <button
            type="button"
            className="ws-btn ws-btn-gold ws-btn-sm ws-masthead-new hidden sm:inline-flex"
            onClick={() => navigate('/projects?new=1')}
          >
            <FolderPlus aria-hidden="true" /> New project
          </button>

          <button
            type="button"
            className="ws-icon-btn ws-masthead-icon ws-right-toggle"
            onClick={togglePanel}
            aria-label={panelOpen ? 'Hide context panel' : 'Show context panel'}
            aria-pressed={panelOpen}
            title={panelOpen ? 'Hide context panel' : 'Show context panel'}
          >
            <PanelRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="ws-dropdown-wrap" ref={notificationsRef}>
            <button
              type="button"
              className="ws-icon-btn ws-masthead-icon"
              onClick={() => setNotificationsOpen((prev) => !prev)}
              aria-label={`Recent activity notifications (${activities.length})`}
              aria-expanded={notificationsOpen}
              aria-haspopup="true"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
            </button>
            {notificationsOpen && (
              <div className="ws-dropdown" role="region" aria-label="Recent activity">
                <div className="ws-dropdown-header">
                  Recent activity · {activities.length} recorded
                </div>
                <div className="ws-dropdown-body">
                  {sortedActivities.length === 0 ? (
                    <p className="px-2 py-3 text-xs text-[var(--ws-muted)]">
                      No activity has been recorded yet.
                    </p>
                  ) : (
                    sortedActivities.map((activity) => (
                      <Link
                        key={activity.id}
                        to="/activity"
                        className="ws-dropdown-item"
                        onClick={() => setNotificationsOpen(false)}
                      >
                        <span className="ws-dropdown-bullet" aria-hidden="true" />
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--ws-ink)]">
                            {activity.title}
                          </div>
                          <div className="mt-0.5 text-[10.5px] text-[var(--ws-muted)]">
                            {formatRelative(activity.createdAt)}
                          </div>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
                <div className="ws-dropdown-footer">
                  <Link
                    to="/activity"
                    className="ws-dropdown-item font-semibold text-[var(--ws-accent)]"
                    onClick={() => setNotificationsOpen(false)}
                  >
                    View activity history
                  </Link>
                </div>
              </div>
            )}
          </div>

          <Link
            to="/settings"
            className="ws-icon-btn ws-masthead-icon ws-masthead-settings"
            aria-label="Workspace settings"
            title="Workspace settings"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </Link>

          <Link
            to="/settings"
            className="ws-masthead-avatar hidden md:inline-flex"
            aria-label={`Account settings for ${identity.name}`}
            title={identity.name}
          >
            {initialsFor(identity.name)}
          </Link>
        </div>
      </header>

      <div className="ws-shell">
        {/* Desktop sidebar */}
        <aside
          className="ws-sidebar"
          data-collapsed={collapsed}
          aria-label="Workspace sidebar"
        >
          {!collapsed && (
            <div className="ws-sidebar-head">
              <div className="ws-eyebrow">Research workflow</div>
              <p className="ws-sidebar-title">From question to defended plan.</p>
            </div>
          )}
          <SidebarNav collapsed={collapsed} />
          <div className="ws-sidebar-footer">
            {!collapsed && (
              <>
                <span className="ws-avatar ws-avatar--small" aria-hidden="true">
                  {initialsFor(identity.name)}
                </span>
                <div className="ws-sidebar-footer-text">
                  <strong>{identity.name}</strong>
                  {identity.mode === 'local-guest' ? 'Local guest session' : 'Configured session'}
                </div>
              </>
            )}
            <button
              type="button"
              className="ws-icon-btn ws-sidebar-toggle"
              onClick={toggleCollapsed}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </aside>

        <div className="ws-main-col">
          <div className="ws-body">
            <main id="workspace-main" className="ws-main">
              <div className="ws-page">
                {fatalError ? (
                  <ErrorPanel
                    title="Workspace service unavailable"
                    message={fatalError}
                    onRetry={() => void reload()}
                  />
                ) : initialLoading ? (
                  <LoadingState label="Loading your research workspace" rows={5} />
                ) : (
                  <>
                    {syncWarning && (
                      <div className="mb-4">
                        <Alert tone="warn">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span>{syncWarning} Showing the records that loaded successfully.</span>
                            <button
                              type="button"
                              className="ws-btn ws-btn-outline ws-btn-sm"
                              onClick={() => void reload()}
                              disabled={refreshing}
                            >
                              <RefreshCw
                                className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
                                aria-hidden="true"
                              />
                              Refresh data
                            </button>
                          </div>
                        </Alert>
                      </div>
                    )}
                    <Outlet context={outletContext} />
                  </>
                )}
              </div>
            </main>

            {panelOpen && (
              <aside className="ws-right-panel" aria-label="Context panel">
                {rightPanel ?? defaultRightPanel}
              </aside>
            )}
          </div>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <>
          <div
            className="ws-mobile-overlay"
            onClick={() => setMobileOpen(false)}
            role="presentation"
          />
          <div
            className="ws-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Workspace navigation"
          >
            <div className="ws-sidebar-brand">
              <Link to="/dashboard" className="ws-brand-link" onClick={() => setMobileOpen(false)}>
                <img src="/logo.png" alt="" aria-hidden="true" />
              </Link>
              <div className="ws-brand-word flex-1">
                <strong>AWORK.RE</strong>
                <span>Research Intelligence Desk</span>
              </div>
              <button
                type="button"
                className="ws-icon-btn"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <SidebarNav collapsed={false} onNavigate={() => setMobileOpen(false)} />
            <div className="ws-sidebar-footer">
              <span className="ws-avatar ws-avatar--small" aria-hidden="true">
                {initialsFor(identity.name)}
              </span>
              <div className="ws-sidebar-footer-text">
                <strong>{identity.name}</strong>
                {identity.mode === 'local-guest' ? 'Local guest session' : 'Configured session'}
              </div>
              <FlaskConical className="h-4 w-4 text-[#8f9b8c]" aria-hidden="true" />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function PanelCount({ label, value }: { label: string; value: number }) {
  return (
    <div className="ws-folio-record">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
