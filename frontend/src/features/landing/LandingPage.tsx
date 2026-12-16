import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Compass,
  FileSearch,
  FileText,
  FolderKanban,
  Quote,
  Shield,
  ChevronDown,
  Menu,
  X,
  ArrowUpRight,
  FileSpreadsheet,
  File,
  Layers,
  Target,
  Users,
  GraduationCap,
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
  {
    step: '01',
    title: 'Discover',
    desc: 'Search academic research from supported scholarly sources.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Organize',
    desc: 'Save papers, create research projects, and manage notes.',
    icon: FolderKanban,
  },
  {
    step: '03',
    title: 'Analyze',
    desc: 'Read PDFs, extract findings, and compare methodologies.',
    icon: FileSearch,
  },
  {
    step: '04',
    title: 'Synthesize',
    desc: 'Develop literature reviews, research questions, and structured reports.',
    icon: FileText,
  },
];

const USE_CASES = [
  {
    title: 'Students',
    desc:
      'Discover academic sources, understand research papers, and organize study and project references in one workspace.',
    items: ['Discover academic sources', 'Understand research papers', 'Organize study and project references'],
    icon: GraduationCap,
  },
  {
    title: 'PhD Scholars',
    desc:
      'Manage literature reviews, compare research methodologies, and identify research gaps and future directions.',
    items: ['Manage literature reviews', 'Compare research methodologies', 'Identify research gaps and future directions'],
    icon: Layers,
  },
  {
    title: 'Research Teams',
    desc:
      'Organize research projects, maintain structured findings, and keep consistent research documentation.',
    items: ['Organize research projects', 'Maintain structured findings', 'Keep consistent research documentation'],
    icon: Users,
  },
];

const ACADEMIC_PROVIDERS = [
  { name: 'OpenAlex', desc: 'Works, authors, topics, and open-access locations' },
  { name: 'Semantic Scholar', desc: 'Citation counts and abstracts' },
  { name: 'Crossref', desc: 'Authoritative DOI metadata via REST API' },
  { name: 'arXiv', desc: 'Open-access scientific preprints' },
];

const FAQS = [
  {
    q: 'What is AWORK.RE?',
    a: 'AWORK.RE is an AI-powered academic research and intelligence workspace. It helps you discover academic papers, organize research projects, analyze documents with PDF.js and PyMuPDF, and generate structured research reports—all without paid AI APIs.',
  },
  {
    q: 'Which academic databases are supported?',
    a: 'AWORK.RE queries OpenAlex, Semantic Scholar, Crossref, and arXiv simultaneously with automatic DOI deduplication. Results come directly from these public providers—nothing is fabricated.',
  },
  {
    q: 'Does AWORK.RE generate fake citations?',
    a: 'No. Every paper result comes directly from OpenAlex, Semantic Scholar, Crossref, or arXiv. Missing metadata fields are explicitly flagged rather than fabricated.',
  },
  {
    q: 'How does the AI assistant work?',
    a: 'AWORK.RE connects to your local Ollama runtime (defaulting to qwen2.5:1.5b) running on your own machine. It can summarize papers, extract methods and limitations, and generate research questions. If Ollama is offline, the rest of the workspace continues working normally.',
  },
  {
    q: 'Do I need a paid AI API?',
    a: 'No. Ollama runs locally on your hardware and is optional. There are no paid AI API requirements. If you do not have Ollama installed, AI-dependent features are gracefully unavailable while the rest of the workspace remains fully functional.',
  },
  {
    q: 'Where are uploaded PDFs processed?',
    a: 'PDFs are processed locally in your browser (PDF.js) and by your local FastAPI backend (PyMuPDF). Temporary files are deleted immediately after extraction. No silent external uploads occur, and Firebase Storage is not used.',
  },
  {
    q: 'Is my research data private?',
    a: 'Yes. All projects, saved papers, notes, and reports are scoped to your authenticated Firebase UID and protected by default-deny Firestore Security Rules. In local development mode (before Firebase is configured), data is stored in a local JSON file on your machine only.',
  },
  {
    q: 'Does AWORK.RE support citation styles?',
    a: 'Yes. Generate citations in APA 7, MLA 9, IEEE, and Chicago formats. Missing metadata warnings are shown so you never submit incomplete references.',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      setPrefersReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
  }, []);

  const scrollToSection = (id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100 selection:bg-blue-200 dark:selection:bg-blue-900/60">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/80 backdrop-blur-md dark:border-slate-800/60 dark:bg-slate-950/80 transition-colors">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2"
            onClick={() => setMobileOpen(false)}
          >
            <img src="/awork-logo.svg" alt="AWORK.RE logo" className="h-8 w-8" />
            <span className="text-lg font-bold tracking-tight">AWORK.RE</span>
          </Link>

          <nav
            className={`hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-300`}
            aria-label="Main navigation"
          >
            <a
              href="#features"
              onClick={() => scrollToSection('features')}
              className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
            >
              Features
            </a>
            <a
              href="#workflow"
              onClick={() => scrollToSection('workflow')}
              className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
            >
              Workflow
            </a>
            <a
              href="#integrations"
              onClick={() => scrollToSection('integrations')}
              className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
            >
              Academic APIs
            </a>
            <a
              href="#faq"
              onClick={() => scrollToSection('faq')}
              className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
            >
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link to={user ? '/dashboard' : '/login'}>
              <Button variant="primary" size="md">
                {user ? 'Open Workspace' : 'Get Started'}
              </Button>
            </Link>
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((o) => !o)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile navigation panel */}
        {mobileOpen && (
          <div className="md:hidden fixed inset-0 z-50 bg-slate-950/95 backdrop-blur">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
              <div className="flex items-center gap-2">
                <img src="/awork-logo.svg" alt="AWORK.RE logo" className="h-6 w-6" />
                <span className="font-bold tracking-tight">AWORK.RE</span>
              </div>
              <button
                type="button"
                className="rounded-lg p-2 text-slate-400 hover:text-white"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="px-4 py-6 space-y-4">
              {[
                { href: '#features', label: 'Features' },
                { href: '#workflow', label: 'Workflow' },
                { href: '#integrations', label: 'Academic APIs' },
                { href: '#faq', label: 'FAQ' },
              ].map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => scrollToSection(item.href.replace('#', ''))}
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/50 hover:text-white"
                >
                  {item.label}
                </a>
              ))}
              <Link
                to={user ? '/dashboard' : '/login'}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800"
              >
                {user ? 'Open Workspace' : 'Get Started'}
              </Link>
            </nav>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pt-16 pb-20 sm:px-6 lg:pt-32 lg:pb-28">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div className="space-y-6">
            <Badge variant="blue" className="inline-flex items-center gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider">AWORK.RE</span>
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white leading-tight">
              Your Research. One Intelligent Workspace.
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">
              Discover academic papers, organize research projects, analyze documents, and turn complex academic information into meaningful research.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to={user ? '/dashboard' : '/login'}>
                <Button variant="primary" size="lg">
                  {user ? 'Open Workspace' : 'Get Started'}
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
              <a href="#features" onClick={() => scrollToSection('features')}>
                <Button variant="outline" size="lg">
                  Explore Features
                </Button>
              </a>
            </div>
            <div className="mt-8 flex items-center gap-4 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                No paid AI API required
              </span>
              <span className="flex items-center gap-1.5">
                <Shield className="h-3 w-3 text-blue-600" />
                Local-first processing
              </span>
            </div>
          </div>

          <div className="relative flex justify-center">
            <div className="relative rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
              <img
                src="/images/hero/researcher-laptop.jpg"
                alt="Academic researcher working with laptop and papers"
                className="w-full h-auto min-h-[400px] lg:min-h-[520px] object-cover"
                loading="eager"
                decoding="async"
              />
              {/* App preview overlay in bottom-right */}
              <div className="absolute -bottom-6 -right-6 w-[260px] h-[320px] rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 overflow-hidden z-10 rotate-[-6deg]">
                <div className="h-6 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2 px-2 pt-1">
                  <div className="h-2 w-2 rounded-full bg-red-500" />
                  <div className="h-2 w-2 rounded-full bg-yellow-500" />
                  <div className="h-2 w-2 rounded-full bg-green-500" />
                </div>
                <div className="p-3 space-y-2">
                  <div className="h-3 bg-slate-200 rounded w-3/4 dark:bg-slate-700/60" />
                  <div className="h-3 bg-slate-200 rounded w-1/2 dark:bg-slate-700/60" />
                  <div className="h-3 bg-slate-200 rounded w-full dark:bg-slate-700/60" />
                  <div className="h-3 bg-slate-200 rounded w-2/3 dark:bg-slate-700/60" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Preview Section */}
      <section id="product-preview" className="py-20 border-t border-slate-200/60 dark:border-slate-800/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Built for Academic Research</h2>
            <p className="mt-4 text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
              Real application interfaces for discovering papers, organizing projects, reading documents, analyzing findings, and generating reports.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Preview card 1: Discovery */}
            <div className="group relative rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 hover:border-blue-200 dark:hover:border-blue-900 transition-colors">
              <div className="absolute top-4 right-4 rounded-lg bg-blue-700 px-2 py-1 text-xs font-medium text-white shadow-md">
                Discovery
              </div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700 group-hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-400 dark:group-hover:bg-blue-900/60 transition-colors">
                <Compass className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Multi-Provider Paper Discovery</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Query OpenAlex, Semantic Scholar, Crossref, and arXiv from one interface with automatic DOI deduplication.
              </p>
              <a
                href="/discover"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
              >
                Open Discover <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* Preview card 2: PDF Reader */}
            <div className="group relative rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 hover:border-blue-200 dark:hover:border-blue-900 transition-colors">
              <div className="absolute top-4 right-4 rounded-lg bg-blue-700 px-2 py-1 text-xs font-medium text-white shadow-md">
                Document Reader
              </div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700 group-hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-400 dark:group-hover:bg-blue-900/60 transition-colors">
                <FileText className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Browser & Local PDF Reader</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Read PDFs with zoom, page search, and metadata extraction—processed locally without silent cloud uploads.
              </p>
              <a
                href="/pdf-workspace"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
              >
                Open PDF Reader <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* Preview card 3: Analysis */}
            <div className="group relative rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 hover:border-blue-200 dark:hover:border-blue-900 transition-colors">
              <div className="absolute top-4 right-4 rounded-lg bg-blue-700 px-2 py-1 text-xs font-medium text-white shadow-md">
                Analysis
              </div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700 group-hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-400 dark:group-hover:bg-blue-900/60 transition-colors">
                <FileSearch className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Structured Paper Analysis</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Extract problems, methodologies, datasets, findings, limitations, and keywords with transparent source tracking.
              </p>
              <a
                href="/analysis"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
              >
                Open Analysis <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* Preview card 4: Reports */}
            <div className="group relative rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 hover:border-blue-200 dark:hover:border-blue-900 transition-colors">
              <div className="absolute top-4 right-4 rounded-lg bg-blue-700 px-2 py-1 text-xs font-medium text-white shadow-md">
                Reports
              </div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700 group-hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-400 dark:group-hover:bg-blue-900/60 transition-colors">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Citations & Report Generator</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Generate APA 7, MLA 9, IEEE, and Chicago citations and assemble structured Markdown research reports.
              </p>
              <a
                href="/citations"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
              >
                Open Citations <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-slate-50/50 dark:bg-slate-900/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Everything Required for Rigorous Research</h2>
            <p className="mt-4 text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
              One workspace to discover academic knowledge, organize research, analyze documents, and develop structured research outputs.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-3">
            {FEATURES.map((f, idx) => {
              const Icon = f.icon;
              const isFirst = idx === 0;
              return (
                <div
                  key={f.title}
                  className={`group rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 hover:border-blue-200 dark:hover:border-blue-900 transition-colors ${isFirst ? 'border-blue-700 shadow-sm' : ''}`}
                >
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 group-hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-400 dark:group-hover:bg-blue-900/60 transition-colors">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                    {f.title}
                  </h3>
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Research Workflow Section */}
      <section id="workflow" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">From Question to Structured Research</h2>
          </div>

          <div className="relative max-w-5xl mx-auto">
            <div className="absolute hidden lg:block top-[60px] left-1/2 -translate-x-1/2 w-[1px] h-[calc(100%-120px)] bg-slate-200 dark:bg-slate-800" />

            <div className="grid gap-8 md:grid-cols-4">
              {WORKFLOW_STEPS.map((step, idx) => (
                <div key={step.step} className="relative">
                  {/* Connector line between steps */}
                  {!prefersReducedMotion && idx < WORKFLOW_STEPS.length - 1 && (
                    <div className="absolute -left-1/2 top-[74px] right-0 h-[1px] bg-slate-200 dark:bg-slate-800" />
                  )}
                  <div className="flex flex-col items-center">
                    <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full border border-blue-700 bg-white text-blue-700 shadow-md dark:border-blue-400 dark:text-blue-400 dark:bg-slate-900">
                      <step.icon className="h-6 w-6" />
                    </div>
                    <span className="mt-3 text-xs font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider">
                      {step.step}
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">{step.title}</h3>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 text-center leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Use Cases Section */}
      <section id="use-cases" className="py-20 border-t border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Built for Every Stage of Academic Research</h2>
            <p className="mt-4 text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
              Whether you are a student, PhD scholar, or part of a research team, AWORK.RE adapts to your research workflow.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-3">
            {USE_CASES.map((useCase) => {
              const Icon = useCase.icon;
              return (
                <div
                  key={useCase.title}
                  className="group relative rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900 hover:border-blue-200 dark:hover:border-blue-900 transition-colors"
                >
                  <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700 group-hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-400 dark:group-hover:bg-blue-900/60 transition-colors">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{useCase.title}</h3>
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {useCase.desc}
                  </p>
                  <ul className="mt-6 space-y-2">
                    {useCase.items.map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400">
                        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-blue-700 dark:bg-blue-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          {/* Supporting research photography */}
          <div className="mt-16 relative rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-900/50 sm:p-8 overflow-hidden">
            <div className="grid md:grid-cols-2 gap-6 items-center">
              <div className="relative rounded-xl overflow-hidden aspect-video bg-slate-200 dark:bg-slate-800">
                <img
                  src="/images/use-cases/research-team.jpg"
                  alt="Research team analyzing scientific data"
                  className="w-full h-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Research, Organized</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  From literature review to final report, keep your research structured, sourced, and accessible.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Academic API Integrations Section */}
      <section id="integrations" className="py-20 bg-slate-50/50 dark:bg-slate-900/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Open, Verifiable Scholarly Sources</h2>
            <p className="mt-4 text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
              Results come directly from these public academic providers—nothing is fabricated, and missing metadata is flagged rather than invented.
            </p>
          </div>

          <div className="grid max-w-4xl mx-auto gap-4">
            {ACADEMIC_PROVIDERS.map((p) => (
              <div
                key={p.name}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 hover:border-blue-200 dark:hover:border-blue-900 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-400">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-white">{p.name}</span>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{p.desc}</p>
                  </div>
                </div>
                <span className="text-xs font-medium text-slate-400 dark:text-slate-500">Public · Free</span>
              </div>
            ))}
          </div>

          <div className="mt-10 flex items-center justify-center gap-4 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
              OpenAlex — works, authors, topics, OA locations
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
              Semantic Scholar — citation counts and abstracts
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
              Crossref — DOI metadata via REST API
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
              arXiv — open-access scientific preprints
            </span>
          </div>
        </div>
      </section>

      {/* AI and Privacy Section */}
      <section id="ai-privacy" className="py-20 border-t border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-6">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Research Assistance With Transparent AI</h2>
              <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
                AWORK.RE connects to your local Ollama runtime (defaulting to qwen2.5:1.5b) running on your own machine. Ollama is optional and is not a publicly hosted multi-user AI service.
              </p>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <Shield className="mt-1 h-5 w-5 shrink-0 text-blue-600" />
                  <div>
                    <h4 className="font-semibold text-slate-900 dark:text-white">Local Processing</h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      AI runs on your hardware—no data leaves your machine for inference.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <File className="mt-1 h-5 w-5 shrink-0 text-blue-600" />
                  <div>
                    <h4 className="font-semibold text-slate-900 dark:text-white">Source-Based Assistance</h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Summarize papers, extract methods and limitations, and generate research questions from your own documents.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Target className="mt-1 h-5 w-5 shrink-0 text-blue-600" />
                  <div>
                    <h4 className="font-semibold text-slate-900 dark:text-white">Graceful Fallback</h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      If Ollama is offline, the rest of the workspace continues working normally without AI features.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-900/50 overflow-hidden">
              <img
                src="/images/use-cases/student-study.jpg"
                alt="Student studying research materials"
                className="w-full h-auto min-h-[320px] lg:min-h-[360px] object-cover"
                loading="lazy"
                decoding="async"
              />
              <div className="absolute bottom-4 left-4 right-4 rounded-lg bg-white/90 backdrop-blur p-4 dark:bg-slate-900/90">
                <p className="text-sm font-medium text-slate-900 dark:text-white">AI-assisted document analysis</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Local Ollama · Qwen2.5 1.5B · Optional
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section id="cta" className="py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-blue-700 p-10 md:p-16 text-center dark:border-slate-800">
            <h2 className="text-3xl font-bold tracking-tight text-white">Make Your Next Research Project More Organized.</h2>
            <p className="mt-4 text-lg text-blue-100 dark:text-blue-100 max-w-xl mx-auto leading-relaxed">
              Bring academic discovery, paper analysis, and research organization into one workspace.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to={user ? '/dashboard' : '/login'}>
                <Button variant="primary" size="lg" className="w-full sm:w-auto">
                  Get Started
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 bg-slate-50/50 dark:bg-slate-900/30">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Frequently Asked Questions</h2>
          </div>
          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    className="flex w-full items-center justify-between px-5 py-4 text-left bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    aria-expanded={isOpen}
                    aria-controls={`faq-${idx}`}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                  >
                    <h3 className="font-semibold text-slate-900 dark:text-white">{item.q}</h3>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 transition-transform duration-200 ease-in-out ${
                        prefersReducedMotion ? '' : isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <div
                    id={`faq-${idx}`}
                    className={`border-t border-slate-100 dark:border-slate-800/50 ${
                      isOpen ? 'block' : 'hidden'
                    }`}
                  >
                    <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.a}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-12 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-10">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <img src="/awork-logo.svg" alt="AWORK.RE logo" className="h-7 w-7" />
                <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">AWORK.RE</span>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                AI-Powered Academic Research &amp; Intelligence Workspace.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-4 uppercase tracking-wider">Product</h4>
              <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <a href="#features" onClick={() => scrollToSection('features')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#workflow" onClick={() => scrollToSection('workflow')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Workflow
                  </a>
                </li>
                <li>
                  <a href={user ? '/dashboard' : '/login'} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Dashboard
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-4 uppercase tracking-wider">Research</h4>
              <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <a href="#integrations" onClick={() => scrollToSection('integrations')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Academic APIs
                  </a>
                </li>
                <li>
                  <a href="/ai-assistant" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    AI Assistant
                  </a>
                </li>
                <li>
                  <a href="/analysis" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Paper Analysis
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-4 uppercase tracking-wider">Resources</h4>
              <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <a href="#faq" onClick={() => scrollToSection('faq')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    FAQ
                  </a>
                </li>
                <li>
                  <a href="#product-preview" onClick={() => scrollToSection('product-preview')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Product Preview
                  </a>
                </li>
                <li>
                  <a href="/settings" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Settings
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-200 dark:border-slate-800 pt-8 flex flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
            <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
              <span>AWORK.RE</span>
              <span className="font-normal text-slate-400">— Research Smarter. Discover Deeper. Create Better.</span>
            </div>
            <p className="text-slate-500 dark:text-slate-400">
              © {new Date().getFullYear()} AWORK.RE Academic Workspace.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
