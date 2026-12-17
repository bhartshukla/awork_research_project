import { useEffect, useState } from 'react';
import { AlertTriangle, Copy, Download, Quote, Search } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { createGuestRepository, localId, localTimestampFields } from '../../services/guestWorkspace';
import { useToast } from '../../context/ToastContext';
import type { CitationEntry, NormalizedPaper, SavedPaper } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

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

export function CitationsPage() {
  const { showToast } = useToast();
  const [savedPapers, setSavedPapers] = useState<SavedPaper[]>([]);
  const [doiInput, setDoiInput] = useState('');
  const [lookingUp, setLookingUp] = useState(false);

  const [title, setTitle] = useState('');
  const [authors, setAuthors] = useState('');
  const [year, setYear] = useState('');
  const [journal, setJournal] = useState('');
  const [doi, setDoi] = useState('');
  const [url, setUrl] = useState('');

  const [citations, setCitations] = useState<CitationEntry[]>([]);
  const [missingFields, setMissingFields] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    paperRepo.list().then(setSavedPapers).catch(() => setSavedPapers([]));
  }, []);

  const populateFromPaper = (p: NormalizedPaper) => {
    setTitle(p.title || '');
    setAuthors((p.authors || []).join(', '));
    setYear(p.publication_year ? String(p.publication_year) : '');
    setJournal(p.journal || '');
    setDoi(p.doi || '');
    setUrl(p.url || '');
  };

  const handleDoiLookup = async () => {
    if (!doiInput.trim()) return;
    setLookingUp(true);
    try {
      const res = await api.post<NormalizedPaper>('/citations/lookup', { doi: doiInput.trim() });
      populateFromPaper(res.data);
      showToast('Metadata retrieved from Crossref', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'DOI lookup failed'), 'error');
    } finally {
      setLookingUp(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await api.post<{ citations: CitationEntry[]; missing_fields: string[] }>(
        '/citations/generate',
        {
          paper: {
            title: title.trim() || null,
            authors: authors.split(',').map((a) => a.trim()).filter(Boolean),
            publication_year: year ? Number(year) : null,
            journal: journal.trim() || null,
            doi: doi.trim() || null,
            url: url.trim() || null,
          },
        }
      );
      setCitations(res.data.citations);
      setMissingFields(res.data.missing_fields);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to generate citations'), 'error');
    } finally {
      setGenerating(false);
    }
  };

  const exportAll = () => {
    if (citations.length === 0) return;
    const text = citations.map((c) => `[${c.style}]\n${c.formatted}`).join('\n\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'citations.txt';
    link.click();
  };

  return (
    <div>
      <PageHeader
        title="Citation Manager"
        description="Generate APA 7th, MLA 9th, IEEE, and Chicago citations from verified metadata."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Citations' }]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Paper Metadata &amp; DOI Lookup</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <div className="flex-1">
                <Input
                  aria-label="Lookup DOI"
                  placeholder="Lookup DOI (e.g., 10.1145/3292500.3330919)"
                  value={doiInput}
                  onChange={(e) => setDoiInput(e.target.value)}
                />
              </div>
              <Button variant="outline" loading={lookingUp} onClick={handleDoiLookup} icon={<Search className="h-4 w-4" />}>
                Lookup DOI
              </Button>
            </div>

            {savedPapers.length > 0 && (
              <Select
                label="Or load from Paper Library"
                defaultValue=""
                onChange={(e) => {
                  const found = savedPapers.find((p) => p.id === e.target.value);
                  if (found) populateFromPaper(found);
                }}
              >
                <option value="">Select a saved paper...</option>
                {savedPapers.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </Select>
            )}

            <form onSubmit={handleGenerate} className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
              <Input label="Authors (comma-separated)" value={authors} onChange={(e) => setAuthors(e.target.value)} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Publication Year" type="number" value={year} onChange={(e) => setYear(e.target.value)} />
                <Input label="Journal / Venue" value={journal} onChange={(e) => setJournal(e.target.value)} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="DOI" value={doi} onChange={(e) => setDoi(e.target.value)} />
                <Input label="URL" value={url} onChange={(e) => setUrl(e.target.value)} />
              </div>
              <Button type="submit" loading={generating} icon={<Quote className="h-4 w-4" />}>
                Generate Citations
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Formatted References</CardTitle>
            {citations.length > 0 && (
              <Button size="sm" variant="outline" icon={<Download className="h-3.5 w-3.5" />} onClick={exportAll}>
                Export .txt
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {missingFields.length > 0 && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Incomplete metadata warning: missing {missingFields.join(', ')}. Missing fields are marked rather than fabricated.
                </span>
              </div>
            )}

            {citations.length === 0 ? (
              <p className="text-sm text-slate-500">
                Enter metadata or look up a DOI to generate APA 7, MLA 9, IEEE, and Chicago citations.
              </p>
            ) : (
              citations.map((c) => (
                <div key={c.style} className="rounded-lg border border-slate-200 p-3.5 dark:border-slate-800">
                  <div className="mb-1.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="blue">{c.style}</Badge>
                      {!c.is_complete && <Badge variant="amber">Incomplete</Badge>}
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Copy className="h-3.5 w-3.5" />}
                      onClick={async () => {
                        await navigator.clipboard.writeText(c.formatted);
                        showToast(`Copied ${c.style} citation`, 'success');
                      }}
                    >
                      Copy
                    </Button>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">{c.formatted}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

