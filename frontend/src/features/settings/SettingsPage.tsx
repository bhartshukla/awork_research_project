import { useEffect, useState } from 'react';
import { Download, LogOut, Moon, Sun, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ConfirmationDialog } from '../../components/ui/Modal';

interface ServiceHealthItem {
  name: string;
  configured: boolean;
  available: boolean;
  details: string | null;
}

export function SettingsPage() {
  const { signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const [services, setServices] = useState<ServiceHealthItem[]>([]);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  useEffect(() => {
    api
      .get<{ services: ServiceHealthItem[] }>('/health/services')
      .then((res) => setServices(res.data.services))
      .catch(() => {});
  }, []);

  const handleExportData = async () => {
    try {
      const [projects, papers, notes, reports] = await Promise.all([
        api.get('/projects'),
        api.get('/papers'),
        api.get('/notes'),
        api.get('/reports'),
      ]);
      const bundle = {
        exportedAt: new Date().toISOString(),
        projects: projects.data,
        papers: papers.data,
        notes: notes.data,
        reports: reports.data,
      };
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'awork-re-export.json';
      a.click();
      showToast('Workspace data exported as JSON', 'success');
    } catch {
      showToast('Unable to export workspace data', 'error');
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
            <Button variant="outline" icon={<Download className="h-4 w-4" />} onClick={handleExportData}>
              Export My Data (JSON)
            </Button>
            <Button variant="outline" icon={<LogOut className="h-4 w-4" />} onClick={signOut}>
              Sign Out
            </Button>
            <Button variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDeleteConfirm(true)}>
              Delete Account Session
            </Button>
          </CardContent>
        </Card>
      </div>

      <ConfirmationDialog
        open={deleteConfirm}
        onClose={() => setDeleteConfirm(false)}
        onConfirm={() => {
          localStorage.clear();
          signOut();
        }}
        title="Delete Local Session & Preferences"
        description="This clears your local session and preferences and signs you out. Cloud Firestore records remain protected under your Google account."
        confirmLabel="Clear & Sign Out"
      />
    </div>
  );
}

