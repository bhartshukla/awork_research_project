import { useEffect, useState } from 'react';
import { Download, FileSearch, Trash2, Upload } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import type { PaperAnalysis } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button, IconButton } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/feedback/States';

export function PaperAnalysisPage() {
  const { showToast } = useToast();
  const [analyses, setAnalyses] = useState<PaperAnalysis[]>([]);
  const [selected, setSelected] = useState<PaperAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [textInput, setTextInput] = useState('');
  const [file, setFile] = useState<File | null>(null);

  const loadAnalyses = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await api.get<PaperAnalysis[]>('/pdf/analyses');
      setAnalyses(res.data);
      if (res.data.length > 0) setSelected(res.data[0]);
    } catch (err) {
      setLoadError(extractApiError(err, 'Failed to load saved analyses'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalyses();
  }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file && textInput.trim().length < 20) {
      showToast('Upload a PDF or paste at least 20 characters of paper text', 'error');
      return;
    }
    setAnalyzing(true);
    try {
      const formData = new FormData();
      if (file) formData.append('file', file);
      if (title.trim()) formData.append('title', title.trim());
      if (textInput.trim()) formData.append('text', textInput.trim());
      formData.append('save', 'true');

      const res = await api.post<PaperAnalysis>('/pdf/analyze', formData);
      setAnalyses((prev) => [res.data, ...prev]);
      setSelected(res.data);
      setFile(null);
      setTextInput('');
      setTitle('');
      showToast('Structured analysis completed and saved', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Paper analysis failed'), 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/pdf/analyses/${id}`);
      const next = analyses.filter((a) => a.id !== id);
      setAnalyses(next);
      if (selected?.id === id) setSelected(next[0] || null);
      showToast('Analysis deleted', 'info');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to delete analysis'), 'error');
    }
  };

  const exportMarkdown = (a: PaperAnalysis) => {
    const md = [
      `# ${a.title}`,
      `## Overview\n${a.overview || 'Unavailable'}`,
      `## Abstract\n${a.abstract || 'Unavailable'}`,
      `## Research Problem\n${a.research_problem || 'Unavailable'}`,
      `## Methodology\n${a.methodology || 'Unavailable'}`,
      `## Dataset & Tools\n${a.dataset_and_tools || 'Unavailable'}`,
      `## Main Findings\n${a.main_findings.map((f) => `- ${f}`).join('\n') || 'Unavailable'}`,
      `## Limitations\n${a.limitations.map((l) => `- ${l}`).join('\n') || 'Unavailable'}`,
      `## Future Scope\n${a.future_scope.map((f) => `- ${f}`).join('\n') || 'Unavailable'}`,
      `## Keywords\n${a.keywords.join(', ') || 'Unavailable'}`,
    ].join('\n\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${a.title.slice(0, 32).replace(/\s+/g, '_')}_analysis.md`;
    link.click();
  };

  return (
    <div>
      <PageHeader
        title="Research Paper Analysis"
        description="Extract structured research problems, methodologies, datasets, findings, and limitations."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Paper Analysis' }]}
      />

      {loadError && (
        <div className="mb-4">
          <ErrorState message={loadError} onRetry={loadAnalyses} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Run New Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAnalyze} className="space-y-3">
                <Input label="Paper Title (optional for PDF)" value={title} onChange={(e) => setTitle(e.target.value)} />
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Upload PDF
                  </label>
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 p-3 text-xs text-slate-600 hover:border-blue-500 dark:border-slate-700 dark:text-slate-300">
                    <Upload className="h-4 w-4" />
                    <span>{file ? file.name : 'Choose .pdf file'}</span>
                    <input
                      type="file"
                      aria-label="Upload PDF for analysis"
                      accept=".pdf,application/pdf"
                      className="hidden"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
                <Textarea
                  label="Or Paste Paper Text"
                  rows={4}
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Paste abstract, methodology, and findings..."
                />
                <Button type="submit" className="w-full" loading={analyzing} icon={<FileSearch className="h-4 w-4" />}>
                  Analyze Paper
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Saved Analyses ({analyses.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {loading ? (
                <LoadingSkeleton rows={2} />
              ) : analyses.length === 0 ? (
                <p className="text-xs text-slate-500">No analyses saved yet.</p>
              ) : (
                analyses.map((a) => (
                  <div
                    key={a.id}
                    className={`flex items-center justify-between rounded-lg border p-2.5 text-xs cursor-pointer ${
                      selected?.id === a.id
                        ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                    onClick={() => setSelected(a)}
                  >
                    <span className="truncate font-medium">{a.title}</span>
                    <IconButton
                      label="Delete analysis"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(a.id);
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

        <div className="lg:col-span-2">
          {!selected ? (
            <EmptyState
              icon={<FileSearch className="h-6 w-6" />}
              title="No analysis selected"
              description="Upload a PDF or paste paper text on the left to generate a structured 12-section breakdown."
            />
          ) : (
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div>
                  <CardTitle>{selected.title}</CardTitle>
                  <p className="mt-1 text-xs text-slate-500">Method: {selected.extraction_method}</p>
                </div>
                <Button size="sm" variant="outline" icon={<Download className="h-3.5 w-3.5" />} onClick={() => exportMarkdown(selected)}>
                  Export .md
                </Button>
              </CardHeader>
              <CardContent className="space-y-5 text-sm">
                {selected.unavailable_sections.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                    Sections not explicitly found in source text: {selected.unavailable_sections.join(', ')}
                  </div>
                )}

                <SectionBlock title="Overview & Abstract" body={selected.abstract || selected.overview} />
                <SectionBlock title="Research Problem" body={selected.research_problem} />
                <ListBlock title="Research Objectives" items={selected.research_objectives} />
                <ListBlock title="Research Questions" items={selected.research_questions} />
                <SectionBlock title="Methodology" body={selected.methodology} />
                <SectionBlock title="Dataset & Tools" body={selected.dataset_and_tools} />
                <ListBlock title="Main Findings" items={selected.main_findings} />
                <ListBlock title="Limitations" items={selected.limitations} />
                <ListBlock title="Future Scope" items={selected.future_scope} />

                <div>
                  <h3 className="text-xs font-semibold uppercase text-slate-500">Keywords</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selected.keywords.length > 0 ? (
                      selected.keywords.map((kw) => <Badge key={kw} variant="blue">{kw}</Badge>)
                    ) : (
                      <span className="text-xs text-slate-400">Unavailable</span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionBlock({ title, body }: { title: string; body: string | null }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase text-slate-500">{title}</h3>
      <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-300">
        {body || <span className="italic text-slate-400">Not extracted from source text.</span>}
      </p>
    </div>
  );
}

function ListBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase text-slate-500">{title}</h3>
      {items.length > 0 ? (
        <ul className="mt-1 list-disc space-y-1 pl-5 text-slate-700 dark:text-slate-300">
          {items.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-xs italic text-slate-400">Not extracted from source text.</p>
      )}
    </div>
  );
}

