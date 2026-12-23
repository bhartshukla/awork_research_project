export interface NavLinkItem {
  label: string;
  href: string;
}

export const NAV_LINKS: NavLinkItem[] = [
  { label: 'Research Intelligence', href: '#research-intelligence' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Academic Sources', href: '#sources' },
  { label: 'About', href: '#about' },
  { label: 'FAQ', href: '#faq' },
];

export interface WorkflowStage {
  step: string;
  title: string;
  description: string;
}

export const WORKFLOW_STAGES: WorkflowStage[] = [
  {
    step: '01',
    title: 'Search academic literature',
    description:
      'Enter a research topic. AWORK.RE queries configured scholarly sources and retrieves real records.',
  },
  {
    step: '02',
    title: 'Understand the landscape',
    description:
      'Inspect coverage, recurring themes, methods and publication patterns observed in the retrieved corpus.',
  },
  {
    step: '03',
    title: 'Extract author-reported evidence',
    description:
      'Pull verbatim limitation and future-work excerpts from accessible abstracts and open-access full text.',
  },
  {
    step: '04',
    title: 'Identify potential gaps',
    description:
      'See evidence-backed candidate gaps in the retrieved literature, each with rationale, coverage and counter-evidence.',
  },
  {
    step: '05',
    title: 'Develop research questions',
    description:
      'Turn supported potential gaps into evidence-linked questions you can verify and take forward.',
  },
];

export interface Capability {
  title: string;
  description: string;
  flagship?: boolean;
}

export const CAPABILITIES: Capability[] = [
  {
    title: 'Literature landscape',
    description:
      'Corpus coverage, detected methods, datasets, populations, publication-year distribution and recurring research themes.',
  },
  {
    title: 'Author-reported limitations',
    description:
      'Verbatim excerpts where authors explicitly state study limitations, with paper, section, access level and extraction method.',
  },
  {
    title: 'Future research directions',
    description:
      'Explicit author recommendations for further work, separated from anything inferred by the system.',
  },
  {
    title: 'Potential research gaps',
    description:
      'Corpus-scoped gap candidates derived from limitations, future work, coverage and methodological differences - never presented as proof of absence.',
    flagship: true,
  },
  {
    title: 'Research questions',
    description:
      'Suggested questions linked to the gap they address and to the evidence excerpts that motivated them.',
  },
  {
    title: 'Evidence trail',
    description:
      'Every finding expands to supporting papers, excerpts, DOI or canonical source links, coverage counts and mapped contradictory evidence.',
  },
];

export interface ProviderInfo {
  name: string;
  role: string;
  tag: string;
  optional?: boolean;
}

export const ACADEMIC_PROVIDERS: ProviderInfo[] = [
  {
    name: 'OpenAlex',
    role: 'Scholarly works, authors, topics and open-access locations.',
    tag: 'Discovery & OA locations',
  },
  {
    name: 'Semantic Scholar',
    role: 'Paper metadata, abstracts, citation counts and open-access PDFs.',
    tag: 'Discovery',
  },
  {
    name: 'Crossref',
    role: 'DOI registry and publisher metadata.',
    tag: 'Discovery & DOI lookup',
  },
  {
    name: 'arXiv',
    role: 'Open-access preprints in computer science, physics, mathematics and related fields.',
    tag: 'Discovery & preprints',
  },
  {
    name: 'Europe PMC',
    role: 'Life-science literature, abstracts and open-access full text.',
    tag: 'Discovery & full text',
  },
  {
    name: 'PubMed',
    role: 'Biomedical and life-science citations via NCBI E-utilities.',
    tag: 'Discovery',
  },
  {
    name: 'DOAJ',
    role: 'Directory of Open Access Journals metadata.',
    tag: 'Discovery',
  },
  {
    name: 'CORE',
    role: 'Open-access repository metadata when an optional API key is configured.',
    tag: 'Optional discovery',
    optional: true,
  },
  {
    name: 'Unpaywall',
    role: 'Open-access location enrichment when an optional contact email is configured.',
    tag: 'Optional enrichment',
    optional: true,
  },
];

export interface SourcePrinciple {
  title: string;
  description: string;
}

export const SOURCE_PRINCIPLES: SourcePrinciple[] = [
  {
    title: 'Real retrieved records only',
    description:
      'No imaginary papers, invented statistics or placeholder references. If retrieval fails, the interface says so.',
  },
  {
    title: 'Clear access distinctions',
    description:
      'Metadata, abstracts and legally accessible open-access full text are labelled separately. Paywalls are never bypassed.',
  },
  {
    title: 'Evidence keeps its provenance',
    description:
      'Excerpts carry the paper, provider, section, access level, extraction method and page number only when an exact PDF page match exists.',
  },
  {
    title: 'Retrieval is not verification',
    description:
      'A retrieved record is not a verified claim. Check cited papers, methods and broader literature before relying on any finding.',
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'What is AWORK.RE?',
    answer:
      'AWORK.RE is a public academic research intelligence platform built around evidence-backed research gap discovery. Enter a research topic to retrieve real literature, understand the observed landscape, inspect author-reported limitations and future work, and explore potential research gaps and questions with supporting evidence.',
  },
  {
    question: 'How is it different from an academic paper search engine?',
    answer:
      'Search engines help you find papers. AWORK.RE starts from retrieved papers and analyses them: it extracts author-stated limitations and future work, clusters observed themes, examines coverage and proposes potential gaps with an inspectable evidence trail. All findings describe only the retrieved corpus.',
  },
  {
    question: 'Do I need an account?',
    answer:
      'No. AWORK.RE is publicly accessible with no registration, login or profile. Enter a topic and start research immediately.',
  },
  {
    question: 'How are potential research gaps identified?',
    answer:
      'Gap candidates are derived deterministically from author-reported limitations and future-work excerpts, corpus coverage analysis, recurring themes and mapped contradictory evidence. Optional local AI synthesis is validated against cited excerpts and clearly labelled. Every candidate is shown as a "Potential gap in the retrieved literature".',
  },
  {
    question: 'Does a missing topic mean no research exists?',
    answer:
      'No. Absence from retrieved results is never treated as proof that a topic is globally unexplored. Retrieval depends on provider coverage, query wording, year filters and access to abstracts or full text. Potential gaps are candidate directions for further investigation.',
  },
  {
    question: 'Which academic sources are used?',
    answer:
      'Retrieval queries OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed and DOAJ, plus CORE when an optional API key is configured. Unpaywall provides optional open-access location enrichment. Availability and coverage vary by provider and query.',
  },
  {
    question: 'How is AI used?',
    answer:
      'The core evidence analysis is deterministic phrase and structure analysis over retrieved texts. Optional local AI (Ollama) can add validated gap suggestions, questions and interpretations, each tied to cited excerpts and labelled AI-assisted. AI output is never treated as proof and the product works without it.',
  },
  {
    question: 'What happens to my research session data?',
    answer:
      'There is no account and no saved workspace. Each analysis runs as a temporary in-memory job protected by a random session token kept in this browser tab. Results expire automatically (typically within 30 minutes), are not written to a database, and exports download directly to you. Do not submit sensitive or personal information. We do not promise anonymity.',
  },
  {
    question: 'Can I export the report?',
    answer:
      'Yes. Download a Markdown or JSON report with the topic overview, literature coverage, themes, limitations, future directions, potential gaps, questions, evidence excerpts and references. You can also print or save the on-screen report as PDF from your browser.',
  },
  {
    question: 'Does AWORK.RE provide verified research evidence?',
    answer:
      'No. AWORK.RE retrieves real metadata and accessible content and preserves provenance. It does not independently verify the correctness of a paper\'s claims or guarantee that a potential gap is novel or publishable. Always read the cited sources and verify before acting on a finding.',
  },
];
