import { useEffect, useState } from 'react';
import { Bot, Paperclip, Plus, Send, Trash2, ShieldCheck, ShieldAlert } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { api, extractApiError } from '../../services/api';
import { createGuestRepository, localId, localTimestampFields } from '../../services/guestWorkspace';
import { useToast } from '../../context/ToastContext';
import type { AIResponse, SavedPaper } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { SourcesSection, type SourceCardProps } from '../../components/ui/SourceCard';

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

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
}

interface SessionItem {
  id: string;
  title: string;
  messages: ChatMsg[];
}

interface SourceCardApiItem {
  source: {
    id: string;
    title: string;
    authors: string[];
    publication_date?: string | null;
    doi?: string | null;
    original_url?: string | null;
    source_type: string;
    verification_status: 'verified' | 'partial' | 'unverified';
    license?: string | null;
    metadata: Record<string, unknown>;
  };
  evidence: Array<{
    id: string;
    source_id: string;
    excerpt: string;
    page_number?: string | null;
    section?: string | null;
    relevance: number;
    supported_claim_ids: string[];
  }>;
  claims: Array<{
    id: string;
    claim_text: string;
    evidence_ids: string[];
    confidence: number;
    claim_type: string;
  }>;
}

const PRESET_PROMPTS = [
  'Explain the core methodology and identify potential validity threats.',
  'Generate 5 empirical research questions based on this topic.',
  'Create a structured literature review outline from the attached context.',
  'Summarize key datasets, tools, and limitations.',
];

export function AIAssistantPage() {
  const { showToast } = useToast();
  const [aiStatus, setAiStatus] = useState<{ available: boolean; model: string; details: string } | null>(null);
  const [papers, setPapers] = useState<SavedPaper[]>([]);
  const [attachedPaper, setAttachedPaper] = useState<SavedPaper | null>(null);
  const [attachedPdfText, setAttachedPdfText] = useState<string>('');

  const [sessions, setSessions] = useState<SessionItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('awork_ai_sessions') || '[]');
    } catch {
      return [];
    }
  });
  const [activeId, setActiveId] = useState<string>('default');
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [evidenceMode, setEvidenceMode] = useState(false);
  const [lastSources, setLastSources] = useState<SourceCardProps[]>([]);
  const [insufficientEvidence, setInsufficientEvidence] = useState(false);
  const [insufficientMessage, setInsufficientMessage] = useState<string | undefined>();
  const [conflictingSourceIds, setConflictingSourceIds] = useState<string[]>([]);

  useEffect(() => {
    api.get('/ai/status').then((r) => setAiStatus(r.data)).catch(() => {});
    paperRepo.list().then(setPapers).catch(() => setPapers([]));
  }, []);

  const persistSession = (msgs: ChatMsg[]) => {
    const title = msgs[0]?.content.slice(0, 38) || 'New Research Session';
    const next = [
      { id: activeId, title, messages: msgs },
      ...sessions.filter((s) => s.id !== activeId),
    ].slice(0, 12);
    setSessions(next);
    try {
      localStorage.setItem('awork_ai_sessions', JSON.stringify(next));
    } catch {
      /* ignore storage quota errors */
    }
  };

  const startNewSession = () => {
    const newId = `sess-${Date.now()}`;
    setActiveId(newId);
    setMessages([]);
  };

  const handleAttachPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await api.post<{ text: string }>('/pdf/extract', formData);
      setAttachedPdfText(res.data.text);
      showToast(`Attached PDF "${file.name}" as context`, 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to extract PDF'), 'error');
    }
  };

  const sendMessage = async (textToSend = input) => {
    const content = textToSend.trim();
    if (!content) return;
    const nextMessages: ChatMsg[] = [...messages, { role: 'user', content }];
    setMessages(nextMessages);
    setInput('');
    setSending(true);

    const contextText = attachedPdfText || attachedPaper?.abstract || undefined;

    try {
      if (evidenceMode) {
        const res = await api.post<{
          answer: string;
          sources: Array<{
            source: {
              id: string;
              title: string;
              authors: string[];
              publication_date?: string | null;
              doi?: string | null;
              original_url?: string | null;
              source_type: string;
              verification_status: 'verified' | 'partial' | 'unverified';
              license?: string | null;
              metadata: Record<string, unknown>;
            };
            evidence: Array<{
              id: string;
              source_id: string;
              excerpt: string;
              page_number?: string | null;
              section?: string | null;
              relevance: number;
              supported_claim_ids: string[];
            }>;
            claims: Array<{
              id: string;
              claim_text: string;
              evidence_ids: string[];
              confidence: number;
              claim_type: string;
            }>;
          }>;
          claims: Array<{
            id: string;
            claim_text: string;
            evidence_ids: string[];
            confidence: number;
            claim_type: string;
          }>;
          insufficient_evidence: boolean;
          insufficient_message?: string;
          conflicting_sources: string[];
        }>('/evidence/answer', {
          query: content,
          provider_ids: undefined,
          max_sources: 8,
          user_context: contextText,
          task_type: 'general',
        });

        const mappedSources = (res.data.sources || []).map((sc: SourceCardApiItem) => ({
          id: sc.source.id,
          title: sc.source.title,
          authors: sc.source.authors,
          publication_date: sc.source.publication_date,
          doi: sc.source.doi,
          original_url: sc.source.original_url,
          source_type: sc.source.source_type,
          verification_status: sc.source.verification_status,
          license: sc.source.license,
          metadata: sc.source.metadata,
          evidence: sc.evidence,
          claims: sc.claims,
        }));
        setLastSources(mappedSources);
        setInsufficientEvidence(!!res.data.insufficient_evidence);
        setInsufficientMessage(res.data.insufficient_message);
        setConflictingSourceIds(res.data.conflicting_sources || []);

        const replyContent = res.data.insufficient_evidence
          ? `**Insufficient Evidence:** ${res.data.insufficient_message || 'No reliable supporting sources were found for this query.'}`
          : `${res.data.answer}\n\n---\n*Source-grounded answer. Claims are linked to the sources listed below. Verify all claims against original sources.*`;

        const updated: ChatMsg[] = [...nextMessages, { role: 'assistant', content: replyContent }];
        setMessages(updated);
        persistSession(updated);
      } else {
        const res = await api.post<AIResponse>('/ai/chat', {
          messages: nextMessages,
          context_text: contextText,
          paper_title: attachedPaper?.title,
        });

        const replyContent = res.data.available
          ? `${res.data.content}\n\n---\n*General Mode — AI-generated suggestion, not verified evidence. ${res.data.source_distinction}*`
          : `**Local AI Unavailable:** ${res.data.error || 'Ollama service is not reachable.'}`;

        const updated: ChatMsg[] = [...nextMessages, { role: 'assistant', content: replyContent }];
        setMessages(updated);
        persistSession(updated);
      }
    } catch (err) {
      showToast(extractApiError(err, 'AI request failed'), 'error');
    } finally {
      setSending(false);
    }
  };

  const openSourceUrl = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const copySourceCitation = async (citation: string) => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(citation);
      showToast('Citation copied to clipboard', 'success');
    } catch {
      showToast('Unable to copy citation', 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="AI Research Assistant"
        description="Source-grounded research assistance powered by local Ollama (Qwen2.5 1.5B)."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'AI Assistant' }]}
        actions={
          <div className="flex items-center gap-2">
            {aiStatus && (
              <Badge variant={aiStatus.available ? 'green' : 'amber'}>
                {aiStatus.available ? `Ollama Ready (${aiStatus.model})` : `Ollama Offline (${aiStatus.model})`}
              </Badge>
            )}
            <Button
              size="sm"
              variant={evidenceMode ? 'primary' : 'outline'}
              icon={evidenceMode ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
              onClick={() => setEvidenceMode((p) => !p)}
            >
              {evidenceMode ? 'Evidence Mode' : 'General Mode'}
            </Button>
            <Button size="sm" variant="outline" icon={<Plus className="h-4 w-4" />} onClick={startNewSession}>
              New Session
            </Button>
          </div>
        }
      />

      {aiStatus && !aiStatus.available && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <strong>Local Ollama Service Notice:</strong> {aiStatus.details}. Start Ollama and run{' '}
          <code>ollama pull {aiStatus.model}</code> to enable AI responses. Other workspace modules continue working normally.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Sidebar: Research History */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-sm">Research History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-3">
            {sessions.length === 0 ? (
              <p className="text-xs text-slate-500">No saved sessions yet.</p>
            ) : (
              sessions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setActiveId(s.id);
                    setMessages(s.messages);
                  }}
                  className={`block w-full truncate rounded-lg border px-2.5 py-2 text-left text-xs cursor-pointer ${
                    activeId === s.id
                      ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {s.title}
                </button>
              ))
            )}
          </CardContent>
        </Card>

        {/* Main Workspace */}
        <Card className="flex h-[68vh] flex-col lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Bot className="h-4 w-4 text-blue-700" />
              Research Synthesis
            </div>
            <Button size="sm" variant="ghost" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setMessages([])}>
              Clear
            </Button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.length === 0 ? (
              <div className="space-y-3 py-6 text-center">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Ask a research question or select a structured workflow:
                </p>
                <div className="grid gap-2 text-left">
                  {PRESET_PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => sendMessage(p)}
                      className="rounded-lg border border-slate-200 p-2.5 text-xs text-slate-600 hover:border-blue-400 hover:text-blue-700 dark:border-slate-800 dark:text-slate-300 cursor-pointer"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl p-3.5 text-sm ${
                    m.role === 'user'
                      ? 'ml-8 bg-blue-700 text-white'
                      : 'mr-4 border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  {m.role === 'user' ? (
                    <p>{m.content}</p>
                  ) : (
                    <div className="prose prose-sm max-w-none dark:prose-invert">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {evidenceMode && lastSources.length > 0 && (
            <div className="p-4 border-t border-slate-200 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-900/40">
              <SourcesSection
                title="Sources & References"
                sources={lastSources}
                insufficient={insufficientEvidence}
                insufficientMessage={
                  insufficientMessage ||
                  'No reliable supporting sources were found for this query. Please refine your search or try another topic.'
                }
                conflictingSourceIds={conflictingSourceIds}
                onOpenSource={openSourceUrl}
                onCopyCitation={copySourceCitation}
              />
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-slate-100 p-3 dark:border-slate-800"
          >
            <label className="cursor-pointer rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" title="Attach PDF context">
              <Paperclip className="h-4 w-4" />
              <input
                type="file"
                aria-label="Attach PDF context"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={handleAttachPdf}
              />
            </label>
            <input
              type="text"
              aria-label="Ask the AI research assistant"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about methodology, findings, terminology, or literature..."
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <Button type="submit" loading={sending} icon={<Send className="h-4 w-4" />}>
              Send
            </Button>
          </form>
        </Card>

        {/* Right Panel: Relevant Papers & Context */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-sm">Context &amp; References</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-3 text-xs">
            {attachedPdfText && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                PDF text attached ({attachedPdfText.length} chars)
                <button
                  type="button"
                  onClick={() => setAttachedPdfText('')}
                  className="ml-2 underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}
            <p className="font-medium text-slate-500">Attach Saved Paper Abstract:</p>
            <div className="max-h-80 space-y-2 overflow-y-auto">
              {papers.length === 0 ? (
                <p className="text-slate-400">No saved papers in library.</p>
              ) : (
                papers.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setAttachedPaper(attachedPaper?.id === p.id ? null : p)}
                    className={`block w-full rounded-lg border p-2 text-left cursor-pointer ${
                      attachedPaper?.id === p.id
                        ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <p className="line-clamp-2 font-medium">{p.title}</p>
                    <p className="mt-0.5 text-slate-400">{p.publication_year || 'n.d.'}</p>
                  </button>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

