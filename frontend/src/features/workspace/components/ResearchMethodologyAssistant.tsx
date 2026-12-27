import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FileText,
  FlaskConical,
  Save,
  ShieldAlert,
} from 'lucide-react';
import type {
  MethodologyResponse,
  ResearchQuestion,
  SampleSizeRequest,
  SampleSizeResponse,
} from '../../../types';
import {
  Badge,
  SectionCard,
  Alert,
  EmptyState,
  InlineSpinner,
} from './WorkspaceUi';
import { workspaceApi, workspaceErrorMessage } from '../../../services/workspaceApi';

export function ResearchMethodologyAssistant({
  question,
  projectId,
}: {
  question: ResearchQuestion | null;
  projectId?: string | null;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<MethodologyResponse | null>(null);
  const [sampleSize, setSampleSize] = useState<SampleSizeResponse | null>(null);
  const [sampleSizeLoading, setSampleSizeLoading] = useState(false);
  const [sampleSizeError, setSampleSizeError] = useState<string | null>(null);
  const [effectSize, setEffectSize] = useState('');
  const [alpha, setAlpha] = useState('0.05');
  const [power, setPower] = useState('0.8');
  const [populationSize, setPopulationSize] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!question) return;
    setLoading(true);
    setError(null);
    try {
      const response = await workspaceApi.recommendMethodology({
        question_id: question.id,
        question_text: question.question,
        gap_id: question.gap_id,
        gap_title: question.gap_title,
        gap_kind: 'limitation',
        gap_terms: question.variables?.map((v) => v.name) ?? [],
        domain: question.context?.domain ?? '',
        population: question.context?.population ?? '',
        variables: question.variables?.map((v) => v.name) ?? [],
        paper_ids: question.paper_ids ?? [],
        evidence_excerpts: (question.evidence ?? []).map((e: any) => e.excerpt ?? ''),
        researcher_constraints: null,
      });
      setData(response);
    } catch (e) {
      setError(workspaceErrorMessage(e, 'Could not generate methodology recommendations.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSampleSize = async (studyType: string) => {
    setSampleSizeLoading(true);
    setSampleSizeError(null);
    try {
      const payload: SampleSizeRequest = {
        study_type: studyType,
        effect_size: effectSize ? Number(effectSize) : null,
        alpha: alpha ? Number(alpha) : null,
        power: power ? Number(power) : null,
        population_size: populationSize ? Number(populationSize) : null,
      };
      const response = await workspaceApi.computeSampleSize(payload);
      setSampleSize(response);
    } catch (e) {
      setSampleSizeError(workspaceErrorMessage(e, 'Could not compute sample size.'));
    } finally {
      setSampleSizeLoading(false);
    }
  };

  const handleSaveProtocol = async () => {
    if (!data?.protocol) return;
    setSaving(true);
    setSavedMessage(null);
    try {
      const result = await workspaceApi.saveProtocol({
        ...data.protocol,
        project_id: projectId ?? null,
      });
      setSavedMessage(result.message || 'Protocol saved.');
    } catch (e) {
      setSavedMessage(workspaceErrorMessage(e, 'Could not save protocol.'));
    } finally {
      setSaving(false);
    }
  };

  if (!question) {
    return (
      <SectionCard
        title="Research Methodology Assistant"
        description="Select a research question to generate methodology and study design recommendations."
      >
        <EmptyState
          icon={FileText}
          title="No question selected"
          description="Open a research question from the Research Question Builder to receive methodology, sampling and protocol guidance."
        />
      </SectionCard>
    );
  }

  return (
    <SectionCard
      title="Research Methodology Assistant"
      description={`Methodology and study design for "${question.question}"`}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="blue">{question.framework}</Badge>
          {question.ai_assisted && (
            <Badge tone="purple">AI suggestion — not evidence</Badge>
          )}
        </div>
        <button
          type="button"
          disabled={loading}
          className="ws-btn ws-btn-sm flex items-center gap-2"
          onClick={handleGenerate}
          aria-label="Generate methodology recommendations"
        >
          {loading ? (
            <>
              <InlineSpinner /> Generating
            </>
          ) : (
            <>
              <FlaskConical className="h-4 w-4" aria-hidden="true" /> Generate recommendations
            </>
          )}
        </button>
      </div>

      {error && (
        <Alert tone="error">
          {error}
        </Alert>
      )}

      {data && (
        <div className="space-y-4">
          <SectionCard title="Methodology alternatives" description="Transparent recommendations based on the question and evidence.">
            <div className="space-y-3">
              {data.methodologies.map((m) => (
                <div key={m.id} className="rounded-[10px] border border-[var(--ws-line)] bg-white p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <h4 className="text-sm font-bold text-[var(--ws-ink)]">{m.name}</h4>
                    <Badge tone={m.fit === 'strong' ? 'green' : m.fit === 'moderate' ? 'amber' : 'slate'}>
                      {m.fit} fit
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--ws-ink-soft)] mb-2">
                    {m.fit_explanation}
                  </p>
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    <div>
                      <span className="text-[10px] font-bold text-[var(--ws-muted)] block mb-1">Can answer</span>
                      <ul className="list-disc list-inside text-[10.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                        {m.what_it_can_answer.map((c, i) => <li key={i}>{c}</li>)}
                      </ul>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-[var(--ws-muted)] block mb-1">Cannot answer</span>
                      <ul className="list-disc list-inside text-[10.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                        {m.what_it_cannot_answer.map((c, i) => <li key={i}>{c}</li>)}
                      </ul>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <Badge tone="slate">Feasibility</Badge>
                    <span className="text-[10.5px] text-[var(--ws-ink-soft)]">{m.feasibility}</span>
                  </div>
                  {m.missing_information.length > 0 && (
                    <p className="mt-2 text-[10px] leading-relaxed text-[var(--ws-muted)]">
                      Missing: {m.missing_information.join('; ')}
                    </p>
                  )}
                  <p className="mt-2 text-[10px] leading-relaxed text-[var(--ws-muted)]">
                    {m.disclaimer}
                  </p>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Study designs" description="Candidate designs with strengths, limitations and appropriateness.">
            <div className="space-y-2">
              {data.study_designs.map((d) => (
                <div key={d.id} className="rounded-[10px] border border-[var(--ws-line)] bg-white p-3">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className="text-sm font-bold text-[var(--ws-ink)]">{d.name}</h4>
                    <button
                      type="button"
                      className="ws-link text-[10px] font-bold text-[var(--ws-muted)]"
                      onClick={() => setExpanded(expanded === d.id ? null : d.id)}
                    >
                      {expanded === d.id ? <ChevronUp className="h-3 w-3" aria-hidden="true" /> : <ChevronDown className="h-3 w-3" aria-hidden="true" />}
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--ws-ink-soft)]">{d.purpose}</p>
                  {expanded === d.id && (
                    <div className="mt-2 space-y-2 text-xs">
                      <div>
                        <span className="font-bold text-[var(--ws-muted)]">Alignment: </span>
                        <span className="text-[var(--ws-ink-soft)]">{d.alignment}</span>
                      </div>
                      <div>
                        <span className="font-bold text-[var(--ws-muted)]">Procedure: </span>
                        <span className="text-[var(--ws-ink-soft)]">{d.procedure}</span>
                      </div>
                      <div>
                        <span className="font-bold text-[var(--ws-muted)]">Strengths: </span>
                        <span className="text-[var(--ws-ink-soft)]">{d.strengths.join(', ')}</span>
                      </div>
                      <div>
                        <span className="font-bold text-[var(--ws-muted)]">Limitations: </span>
                        <span className="text-[var(--ws-ink-soft)]">{d.limitations.join(', ')}</span>
                      </div>
                      <div>
                        <span className="font-bold text-[var(--ws-muted)]">Appropriateness: </span>
                        <span className="text-[var(--ws-ink-soft)]">{d.appropriateness}</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Sampling strategies" description="Candidate sampling approaches with rationale.">
            <div className="space-y-2">
              {data.sampling_strategies.map((s) => (
                <div key={s.id} className="rounded-[10px] border border-[var(--ws-line)] bg-white p-3">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className="text-sm font-bold text-[var(--ws-ink)]">{s.name}</h4>
                    <Badge tone={s.probability ? 'green' : 'slate'}>
                      {s.probability ? 'Probability' : 'Non-probability'}
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--ws-ink-soft)]">{s.approach}</p>
                  <p className="mt-1 text-[10px] leading-relaxed text-[var(--ws-muted)]">{s.rationale}</p>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Sample size calculator" description="Transparent estimate requiring validated inputs.">
            <div className="grid grid-cols-2 gap-2 mb-3">
              <input
                type="number"
                step="0.01"
                placeholder="Effect size (d)"
                value={effectSize}
                onChange={(e) => setEffectSize(e.target.value)}
                className="rounded border border-[var(--ws-line)] bg-white px-2 py-1 text-xs"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Alpha"
                value={alpha}
                onChange={(e) => setAlpha(e.target.value)}
                className="rounded border border-[var(--ws-line)] bg-white px-2 py-1 text-xs"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Power"
                value={power}
                onChange={(e) => setPower(e.target.value)}
                className="rounded border border-[var(--ws-line)] bg-white px-2 py-1 text-xs"
              />
              <input
                type="number"
                placeholder="Population size (optional)"
                value={populationSize}
                onChange={(e) => setPopulationSize(e.target.value)}
                className="rounded border border-[var(--ws-line)] bg-white px-2 py-1 text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <button
                type="button"
                disabled={sampleSizeLoading}
                className="ws-btn ws-btn-sm"
                onClick={() => handleSampleSize('quantitative')}
              >
                {sampleSizeLoading ? <InlineSpinner /> : null} Quantitative
              </button>
              <button
                type="button"
                disabled={sampleSizeLoading}
                className="ws-btn ws-btn-outline ws-btn-sm"
                onClick={() => handleSampleSize('qualitative')}
              >
                Qualitative
              </button>
            </div>
            {sampleSizeError && <Alert tone="error">{sampleSizeError}</Alert>}
            {sampleSize && (
              <div className="rounded-[10px] border border-[var(--ws-line)] bg-white p-3 text-xs">
                <div className="flex items-center gap-2 mb-1">
                  <Badge tone={sampleSize.sample_size ? 'green' : 'slate'}>
                    {sampleSize.sample_size ?? 'Not computable'}
                  </Badge>
                  <span className="text-[10px] text-[var(--ws-muted)]">{sampleSize.formula}</span>
                </div>
                {sampleSize.missing_inputs.length > 0 && (
                  <p className="text-[10.5px] text-[var(--ws-ink-soft)]">
                    Missing inputs: {sampleSize.missing_inputs.join(', ')}
                  </p>
                )}
                {sampleSize.assumptions.length > 0 && (
                  <ul className="list-disc list-inside text-[10.5px] text-[var(--ws-ink-soft)] mt-1">
                    {sampleSize.assumptions.map((a, i) => <li key={i}>{a}</li>)}
                  </ul>
                )}
                <p className="mt-1 text-[10px] text-[var(--ws-muted)]">{sampleSize.note}</p>
                <p className="mt-1 text-[10px] text-[var(--ws-muted)]">{sampleSize.disclaimer}</p>
              </div>
            )}
          </SectionCard>

          <SectionCard title="Data collection methods" description="Candidate collection approaches with quality and bias notes.">
            <div className="space-y-2">
              {data.data_collection_methods.map((m) => (
                <div key={m.id} className="rounded-[10px] border border-[var(--ws-line)] bg-white p-3">
                  <h4 className="text-sm font-bold text-[var(--ws-ink)] mb-1">{m.name}</h4>
                  <p className="text-xs leading-relaxed text-[var(--ws-ink-soft)]">{m.data_required}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.instruments.map((ins, i) => (
                      <Badge key={i} tone="slate">{ins}</Badge>
                    ))}
                  </div>
                  <p className="mt-2 text-[10px] text-[var(--ws-muted)]">
                    Biases: {m.potential_biases.join(', ')}
                  </p>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Data analysis methods" description="Quantitative, qualitative and mixed-methods analysis options.">
            <div className="space-y-2">
              {data.data_analysis_methods.map((m) => (
                <div key={m.id} className="rounded-[10px] border border-[var(--ws-line)] bg-white p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="text-sm font-bold text-[var(--ws-ink)]">{m.name}</h4>
                    <Badge tone={m.category === 'quantitative' ? 'blue' : m.category === 'qualitative' ? 'green' : 'amber'}>
                      {m.category}
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--ws-ink-soft)]">{m.suitability}</p>
                  <p className="mt-1 text-[10px] text-[var(--ws-muted)]">Assumptions: {m.assumptions}</p>
                  <p className="mt-1 text-[10px] text-[var(--ws-muted)]">Limitations: {m.limitations}</p>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Ethics checklist" description="Quality and ethics items to address. Statuses are researcher-managed.">
            <div className="space-y-1">
              {data.ethics_checklist.map((item) => (
                <div key={item.id} className="flex items-center gap-2 rounded border border-[var(--ws-line)] bg-white p-2">
                  <ShieldAlert className="h-3.5 w-3.5 text-[var(--ws-muted)]" aria-hidden="true" />
                  <span className="text-xs text-[var(--ws-ink-soft)]">{item.item}</span>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Study protocol" description="Structured protocol assembled from the recommendations.">
            <div className="space-y-2 text-xs">
              <div><span className="font-bold">Title:</span> {data.protocol.research_title}</div>
              <div><span className="font-bold">Question:</span> {data.protocol.research_question}</div>
              <div><span className="font-bold">Methodology:</span> {data.protocol.methodology}</div>
              <div><span className="font-bold">Study design:</span> {data.protocol.study_design}</div>
              <div><span className="font-bold">Population/setting:</span> {data.protocol.population_setting}</div>
              <div><span className="font-bold">Sampling:</span> {data.protocol.sampling_strategy}</div>
              <div><span className="font-bold">Data collection:</span> {data.protocol.data_collection}</div>
              <div><span className="font-bold">Data analysis:</span> {data.protocol.data_analysis}</div>
              <div className="mt-2">
                <span className="font-bold">Ethical considerations:</span>
                <ul className="list-disc list-inside text-[var(--ws-ink-soft)]">
                  {data.protocol.ethical_considerations.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              </div>
              <div className="mt-2">
                <span className="font-bold">Limitations:</span>
                <ul className="list-disc list-inside text-[var(--ws-ink-soft)]">
                  {data.protocol.limitations.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              </div>
              <div className="mt-2">
                <span className="font-bold">Evidence references:</span>
                <ul className="list-disc list-inside text-[var(--ws-ink-soft)]">
                  {data.protocol.evidence_references.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              </div>
              <p className="mt-2 text-[10px] text-[var(--ws-muted)]">{data.protocol.disclaimer}</p>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                className="ws-btn ws-btn-sm flex items-center gap-2"
                onClick={handleSaveProtocol}
              >
                {saving ? <InlineSpinner /> : <Save className="h-3 w-3" aria-hidden="true" />} Save protocol
              </button>
              {savedMessage && <span className="text-xs text-[var(--ws-muted)]">{savedMessage}</span>}
            </div>
          </SectionCard>

          <p className="text-[10px] leading-relaxed text-[var(--ws-muted)]">
            {data.note} {data.disclaimer}
          </p>
        </div>
      )}
    </SectionCard>
  );
}
