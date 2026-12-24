import { Compass, Sparkles } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import type { ResearchFormState } from './researchFormState';

interface ResearchFormProps {
  form: ResearchFormState;
  onChange: (next: ResearchFormState) => void;
  onSubmit: () => void;
  running: boolean;
  formError: string | null;
}

export function ResearchForm({
  form,
  onChange,
  onSubmit,
  running,
  formError,
}: ResearchFormProps) {
  const update = <K extends keyof ResearchFormState>(key: K, value: ResearchFormState[K]) => {
    onChange({ ...form, [key]: value });
  };

  return (
    <section
      aria-labelledby="research-form-heading"
      className="rounded-2xl border border-[#DCE4F0] bg-white p-5 shadow-[0_18px_44px_-34px_rgba(16,27,53,0.4)] sm:p-7"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#2F5AD9]">
          <Compass className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 id="research-form-heading" className="text-lg font-semibold tracking-[-0.02em] text-[#101B35]">
            Analyze a research topic
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#566277]">
            Retrieve real literature and surface evidence-backed potential research gaps. No account
            is needed.
          </p>
        </div>
      </div>

      <form
        className="mt-6 space-y-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <div>
          <label htmlFor="research-topic" className="mb-1.5 block text-sm font-semibold text-[#172033]">
            Research topic
          </label>
          <input
            id="research-topic"
            type="text"
            value={form.topic}
            onChange={(event) => update('topic', event.target.value)}
            maxLength={300}
            required
            placeholder="e.g., Use of Artificial Intelligence in Early Mental Health Detection"
            className="w-full rounded-lg border border-[#CBD6E6] bg-white px-3.5 py-2.5 text-sm text-[#172033] placeholder:text-[#7A879C] focus:border-[#3867F5]"
            aria-describedby="research-topic-help"
          />
          <p id="research-topic-help" className="mt-1.5 text-xs text-[#566277]">
            Enter a topic, research problem or research area (3-300 characters).
          </p>
        </div>

        <Textarea
          id="research-question"
          label="Research question (optional)"
          value={form.researchQuestion}
          onChange={(event) => update('researchQuestion', event.target.value)}
          rows={2}
          maxLength={1000}
          placeholder="e.g., How is AI-based early mental health detection evaluated across clinical settings?"
        />

        <details className="rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] px-4 py-3">
          <summary className="cursor-pointer text-sm font-semibold text-[#172033]">
            Optional refinements
          </summary>
          <div className="mt-4 space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                id="research-domain"
                label="Academic discipline (optional)"
                value={form.domain}
                onChange={(event) => update('domain', event.target.value)}
                maxLength={120}
                placeholder="e.g., Public Health, Computer Science"
              />
              <Input
                id="research-keywords"
                label="Keywords (comma-separated, optional)"
                value={form.keywords}
                onChange={(event) => update('keywords', event.target.value)}
                placeholder="e.g., early detection, machine learning, screening"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                id="research-year-from"
                label="Year from (optional)"
                type="number"
                min={1800}
                max={2100}
                value={form.yearFrom}
                onChange={(event) => update('yearFrom', event.target.value)}
                placeholder="2015"
              />
              <Input
                id="research-year-to"
                label="Year to (optional)"
                type="number"
                min={1800}
                max={2100}
                value={form.yearTo}
                onChange={(event) => update('yearTo', event.target.value)}
                placeholder="2026"
              />
              <Input
                id="research-max-papers"
                label="Maximum unique papers (1-25)"
                type="number"
                min={1}
                max={25}
                value={form.maxPapers}
                onChange={(event) => update('maxPapers', event.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2.5">
              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[#334155]">
                <input
                  type="checkbox"
                  checked={form.includeFullText}
                  onChange={(event) => update('includeFullText', event.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#3867F5]"
                />
                <span>
                  Retrieve open-access full text when legally available
                  <span className="block text-xs text-[#566277]">
                    Paywalls are never bypassed. Papers without accessible full text are analyzed at
                    abstract or metadata level only.
                  </span>
                </span>
              </label>
            </div>
          </div>
        </details>

        <div className="rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] px-4 py-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#566277]">
            Academic sources
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#566277]">
            Available scholarly sources are queried automatically. If a source is unavailable or
            rate-limited, your report shows the coverage limitation — partial results are never
            presented as complete.
          </p>
        </div>

        {formError && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
          >
            {formError}
          </p>
        )}

        <div className="flex flex-col gap-2 border-t border-[#E5EAF2] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-[#566277]">
            Findings describe only the retrieved corpus, not the global literature. Potential gaps
            are not proof that research is absent.
          </p>
          <Button
            type="submit"
            size="lg"
            loading={running}
            icon={<Sparkles className="h-4 w-4" />}
            className="shrink-0"
          >
            {running ? 'Analyzing literature...' : 'Analyze Research Gaps'}
          </Button>
        </div>
      </form>
    </section>
  );
}
