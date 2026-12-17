import { useEffect, useState } from 'react';
import { Bot, GitCompareArrows } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { api, extractApiError } from '../../services/api';
import { createGuestRepository, localId, localTimestampFields } from '../../services/guestWorkspace';
import { useToast } from '../../context/ToastContext';
import type { AIResponse, SavedPaper } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/feedback/States';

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

export function ComparePapersPage() {
  const { showToast } = useToast();
  const [papers, setPapers] = useState<SavedPaper[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [aiResult, setAiResult] = useState<AIResponse | null>(null);
  const [comparingAi, setComparingAi] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPapers = async () => {
    setLoading(true);
    setError(null);
    try {
      setPapers(await paperRepo.list());
    } catch (err) {
      setError(extractApiError(err, 'Failed to load saved papers'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPapers();
  }, []);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length < 5
        ? [...prev, id]
        : prev
    );
  };

  const selectedPapers = papers.filter((p) => selectedIds.includes(p.id));

  const runAiComparison = async () => {
    if (selectedPapers.length < 2) {
      showToast('Select at least 2 papers to compare', 'info');
      return;
    }
    setComparingAi(true);
    try {
      const res = await api.post<AIResponse>('/ai/compare-papers', {
        papers: selectedPapers.map((p) => ({
          id: p.id,
          title: p.title,
          authors: p.authors,
          publication_year: p.publication_year,
          abstract: p.abstract,
        })),
      });
      setAiResult(res.data);
      if (!res.data.available && res.data.error) {
        showToast(res.data.error, 'info');
      }
    } catch (err) {
      showToast(extractApiError(err, 'AI comparison failed'), 'error');
    } finally {
      setComparingAi(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Compare Research Papers"
        description="Select 2 to 5 saved papers to compare metadata, abstracts, and run an optional AI synthesis."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Compare Papers' }]}
        actions={
          <Button
            onClick={runAiComparison}
            loading={comparingAi}
            disabled={selectedPapers.length < 2}
            icon={<Bot className="h-4 w-4" />}
          >
            AI-Assisted Comparison
          </Button>
        }
      />

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadPapers} />
      ) : papers.length < 2 ? (
        <EmptyState
          icon={<GitCompareArrows className="h-6 w-6" />}
          title="Save at least 2 papers to compare"
          description="Discover and save academic papers to your library first."
        />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Select Papers ({selectedIds.length}/5)</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 sm:grid-cols-2">
              {papers.map((p) => (
                <label
                  key={p.id}
                  className={`flex items-start gap-2.5 rounded-lg border p-3 text-sm cursor-pointer ${
                    selectedIds.includes(p.id)
                      ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(p.id)}
                    onChange={() => toggleSelect(p.id)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700"
                  />
                  <div>
                    <p className="font-medium">{p.title}</p>
                    <p className="text-xs text-slate-500">
                      {p.publication_year || 'n.d.'} · {p.source}
                    </p>
                  </div>
                </label>
              ))}
            </CardContent>
          </Card>

          {selectedPapers.length >= 2 && (
            <Card>
              <CardHeader>
                <CardTitle>Structured Comparison Table</CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800">
                      <th className="py-2.5 pr-4 font-semibold text-slate-500">Field</th>
                      {selectedPapers.map((p) => (
                        <th key={p.id} className="py-2.5 px-3 font-semibold">{p.title}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    <tr>
                      <td className="py-3 pr-4 font-medium text-slate-500">Authors</td>
                      {selectedPapers.map((p) => (
                        <td key={p.id} className="py-3 px-3 text-xs">{p.authors.slice(0, 4).join(', ') || 'Unavailable'}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-medium text-slate-500">Year</td>
                      {selectedPapers.map((p) => (
                        <td key={p.id} className="py-3 px-3">{p.publication_year || 'n.d.'}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-medium text-slate-500">Source / Citations</td>
                      {selectedPapers.map((p) => (
                        <td key={p.id} className="py-3 px-3 text-xs">
                          {p.source} {p.citation_count !== null ? `(${p.citation_count} citations)` : ''}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-medium text-slate-500">Abstract / Problem</td>
                      {selectedPapers.map((p) => (
                        <td key={p.id} className="py-3 px-3 text-xs leading-relaxed">
                          {p.abstract || 'No abstract available.'}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}

          {aiResult && (
            <Card>
              <CardHeader>
                <CardTitle>AI Comparison Synthesis ({aiResult.model})</CardTitle>
              </CardHeader>
              <CardContent>
                {!aiResult.available ? (
                  <p className="text-sm text-amber-700 dark:text-amber-300">{aiResult.error}</p>
                ) : (
                  <div className="prose prose-sm max-w-none dark:prose-invert">
                    <p className="mb-3 text-xs text-slate-500">{aiResult.source_distinction}</p>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{aiResult.content}</ReactMarkdown>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

