import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpenCheck, FileDown, Layers, ShieldCheck } from 'lucide-react';
import type {
  GapProviderHealth,
  PublicResearchAnalysis,
  ResearchRequest,
  ResearchStage,
} from '../../types';
import {
  extractApiError,
  getResearchAnalysis,
  getResearchProviders,
  isApiNotFound,
  startResearchAnalysis,
} from '../../services/api';
import { LandingNavbar } from '../landing/components/LandingNavbar';
import { LandingFooter } from '../landing/components/LandingFooter';
import { ErrorState } from '../../components/feedback/States';
import { ProgressStages } from './ProgressStages';
import { ResearchForm } from './ResearchForm';
import { ResearchReport } from './ResearchReport';
import {
  EMPTY_RESEARCH_FORM,
  buildResearchRequest,
  validateResearchForm,
  type ResearchFormState,
} from './researchFormState';
import {
  clearResearchSession,
  loadResearchSession,
  saveResearchSession,
} from './researchSession';
import '../landing/landing.css';

const EXPECTATIONS = [
  {
    icon: BookOpenCheck,
    title: 'Real literature, real coverage',
    description:
      'Retrieves records from academic sources and shows how much was actually read — full text, abstract only, or metadata only — plus any provider failures.',
  },
  {
    icon: Layers,
    title: 'Themes, limitations and future work',
    description:
      'Separates deterministic observations from verbatim author-reported limitation and future-work excerpts, each with its paper and provenance.',
  },
  {
    icon: ShieldCheck,
    title: 'Potential gaps with an evidence trail',
    description:
      'Presents evidence-backed candidate gaps in the retrieved literature, with coverage, counter-evidence and a clear label — never proof that research is absent.',
  },
  {
    icon: FileDown,
    title: 'Questions and portable exports',
    description:
      'Suggests evidence-linked research questions and lets you download the report as Markdown or JSON, or print/save it as PDF.',
  },
];

type JobStatus = 'idle' | 'running' | 'completed' | 'failed';

interface ActiveSession {
  analysisId: string;
  sessionToken: string;
}

export function ResearchPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const initialParamsRef = useRef(searchParams);

  const [form, setForm] = useState<ResearchFormState>({ ...EMPTY_RESEARCH_FORM });
  const [starting, setStarting] = useState(false);
  const [status, setStatus] = useState<JobStatus>('idle');
  const [stages, setStages] = useState<ResearchStage[]>([]);
  const [result, setResult] = useState<PublicResearchAnalysis | null>(null);
  const [jobError, setJobError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [session, setSession] = useState<ActiveSession | null>(null);

  const [providerHealth, setProviderHealth] = useState<GapProviderHealth | null>(null);
  const [providerHealthError, setProviderHealthError] = useState<string | null>(null);
  const [providerHealthLoading, setProviderHealthLoading] = useState(true);

  const mountedRef = useRef(false);
  const initializedRef = useRef(false);
  const pollIdRef = useRef(0);
  const sleepTimerRef = useRef<number | null>(null);
  const waitResolverRef = useRef<(() => void) | null>(null);

  const loadProviders = useCallback(async () => {
    setProviderHealthLoading(true);
    setProviderHealthError(null);
    try {
      const data = await getResearchProviders();
      if (!mountedRef.current) return;
      setProviderHealth(data);
    } catch (error) {
      if (!mountedRef.current) return;
      setProviderHealthError(
        extractApiError(error, 'Could not load academic source status.')
      );
    } finally {
      if (mountedRef.current) setProviderHealthLoading(false);
    }
  }, []);

  const watchJob = useCallback(async (analysisId: string, sessionToken: string) => {
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        waitResolverRef.current = resolve;
        sleepTimerRef.current = window.setTimeout(() => {
          sleepTimerRef.current = null;
          waitResolverRef.current = null;
          resolve();
        }, ms);
      });

    const watchId = ++pollIdRef.current;
    let consecutiveFailures = 0;

    while (pollIdRef.current === watchId) {
      try {
        const job = await getResearchAnalysis(analysisId, sessionToken);
        if (pollIdRef.current !== watchId || !mountedRef.current) return;
        consecutiveFailures = 0;
        setStages(job.stages || []);

        if (job.status === 'completed' && job.result) {
          setSession({ analysisId, sessionToken });
          setResult(job.result);
          setStatus('completed');
          setJobError(null);
          setStarting(false);
          return;
        }
        if (job.status === 'failed') {
          setStatus('failed');
          setJobError(
            job.error || 'The research analysis could not be completed. Please try again.'
          );
          setStarting(false);
          return;
        }
        await wait(1000);
      } catch (error) {
        if (pollIdRef.current !== watchId || !mountedRef.current) return;
        if (isApiNotFound(error)) {
          clearResearchSession();
          setSession(null);
          setResult(null);
          setStages([]);
          setStatus('idle');
          setJobError(null);
          setStarting(false);
          setNotice(
            'Your temporary research session has expired or is no longer available. Start a new analysis to continue.'
          );
          return;
        }
        consecutiveFailures += 1;
        if (consecutiveFailures >= 4) {
          setStatus('failed');
          setStarting(false);
          setJobError(
            extractApiError(
              error,
              'Lost connection to the research service while waiting for results.'
            )
          );
          return;
        }
        await wait(1500);
      }
    }
  }, []);

  const startAnalysis = useCallback(
    async (request: ResearchRequest) => {
      // Invalidate any watcher already polling a previous analysis.
      pollIdRef.current += 1;
      setStarting(true);
      setFormError(null);
      setNotice(null);
      setJobError(null);
      setResult(null);
      setStages([]);
      setStatus('running');

      try {
        const job = await startResearchAnalysis(request);
        if (!mountedRef.current) return;
        const stored = {
          analysisId: job.analysis_id,
          sessionToken: job.session_token,
          topic: request.topic,
          startedAt: new Date().toISOString(),
        };
        saveResearchSession(stored);
        setSession({ analysisId: job.analysis_id, sessionToken: job.session_token });
        setStages(job.stages || []);
        if (location.search) {
          // Strip ?topic=...&autostart=1 so a refresh reattaches instead of re-running.
          navigate(location.pathname, { replace: true });
        }
        void watchJob(job.analysis_id, job.session_token);
      } catch (error) {
        if (!mountedRef.current) return;
        setStatus('idle');
        setStarting(false);
        setFormError(
          extractApiError(error, 'Could not start the research analysis. Please try again.')
        );
      }
    },
    [location.pathname, location.search, navigate, watchJob]
  );

  const initializeRef = useRef<() => void>(() => undefined);
  initializeRef.current = () => {
    void loadProviders();

    const params = initialParamsRef.current;
    const queryTopic = (params.get('topic') || '').trim().slice(0, 300);
    const autostart = params.get('autostart') === '1';
    const stored = loadResearchSession();

    if (queryTopic) {
      setForm((prev) => ({ ...prev, topic: queryTopic }));
    }

    if (stored && !autostart && (!queryTopic || stored.topic === queryTopic)) {
      if (!queryTopic && stored.topic) {
        setForm((prev) => (prev.topic ? prev : { ...prev, topic: stored.topic }));
      }
      setSession({ analysisId: stored.analysisId, sessionToken: stored.sessionToken });
      setStatus('running');
      setStages([]);
      setResult(null);
      setJobError(null);
      void watchJob(stored.analysisId, stored.sessionToken);
      return;
    }

    if (stored) clearResearchSession();

    if (autostart) {
      if (queryTopic.length >= 3) {
        const request = buildResearchRequest({ ...EMPTY_RESEARCH_FORM, topic: queryTopic });
        void startAnalysis(request);
      } else {
        setFormError('Enter a research topic of at least 3 characters.');
      }
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    if (!initializedRef.current) {
      initializedRef.current = true;
      initializeRef.current();
    }
    return () => {
      mountedRef.current = false;
      pollIdRef.current += 1;
      if (sleepTimerRef.current !== null) {
        window.clearTimeout(sleepTimerRef.current);
        sleepTimerRef.current = null;
      }
      waitResolverRef.current?.();
      waitResolverRef.current = null;
    };
  }, []);

  const running = starting || status === 'running';

  const handleSubmit = () => {
    const validation = validateResearchForm(form);
    if (validation) {
      setFormError(validation);
      return;
    }
    setFormError(null);
    setNotice(null);
    void startAnalysis(buildResearchRequest(form));
  };

  const handleRefreshProviders = () => {
    void loadProviders();
  };

  return (
    <div className="landing-page min-h-screen bg-[#F6F8FC] text-[#172033]">
      <a href="#main-content" className="landing-skip-link">
        Skip to main content
      </a>
      <LandingNavbar />

      <main id="main-content" tabIndex={-1} className="scroll-mt-[68px] outline-none">
        <section className="border-b border-[#E5EAF2] bg-white">
          <div className="mx-auto w-full max-w-[1240px] px-5 py-9 sm:px-8 sm:py-11 lg:px-10">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2F5AD9]">
              Research intelligence
            </p>
            <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-3xl">
                <h1 className="text-[clamp(2rem,4vw,2.9rem)] font-semibold leading-tight tracking-[-0.04em] text-[#101B35]">
                  Analyze a research topic
                </h1>
                <p className="mt-3 text-[15.5px] leading-relaxed text-[#475467]">
                  Retrieve real academic literature, inspect author-reported limitations and future
                  work, and surface evidence-backed potential gaps and research questions.
                </p>
              </div>
              <p className="shrink-0 rounded-lg border border-[#E5EAF2] bg-[#F6F8FC] px-3 py-2 text-xs font-medium text-[#566277]">
                Public access · No account · Temporary session
              </p>
            </div>
          </div>
        </section>

        <div className="mx-auto w-full max-w-[1240px] space-y-6 px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
          <div className="no-print">
            <ResearchForm
              form={form}
              onChange={setForm}
              onSubmit={handleSubmit}
              running={running}
              providerHealth={providerHealth}
              providerHealthError={providerHealthError}
              providerHealthLoading={providerHealthLoading}
              onRefreshProviders={handleRefreshProviders}
              formError={formError}
            />
          </div>

          {notice && (
            <p
              role="status"
              className="no-print rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900"
            >
              {notice}
            </p>
          )}

          {running && (
            <div className="no-print space-y-3">
              <ProgressStages stages={stages} running />
              <p className="text-xs leading-relaxed text-[#566277]">
                This analysis runs as a temporary session tied to this browser tab and expires
                automatically. Keep this tab open while results are retrieved.
              </p>
            </div>
          )}

          {status === 'failed' && (
            <div className="no-print space-y-3">
              <ErrorState
                message={
                  jobError || 'The research analysis could not be completed. Please try again.'
                }
                onRetry={handleSubmit}
              />
              {stages.length > 0 && (
                <div className="rounded-xl border border-[#E5EAF2] bg-white px-4 py-3 text-xs leading-relaxed text-[#566277]">
                  <span className="font-semibold text-[#334155]">
                    Steps reported before failure:
                  </span>{' '}
                  {stages.map((stage) => stage.label).join(' → ')}
                </div>
              )}
            </div>
          )}

          {status === 'completed' && result && session && (
            <ResearchReport
              result={result}
              analysisId={session.analysisId}
              sessionToken={session.sessionToken}
            />
          )}

          {status === 'idle' && !result && (
            <section
              aria-label="What a research analysis provides"
              className="no-print rounded-2xl border border-[#E5EAF2] bg-white p-5 sm:p-7"
            >
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#101B35]">
                What a completed analysis contains
              </h2>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#475467]">
                Every section below comes from real retrieved records and excerpts. When retrieval
                fails or the corpus is too limited, you see an explicit empty or partial state —
                never fabricated papers, references or findings.
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {EXPECTATIONS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <article
                      key={item.title}
                      className="rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] p-4"
                    >
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#2F5AD9]">
                        <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                      </span>
                      <h3 className="mt-2.5 text-sm font-semibold text-[#101B35]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-[13px] leading-relaxed text-[#566277]">
                        {item.description}
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          <p className="no-print text-xs leading-relaxed text-[#566277]">
            Do not submit confidential or personal information. Public analyses are temporary,
            rate-limited and are not written to any account, profile or workspace.
          </p>
        </div>
      </main>

      <LandingFooter />
    </div>
  );
}
