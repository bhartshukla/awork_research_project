export interface WorkflowStep {
  number: string;
  title: string;
  description: string;
}

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    number: '01',
    title: 'Define the research topic',
    description:
      'Start with a natural-language topic. Optional domain, objective, keywords and context fields help refine the search intent without becoming mandatory hurdles.',
  },
  {
    number: '02',
    title: 'Retrieve one shared corpus',
    description:
      'Academic providers are queried in parallel, normalized, deduplicated and ranked for relevance. One corpus feeds every research module.',
  },
  {
    number: '03',
    title: 'Extract traceable evidence',
    description:
      'Limitations, future directions, methods and findings are recorded with paper identifiers, source links, access levels and section locators.',
  },
  {
    number: '04',
    title: 'Compare and screen',
    description:
      'Papers are compared on reported facts. Potential contradictions and research gaps are screened against corpus-scoped evidence criteria.',
  },
  {
    number: '05',
    title: 'Review and decide',
    description:
      'Inspect excerpts, question automated suggestions, save useful gaps and connect findings to datasets and next-step research questions.',
  },
];

export interface CoreModule {
  id: string;
  number: string;
  title: string;
  description: string;
  outputs: string[];
}

export const CORE_MODULES: CoreModule[] = [
  {
    id: 'gap-explorer',
    number: '01',
    title: 'Research Gap Explorer',
    description:
      'Surfaces author-reported limitations, future directions and potential disagreements for source-level review.',
    outputs: [
      'Limitations and future work with excerpts',
      'Corpus-scoped gap validation criteria',
      'Gap categories, evidence coverage and counter-evidence',
    ],
  },
  {
    id: 'cross-paper-comparison',
    number: '02',
    title: 'Cross-Paper Comparison',
    description:
      'Builds a structured matrix from reported objectives, methods, samples, contexts, findings and limitations without guessing missing fields.',
    outputs: [
      'Dimension-by-paper comparison matrix',
      'Similarities, differences and missing information',
      'Linked evidence for every comparison observation',
    ],
  },
  {
    id: 'paper-intelligence',
    number: '03',
    title: 'Research Paper Intelligence',
    description:
      'Turns each retrieved paper into an inspectable profile with explicit access levels and provenance for extracted facts.',
    outputs: [
      'Metadata, abstract and access-level indicators',
      'Structured methods, findings, limitations and future work',
      'Direct source links and evidence excerpts',
    ],
  },
  {
    id: 'dataset-discovery',
    number: '04',
    title: 'Dataset Discovery',
    description:
      'Searches public repositories and explains which topic and gap terms match the available metadata.',
    outputs: [
      'Repository metadata and official dataset links',
      'Licence, format and access information where documented',
      'Topic-term matches and fields to verify in documentation',
    ],
  },
];

export const LITERATURE_PROVIDERS = [
  { name: 'OpenAlex', purpose: 'Scholarly works, authors, venues and citation metadata' },
  { name: 'Semantic Scholar', purpose: 'Paper metadata and abstracts' },
  { name: 'Crossref', purpose: 'DOI registration and bibliographic metadata' },
  { name: 'arXiv', purpose: 'Open-access preprints and subject metadata' },
  { name: 'PubMed', purpose: 'Biomedical and life-science literature' },
  { name: 'Europe PMC', purpose: 'Life-science literature and open-access records' },
  { name: 'Unpaywall', purpose: 'Open-access availability and lawful full-text links' },
];

export const DATASET_PROVIDERS = [
  { name: 'Zenodo', purpose: 'Research datasets, software and supplementary materials' },
  { name: 'Figshare', purpose: 'Research outputs, datasets and figures' },
  { name: 'Harvard Dataverse', purpose: 'Social-science and interdisciplinary research data' },
  { name: 'Hugging Face Datasets', purpose: 'Machine-learning and text datasets' },
  { name: 'Kaggle', purpose: 'Community-published datasets and competitions' },
];

export const GAP_LABELS = [
  {
    label: 'Author-reported limitation',
    explanation: 'A limitation explicitly stated by the paper authors, linked to its excerpt and section.',
  },
  {
    label: 'Author-reported future direction',
    explanation: 'Future work explicitly proposed by the authors, not inferred by the system.',
  },
  {
    label: 'System-observed pattern',
    explanation: 'A recurring pattern or absence observed across the retrieved corpus, described within that scope.',
  },
  {
    label: 'AI-assisted interpretation',
    explanation: 'Optional interpretation of existing evidence, labelled separately and validated before display.',
  },
  {
    label: 'Unknown',
    explanation: 'No supporting metadata or excerpt was available. Missing information is not treated as evidence of absence.',
  },
];

export const INTEGRITY_PRINCIPLES = [
  {
    title: 'No invented citations or findings',
    description:
      'Paper records, authors, DOIs, findings and dataset details come from retrieved sources or are marked Unknown.',
  },
  {
    title: 'Corpus-scoped language',
    description:
      'A gap can be validated within the retrieved corpus. It is never presented as proof that research is absent globally.',
  },
  {
    title: 'Visible access levels',
    description:
      'Metadata-only, abstract-only and open-full-text records are distinguished so the interface never implies more evidence than exists.',
  },
  {
    title: 'Reviewable evidence',
    description:
      'Each research statement links to its source paper and excerpt where available, with a clear separation between evidence and interpretation.',
  },
];

export const ADDITIONAL_CAPABILITIES = [
  {
    title: 'Literature Review Intelligence',
    description:
      'Themes, publication-year trends, method distribution and evidence-backed synthesis built from the active corpus.',
  },
  {
    title: 'Research Question Builder',
    description:
      'Gap-aligned main and supporting questions with scope, clarity and evidence-alignment checks.',
  },
  {
    title: 'Methodology Assistant',
    description:
      'Research design, sampling, measurement and analysis considerations with stated assumptions and limitations.',
  },
  {
    title: 'Research Workspace',
    description:
      'Papers, saved gaps, comparisons, datasets, syntheses, questions and notes organised inside one local session.',
  },
  {
    title: 'Context-aware Research Assistant',
    description:
      'A session-grounded assistant that answers from the current corpus and links claims back to sources.',
  },
];

export const FAQS = [
  {
    question: 'Does AWORK.RE require an account?',
    answer:
      'No. There is no login, signup or server-side user database. The active research session is stored in your browser with IndexedDB and lightweight preferences in LocalStorage.',
  },
  {
    question: 'Does refreshing the page restart the research?',
    answer:
      'No. Refreshing restores the active saved session and its stored research corpus in their current state. Retrieval is not automatically rerun and the corpus is not silently replaced. Starting a New Analysis is an explicit action.',
  },
  {
    question: 'Does a gap mean no research exists anywhere?',
    answer:
      'Each candidate describes a potential gap within the retrieved corpus. Open its supporting excerpts to inspect the source and decide whether the candidate merits broader review.',
  },
  {
    question: 'What happens when only metadata or an abstract is available?',
    answer:
      'The paper is clearly marked with its access level. The system does not pretend to have read full text, and fields that cannot be extracted remain Unknown.',
  },
  {
    question: 'Is the AI assistant required for core research functions?',
    answer:
      'Retrieval, extraction, comparison and chat work locally or through public data providers. When a model is configured, you can opt in to ranking additional excerpts.',
  },
  {
    question: 'Which academic sources are targeted?',
    answer:
      'Literature retrieval is connected for OpenAlex, Crossref, Semantic Scholar, arXiv, PubMed and Europe PMC, with Unpaywall used to enrich open-access status by DOI. Dataset search connects Zenodo, Figshare, Harvard Dataverse and Hugging Face Datasets. Kaggle requires server credentials.',
  },
];
