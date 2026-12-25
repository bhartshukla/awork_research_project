import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  CircleHelp,
  FileText,
  Lightbulb,
  Quote,
  Search,
} from 'lucide-react';
import { HERO_WORKFLOW } from '../content';

const FLOW_ICONS = [Search, BookOpen, Quote, Lightbulb, CircleHelp];

export function HeroSection() {
  const navigate = useNavigate();
  const [topic, setTopic] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = topic.trim();
    if (cleaned.length < 3) {
      setError('Enter a research topic of at least 3 characters.');
      return;
    }
    setError('');
    navigate(`/research?topic=${encodeURIComponent(cleaned)}&autostart=1`);
  };

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden border-b border-[#E5EAF2] bg-[#F7F9FD]"
    >
      <div className="landing-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_50%_0%,rgba(56,103,245,0.12),transparent_68%)]"
        aria-hidden="true"
      />
      <div className="relative mx-auto flex w-full max-w-[1160px] flex-col items-center px-5 pb-16 pt-14 text-center sm:px-8 sm:pb-20 sm:pt-20 lg:pb-24 lg:pt-24">
        <p className="inline-flex items-center gap-2 rounded-full border border-[#D5DFF3] bg-white/85 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2F5AD9] shadow-[0_8px_26px_-18px_rgba(16,27,53,0.45)] backdrop-blur sm:gap-2.5 sm:px-4 sm:text-[11px] sm:tracking-[0.18em]">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#3867F5]" aria-hidden="true" />
          Academic Research Intelligence
        </p>

        <h1
          id="hero-heading"
          className="mt-6 max-w-[1080px] text-balance text-[clamp(2.35rem,4.5vw,3.625rem)] font-semibold leading-[1.07] tracking-[-0.045em] text-[#101B35]"
        >
          <span className="block lg:whitespace-nowrap">Don&apos;t just find research.</span>{' '}
          <span className="block text-[#2F5AD9] lg:whitespace-nowrap">
            Discover what research is missing.
          </span>
        </h1>

        <p className="mt-6 max-w-[660px] text-pretty text-[16px] leading-[1.75] text-[#475467] sm:text-[17px]">
          Explore academic literature, understand existing studies, inspect author-reported
          limitations and identify potential research gaps supported by evidence from retrieved
          papers.
        </p>

        <form onSubmit={handleSubmit} className="mt-9 w-full max-w-[760px]" noValidate>
          <label htmlFor="hero-topic" className="sr-only">
            Research topic
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#7A879C]"
                aria-hidden="true"
              />
              <input
                id="hero-topic"
                type="text"
                value={topic}
                onChange={(event) => {
                  setTopic(event.target.value);
                  if (error) setError('');
                }}
                maxLength={300}
                placeholder="e.g., AI in early mental health detection"
                className="h-[52px] w-full rounded-xl border border-[#CBD6E6] bg-white py-3 pl-11 pr-4 text-left text-[15px] text-[#172033] shadow-[0_8px_24px_-18px_rgba(16,27,53,0.45)] transition placeholder:text-[#7A879C] focus:border-[#3867F5] focus:outline-none focus:ring-4 focus:ring-[#3867F5]/15"
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={error ? 'hero-topic-error' : undefined}
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#3867F5] px-6 text-[15px] font-semibold text-white shadow-[0_14px_30px_-14px_rgba(56,103,245,0.9)] transition hover:-translate-y-0.5 hover:bg-[#2F5AD9] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#3867F5]/25"
            >
              Discover Research Gaps
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {error && (
            <p
              id="hero-topic-error"
              role="alert"
              className="mt-2.5 text-center text-xs font-medium text-red-700"
            >
              {error}
            </p>
          )}
        </form>

        <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
          <a
            href="#how-it-works"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[#1F3F9E] transition-colors hover:bg-[#EEF2FF] hover:text-[#101B35]"
          >
            See How It Works
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>
          <span className="hidden h-4 w-px bg-[#CBD6E6] sm:block" aria-hidden="true" />
          <p className="text-sm font-medium text-[#334155]">
            Real academic sources. Inspectable evidence. Transparent limitations.
          </p>
        </div>

        <div className="mt-12 w-full max-w-[980px] rounded-2xl border border-[#DCE4F0] bg-white/85 p-4 text-left shadow-[0_24px_60px_-46px_rgba(16,27,53,0.5)] backdrop-blur sm:p-5">
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2F5AD9]">
              Illustrative research workflow
            </p>
            <p className="text-[11px] text-[#566277]">
              Evidence stays attached from source record to research question
            </p>
          </div>
          <ol className="mt-4 grid gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {HERO_WORKFLOW.map((step, index) => {
              const Icon = FLOW_ICONS[index];
              return (
                <li
                  key={step.label}
                  className="relative flex items-start gap-2.5 rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] px-3 py-3 lg:flex-col lg:gap-2"
                >
                  <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#2F5AD9] lg:mt-0">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold leading-snug text-[#101B35]">
                      {step.label}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-[#566277]">
                      {step.concept}
                    </span>
                  </span>
                  {index < HERO_WORKFLOW.length - 1 && (
                    <span
                      className="absolute -right-[9px] top-1/2 z-10 hidden h-4 w-4 -translate-y-1/2 items-center justify-center rounded-full border border-[#DCE4F0] bg-white text-[#7A879C] lg:inline-flex"
                      aria-hidden="true"
                    >
                      <ArrowRight className="h-2.5 w-2.5" />
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-[#566277]">
            <FileText className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
            Illustrative product concepts only. No papers, findings or references are shown until
            you run an analysis on real retrieved records.
          </p>
        </div>
      </div>
    </section>
  );
}
