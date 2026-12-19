import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileSearch,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  GitCompareArrows,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Moon,
  Quote,
  RotateCcw,
  Settings,
  StickyNote,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { isGuestProfile } from '../../services/guestIdentity';
import { Badge } from '../ui/Badge';


const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/discover', label: 'Discover Papers', icon: Compass },
  { to: '/library', label: 'Paper Library', icon: BookOpen },
  { to: '/pdf-workspace', label: 'PDF Reader', icon: FileText },
  { to: '/analysis', label: 'Paper Analysis', icon: FileSearch },
  { to: '/compare', label: 'Compare Papers', icon: GitCompareArrows },
  { to: '/ai-assistant', label: 'AI Assistant', icon: Bot },
  { to: '/citations', label: 'Citations', icon: Quote },
  { to: '/notes', label: 'Research Notes', icon: StickyNote },
  { to: '/gap-explorer', label: 'Gap Explorer', icon: Lightbulb },
  { to: '/reports', label: 'Reports', icon: FileSpreadsheet },
];

export function AppLayout() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileDialogRef = useRef<HTMLDivElement | null>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement | null>(null);

  const isGuest = !user || isGuestProfile(user);
  const isLocalAccount = Boolean(user?.isDevUser);
  const resetLabel = isGuest ? 'Reset guest workspace' : 'Reset local workspace';
  const workspaceBadge = isGuest
    ? { label: 'Guest workspace', variant: 'blue' as const }
    : user?.isDevUser
      ? { label: 'Local dev workspace', variant: 'amber' as const }
      : { label: 'Authenticated workspace', variant: 'green' as const };

  const handleResetWorkspace = () => {
    navigate('/settings');
    setMobileOpen(false);
  };

  useEffect(() => {
    if (!mobileOpen) return;
    const dialog = mobileDialogRef.current;
    const trigger = mobileTriggerRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const getFocusable = () =>
      Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ) || []
      ).filter((el) => el.offsetParent !== null);
    (getFocusable()[0] || dialog)?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        return;
      }
      if (e.key !== 'Tab') return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        e.preventDefault();
        dialog?.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      (trigger || previouslyFocused)?.focus?.();
    };
  }, [mobileOpen]);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-slate-900">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
          <NavLink to="/dashboard" className="flex items-center gap-2 overflow-hidden">
            <img src="/awork-logo.svg" alt="AWORK.RE logo" className="h-8 w-8 shrink-0" />
            {!collapsed && (
              <span className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-white">
                AWORK.RE
              </span>
            )}
          </NavLink>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:inline-flex dark:hover:bg-slate-800"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Main navigation" className="space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  }`
                }
                title={collapsed ? item.label : undefined}
                aria-label={collapsed ? item.label : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-200 p-3 dark:border-slate-800 space-y-1">
        <NavLink
          to="/profile"
          onClick={() => setMobileOpen(false)}
          title={collapsed ? 'Profile' : undefined}
          aria-label={collapsed ? 'Profile' : undefined}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
            }`
          }
        >
          <User className="h-4 w-4 shrink-0" />
          {!collapsed && <span className="truncate">Profile</span>}
        </NavLink>
        <NavLink
          to="/settings"
          onClick={() => setMobileOpen(false)}
          title={collapsed ? 'Settings' : undefined}
          aria-label={collapsed ? 'Settings' : undefined}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
            }`
          }
        >
          <Settings className="h-4 w-4 shrink-0" />
          {!collapsed && <span className="truncate">Settings</span>}
        </NavLink>
        {isLocalAccount && (
          <button
            type="button"
            onClick={handleResetWorkspace}
            title={collapsed ? resetLabel : undefined}
            aria-label={collapsed ? resetLabel : undefined}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{resetLabel}</span>}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <aside
        className={`no-print hidden shrink-0 border-r border-slate-200 transition-all duration-200 lg:block dark:border-slate-800 ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} aria-hidden="true" />
          <div
            ref={mobileDialogRef}
            id="workspace-mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Workspace navigation"
            tabIndex={-1}
            className="relative z-10 w-64 border-r border-slate-200 outline-none dark:border-slate-800"
          >
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <button
              ref={mobileTriggerRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              aria-controls="workspace-mobile-navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="hidden text-sm font-medium text-slate-500 sm:inline dark:text-slate-400">
              Academic Research &amp; Intelligence Workspace
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant={workspaceBadge.variant}>{workspaceBadge.label}</Badge>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <NavLink
              to="/profile"
              aria-label={`Profile: ${user?.displayName || 'Guest Researcher'}`}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-700 text-xs font-semibold text-white">
                {(user?.displayName || 'G').charAt(0).toUpperCase()}
              </div>
              <span className="hidden max-w-[140px] truncate font-medium text-slate-700 sm:inline dark:text-slate-200">
                {user?.displayName || 'Guest Researcher'}
              </span>
            </NavLink>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
