import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  FileText,
  Info,
  Layers,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  ComparisonField,
  ContradictionFinding,
  CrossPaperSummary,
  GapAICrossPaperInterpretation,
  GapEvidenceExcerpt,
  GapQuestion,
  GapValidation,
  PaperComparison,
  RejectedContradiction,
  ValidatedGap,
} from '../../../types';
import { Badge, SectionCard } from './WorkspaceUi';
import { InlineSpinner } from './WorkspaceUi';

type ComparisonFieldKey =
  | 'objectives'
  | 'research_questions'
  | 'methodology'
  | 'datasets_samples'
  | 'context_geography'
  | 'findings_conclusions'
  | 'author_limitations'
  | 'future_directions';

const COMPARISON_FIELDS: Array<{ key: ComparisonFieldKey; fallbackLabel: string }> = [
  { key: 'objectives', fallbackLabel: 'Objectives' },
  { key: 'research_questions', fallbackLabel: 'Research questions' },
  { key: 'methodology', fallbackLabel: 'Methodology' },
  { key: 'datasets_samples', fallbackLabel: 'Datasets / samples' },
  { key: 'context_geography', fallbackLabel: 'Context / geography' },
  { key: 'findings_conclusions', fallbackLabel: 'Findings / conclusions' },
  { key: 'author_limitations', fallbackLabel: 'Author-reported limitation' },
  { key: 'future_directions', fallbackLabel: 'Author-reported future direction' },
];

function accessTone(level: string): 'green' | 'amber' | 'slate' {
  if (level === 'full_text') return 'green';
  if (level === 'abstract') return 'amber';
  return 'slate';
}

function basisLabel(basis: string | undefined): string {
  switch (basis) {
    case 'full_text':
      return 'Full-text evidence';
    case 'title_abstract':
      return 'Title/abstract evidence';
    case 'metadata':
      return 'Metadata evidence';
    case 'not_reported':
      return 'Not reported';
    default:
      return basis ? basis.replace(/_/g, ' ') : 'Not reported';
  }
}

function validationStatusMeta(status: string): {
  label: string;
  tone: 'green' | 'amber' | 'red' | 'slate' | 'blue';
} {
  switch (status) {
    case 'validated_in_corpus':
      return { label: 'Validated in retrieved corpus', tone: 'green' };
    case 'contested':
      return { label: 'Contested by contradictory evidence', tone: 'red' };
    case 'insufficient':
      return { label: 'Insufficient evidence', tone: 'slate' };
    case 'weak_evidence':
      return { label: 'Weak evidence — not validated', tone: 'amber' };
    default:
      return { label: status?.replace(/_/g, ' ') || 'Not reported', tone: 'slate' };
  }
}

function rejectionLabel(reason: string): string {
  switch (reason) {
    case 'wording_only_same_stance':
      return 'Wording-only difference — same stance';
    case 'insufficient_shared_focus':
      return 'Insufficient shared focus';
    default:
      return reason ? reason.replace(/_/g, ' ') : 'Screened out';
  }
}

function targetTypeLabel(targetType: string): string {
  if (targetType === 'contradiction') return 'Potential contradiction';
  if (targetType === 'validated_gap') return 'Validated potential gap';
  return targetType ? targetType.replace(/_/g, ' ') : 'Cross-paper finding';
}

function EvidenceExcerptList({
  excerpts,
  onOpenEvidence,
  emptyLabel = 'No excerpt is attached to this item.',
}: {
  excerpts: GapEvidenceExcerpt[];
  onOpenEvidence: (excerpt: GapEvidenceExcerpt) => void;
  emptyLabel?: string;
}) {
  const items = Array.isArray(excerpts) ? excerpts : [];
  if (items.length === 0) {
    return <p className="text-[11px] leading-relaxed text-[var(--ws-muted)]">{emptyLabel}</p>;
  }
  return (
    <ul className="space-y-2">
      {items.map((excerpt, index) => (
        <li
          key={`${excerpt.id}-${index}`}
          className="rounded-[10px] border border-[var(--ws-line)] bg-white p-3"
        >
          <blockquote className="text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
            “{excerpt.excerpt}”
          </blockquote>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] text-[var(--ws-muted)]">
            <span className="font-semibold text-[var(--ws-ink-soft)]">{excerpt.paper_title}</span>
            <span>{excerpt.year ?? 'Year not reported'}</span>
            <Badge tone={accessTone(excerpt.access_level)}>
              {excerpt.access_level.replace('_', ' ')}
            </Badge>
            <span>{excerpt.section}</span>
            {excerpt.truncated && <Badge tone="amber">Needs verification · truncated</Badge>}
            <button
              type="button"
              className="ws-link inline-flex items-center gap-1"
              onClick={() => onOpenEvidence(excerpt)}
              aria-label={`Inspect excerpt from ${excerpt.paper_title}`}
            >
              <Eye className="h-3 w-3" aria-hidden="true" /> Inspect excerpt
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ComparisonFieldCard({
  field,
  fallbackLabel,
  onOpenEvidence,
}: {
  field: ComparisonField | undefined;
  fallbackLabel: string;
  onOpenEvidence: (excerpt: GapEvidenceExcerpt) => void;
}) {
  const evidence = field?.evidence ?? [];
  const isUnknown = !field || field.status === 'unknown' || field.value === 'Unknown';
  return (
    <div className="rounded-[10px] border border-[var(--ws-line)] bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-[11.5px] font-bold text-[var(--ws-ink)]">
          {field?.label || fallbackLabel}
        </h4>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={isUnknown ? 'slate' : 'blue'}>{isUnknown ? 'Unknown' : 'Reported'}</Badge>
          <span className="text-[10px] text-[var(--ws-muted)]">
            {basisLabel(field?.basis)}
          </span>
        </div>
      </div>
      <p
        className={`mt-2 text-xs leading-relaxed ${
          isUnknown ? 'italic text-[var(--ws-muted)]' : 'text-[var(--ws-ink-soft)]'
        }`}
      >
        {field?.value || 'Unknown'}
      </p>
      {field?.note && (
        <p className="mt-1.5 text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
          {field.note}
        </p>
      )}
      {evidence.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          {evidence.slice(0, 3).map((excerpt, index) => (
            <button
              key={`${excerpt.id}-${index}`}
              type="button"
              className="ws-link inline-flex items-center gap-1 text-[10.5px]"
              onClick={() => onOpenEvidence(excerpt)}
              aria-label={`Inspect ${field?.label || fallbackLabel} evidence from ${excerpt.paper_title}`}
            >
              <FileText className="h-3 w-3" aria-hidden="true" />
              {excerpt.paper_title.slice(0, 32)}
              {excerpt.paper_title.length > 32 ? '…' : ''}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PaperComparisonCard({
  comparison,
  expanded,
  onToggle,
  onOpenEvidence,
}: {
  comparison: PaperComparison;
  expanded: boolean;
  onToggle: () => void;
  onOpenEvidence: (excerpt: GapEvidenceExcerpt) => void;
}) {
  const unknownFields = comparison.unknown_fields ?? [];
  const authors = comparison.authors ?? [];
  return (
    <article
      className="rounded-[11px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3.5"
      data-testid="paper-comparison"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-[13.5px] font-bold leading-snug text-[var(--ws-ink)]">
            {comparison.title || 'Untitled paper'}
          </h3>
          <p className="mt-1 text-[11px] text-[var(--ws-muted)]">
            {authors.length ? `${authors.slice(0, 3).join(', ')}${authors.length > 3 ? ' et al.' : ''} · ` : ''}
            {comparison.year ?? 'Year not reported'} · {comparison.source || 'Source not reported'}
            {comparison.doi ? ` · DOI ${comparison.doi}` : ''}
          </p>
        </div>
        <button
          type="button"
          className="ws-btn ws-btn-outline ws-btn-sm"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-label={`${expanded ? 'Hide' : 'Show'} comparison fields for ${comparison.title}`}
        >
          {expanded ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
          {expanded ? 'Hide fields' : 'Show fields'}
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <Badge tone={accessTone(comparison.access_level)}>
          {comparison.access_level.replace('_', ' ')}
        </Badge>
        <Badge tone={unknownFields.length ? 'slate' : 'green'}>
          {unknownFields.length
            ? `${unknownFields.length} field${unknownFields.length === 1 ? '' : 's'} Unknown`
            : 'All fields reported'}
        </Badge>
        <Badge tone="blue">
          {comparison.evidence_excerpt_count ?? 0} evidence excerpt
          {(comparison.evidence_excerpt_count ?? 0) === 1 ? '' : 's'}
        </Badge>
      </div>

      {!expanded && (
        <p className="mt-2 text-[11px] leading-relaxed text-[var(--ws-muted)]">
          <strong className="text-[var(--ws-ink-soft)]">Findings / conclusions:</strong>{' '}
          {comparison.findings_conclusions?.value || 'Unknown'}
          {' · '}
          <strong className="text-[var(--ws-ink-soft)]">Methodology:</strong>{' '}
          {comparison.methodology?.value || 'Unknown'}
        </p>
      )}

      {expanded && (
        <div className="mt-3 space-y-3">
          <div className="grid gap-2 md:grid-cols-2">
            {COMPARISON_FIELDS.map(({ key, fallbackLabel }) => (
              <ComparisonFieldCard
                key={key}
                field={comparison[key]}
                fallbackLabel={fallbackLabel}
                onOpenEvidence={onOpenEvidence}
              />
            ))}
          </div>
          <p className="text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
            {comparison.note ||
              'Unreported fields are marked Unknown and are not treated as evidence of absence.'}
          </p>
        </div>
      )}
    </article>
  );
}

function ContradictionCard({
  contradiction,
  onOpenEvidence,
}: {
  contradiction: ContradictionFinding;
  onOpenEvidence: (excerpt: GapEvidenceExcerpt) => void;
}) {
  const supporting = contradiction.supporting_excerpts ?? [];
  const opposing = contradiction.opposing_excerpts ?? [];
  const involvedPapers = contradiction.involved_papers ?? [];
  const methodDifferences = contradiction.methodological_differences ?? [];
  const contextDifferences = contradiction.contextual_differences ?? [];
  const coverage = contradiction.evidence_coverage;
  return (
    <article
      className="rounded-[11px] border border-[#e8c3be] bg-white p-3.5"
      data-testid="cross-paper-contradiction"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone="red">Potential contradiction</Badge>
        <Badge tone={contradiction.confidence === 'moderate' ? 'amber' : 'slate'}>
          {contradiction.confidence || 'limited'} confidence
        </Badge>
        <span className="text-[10.5px] text-[var(--ws-muted)]">
          Retrieved corpus only · not proof of global disagreement
        </span>
      </div>
      <h3 className="mt-2 text-[13.5px] font-bold leading-snug text-[var(--ws-ink)]">
        {contradiction.claim}
      </h3>
      <p className="mt-1.5 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
        {contradiction.summary}
      </p>

      <div className="mt-3 grid gap-2 md:grid-cols-2">
        <div className="rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3">
          <h4 className="text-[11px] font-bold uppercase tracking-wide text-[#1f5c4b]">
            Finding A
          </h4>
          <blockquote className="mt-1.5 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
            “{contradiction.finding_a || supporting[0]?.excerpt || 'Not reported'}”
          </blockquote>
          <p className="mt-2 text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
            {supporting[0]?.paper_title || 'Supporting excerpt not attached'}
            {supporting[0]?.year ? ` (${supporting[0].year})` : ''}
          </p>
        </div>
        <div className="rounded-[10px] border border-[#e8c3be] bg-[var(--ws-red-soft)] p-3">
          <h4 className="text-[11px] font-bold uppercase tracking-wide text-[#7f281f]">
            Finding B
          </h4>
          <blockquote className="mt-1.5 text-xs leading-relaxed text-[#7f281f]">
            “{contradiction.finding_b || opposing[0]?.excerpt || 'Not reported'}”
          </blockquote>
          <p className="mt-2 text-[10.5px] leading-relaxed text-[#7f281f]">
            {opposing[0]?.paper_title || 'Opposing excerpt not attached'}
            {opposing[0]?.year ? ` (${opposing[0].year})` : ''}
          </p>
        </div>
      </div>

      {involvedPapers.length > 0 && (
        <p className="mt-2.5 text-[11px] leading-relaxed text-[var(--ws-muted)]">
          <strong className="text-[var(--ws-ink-soft)]">Involved papers:</strong>{' '}
          {involvedPapers
            .map((paper) => `${paper.paper_title} (${paper.year ?? 'year not reported'})`)
            .join(' · ')}
        </p>
      )}

      <div className="mt-3 space-y-3">
        <div>
          <h4 className="ws-h3">Supporting evidence</h4>
          <div className="mt-1.5">
            <EvidenceExcerptList
              excerpts={supporting}
              onOpenEvidence={onOpenEvidence}
              emptyLabel="Only the reported finding text is available; no separate supporting excerpt is attached."
            />
          </div>
        </div>
        <div>
          <h4 className="ws-h3 flex items-center gap-1.5 text-[#7f281f]">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> Opposing evidence
          </h4>
          <div className="mt-1.5">
            <EvidenceExcerptList
              excerpts={opposing}
              onOpenEvidence={onOpenEvidence}
              emptyLabel="Only the reported finding text is available; no separate opposing excerpt is attached."
            />
          </div>
        </div>
      </div>

      {(methodDifferences.length > 0 || contextDifferences.length > 0) && (
        <div className="mt-3 rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
          {methodDifferences.length > 0 && (
            <div>
              <strong>Methodological differences:</strong> {methodDifferences.join('; ')}
            </div>
          )}
          {contextDifferences.length > 0 && (
            <div className={methodDifferences.length > 0 ? 'mt-1' : ''}>
              <strong>Context / dataset differences:</strong> {contextDifferences.join('; ')}
            </div>
          )}
        </div>
      )}

      <div className="mt-3 space-y-1.5 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
        <p>
          <strong>Explanation:</strong> {contradiction.explanation || 'Not reported'}
        </p>
        <p>
          <strong>Confidence explanation:</strong>{' '}
          {contradiction.confidence_explanation || 'Not reported'}
        </p>
        {coverage && (
          <p className="text-[11px] text-[var(--ws-muted)]">
            <strong>{coverage.coverage_label}</strong> — {coverage.supporting_papers_count}/
            {coverage.corpus_size} retrieved paper(s), {coverage.supporting_excerpts_count} excerpt(s)
            {coverage.contradictory_evidence_count
              ? `, ${coverage.contradictory_evidence_count} mapped contradictory excerpt(s)`
              : ''}
            . {coverage.note}
          </p>
        )}
      </div>
      <p className="mt-2.5 text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
        {contradiction.disclaimer}
      </p>
    </article>
  );
}

function ValidatedGapCard({
  validatedGap,
  onOpenEvidence,
  onSaveQuestion,
  questionSavingId,
  canSaveQuestions,
}: {
  validatedGap: ValidatedGap;
  onOpenEvidence: (excerpt: GapEvidenceExcerpt) => void;
  onSaveQuestion?: (question: GapQuestion) => void;
  questionSavingId?: string | null;
  canSaveQuestions?: boolean;
}) {
  const validation = validatedGap.validation;
  const criteria = validation?.criteria ?? [];
  const linkedQuestions = validatedGap.linked_questions ?? [];
  const supportingPapers = validatedGap.supporting_papers ?? [];
  const supportingExcerpts = validatedGap.supporting_excerpts ?? [];
  const linkedContradictions = validatedGap.contradictions ?? [];
  const contradictoryEvidence = validatedGap.contradictory_evidence ?? [];
  return (
    <article
      className="rounded-[11px] border border-[var(--ws-line)] bg-white p-4"
      data-testid="validated-potential-gap"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone="green">
          {validatedGap.label || 'Potential gap in the retrieved literature'}
        </Badge>
        {validatedGap.ai_assisted && (
          <Badge tone="purple">
            {validatedGap.ai_label || 'AI suggestion - not evidence'}
          </Badge>
        )}
        {validation && (
          <Badge tone={validationStatusMeta(validation.validation_status).tone}>
            {validationStatusMeta(validation.validation_status).label}
          </Badge>
        )}
        <Badge tone={validatedGap.evidence_strength === 'moderate' ? 'blue' : 'amber'}>
          {validatedGap.evidence_strength || 'limited'} evidence strength
        </Badge>
      </div>
      <h3 className="mt-2.5 text-[14px] font-bold leading-snug text-[var(--ws-ink)]">
        {validatedGap.title}
      </h3>
      <p className="mt-1.5 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
        {validatedGap.explanation}
      </p>

      {validation?.conclusion && (
        <p className="mt-2.5 rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-2.5 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
          <strong>Validation conclusion:</strong> {validation.conclusion}
        </p>
      )}

      <div className="mt-3 grid gap-2.5 md:grid-cols-2">
        <div className="rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3">
          <h4 className="text-[11px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
            Why it matters
          </h4>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
            {validatedGap.why_it_matters || 'Not reported'}
          </p>
        </div>
        <div className="rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3">
          <h4 className="text-[11px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
            Research opportunity
          </h4>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
            {validatedGap.research_opportunity || 'Not reported'}
          </p>
        </div>
      </div>

      <div className="mt-3 rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3">
        <h4 className="text-[11px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
          Methodological and contextual observations
        </h4>
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
          {validatedGap.methodological_context ||
            'Methods, contexts, datasets and years were not reported; missing facets remain Unknown.'}
        </p>
        <p className="mt-2 text-[11px] leading-relaxed text-[var(--ws-muted)]">
          <strong>Evidence strength:</strong>{' '}
          {validatedGap.evidence_strength_explanation || validation?.evidence_strength_explanation}
        </p>
      </div>

      {criteria.length > 0 && (
        <div className="mt-3">
          <h4 className="ws-h3">Validation criteria</h4>
          <ul className="mt-2 grid gap-2 md:grid-cols-2">
            {criteria.map((criterion) => (
              <li
                key={criterion.key}
                className="rounded-[10px] border border-[var(--ws-line)] bg-white p-2.5"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  {criterion.passed ? (
                    <Badge tone="green">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Met
                    </Badge>
                  ) : (
                    <Badge tone="amber">
                      <XCircle className="h-3 w-3" aria-hidden="true" /> Not met
                    </Badge>
                  )}
                  <span className="text-[11.5px] font-semibold text-[var(--ws-ink)]">
                    {criterion.label}
                  </span>
                </div>
                <p className="mt-1.5 text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
                  {criterion.detail}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {supportingPapers.length > 0 && (
        <p className="mt-3 text-[11px] leading-relaxed text-[var(--ws-muted)]">
          <strong className="text-[var(--ws-ink-soft)]">Supporting papers:</strong>{' '}
          {supportingPapers
            .map((paper) => `${paper.paper_title} (${paper.year ?? 'year not reported'})`)
            .join(' · ')}
        </p>
      )}

      <div className="mt-3">
        <h4 className="ws-h3">Supporting evidence excerpts ({supportingExcerpts.length})</h4>
        <div className="mt-1.5">
          <EvidenceExcerptList
            excerpts={supportingExcerpts}
            onOpenEvidence={onOpenEvidence}
            emptyLabel="No supporting excerpt is attached to this validated gap."
          />
        </div>
      </div>

      <div className="mt-3">
        <h4 className="ws-h3">Linked contradictions ({linkedContradictions.length})</h4>
        {linkedContradictions.length === 0 && contradictoryEvidence.length === 0 ? (
          <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--ws-muted)]">
            No linked cross-paper contradiction finding or mapped contradictory excerpt
            remained in the retrieved corpus for this validated gap.
          </p>
        ) : (
          <>
            {linkedContradictions.length > 0 && (
              <ul className="mt-2 space-y-2">
                {linkedContradictions.map((contradiction) => (
                  <li
                    key={contradiction.id}
                    className="rounded-[10px] border border-[#e8c3be] bg-[var(--ws-red-soft)] p-3"
                  >
                    <p className="text-[11.5px] font-bold text-[var(--ws-ink)]">
                      {contradiction.claim}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--ws-ink-soft)]">
                      {contradiction.summary}
                    </p>
                    <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#7f281f]">
                      Finding A: “{contradiction.finding_a || 'Not reported'}” · Finding B:{' '}
                      “{contradiction.finding_b || 'Not reported'}”
                    </p>
                    {contradiction.explanation && (
                      <p className="mt-1.5 text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
                        {contradiction.explanation}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {contradictoryEvidence.length > 0 && (
              <div className="mt-2">
                <p className="text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
                  Mapped contradictory excerpts ({contradictoryEvidence.length}):
                </p>
                <ul className="mt-1.5 space-y-1.5">
                  {contradictoryEvidence.map((item, index) => (
                    <li
                      key={`${item.evidence.id}-${index}`}
                      className="rounded-[10px] border border-[var(--ws-line)] bg-white p-2.5"
                    >
                      <p className="text-[11px] leading-relaxed text-[var(--ws-ink-soft)]">
                        {item.reason || item.note || 'Contradictory evidence mapped to this gap.'}
                      </p>
                      <div className="mt-1.5">
                        <EvidenceExcerptList
                          excerpts={[item.evidence]}
                          onOpenEvidence={onOpenEvidence}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>

      <div className="mt-3 rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3">
        <h4 className="ws-h3">Linked questions ({linkedQuestions.length})</h4>
        {linkedQuestions.length === 0 ? (
          <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--ws-muted)]">
            No deterministic research question is linked to this validated gap yet.
          </p>
        ) : (
          <ul className="mt-2 space-y-2.5">
            {linkedQuestions.map((question) => (
              <li
                key={question.id}
                className="rounded-[10px] border border-[var(--ws-line)] bg-white p-3"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="blue">Evidence-linked suggestion</Badge>
                  {question.ai_assisted && (
                    <Badge tone="purple">AI suggestion - not evidence</Badge>
                  )}
                </div>
                <p className="mt-1.5 text-xs font-semibold leading-snug text-[var(--ws-ink)]">
                  {question.question}
                </p>
                {question.rationale && (
                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--ws-ink-soft)]">
                    {question.rationale}
                  </p>
                )}
                {onSaveQuestion && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className="ws-btn ws-btn-outline ws-btn-sm"
                      onClick={() => onSaveQuestion(question)}
                      disabled={questionSavingId === question.id || !canSaveQuestions}
                      title={
                        canSaveQuestions
                          ? 'Save this linked question to the project workspace'
                          : 'Link the analysis to a project to save linked questions'
                      }
                      aria-label={`Save linked question: ${question.question}`}
                    >
                      {questionSavingId === question.id ? (
                        <InlineSpinner label="Saving…" />
                      ) : (
                        'Save linked question to project'
                      )}
                    </button>
                    {!canSaveQuestions && (
                      <span className="text-[10.5px] text-[var(--ws-muted)]">
                        Link a project to enable saving.
                      </span>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="mt-2.5 text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
        {validatedGap.disclaimer ||
          'Validated against corpus-scoped criteria only; it is not proof that research is absent globally.'}
      </p>
    </article>
  );
}

function OtherValidationCard({ validation }: { validation: GapValidation }) {
  const meta = validationStatusMeta(validation.validation_status);
  const criteria = validation.criteria ?? [];
  const failed = criteria.filter((criterion) => !criterion.passed);
  return (
    <li className="rounded-[10px] border border-[var(--ws-line)] bg-white p-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone={meta.tone}>{meta.label}</Badge>
        <span className="text-[11px] font-semibold text-[var(--ws-ink)]">
          {validation.gap_title}
        </span>
      </div>
      <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--ws-muted)]">
        {validation.independent_paper_count} independent paper(s) ·{' '}
        {validation.supporting_excerpt_count} excerpt(s) · traceability {validation.traceability} ·{' '}
        years {validation.year_span || 'not reported'} · contradictions linked:{' '}
        {validation.contradiction_finding_count ?? 0} finding(s) +{' '}
        {validation.contradictory_evidence_count ?? 0} mapped excerpt(s) · corpus ratio{' '}
        {validation.corpus_support_ratio}
      </p>
      {criteria.length > 0 && (
        <p className="mt-1.5 text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
          <strong className="text-[var(--ws-ink-soft)]">Criteria met:</strong>{' '}
          {criteria.length - failed.length}/{criteria.length}
          {failed.length > 0 ? ` · Not met: ${failed.map((item) => item.label).join('; ')}` : ''}
        </p>
      )}
      <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--ws-ink-soft)]">
        {validation.conclusion}
      </p>
    </li>
  );
}

function CrossStat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] px-3 py-2.5">
      <div className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
        {label}
      </div>
      <div className="mt-1 text-lg font-bold leading-none tabular-nums text-[var(--ws-ink)]">
        {value}
      </div>
    </div>
  );
}

export function CrossPaperIntelligenceSection({
  comparisons = [],
  contradictions = [],
  rejected = [],
  validations = [],
  validatedGaps = [],
  summary,
  note,
  methodNote,
  aiInterpretations = [],
  onOpenEvidence,
  onSaveQuestion,
  questionSavingId,
  canSaveQuestions = false,
}: {
  comparisons?: PaperComparison[];
  contradictions?: ContradictionFinding[];
  rejected?: RejectedContradiction[];
  validations?: GapValidation[];
  validatedGaps?: ValidatedGap[];
  summary?: CrossPaperSummary | null;
  note?: string;
  methodNote?: string;
  aiInterpretations?: GapAICrossPaperInterpretation[];
  onOpenEvidence: (excerpt: GapEvidenceExcerpt) => void;
  onSaveQuestion?: (question: GapQuestion) => void;
  questionSavingId?: string | null;
  canSaveQuestions?: boolean;
}) {
  const comparisonList = comparisons ?? [];
  const contradictionList = contradictions ?? [];
  const rejectedList = rejected ?? [];
  const validationList = validations ?? [];
  const validatedGapList = validatedGaps ?? [];
  const aiList = aiInterpretations ?? [];
  const [expandedPaperId, setExpandedPaperId] = useState<string | null>(
    comparisonList[0]?.paper_id ?? null
  );

  const papersCompared = summary?.papers_compared ?? comparisonList.length;
  const contradictionCount = summary?.contradiction_count ?? contradictionList.length;
  const rejectedWordingCount =
    summary?.rejected_wording_only_count ??
    rejectedList.filter((item) => item.reason === 'wording_only_same_stance').length;
  const validationCount = summary?.gap_validation_count ?? validationList.length;
  const validatedGapCount = summary?.validated_gap_count ?? validatedGapList.length;
  const otherValidations = validationList.filter((validation) => !validation.validated);
  const hasAnyCrossPaperData =
    Boolean(summary) ||
    comparisonList.length > 0 ||
    contradictionList.length > 0 ||
    rejectedList.length > 0 ||
    validationList.length > 0 ||
    validatedGapList.length > 0 ||
    aiList.length > 0;

  const targetTitleFor = (interpretation: GapAICrossPaperInterpretation): string | null => {
    if (interpretation.target_type === 'contradiction') {
      return (
        contradictionList.find((item) => item.id === interpretation.target_id)?.claim ?? null
      );
    }
    if (interpretation.target_type === 'validated_gap') {
      return (
        validatedGapList.find((item) => item.id === interpretation.target_id)?.title ?? null
      );
    }
    return null;
  };

  return (
    <SectionCard
      title="Cross-paper intelligence"
      description="Structured paper comparison, potential contradictions and corpus-scoped gap validation over the retrieved papers only. Missing fields stay Unknown and wording-only differences are not contradictions."
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone="blue">
          <Layers className="h-3 w-3" aria-hidden="true" /> Retrieved corpus only
        </Badge>
        {summary?.scope && (
          <span className="text-[10.5px] text-[var(--ws-muted)]">
            Scope: {summary.scope.replace(/_/g, ' ')}
          </span>
        )}
      </div>

      {hasAnyCrossPaperData ? (
        <>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            <CrossStat label="Papers compared" value={papersCompared} />
            <CrossStat label="Potential contradictions" value={contradictionCount} />
            <CrossStat label="Wording-only rejected" value={rejectedWordingCount} />
            <CrossStat label="Gap validations" value={validationCount} />
            <CrossStat label="Validated gaps" value={validatedGapCount} />
          </div>

          {(note || methodNote) && (
            <div className="mt-3 rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3 text-[11px] leading-relaxed text-[var(--ws-muted)]">
              {note && (
                <p>
                  <Info className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                  {note}
                </p>
              )}
              {methodNote && (
                <p className={note ? 'mt-1.5' : ''}>
                  <strong>Method:</strong> {methodNote}
                </p>
              )}
            </div>
          )}

          <div className="mt-5 space-y-3">
            <div>
              <h3 className="ws-h3">Paper comparison ({comparisonList.length})</h3>
              {comparisonList.length === 0 ? (
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ws-muted)]">
                  No per-paper comparison records were reported for this analysis.
                </p>
              ) : (
                <div className="mt-2 space-y-2.5">
                  {comparisonList.map((comparison) => (
                    <PaperComparisonCard
                      key={comparison.paper_id}
                      comparison={comparison}
                      expanded={expandedPaperId === comparison.paper_id}
                      onToggle={() =>
                        setExpandedPaperId((current) =>
                          current === comparison.paper_id ? null : comparison.paper_id
                        )
                      }
                      onOpenEvidence={onOpenEvidence}
                    />
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="ws-h3 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-[#7f281f]" aria-hidden="true" />
                Potential contradictions ({contradictionList.length})
              </h3>
              {contradictionList.length === 0 ? (
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ws-muted)]">
                  No potential cross-paper contradiction was detected within the retrieved corpus.
                  This is not proof of consensus in the wider literature.
                </p>
              ) : (
                <div className="mt-2 space-y-3">
                  {contradictionList.map((contradiction) => (
                    <ContradictionCard
                      key={contradiction.id}
                      contradiction={contradiction}
                      onOpenEvidence={onOpenEvidence}
                    />
                  ))}
                </div>
              )}

              {rejectedList.length > 0 && (
                <div className="mt-3 rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3">
                  <h4 className="text-[11.5px] font-bold text-[var(--ws-ink)]">
                    Rejected contradiction candidates ({rejectedList.length})
                  </h4>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
                    These pairs were screened out and are not treated as contradictions.
                  </p>
                  <ul className="mt-2 space-y-2">
                    {rejectedList.map((item, index) => (
                      <li
                        key={`${item.reason}-${item.paper_ids?.join('-') ?? index}-${index}`}
                        className="rounded-[10px] border border-[var(--ws-line)] bg-white p-2.5"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone="slate">{rejectionLabel(item.reason)}</Badge>
                          {(item.paper_ids ?? []).length > 0 && (
                            <span className="text-[10px] text-[var(--ws-muted)]">
                              {item.paper_ids.join(', ')}
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--ws-ink-soft)]">
                          {item.detail}
                        </p>
                        {(item.excerpt_a || item.excerpt_b) && (
                          <div className="mt-2 grid gap-1.5 md:grid-cols-2">
                            {item.excerpt_a && (
                              <blockquote className="rounded-[8px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-2 text-[10.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                                “{item.excerpt_a}”
                              </blockquote>
                            )}
                            {item.excerpt_b && (
                              <blockquote className="rounded-[8px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-2 text-[10.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                                “{item.excerpt_b}”
                              </blockquote>
                            )}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div>
              <h3 className="ws-h3">Validated potential gaps ({validatedGapList.length})</h3>
              {validatedGapList.length === 0 ? (
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ws-muted)]">
                  No gap candidate met all corpus-scoped validation criteria in this analysis. This
                  does not mean no gap exists in the wider literature.
                </p>
              ) : (
                <div className="mt-2 space-y-3">
                  {validatedGapList.map((validatedGap) => (
                    <ValidatedGapCard
                      key={validatedGap.id}
                      validatedGap={validatedGap}
                      onOpenEvidence={onOpenEvidence}
                      onSaveQuestion={onSaveQuestion}
                      questionSavingId={questionSavingId}
                      canSaveQuestions={canSaveQuestions}
                    />
                  ))}
                </div>
              )}

              {otherValidations.length > 0 && (
                <div
                  className="mt-3 rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3"
                  data-testid="gap-validation-screening"
                >
                  <h4 className="text-[11.5px] font-bold text-[var(--ws-ink)]">
                    Gap validation screening ({otherValidations.length} not validated)
                  </h4>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
                    Candidate gaps that did not meet every corpus-scoped criterion remain
                    evidence-limited or contested; they are not presented as validated gaps.
                  </p>
                  <ul className="mt-2 space-y-2">
                    {otherValidations.map((validation) => (
                      <OtherValidationCard key={validation.gap_id} validation={validation} />
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {aiList.length > 0 && (
              <div>
                <h3 className="ws-h3 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-[var(--ws-purple)]" aria-hidden="true" />
                  AI cross-paper interpretations ({aiList.length})
                </h3>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--ws-muted)]">
                  Optional AI interpretation of deterministic cross-paper findings. AI suggestions
                  are not evidence and require verification against the cited excerpts.
                </p>
                <ul className="mt-2 space-y-2.5">
                  {aiList.map((interpretation) => {
                    const targetTitle = targetTitleFor(interpretation);
                    return (
                      <li
                        key={interpretation.id}
                        className="rounded-[10px] border border-[var(--ws-line)] bg-white p-3"
                        data-testid="ai-cross-paper-interpretation"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone="purple">AI suggestion - not evidence</Badge>
                          <Badge tone="slate">
                            {targetTypeLabel(interpretation.target_type)}
                          </Badge>
                          {targetTitle && (
                            <span className="text-[10.5px] text-[var(--ws-muted)]">
                              {targetTitle}
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
                          {interpretation.interpretation}
                        </p>
                        {interpretation.paper_ids?.length > 0 && (
                          <p className="mt-1.5 text-[10.5px] text-[var(--ws-muted)]">
                            Cited paper IDs: {interpretation.paper_ids.join(', ')}
                          </p>
                        )}
                        {interpretation.disclaimer && (
                          <p className="mt-1.5 text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
                            {interpretation.disclaimer}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </>
      ) : (
        <p className="mt-3 rounded-[10px] border border-dashed border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] px-3 py-4 text-xs leading-relaxed text-[var(--ws-muted)]">
          Cross-paper comparison data was not included with this analysis record. No comparisons,
          contradiction findings, validated gaps or AI interpretations are invented.
        </p>
      )}
    </SectionCard>
  );
}
