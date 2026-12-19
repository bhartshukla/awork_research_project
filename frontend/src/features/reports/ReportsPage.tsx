import { useEffect, useRef, useState } from 'react';
import { Download, FileSpreadsheet, Plus, Printer, Save, Trash2 } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { createGuestRepository, localId, localTimestampFields } from '../../services/guestWorkspace';
import { useToast } from '../../context/ToastContext';
import type { ReportSection, ResearchProject, ResearchReport, SavedPaper } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button, IconButton } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/feedback/States';

const ALL_SECTIONS = [
  { key: 'abstract', label: 'Abstract' },
  { key: 'introduction', label: 'Introduction' },
  { key: 'background', label: 'Background' },
  { key: 'literature_review', label: 'Literature Review' },
  { key: 'research_problem', label: 'Research Problem' },
  { key: 'research_objectives', label: 'Research Objectives' },
  { key: 'methodology', label: 'Methodology' },
  { key: 'findings', label: 'Findings' },
  { key: 'discussion', label: 'Discussion' },
  { key: 'limitations', label: 'Limitations' },
  { key: 'future_scope', label: 'Future Scope' },
  { key: 'conclusion', label: 'Conclusion' },
];

const DEFAULT_TITLE = 'Literature Review & Research Report';
const DEFAULT_SECTIONS = [
  'abstract',
  'introduction',
  'literature_review',
  'research_objectives',
  'methodology',
  'conclusion',
];

const reportRepo = createGuestRepository<ResearchReport>({
  store: 'reports',
  endpoint: '/reports',
  makeLocal: (payload) => ({
    ...(payload as unknown as ResearchReport),
    id: localId('report'),
    userId: 'guest-local',
    ...localTimestampFields(),
  }),
});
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

export function ReportsPage() {
  const { showToast } = useToast();
  const [reports, setReports] = useState<ResearchReport[]>([]);
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [papers, setPapers] = useState<SavedPaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [title, setTitle] = useState(DEFAULT_TITLE);
  const [projectId, setProjectId] = useState('');
  const [selectedPaperIds, setSelectedPaperIds] = useState<string[]>([]);
  const [selectedSections, setSelectedSections] = useState<string[]>(DEFAULT_SECTIONS);
  const [sections, setSections] = useState<ReportSection[]>([]);
  const [references, setReferences] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const savingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [loadedReports, loadedProjects, loadedPapers] = await Promise.all([
          reportRepo.list(),
          projectRepo.list(),
          paperRepo.list(),
        ]);
        if (cancelled) return;
        setReports(loadedReports);
        setProjects(loadedProjects);
        setPapers(loadedPapers);
      } catch (err) {
        if (cancelled) return;
        setError(extractApiError(err, 'Unable to load reports data'));
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    loadData();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const toggleSectionKey = (key: string) => {
    setSelectedSections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const togglePaperId = (id: string) => {
    setSelectedPaperIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const generateDraft = async () => {
    if (!title.trim() || selectedSections.length === 0) {
      showToast('Provide a report title and select at least one section', 'error');
      return;
    }
    setGenerating(true);
    try {
      const res = await api.post<{
        sections: ReportSection[];
        references: string[];
      }>('/reports/draft', {
        title: title.trim(),
        project_id: projectId || null,
        paper_ids: selectedPaperIds,
        selected_sections: selectedSections,
      });
      setSections(res.data.sections);
      setReferences(res.data.references);
      showToast(
        activeId ? 'Structured report draft regenerated for the open report' : 'Structured report draft generated',
        'success'
      );
    } catch (err) {
      showToast(extractApiError(err, 'Failed to generate report draft'), 'error');
    } finally {
      setGenerating(false);
    }
  };

  const saveReport = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    const payload = {
      title: title.trim(),
      project_id: projectId || null,
      paper_ids: selectedPaperIds,
      selected_sections: selectedSections,
      sections,
      references,
    };
    try {
      if (activeId) {
        const updated = await reportRepo.update(activeId, payload);
        setReports((prev) => prev.map((r) => (r.id === activeId ? updated : r)));
        showToast('Report updated', 'success');
      } else {
        const created = await reportRepo.create(payload);
        setReports((prev) => [created, ...prev]);
        setActiveId(created.id);
        showToast('Report saved', 'success');
      }
    } catch (err) {
      showToast(extractApiError(err, 'Failed to save report'), 'error');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const loadReport = (r: ResearchReport) => {
    setActiveId(r.id);
    setTitle(r.title);
    setProjectId(r.project_id || '');
    setSelectedPaperIds(r.paper_ids);
    setSelectedSections(r.selected_sections);
    setSections(r.sections);
    setReferences(r.references);
  };

  const deleteReport = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      await reportRepo.remove(id);
      setReports((prev) => prev.filter((r) => r.id !== id));
      if (activeId === id) {
        setActiveId(null);
        setTitle(DEFAULT_TITLE);
        setProjectId('');
        setSelectedPaperIds([]);
        setSelectedSections(DEFAULT_SECTIONS);
        setSections([]);
        setReferences([]);
      }
      showToast('Report deleted', 'info');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to delete report'), 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const exportMarkdown = () => {
    const body = sections.map((s) => `## ${s.title}\n\n${s.content}`).join('\n\n');
    const refs = references.length > 0 ? `\n\n## References\n\n${references.map((r, i) => `${i + 1}. ${r}`).join('\n')}` : '';
    const full = `# ${title}\n\n${body}${refs}`;
    const blob = new Blob([full], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.slice(0, 32).replace(/\s+/g, '_') || 'research_report'}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader
        title="Research Report Generator"
        description="Assemble structured research reports from your projects and saved paper metadata."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Reports' }]}
        actions={
          sections.length > 0 && (
            <div className="no-print flex flex-wrap gap-2">
              <Button size="sm" variant="outline" icon={<Download className="h-4 w-4" />} onClick={exportMarkdown}>
                Export Markdown
              </Button>
              <Button size="sm" variant="outline" icon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>
                Print / PDF
              </Button>
              <Button size="sm" loading={saving} icon={<Save className="h-4 w-4" />} onClick={saveReport}>
                Save Report
              </Button>
            </div>
          )
        }
      />

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <Card>
              <CardHeader>
                <CardTitle>Report Builder</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input label="Report Title" value={title} onChange={(e) => setTitle(e.target.value)} />
                <Select label="Source Project" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                  <option value="">None</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </Select>

                <div>
                  <p className="mb-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">Sections</p>
                  <div className="grid grid-cols-2 gap-1.5 text-xs">
                    {ALL_SECTIONS.map((s) => (
                      <label key={s.key} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedSections.includes(s.key)}
                          onChange={() => toggleSectionKey(s.key)}
                        />
                        <span>{s.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {papers.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                      Include Cited Papers ({selectedPaperIds.length})
                    </p>
                    <div className="max-h-36 space-y-1 overflow-y-auto text-xs">
                      {papers.map((p) => (
                        <label key={p.id} className="flex items-start gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedPaperIds.includes(p.id)}
                            onChange={() => togglePaperId(p.id)}
                            className="mt-0.5"
                          />
                          <span className="line-clamp-1">{p.title}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <Button className="w-full" loading={generating} onClick={generateDraft} icon={<Plus className="h-4 w-4" />}>
                  Generate Draft
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Saved Reports ({reports.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {reports.length === 0 ? (
                  <p className="text-xs text-slate-500">No saved reports yet.</p>
                ) : (
                  reports.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => loadReport(r)}
                      className={`flex items-center justify-between rounded-lg border p-2.5 text-xs cursor-pointer ${
                        activeId === r.id ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30' : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <span className="truncate font-medium">{r.title}</span>
                      <IconButton
                        label="Delete report"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteReport(r.id);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-600" />
                      </IconButton>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-8">
            {sections.length === 0 ? (
              <EmptyState
                icon={<FileSpreadsheet className="h-6 w-6" />}
                title="No report draft open"
                description="Choose your sections and source papers on the left, then click Generate Draft."
              />
            ) : (
              <Card>
                <CardContent className="space-y-5">
                  {sections.map((sec, idx) => (
                    <Textarea
                      key={sec.key}
                      label={sec.title}
                      rows={4}
                      value={sec.content}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSections((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, content: val } : s))
                        );
                      }}
                    />
                  ))}

                  {references.length > 0 && (
                    <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                      <h3 className="text-sm font-semibold">References (From Selected Paper Metadata)</h3>
                      <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs text-slate-600 dark:text-slate-300">
                        {references.map((ref, i) => (
                          <li key={i}>{ref}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
