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
      className="relative overflow-hidden border-b border-[#E5EAF2] bg-[#F6F8FC]"
    >
      <div className="landing-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto flex w-full max-w-[920px] flex-col items-center px-5 pb-16 pt-14 text-center sm:px-8 sm:pb-20 sm:pt-20 lg:pb-24 lg:pt-24">
        <p className="flex items-center justify-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2F5AD9]">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#3867F5]" aria-hidden="true" />
          Evidence-backed research gap discovery
        </p>

        <h1
          id="hero-heading"
          className="mt-5 text-balance text-[clamp(2.4rem,5.2vw,4.15rem)] font-semibold leading-[1.05] tracking-[-0.045em] text-[#101B35]"
        >
          <span className="block">Don&apos;t just find research.</span>{' '}
          <span className="block text-[#2F5AD9]">Discover what research is missing.</span>
        </h1>

        <p className="mt-6 max-w-[640px] text-[16.5px] leading-[1.7] text-[#475467] sm:text-[17.5px]">
          Enter a research topic to explore real academic literature, understand existing
          studies, inspect author-reported limitations and identify potential research gaps
          backed by inspectable evidence.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 w-full max-w-[640px]" noValidate>
          <label
            htmlFor="hero-topic"
            className="mb-2 block text-center text-sm font-semibold text-[#172033]"
          >
            Research topic
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A879C]"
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
                placeholder="e.g., Use of Artificial Intelligence in Early Mental Health Detection"
                className="h-13 w-full rounded-lg border border-[#CBD6E6] bg-white py-3 pl-10 pr-3.5 text-left text-sm text-[#172033] shadow-xs placeholder:text-[#7A879C] focus:border-[#3867F5] sm:h-12"
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={error ? 'hero-topic-error' : 'hero-topic-hint'}
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#3867F5] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#2F5AD9]"
            >
              Discover Research Gaps
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {error ? (
            <p id="hero-topic-error" role="alert" className="mt-2 text-center text-xs font-medium text-red-700">
              {error}
            </p>
          ) : (
            <p id="hero-topic-hint" className="mt-2 text-center text-xs text-[#566277]">
              Optional details, refinements and filters are available on the research page.
            </p>
          )}
        </form>

        <p className="mt-4 text-center text-xs font-medium text-[#566277]">
          Public access · No account required · Evidence stays attached to every finding
        </p>
      </div>
    </section>
  );
}
