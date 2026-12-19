import { useEffect, useState } from 'react';
import { Download, LogOut, Moon, Sun, Trash2 } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ConfirmationDialog } from '../../components/ui/Modal';
import { guestClearAll, guestGetAll, type GuestStoreName } from '../../services/guestDb';

interface ServiceHealthItem {
  name: string;
  configured: boolean;
  available: boolean;
  details: string | null;
}

const EXPORT_LOCAL_STORES: GuestStoreName[] = [
  'projects',
  'papers',
  'notes',
  'reports',
  'preferences',
  'activity',
  'datasets',
];

function readJsonArray(key: string): unknown[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function SettingsPage() {
  const { signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const [services, setServices] = useState<ServiceHealthItem[]>([]);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    api
      .get<{ services: ServiceHealthItem[] }>('/health/services')
      .then((res) => setServices(res.data.services))
      .catch(() => {});
  }, []);

  const handleExportData = async () => {
    setExporting(true);
    try {
      const localEntries = await Promise.all(
        EXPORT_LOCAL_STORES.map(async (store) => [store, await guestGetAll(store)] as const)
      );
      const localBundle: Record<string, unknown> = Object.fromEntries(localEntries);
      localBundle.aiSessions = readJsonArray('awork_ai_sessions');
      localBundle.searchHistory = readJsonArray('awork_search_history');

      let remoteBundle: Record<string, unknown> | null = null;
      try {
        const res = await api.get<Record<string, unknown>>('/workspace/export');
        if (res.data && typeof res.data === 'object') {
          remoteBundle = res.data;
        }
      } catch {
        // Backend unavailable: export the browser-local guest copy only.
      }

      // Local mirror is the fallback for each collection when the backend
      // copy is unavailable or empty. Always include browser-local additions.
      const backendKeys = ['projects', 'papers', 'notes', 'reports', 'analyses', 'activity'];
      const merged: Record<string, unknown> = { ...localBundle };
      if (remoteBundle) {
        for (const key of backendKeys) {
          const remoteValue = remoteBundle[key];
          if (Array.isArray(remoteValue)) merged[key] = remoteValue;
        }
      }

      const bundle = {
        exportedAt: new Date().toISOString(),
        source: remoteBundle
          ? 'backend + browser-local'
          : 'browser-local (backend unavailable)',
        ...merged,
      };
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'awork-re-guest-export.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(
        remoteBundle
          ? 'Workspace data exported as JSON'
          : 'Browser-local workspace data exported as JSON (backend unavailable)',
        remoteBundle ? 'success' : 'info'
      );
    } catch (err) {
      showToast(extractApiError(err, 'Unable to export workspace data'), 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleResetGuestWorkspace = async () => {
    setResetting(true);
    let backendCleared = false;
    try {
      await api.delete('/workspace/reset');
      backendCleared = true;
    } catch {
      // Continue clearing the browser-local copy if the backend is unreachable.
    }

    try {
      await guestClearAll();
    } catch {
      // Continue clearing auth/session keys even if IndexedDB is unavailable.
    }
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        // Preserve the visual theme preference; remove all workspace data,
        // identity, caches, drafts, sessions, history and pending sync markers.
        if (key && key.startsWith('awork_') && key !== 'awork_theme') {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => localStorage.removeItem(key));
    } catch {
      /* ignore storage access errors */
    }
    try {
      await signOut();
    } catch {
      /* a fresh guest identity is still created on next load */
    }
    setDeleteConfirm(false);
    setResetting(false);
    if (backendCleared) {
      showToast('Workspace reset. Local and backend records for the previous guest identity were removed.', 'success');
    } else {
      showToast(
        'Local workspace reset. Backend records could not be cleared because the backend is unavailable.',
        'info'
      );
    }
  };

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Configure appearance, inspect service health, and manage your workspace data."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Settings' }]}
      />

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <Button
              variant={theme === 'light' ? 'primary' : 'outline'}
              icon={<Sun className="h-4 w-4" />}
              onClick={() => setTheme('light')}
            >
              Light Theme
            </Button>
            <Button
              variant={theme === 'dark' ? 'primary' : 'outline'}
              icon={<Moon className="h-4 w-4" />}
              onClick={() => setTheme('dark')}
            >
              Dark Theme
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Backend &amp; AI Service Status</CardTitle>
          </CardHeader>
          <CardContent>
            {services.length === 0 ? (
              <p className="text-sm text-slate-500">Backend health check unavailable. Ensure FastAPI is running on port 8000.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {services.map((s) => (
                  <div key={s.name} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <p className="font-medium">{s.name}</p>
                      <p className="text-xs text-slate-500">{s.details}</p>
                    </div>
                    <Badge variant={s.available ? 'green' : 'amber'}>
                      {s.available ? 'Available' : 'Unavailable'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Data &amp; Account</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button variant="outline" loading={exporting} icon={<Download className="h-4 w-4" />} onClick={handleExportData}>
              Export My Data (JSON)
            </Button>
            <Button variant="outline" icon={<LogOut className="h-4 w-4" />} onClick={() => { void signOut(); }}>
              Switch Guest Identity
            </Button>
            <Button variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDeleteConfirm(true)}>
              Reset Guest Workspace
            </Button>
          </CardContent>
        </Card>
      </div>

      <ConfirmationDialog
        open={deleteConfirm}
        onClose={() => setDeleteConfirm(false)}
        onConfirm={handleResetGuestWorkspace}
        loading={resetting}
        title="Reset guest workspace?"
        description="Deletes workspace data owned by the current identity: projects, notes, saved papers, reports, analyses, activity, preferences, sessions and search history. Browser-local workspace data for local identities stored in this browser is cleared, and matching backend records for the current identity are removed when the backend is reachable. The selected theme is not affected. This cannot be undone."
        confirmLabel="Reset workspace"
      />
    </div>
  );
}
