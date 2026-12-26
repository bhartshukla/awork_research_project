import type {
  GapCoverage,
  GapCoverageAnalysis,
  GapEvidenceExcerpt,
  GapFinding,
  GapPaperRecord,
  GapQuestion,
  PublicResearchAnalysis,
  ResearchRequest,
} from '../../types';
import { doiUrl, formatAuthors } from './format';
import { providerName } from './providerMeta';

/* --------------------------------------------------------------------------
 * Safe access helpers. The public API always returns these shapes, but a
 * partial or older response must never crash the report or invent values.
 * -------------------------------------------------------------------------- */

export function asArray<T>(value: T[] | null | undefined): T[] {
  return Array.isArray(value) ? value : [];
}

export function numeric(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function safeCoverage(result: PublicResearchAnalysis): Partial<GapCoverage> {
  const coverage = result.coverage as Partial<GapCoverage> | undefined | null;
  return coverage ?? {};
}

export function safeRequest(result: PublicResearchAnalysis): Partial<ResearchRequest> {
  const request = result.request as Partial<ResearchRequest> | undefined | null;
  return request ?? {};
}

const EMPTY_COVERAGE_ANALYSIS: GapCoverageAnalysis = {
  scope: 'retrieved_corpus',
  note: '',
  method_note: '',
  corpus_size: 0,
  topics: [],
  methods: [],
  datasets: [],
  populations: [],
  publication_trends: [],
  publication_trend_note: '',
  underrepresented_areas: [],
};

export function safeCoverageAnalysis(result: PublicResearchAnalysis): GapCoverageAnalysis {
  const analysis = result.coverage_analysis as GapCoverageAnalysis | undefined | null;
  if (!analysis) return EMPTY_COVERAGE_ANALYSIS;
  return {
    scope: analysis.scope || EMPTY_COVERAGE_ANALYSIS.scope,
    note: analysis.note || '',
    method_note: analysis.method_note || '',
    corpus_size: numeric(analysis.corpus_size) ?? 0,
    topics: asArray(analysis.topics),
    methods: asArray(analysis.methods),
    datasets: asArray(analysis.datasets),
    populations: asArray(analysis.populations),
    publication_trends: asArray(analysis.publication_trends),
    publication_trend_note: analysis.publication_trend_note || '',
    underrepresented_areas: asArray(analysis.underrepresented_areas),
  };
}

export function formatMetricValue(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return ' -- ';
  return value.toLocaleString();
}

/* --------------------------------------------------------------------------
 * Status and human-readable corpus summary
 * -------------------------------------------------------------------------- */

export interface ReportStatusMeta {
  label: string;
  variant: 'green' | 'blue' | 'amber' | 'red' | 'neutral';
  detail: string;
}

export function statusMeta(result: PublicResearchAnalysis): ReportStatusMeta {
  const gaps = asArray(result.gaps);
  const message = typeof result.evidence_status_message === 'string' ? result.evidence_status_message : '';
  if (result.status === 'failed') {
    return {
      label: 'Analysis failed before completion',
      variant: 'red',
      detail: message || 'The analysis failed before completion. No findings were produced.',
    };
  }
  if (result.status === 'partial') {
    return {
      label: 'Partial results',
      variant: 'amber',
      detail:
        message ||
        'One or more academic sources were unavailable. Results cover only the papers that were retrieved.',
    };
  }
  if (result.status === 'no_results') {
    return {
      label: 'No papers retrieved',
      variant: 'amber',
      detail:
        message ||
        'No papers were retrieved for this topic and filter combination. No findings are inferred.',
    };
  }
  if (gaps.length > 0) {
    return {
      label: 'Analysis completed',
      variant: 'blue',
      detail: message || 'Evidence-backed potential gaps were derived from the retrieved corpus only.',
    };
  }
  return {
    label: 'Analysis completed',
    variant: 'neutral',
    detail: message || 'No evidence-backed potential gaps were generated for the retrieved corpus.',
  };
}

const SMALL_NUMBERS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];

const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

export function numberWord(value: number): string {
  if (!Number.isInteger(value) || value < 0) return String(value);
  if (value < 20) return SMALL_NUMBERS[value];
  if (value < 100) {
    const tens = TENS[Math.floor(value / 10)];
    const ones = value % 10;
    return ones === 0 ? tens : `${tens}-${SMALL_NUMBERS[ones]}`;
  }
  return String(value);
}

function capitalizeFirst(text: string): string {
  if (!text) return text;
  return text[0].toUpperCase() + text.slice(1);
}

function joinClauses(clauses: string[]): string {
  if (clauses.length === 0) return '';
  if (clauses.length === 1) return clauses[0];
  if (clauses.length === 2) return `${clauses[0]} and ${clauses[1]}`;
  return `${clauses.slice(0, -1).join(', ')} and ${clauses[clauses.length - 1]}`;
}

/**
 * Build a plain-language corpus summary from real coverage counts only.
 * Missing fields are described as missing rather than treated as zero.
 */
export function buildCorpusSummary(result: PublicResearchAnalysis): string {
  const coverage = safeCoverage(result);
  const papers = asArray(result.papers);
  const corpusSize = numeric(coverage.corpus_size) ?? papers.length;
  if (corpusSize === 0) {
    return 'No academic papers were retrieved for this topic and filter combination, so no findings were produced.';
  }

  const sentences: string[] = [
    `${corpusSize} academic ${corpusSize === 1 ? 'paper was' : 'papers were'} retrieved.`,
  ];

  const full = numeric(coverage.papers_full_text_retrieved);
  const abstracts = numeric(coverage.papers_abstract_only);
  const metadata = numeric(coverage.papers_metadata_only);

  if (full == null && abstracts == null && metadata == null) {
    sentences.push('An access-level breakdown was not recorded for the retrieved records.');
  } else {
    const parts: string[] = [];
    if (full != null && full > 0) parts.push(`${full} using accessible full text`);
    if (abstracts != null && abstracts > 0) parts.push(`${abstracts} using abstracts`);
    if (metadata != null && metadata > 0) {
      parts.push(`${metadata} using publication metadata only`);
    }
    const counted = (full ?? 0) + (abstracts ?? 0) + (metadata ?? 0);

    if (parts.length === 0 || counted === 0) {
      sentences.push('No full-text or abstract analysis was recorded for the retrieved papers.');
    } else if (parts.length === 1 && counted === corpusSize) {
      if (corpusSize === 1) {
        if (full) sentences.push('The single retrieved paper was analysed using its accessible full text.');
        else if (abstracts) sentences.push('The single retrieved paper was analysed using its abstract.');
        else sentences.push('The single retrieved paper was analysed using publication metadata only.');
      } else if (full) {
        sentences.push(`All ${corpusSize} retrieved papers were analysed using accessible full text.`);
      } else if (abstracts) {
        sentences.push(`All ${corpusSize} retrieved papers were analysed using abstracts.`);
      } else {
        sentences.push(
          `All ${corpusSize} retrieved papers were analysed using publication metadata only.`
        );
      }
    } else if (counted === corpusSize) {
      sentences.push(
        `All ${corpusSize} retrieved papers were analysed: ${joinClauses(parts)}.`
      );
    } else {
      sentences.push(
        `${capitalizeFirst(numberWord(counted))} of the ${corpusSize} retrieved ${
          corpusSize === 1 ? 'paper was' : 'papers were'
        } analysed: ${joinClauses(parts)}.`
      );
    }

    const unaccounted = corpusSize - counted;
    if (full != null && abstracts != null && metadata != null && unaccounted > 0) {
      sentences.push(
        `Coverage details were not recorded for ${unaccounted} retrieved ${unaccounted === 1 ? 'record' : 'records'}.`
      );
    }
  }

  if (result.status === 'partial' || (numeric(coverage.providers_failed) ?? 0) > 0) {
    sentences.push(
      'Results are partial because one or more requested sources were unavailable, so this covers only the papers that were retrieved.'
    );
  }

  return sentences.join(' ');
}

/* --------------------------------------------------------------------------
 * Excerpt and gap quality assessment (presentation layer only)
 * -------------------------------------------------------------------------- */

const ENDS_WITH_SENTENCE_PUNCTUATION = /[.!?]["'"')\]]*$/;
const STARTS_WITH_BARE_VERB =
  /^(?:be|is|are|was|were|been|being|am|should|must|could|would|can|may|might|shall|will|have|has|had|do|does|did|take|taken|takes|consider|considered|use|used|apply|applied|interpret|interpreted|read|note|noted|avoid|include|included|exclude|excluded|require|required|need|needed)\b/i;
const STARTS_WITH_CONNECTOR =
  /^(?:which|that|who|whom|whose|where|when|while|although|though|because|since|if|unless|and|but|or|nor|yet)\b/i;

export interface ExcerptQuality {
  isFragment: boolean;
  reasons: string[];
  notice: string;
}

/**
 * Conservative readability check for a stored excerpt. It never edits the
 * excerpt; it only flags wording that looks incomplete so the interface can
 * say "Needs verification" instead of presenting a fragment as a full claim.
 */
export function assessExcerpt(
  excerpt: string | null | undefined,
  options: { truncated?: boolean } = {}
): ExcerptQuality {
  const raw = typeof excerpt === 'string' ? excerpt.replace(/\s+/g, ' ').trim() : '';
  if (!raw) {
    return {
      isFragment: true,
      reasons: ['No excerpt text is available.'],
      notice: 'No excerpt text is available to interpret.',
    };
  }

  const text = raw.replace(/^["'"'([\]]+/, '').trim();
  const words = text.split(/\s+/).filter(Boolean);
  const reasons: string[] = [];

  if (words.length < 5 || text.length < 25) {
    reasons.push('It is too short to establish its context.');
  }
  if (/^[a-z]/.test(text)) {
    reasons.push('It starts with a lowercase word, suggesting the beginning is missing.');
  }
  if (STARTS_WITH_BARE_VERB.test(text)) {
    reasons.push('It starts with a verb without naming its subject.');
  }
  if (STARTS_WITH_CONNECTOR.test(text)) {
    reasons.push('It starts with a connecting word, suggesting earlier text is missing.');
  }
  if (!ENDS_WITH_SENTENCE_PUNCTUATION.test(raw)) {
    reasons.push(
      options.truncated
        ? 'It was shortened during extraction and does not end at a sentence boundary.'
        : 'It does not end with a complete sentence.'
    );
  }

  const isFragment = reasons.length > 0;
  return {
    isFragment,
    reasons,
    notice: isFragment
      ? reasons.join(' ')
      : 'The excerpt reads as a complete statement with enough context to inspect.',
  };
}

export function fragmentNotice(excerpt: string | null | undefined, truncated = false): string | null {
  const quality = assessExcerpt(excerpt, { truncated });
  return quality.isFragment ? quality.notice : null;
}

export type GapQualityStatus = 'supported' | 'needs_verification' | 'unsupported';

export interface GapQuality {
  status: GapQualityStatus;
  needsVerification: boolean;
  unsupported: boolean;
  gapClass: string;
  classLabel: string;
  fragmentEvidenceCount: number;
  clearEvidenceCount: number;
  firstFragmentNotice: string | null;
  singlePaper: boolean;
  supportCount: number;
  reason: string | null;
}

export function gapAnchorId(value: string): string {
  return `gap-${value.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
}

export function gapClassLabel(finding: GapFinding): string {
  if (finding.gap_class_label) return finding.gap_class_label;
  if (finding.gap_class === 'explicit') return 'Explicit Gap';
  if (finding.gap_class === 'inferred') return 'Inferred Gap';
  if (finding.gap_class === 'unverified_candidate') return 'Unverified Candidate';
  return 'Basis not recorded';
}

export function gapClassVariant(gapClass?: string): 'green' | 'blue' | 'amber' | 'neutral' {
  if (gapClass === 'explicit') return 'green';
  if (gapClass === 'inferred') return 'blue';
  if (gapClass === 'unverified_candidate') return 'amber';
  return 'neutral';
}

export function assessGapQuality(finding: GapFinding): GapQuality {
  const evidence = asArray(finding.evidence);
  const assessed = evidence.map((item) => assessExcerpt(item.excerpt, { truncated: item.truncated }));
  const fragments = assessed.filter((item) => item.isFragment);
  const clear = assessed.filter((item) => !item.isFragment);
  const gapClass = typeof finding.gap_class === 'string' ? finding.gap_class : '';
  const evidenceSupport = new Set(
    evidence.map((item) => item.paper_id).filter((value): value is string => Boolean(value))
  ).size;
  const supportCount = numeric(finding.support_count) ?? evidenceSupport;
  const singlePaper = supportCount <= 1;
  const classLabel = gapClassLabel(finding);

  let reason: string | null = null;
  if (evidence.length === 0) {
    reason = 'No supporting excerpt is attached, so this candidate is unsupported and should not be treated as a finding.';
  } else if (clear.length === 0) {
    const notice = fragments[0]?.notice ?? 'The excerpt appears incomplete.';
    reason = `${notice} It is kept verbatim and is not treated as a complete gap statement.`;
  } else if (gapClass === 'unverified_candidate') {
    reason =
      'This candidate is supported by limited or single-paper evidence and needs verification against the cited paper and wider literature.';
  } else if (gapClass === 'inferred' && supportCount < 2) {
    reason =
      'An inferred candidate is expected to combine at least two retrieved papers, but fewer are recorded here; verify it before use.';
  } else if (gapClass !== 'explicit' && gapClass !== 'inferred') {
    reason = 'The basis for this candidate was not recorded, so it needs verification against the cited evidence.';
  }

  const status: GapQualityStatus =
    evidence.length === 0 ? 'unsupported' : reason ? 'needs_verification' : 'supported';

  return {
    status,
    needsVerification: status !== 'supported',
    unsupported: status === 'unsupported',
    gapClass,
    classLabel,
    fragmentEvidenceCount: fragments.length,
    clearEvidenceCount: clear.length,
    firstFragmentNotice: fragments[0]?.notice ?? null,
    singlePaper,
    supportCount,
    reason,
  };
}

export function gapDisplayTitle(finding: GapFinding, quality: GapQuality): string {
  if (quality.needsVerification && quality.fragmentEvidenceCount > 0 && quality.clearEvidenceCount === 0) {
    return 'Short or incomplete excerpt  --  context needs verification';
  }
  const title = typeof finding.title === 'string' ? finding.title.trim() : '';
  return title || 'Untitled potential research direction';
}

export function gapClassPlain(gapClass?: string): string {
  if (gapClass === 'explicit') {
    return 'The cited excerpt explicitly states an author-reported limitation or future-research need. It is a reported concern within this corpus, not proof that the topic is unstudied.';
  }
  if (gapClass === 'inferred') {
    return 'This candidate combines related evidence from retrieved papers. No single paper may state the gap directly, so treat it as an inferred lead.';
  }
  if (gapClass === 'unverified_candidate') {
    return 'This candidate rests on limited or single-paper evidence. Verify it against the cited paper and the wider literature before relying on it.';
  }
  return 'The basis for this candidate was not recorded. Verify it against the cited evidence before relying on it.';
}

export function gapKindPlain(finding: GapFinding, quality: GapQuality): string {
  if (quality.unsupported) {
    return 'No supporting excerpt is attached, so there is not enough information to explain this candidate.';
  }
  if (quality.needsVerification) {
    if (quality.fragmentEvidenceCount > 0 && quality.clearEvidenceCount === 0) {
      return 'The available excerpt does not contain enough context to identify a specific research area. It is preserved as a potential research direction only and is not treated as a complete gap statement.';
    }
    return 'The evidence behind this candidate is still limited. Check the cited paper and the wider literature before treating it as a research direction.';
  }
  const base =
    finding.kind === 'future_work'
      ? 'The cited authors call for further research in this area, which makes it a direction worth checking.'
      : finding.kind === 'mixed'
        ? 'The cited work reports both a limitation and a future-research need, which makes this a candidate direction to verify.'
        : finding.kind === 'ai_synthesis'
          ? 'This candidate was assembled from related evidence and should be checked against the cited sources.'
          : 'The cited authors report a limitation in this area, which may point to a question worth investigating.';
  if (quality.singlePaper) {
    return `${base} It rests on one retrieved paper, so it is a lead within this corpus rather than evidence of a wider gap.`;
  }
  return `${base} It appears across ${quality.supportCount} retrieved papers, a stronger lead within this corpus but still not proof of a global gap.`;
}

export function gapStrengthLabel(strength?: string): string {
  if (strength === 'limited') return 'Limited';
  if (strength === 'moderate') return 'Moderate';
  if (!strength) return 'Not recorded';
  return capitalizeFirst(strength.replace(/_/g, ' '));
}

export function gapStrengthPlain(strength?: string): string {
  if (strength === 'limited') {
    return 'Limited evidence strength: the candidate is supported by a single retrieved paper or a small number of excerpts. Treat it as an early lead.';
  }
  if (strength === 'moderate') {
    return 'Moderate evidence strength: at least two retrieved papers support the candidate within this corpus. This is still not proof of a wider research gap.';
  }
  return 'Evidence strength was not recorded for this candidate.';
}

export function coverageLabelText(label?: string): string {
  if (label === 'limited') return 'Limited';
  if (label === 'partial') return 'Partial';
  if (label === 'broad') return 'Broad';
  if (!label) return 'Not recorded';
  return capitalizeFirst(label.replace(/_/g, ' '));
}

export function coveragePlain(label?: string): string {
  if (label === 'limited') {
    return 'Limited coverage: the supporting evidence comes from a small share of the retrieved corpus (typically one paper).';
  }
  if (label === 'partial') {
    return 'Partial coverage: two or more retrieved papers support this candidate, but they are not yet a broad share of the corpus.';
  }
  if (label === 'broad') {
    return 'Broad coverage within this corpus: at least three supporting papers make up at least half of the retrieved corpus.';
  }
  return 'Evidence coverage was not recorded for this candidate.';
}

export function gapEvidenceProviders(finding: GapFinding): string[] {
  const names: string[] = [];
  const add = (value: string | null | undefined) => {
    if (!value) return;
    const label = providerName(value);
    if (!names.includes(label)) names.push(label);
  };
  for (const item of asArray(finding.evidence)) {
    add(item.provider);
    for (const provider of asArray(item.providers)) add(provider);
  }
  for (const paper of asArray(finding.supporting_papers)) {
    for (const provider of asArray(paper.providers)) add(provider);
  }
  return names;
}

export function accessVariant(level: string | null | undefined): 'green' | 'blue' | 'neutral' {
  if (level === 'full_text') return 'green';
  if (level === 'abstract') return 'blue';
  return 'neutral';
}

export function providerListLabel(evidence: GapEvidenceExcerpt): string {
  const providers: string[] = [];
  const add = (value: string | null | undefined) => {
    if (!value) return;
    const name = providerName(value);
    if (!providers.includes(name)) providers.push(name);
  };
  add(evidence.provider);
  for (const value of evidence.providers ?? []) add(value);
  return providers.length > 0 ? providers.join(', ') : 'Source provider not recorded';
}

export function evidenceAccessSummary(evidence: GapEvidenceExcerpt[]): string {
  const labels: string[] = [];
  for (const item of asArray(evidence)) {
    const label =
      item.access_level === 'full_text'
        ? 'Full text'
        : item.access_level === 'abstract'
          ? 'Abstract'
          : item.access_level === 'metadata'
            ? 'Metadata'
            : item.access_level || 'Unknown';
    if (!labels.includes(label)) labels.push(label);
  }
  return labels.length > 0 ? labels.join(', ') : 'Not recorded';
}

/* --------------------------------------------------------------------------
 * Question quality assessment (presentation layer only)
 * -------------------------------------------------------------------------- */

export interface QuestionQuality {
  status: 'supported' | 'insufficient';
  reason: string | null;
  linkedGap: GapFinding | null;
  gapNeedsVerification: boolean;
}

export function isGenericQuestion(questionText: string): boolean {
  const normalized = questionText.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normalized) return true;
  if (
    /^(?:what|which) (?:evidence|research|studies|work) (?:could|would|might|can|should) (?:address|fill|close|resolve|cover|examine) (?:this|these|the) (?:limitation|gap|issue|problem|concern)s?\??$/.test(
      normalized
    )
  ) {
    return true;
  }
  if (
    /^(?:how|what) (?:can|could|should|would) (?:we|researchers|future research|future studies) (?:address|study|investigate|examine|explore) (?:this|these) (?:limitation|gap|issue|problem|concern)s?\??$/.test(
      normalized
    )
  ) {
    return true;
  }
  if (/\bthis (?:limitation|gap|issue|problem)\b/.test(normalized)) return true;
  return false;
}

export function assessQuestionQuality(
  question: GapQuestion,
  gapsById: Record<string, GapFinding | undefined>
): QuestionQuality {
  const questionText = typeof question.question === 'string' ? question.question.trim() : '';
  const evidence = asArray(question.evidence);
  const linkedGap = question.gap_id ? gapsById[question.gap_id] ?? null : null;
  const gapQuality = linkedGap ? assessGapQuality(linkedGap) : null;
  const insufficient = (reason: string): QuestionQuality => ({
    status: 'insufficient',
    reason,
    linkedGap,
    gapNeedsVerification: Boolean(gapQuality?.needsVerification),
  });

  if (!questionText) return insufficient('No research question wording was recorded.');
  if (question.gap_id && !linkedGap) {
    return insufficient('The linked potential gap is not available in this report, so the suggestion is treated as unsupported.');
  }
  if (evidence.length === 0) {
    return insufficient('No evidence excerpt is linked to this suggestion, so it is treated as unsupported.');
  }
  const clearCount = evidence.filter((item) => !assessExcerpt(item.excerpt, { truncated: item.truncated }).isFragment).length;
  if (clearCount === 0) {
    return insufficient(
      'The linked excerpt appears incomplete or lacks context, so it is not sufficient to support a specific research question.'
    );
  }
  if (linkedGap && gapQuality?.needsVerification) {
    return insufficient('The linked potential gap needs verification, so no specific research question is suggested yet.');
  }
  if (isGenericQuestion(questionText)) {
    return insufficient(
      'The suggested wording is too general to guide a specific study. More specific evidence is needed before proposing a question.'
    );
  }
  return {
    status: 'supported',
    reason: null,
    linkedGap,
    gapNeedsVerification: Boolean(gapQuality?.needsVerification),
  };
}

/* --------------------------------------------------------------------------
 * References (built only from retrieved paper metadata)
 * -------------------------------------------------------------------------- */

export interface ReferenceItem {
  key: string;
  paper: GapPaperRecord;
  citation: string;
}

export function buildReferences(papers: GapPaperRecord[]): ReferenceItem[] {
  const list = asArray(papers);
  const withEvidence = list.filter((paper) => (numeric(paper.evidence_count) ?? 0) > 0);
  const withoutEvidence = list.filter((paper) => (numeric(paper.evidence_count) ?? 0) === 0);
  return [...withEvidence, ...withoutEvidence].map((paper, index) => {
    const authors = formatAuthors(asArray(paper.authors));
    const year = paper.publication_year != null ? String(paper.publication_year) : 'n.d.';
    const title = paper.title || 'Untitled work';
    const venue = paper.journal ? ` ${paper.journal}.` : '';
    const doiLink = doiUrl(paper.doi);
    const doi = doiLink ? ` ${doiLink}` : '';
    return {
      key: `R${index + 1}`,
      paper,
      citation: `${authors} (${year}). ${title}.${venue}${doi}`,
    };
  });
}
