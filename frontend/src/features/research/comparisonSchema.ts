import type { EvidenceRecord } from './session/types';

export const comparisonGroups = [
  { id: 'objectives', label: 'Research objectives', fields: [
    ['objective', 'Research objective', 'research objective|study objective|objective|aim'],
    ['question', 'Research question', 'research question|study question'],
    ['hypothesis', 'Hypothesis', 'hypothesis|research hypothesis'],
    ['domain', 'Research domain', 'research domain|discipline'],
    ['context', 'Research context', 'research context|study context'],
  ] },
  { id: 'methods', label: 'Methodology and study design', fields: [
    ['design', 'Study design', 'study design|design'],
    ['methodology', 'Methodology', 'research methodology|methodology|methods'],
    ['setting', 'Study setting', 'study setting|setting|study site'],
    ['geography', 'Geography', 'geography|country|study location'],
  ] },
  { id: 'population', label: 'Population and datasets', fields: [
    ['population', 'Target population', 'target population|population'],
    ['sampleSize', 'Sample size', 'sample size|number of participants'],
    ['characteristics', 'Participant characteristics', 'participant characteristics|participant demographics'],
    ['inclusion', 'Inclusion criteria', 'inclusion criteria|eligibility criteria'],
    ['exclusion', 'Exclusion criteria', 'exclusion criteria'],
    ['sampling', 'Sampling method', 'sampling method|sampling strategy'],
    ['dataset', 'Dataset name or version', 'dataset name|dataset version|dataset'],
    ['datasetSource', 'Dataset source', 'dataset source|data source'],
  ] },
  { id: 'measurement', label: 'Variables and measurement', fields: [
    ['independent', 'Independent variables', 'independent variables?'],
    ['dependent', 'Dependent variables', 'dependent variables?'],
    ['controls', 'Control variables', 'control variables?|covariates'],
    ['intervention', 'Intervention or exposure', 'intervention|exposure'],
    ['comparator', 'Comparator', 'comparator|comparison group'],
    ['collection', 'Data collection', 'data collection method|data collection'],
    ['instrument', 'Measurement instrument', 'measurement instruments?|instrument'],
    ['conditions', 'Measurement conditions', 'measurement conditions|test conditions|evaluation conditions'],
    ['followUp', 'Follow-up or time period', 'follow[- ]?up(?: period)?|time period'],
    ['preprocessing', 'Data preprocessing', 'data preprocessing|preprocessing'],
  ] },
  { id: 'evaluation', label: 'Models and evaluation', fields: [
    ['statistics', 'Statistical methods', 'statistical methods?|statistical analysis'],
    ['model', 'Model', 'machine learning model|model'],
    ['algorithm', 'Algorithm', 'algorithm'],
    ['architecture', 'Architecture', 'model architecture|architecture'],
    ['baseline', 'Baseline', 'baseline method|baseline'],
    ['validation', 'Validation method', 'validation method|validation strategy'],
    ['protocol', 'Evaluation protocol', 'evaluation protocol|evaluation procedure|test protocol'],
  ] },
  { id: 'findings', label: 'Findings and reported measurements', fields: [
    ['primary', 'Primary outcome', 'primary outcome'],
    ['secondary', 'Secondary outcome', 'secondary outcome'],
    ['metric', 'Metric', 'evaluation metric|reported metric|metric'],
    ['definition', 'Metric definition', 'metric definition|outcome definition'],
    ['unit', 'Measurement units', 'measurement units?|units?'],
    ['numeric', 'Reported numerical result', 'reported numerical result|numerical result|reported result|point estimate'],
    ['uncertainty', 'Confidence intervals or uncertainty', 'confidence intervals?|uncertainty'],
    ['findings', 'Reported findings', 'main findings|findings|results'],
    ['interpretation', 'Authors’ interpretation', 'authors[’\\x27]? interpretation|interpretation|conclusions?'],
  ] },
  { id: 'limits', label: 'Limitations and future work', fields: [
    ['limitations', 'Author-reported limitations', 'author[- ]reported limitations?|study limitations?|limitations?'],
    ['dataLimits', 'Data limitations', 'data limitations?'],
    ['methodLimits', 'Methodological limitations', 'methodological limitations?'],
    ['generalizability', 'Generalizability concerns', 'generalizability concerns|generalisability concerns|generalizability'],
    ['future', 'Future research directions', 'future (?:research|work|research directions)'],
  ] },
] as const;

type ComparisonField = typeof comparisonGroups[number]['fields'][number];
export const comparisonFields = comparisonGroups.flatMap<ComparisonField>(group => group.fields);
export type ComparisonFieldId = ComparisonField[0];

export interface ComparisonCitation {
  evidence: EvidenceRecord;
  publicationId: string;
}

export type ComparisonCell =
  | { state: 'reported'; value: string; citations: ComparisonCitation[] }
  | { state: 'not_reported' | 'unclear'; reason: string; citations: ComparisonCitation[] };

export const comparisonStatus = { reported: 'Reported', not_reported: 'Not reported', unclear: 'Unclear' } as const;

export const comparisonPaperLimit = 6;
