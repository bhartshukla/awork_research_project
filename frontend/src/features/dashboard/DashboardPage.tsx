import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  Compass,
  FileSearch,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Plus,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, extractApiError } from '../../services/api';
import { createGuestRepository, localId, localTimestampFields } from '../../services/guestWorkspace';
import { useAuth } from '../../context/AuthContext';
import type { ActivityItem, PaperAnalysis, ResearchProject, SavedPaper } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/feedback/States';

const projectRepo = createGuestRepository<ResearchProject>({
  store: 'projects',
  endpoint: '/projects',
  makeLocal: (payload) => ({
    ...(payload as unknown as ResearchProject),
    id: localId('project'),
    userId: 'guest-local',
    ...localTimestampFields(),
  }),
});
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
const activityRepo = createGuestRepository<ActivityItem>({
  store: 'activity',
  endpoint: '/activity',
  makeLocal: (payload) => ({
    ...(payload as unknown as ActivityItem),
    id: localId('activity'),
    ...localTimestampFields(),
  }),
});

export function DashboardPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [papers, setPapers] = useState<SavedPaper[]>([]);
  const [analyses, setAnalyses] = useState<PaperAnalysis[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [partialWarning, setPartialWarning] = useState<string | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    setPartialWarning(null);
    try {
      const [projRes, paperRes, analRes, actRes] = await Promise.allSettled([
        projectRepo.list(),
        paperRepo.list(),
        api.get<PaperAnalysis[]>('/pdf/analyses'),
        activityRepo.list(),
      ]);
      if (projRes.status === 'fulfilled') setProjects(projRes.value);
      if (paperRes.status === 'fulfilled') setPapers(paperRes.value);
      if (analRes.status === 'fulfilled') setAnalyses(analRes.value.data);
      if (actRes.status === 'fulfilled') setActivities(actRes.value);
      const results = [projRes, paperRes, analRes, actRes];
      const rejected = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
      if (rejected.length === results.length) {
        setError(extractApiError(rejected[0].reason, 'Unable to load dashboard data'));
      } else if (rejected.length > 0) {
        setPartialWarning(
          `${rejected.length} of ${results.length} dashboard sections could not be loaded. Showing available results.`
        );
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to load dashboard data'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const chartData = projects.slice(0, 6).map((p) => ({
    name: p.title.length > 16 ? `${p.title.slice(0, 16)}…` : p.title,
    progress: p.progress,
  }));

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.displayName || 'Researcher'}`}
        description="Your academic projects, saved literature, and recent analyses in one place."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/projects">
              <Button variant="primary" size="sm" icon={<Plus className="h-4 w-4" />}>
                Create Research Project
              </Button>
            </Link>
            <Link to="/discover">
              <Button variant="outline" size="sm" icon={<Compass className="h-4 w-4" />}>
                Discover Papers
              </Button>
            </Link>
          </div>
        }
      />

      {/* Quick Actions */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Link to="/projects" className="rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-400 dark:border-slate-800 dark:bg-slate-900">
          <FolderKanban className="h-5 w-5 text-blue-700 dark:text-blue-400" />
          <p className="mt-2 text-sm font-semibold">New Project</p>
          <p className="text-xs text-slate-500">Organize a study</p>
        </Link>
        <Link to="/discover" className="rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-400 dark:border-slate-800 dark:bg-slate-900">
          <Compass className="h-5 w-5 text-blue-700 dark:text-blue-400" />
          <p className="mt-2 text-sm font-semibold">Discover Papers</p>
          <p className="text-xs text-slate-500">Search 4 APIs</p>
        </Link>
        <Link to="/pdf-workspace" className="rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-400 dark:border-slate-800 dark:bg-slate-900">
          <FileText className="h-5 w-5 text-blue-700 dark:text-blue-400" />
          <p className="mt-2 text-sm font-semibold">Upload PDF</p>
          <p className="text-xs text-slate-500">Read in-browser; extract via local backend</p>
        </Link>
        <Link to="/analysis" className="rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-400 dark:border-slate-800 dark:bg-slate-900">
          <FileSearch className="h-5 w-5 text-blue-700 dark:text-blue-400" />
          <p className="mt-2 text-sm font-semibold">Analyze Paper</p>
          <p className="text-xs text-slate-500">Structured breakdown</p>
        </Link>
        <Link to="/reports" className="rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-400 dark:border-slate-800 dark:bg-slate-900">
          <FileSpreadsheet className="h-5 w-5 text-blue-700 dark:text-blue-400" />
          <p className="mt-2 text-sm font-semibold">Generate Report</p>
          <p className="text-xs text-slate-500">Export Markdown</p>
        </Link>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadDashboard} />
      ) : (
        <>
          {partialWarning && (
            <div
              role="status"
              className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <span>{partialWarning}</span>
              <Button size="sm" variant="outline" onClick={loadDashboard}>
                Retry
              </Button>
            </div>
          )}
          {/* KPI Summary */}
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">Total Research Projects</p>
                  <p className="mt-1 text-2xl font-bold">{projects.length}</p>
                </div>
                <div className="rounded-lg bg-blue-50 p-2.5 text-blue-700 dark:bg-blue-950 dark:text-blue-400">
                  <FolderKanban className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">Saved Research Papers</p>
                  <p className="mt-1 text-2xl font-bold">{papers.length}</p>
                </div>
                <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                  <BookOpen className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">Paper Analyses</p>
                  <p className="mt-1 text-2xl font-bold">{analyses.length}</p>
                </div>
                <div className="rounded-lg bg-amber-50 p-2.5 text-amber-700 dark:bg-amber-950 dark:text-amber-400">
                  <FileSearch className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Recent Projects & Progress */}
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Research Progress Overview</CardTitle>
                <Link to="/projects" className="text-xs font-medium text-blue-700 hover:underline dark:text-blue-400">
                  View all
                </Link>
              </CardHeader>
              <CardContent>
                {projects.length === 0 ? (
                  <EmptyState
                    icon={<FolderKanban className="h-6 w-6" />}
                    title="No research projects yet"
                    description="Create your first project to track objectives, papers, and progress."
                    action={
                      <Link to="/projects">
                        <Button size="sm">Create Project</Button>
                      </Link>
                    }
                  />
                ) : (
                  <div className="space-y-5">
                    {chartData.length > 0 && (
                      <div className="h-48 w-full overflow-hidden">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartData}>
                            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                            <Tooltip />
                            <Bar dataKey="progress" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {projects.slice(0, 4).map((p) => (
                        <div key={p.id} className="flex items-center justify-between py-2.5">
                          <div>
                            <p className="text-sm font-medium">{p.title}</p>
                            <p className="text-xs text-slate-500">{p.research_domain || 'General Research'}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="blue">{p.status}</Badge>
                            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                              {p.progress}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                {activities.length === 0 ? (
                  <EmptyState
                    icon={<Activity className="h-6 w-6" />}
                    title="No activity yet"
                    description="Actions like saving papers or analyzing PDFs will appear here."
                  />
                ) : (
                  <ul className="space-y-3">
                    {activities.slice(0, 8).map((a) => (
                      <li key={a.id} className="flex items-start gap-2.5 text-sm">
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                        <div>
                          <p className="text-slate-800 dark:text-slate-200">{a.title}</p>
                          <p className="text-xs text-slate-400">
                            {new Date(a.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

