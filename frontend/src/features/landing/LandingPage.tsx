import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Compass,
  FileSearch,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Quote,
  Shield,
  Sparkles,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../context/AuthContext';

const FEATURES = [
  {
    icon: Compass,
    title: 'Multi-Provider Paper Discovery',
    desc: 'Search OpenAlex, Semantic Scholar, Crossref, and arXiv from one unified interface with automatic DOI deduplication.',
  },
  {
    icon: FolderKanban,
    title: 'Structured Project Workspaces',
    desc: 'Organize research questions, objectives, papers, and progress across every stage from Planning to Completion.',
  },
  {
    icon: FileText,
    title: 'Browser & Local PDF Reader',
    desc: 'Read PDFs with zoom, page search, and metadata extraction—processed locally without silent cloud uploads.',
  },
  {
    icon: FileSearch,
    title: 'Structured Paper Analysis',
    desc: 'Extract problems, methodologies, datasets, findings, limitations, and keywords with transparent source tracking.',
  },
  {
    icon: Bot,
    title: 'Privacy-First Local AI (Ollama)',
    desc: 'Summarize papers, compare methods, and outline literature reviews using Qwen2.5 1.5B via local Ollama.',
  },
  {
    icon: Quote,
    title: 'Citations & Report Generator',
    desc: 'Generate APA 7, MLA 9, IEEE, and Chicago citations and assemble structured Markdown research reports.',
  },
];

const WORKFLOW_STEPS = [
  { step: '01', title: 'Discover', desc: 'Query 4+ academic databases simultaneously and filter by year, author, or open access.' },
  { step: '02', title: 'Organize', desc: 'Save papers to your personal library, tag them, and link them to active research projects.' },
  { step: '03', title: 'Analyze', desc: 'Inspect PDFs locally, extract structured sections, and compare methodologies side-by-side.' },
  { step: '04', title: 'Synthesize', desc: 'Draft literature reviews, generate verified citations, and export clean research reports.' },
];

const FAQS = [
  {
    q: 'Does AWORK.RE invent citations or fabricate academic papers?',
    a: 'No. Every paper result comes directly from OpenAlex, Semantic Scholar, Crossref, or arXiv. Missing metadata fields are explicitly flagged rather than fabricated.',
  },
  {
    q: 'How does the AI assistant work without paid API keys?',
    a: 'AWORK.RE connects to your local Ollama runtime (defaulting to qwen2.5:1.5b). If Ollama is offline, the rest of the workspace continues working seamlessly.',
  },
  {
    q: 'Where are my uploaded PDFs stored?',
    a: 'PDFs are processed locally in your browser and local FastAPI backend. No silent external uploads occur.',
  },
  {
    q: 'Is my research data private?',
    a: 'Yes. All projects, saved papers, notes, and reports are scoped to your authenticated UID and protected by strict Firestore Security Rules.',
  },
];

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-xs font-bold text-white">
              AW
            </div>
            <span className="text-lg font-bold tracking-tight">AWORK.RE</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-300">
            <a href="#features" className="hover:text-blue-700 dark:hover:text-blue-400">Features</a>
            <a href="#workflow" className="hover:text-blue-700 dark:hover:text-blue-400">Workflow</a>
            <a href="#integrations" className="hover:text-blue-700 dark:hover:text-blue-400">APIs</a>
            <a href="#faq" className="hover:text-blue-700 dark:hover:text-blue-400">FAQ</a>
          </nav>

          <div className="flex items-center gap-3">
            <Link to={user ? '/dashboard' : '/login'}>
              <Button variant="primary" size="md">
                {user ? 'Open Workspace' : 'Get Started'}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 lg:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="blue" className="mb-4">
            AI-Powered Academic Research &amp; Intelligence Workspace
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
            Your Research. One Intelligent Workspace.
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
            Discover academic knowledge, analyze research papers, organize literature, and turn complex information into meaningful research with AWORK.RE.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to={user ? '/dashboard' : '/login'}>
              <Button variant="primary" size="lg">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#features">
              <Button variant="outline" size="lg">
                Explore Features
              </Button>
            </a>
          </div>
        </div>

        <div className="mt-14 rounded-2xl border border-slate-200 bg-slate-50 p-3 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500">Unified Discovery</p>
                <p className="mt-1 text-lg font-semibold">4 Academic APIs</p>
                <p className="mt-1 text-xs text-slate-500">OpenAlex, Semantic Scholar, Crossref, arXiv</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500">Document Intelligence</p>
                <p className="mt-1 text-lg font-semibold">PDF.js + PyMuPDF</p>
                <p className="mt-1 text-xs text-slate-500">Local extraction, reader &amp; TF-IDF keywords</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500">Local AI Assistant</p>
                <p className="mt-1 text-lg font-semibold">Ollama · Qwen2.5 1.5B</p>
                <p className="mt-1 text-xs text-slate-500">Source-grounded synthesis &amp; comparisons</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-t border-slate-200 bg-slate-50/70 py-16 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight">Everything required for rigorous research</h2>
            <p className="mt-2 text-slate-600 dark:text-slate-400">
              Built for students, PhD candidates, and research teams who value accuracy and structure.
            </p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="workflow" className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight">From question to structured report</h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((w) => (
              <div key={w.step} className="rounded-xl border border-slate-200 p-5 dark:border-slate-800">
                <span className="text-xs font-bold text-blue-700 dark:text-blue-400">STEP {w.step}</span>
                <h3 className="mt-2 text-lg font-semibold">{w.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{w.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="integrations" className="border-t border-slate-200 bg-slate-50/70 py-16 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
              <BookOpen className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase tracking-wider">Academic API Integrations</span>
            </div>
            <h3 className="mt-2 text-xl font-bold">Open, verifiable scholarly sources</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> OpenAlex — works, authors, topics, and OA locations</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Semantic Scholar — citation counts and abstracts</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Crossref REST API — authoritative DOI metadata</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> arXiv — open-access scientific preprints</li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
              <Sparkles className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase tracking-wider">AI &amp; Integrity Guardrails</span>
            </div>
            <h3 className="mt-2 text-xl font-bold">Transparent local AI assistance</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2"><Shield className="h-4 w-4 text-blue-600" /> Clearly separates source facts from AI interpretation</li>
              <li className="flex items-center gap-2"><Shield className="h-4 w-4 text-blue-600" /> Summarizes papers, extracts methods &amp; limitations</li>
              <li className="flex items-center gap-2"><Shield className="h-4 w-4 text-blue-600" /> Generates research questions &amp; literature outlines</li>
              <li className="flex items-center gap-2"><FileSpreadsheet className="h-4 w-4 text-blue-600" /> Graceful fallback when Ollama is offline</li>
            </ul>
          </div>
        </div>
      </section>

      <section id="faq" className="py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight">Frequently Asked Questions</h2>
          <div className="mt-10 space-y-4">
            {FAQS.map((item) => (
              <div key={item.q} className="rounded-xl border border-slate-200 p-5 dark:border-slate-800">
                <h3 className="font-semibold">{item.q}</h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 dark:border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-sm text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
            <span>AWORK.RE</span>
            <span className="font-normal text-slate-400">— Research Smarter. Discover Deeper. Create Better.</span>
          </div>
          <p>© {new Date().getFullYear()} AWORK.RE Academic Workspace.</p>
        </div>
      </footer>
    </div>
  );
}

