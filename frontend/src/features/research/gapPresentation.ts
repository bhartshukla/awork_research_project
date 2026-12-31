import { externalUrl } from './components/analysisHelpers';
import type { EvidenceRecord, ResearchGapRecord } from './session/types';

const nextSteps: Record<string, string> = {
  'measurement-check:device-energy': 'Run the same prompts and model configurations on target devices. Report energy per completed task alongside answer quality, latency, and peak memory.',
  'corroboration:On-device energy measurement': 'Measure energy per task together with latency and answer quality on the same device and workload.',
  'corroboration:Performance across devices': 'Run the same models and workloads across devices and compare latency, memory use, and answer quality.',
  'Geographical Gap': 'Test whether the result holds in a location outside the settings described by the cited studies.',
  'Population Gap': 'Define an underrepresented group and test whether the reported results apply to that group.',
  'Data Gap': 'Check which variables and groups are missing, then evaluate whether an independent dataset can fill the coverage gap.',
  'Methodological Gap': 'Compare the reported method with an alternative using the same data and outcomes.',
  'Implementation Gap': 'Measure practical constraints under representative operating conditions and compare them with the evidence cited here.',
  'Theoretical Gap': 'State a testable prediction from each plausible explanation and design a study that could distinguish them.',
  'Contextual Gap': 'Replicate the study in a new setting while preserving the reported outcome measures.',
};

export function gapHeading(gap: ResearchGapRecord, excerpt?: string | null): string {
  if (!gap.title.startsWith('Author-reported ')) return gap.title.replace(/^Potential gap in (\p{L})/u,
    (_, first: string) => first.toUpperCase());
  const clause = excerpt?.match(/\b(?:little is known about|limited attention has been given to|limitations? (?:include|is|are)|(?:future|further) (?:work|studies|research) (?:should|could|may) (?:further )?(?:investigate|examine|evaluate|test|validate)|uncertaint(?:y|ies) (?:about|persist regarding|remain regarding))\s+(.+)/i)?.[1];
  const topic = (clause ?? excerpt)?.replace(/^\s*(?:however|although|in this study),?\s+/i, '').replace(/[.!?]$/, '').trim();
  if (!topic) return gap.title;
  const name = topic[0].toUpperCase() + topic.slice(1);
  return name.length > 108 ? name.slice(0, 106).replace(/\s+\S*$/, '') + '…' : name;
}

export function describeGap(gap: ResearchGapRecord, evidence: EvidenceRecord[]) {
  const eligible = evidence.filter((item) => item.excerpt?.trim()
    && item.validationStatus !== 'rejected' && externalUrl(item.sourceUrl));
  const identity = (item: EvidenceRecord) => item.doi?.trim().toLowerCase().replace(/^https?:\/\/doi\.org\//, '') || item.paperId;
  const byStudy = new Map<string, EvidenceRecord>();
  for (const item of eligible.filter(({ id }) => gap.evidenceIds.includes(id))) {
    const key = identity(item);
    const previous = byStudy.get(key);
    if (!previous || (previous.validationStatus !== 'reviewed' && item.validationStatus === 'reviewed')) byStudy.set(key, item);
  }
  const studies = [...byStudy.values()];
  const opposing = eligible.filter(({ id }) => gap.counterEvidenceIds?.includes(id));
  const conflicting = opposing.some((counter) => studies.some((study) => identity(study) !== identity(counter)));
  const pattern = gap.id.startsWith('design-coverage:');
  const question = gap.id.startsWith('measurement-check:') || gap.id.startsWith('model-question:');
  const main = gap.status !== 'rejected' && !pattern && !question && !opposing.length && studies.length > 1;
  const text = [gap.title, ...studies.map(({ excerpt }) => excerpt)].join(' ');
  const difficulty = /\b(?:longitudinal|multi[- ]?cent(?:er|re)|randomi[sz]ed|prospective cohort)\b/i.test(text)
    ? 'Hard' : /\b(?:reanalysis|open dataset|sensitivity analysis|replication)\b/i.test(text) ? 'Easy' : 'Medium';
  const opportunity = conflicting ? 'Compare populations, outcome definitions, and methods before testing the difference.'
    : pattern ? 'Check the full methods and search specifically for studies using this design.'
    : nextSteps[gap.id] ?? (question ? 'Define a measurable outcome and use the linked studies to choose a fair comparison.' :
      nextSteps[gap.category] ?? 'Turn the cited limitation into a testable question and check recent studies for work that already addresses it.');
  return { studies: question && studies.length < 2 ? [] : studies, opposing, main, difficulty, opportunity, conflicting, question };
}
