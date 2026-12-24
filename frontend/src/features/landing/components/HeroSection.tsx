import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';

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
          Evidence-backed research gap discovery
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

        <p className="mt-6 max-w-[620px] text-pretty text-[16px] leading-[1.75] text-[#475467] sm:text-[17px]">
          Enter a research topic to explore real academic literature, understand existing
          studies, inspect author-reported limitations and identify potential research gaps
          backed by inspectable evidence.
        </p>

        <form onSubmit={handleSubmit} className="mt-9 w-full max-w-[760px]" noValidate>
          <label
            htmlFor="hero-topic"
            className="mb-2.5 block text-center text-sm font-semibold text-[#172033]"
          >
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
                aria-describedby={error ? 'hero-topic-error' : 'hero-topic-hint'}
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
          {error ? (
            <p
              id="hero-topic-error"
              role="alert"
              className="mt-2.5 text-center text-xs font-medium text-red-700"
            >
              {error}
            </p>
          ) : (
            <p id="hero-topic-hint" className="mt-2.5 text-center text-xs text-[#566277]">
              Optional details, refinements and filters are available on the research page.
            </p>
          )}
        </form>

        <div className="mt-6 flex flex-col items-center gap-1.5 text-xs font-medium text-[#566277] sm:flex-row sm:justify-center sm:gap-x-3">
          <div className="flex items-center gap-2.5">
            <span>Public access</span>
            <span className="h-1 w-1 rounded-full bg-[#B7C3D6]" aria-hidden="true" />
            <span>No account required</span>
          </div>
          <span className="hidden h-1 w-1 rounded-full bg-[#B7C3D6] sm:block" aria-hidden="true" />
          <span>Evidence stays attached to every finding</span>
        </div>
      </div>
    </section>
  );
}
