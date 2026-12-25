export interface NavLinkItem {
  label: string;
  href: string;
}

export const NAV_LINKS: NavLinkItem[] = [
  { label: 'Product', href: '#product' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Research Sources', href: '#sources' },
  { label: 'Our Approach', href: '#approach' },
  { label: 'FAQ', href: '#faq' },
];

export interface HeroWorkflowStep {
  label: string;
  concept: string;
}

export const HERO_WORKFLOW: HeroWorkflowStep[] = [
  { label: 'Research Topic', concept: 'Your question or area of interest' },
  { label: 'Academic Papers', concept: 'Real records from scholarly sources' },
  { label: 'Research Evidence', concept: 'Abstracts, full text and author statements' },
  { label: 'Potential Gaps', concept: 'Candidate directions in the retrieved corpus' },
  { label: 'Research Questions', concept: 'Questions linked to supporting excerpts' },
];

export interface WorkflowStage {
  step: string;
  title: string;
  description: string;
}

export const WORKFLOW_STAGES: WorkflowStage[] = [
  {
    step: '01',
    title: 'Search Academic Literature',
    description:
      'Enter a research topic. AWORK.RE queries multiple scholarly sources and retrieves real records for that topic.',
  },
  {
    step: '02',
    title: 'Understand the Research Landscape',
    description:
      'Inspect corpus coverage, access levels, publication years, recurring themes, methods, datasets and populations observed in the retrieved records.',
  },
  {
    step: '03',
    title: 'Inspect Author-Reported Evidence',
    description:
      'Examine verbatim limitation and future-work excerpts reported by authors, with paper, section, access level and extraction provenance.',
  },
  {
    step: '04',
    title: 'Identify Potential Research Gaps',
    description:
      'Explore corpus-scoped candidate gaps built from supporting excerpts, coverage and mapped contradictory evidence — each clearly labelled as potential.',
  },
  {
    step: '05',
    title: 'Develop Research Questions',
    description:
      'Turn supported candidate gaps into evidence-linked research questions you can verify against the cited sources.',
  },
];

export interface Capability {
  title: string;
  description: string;
  flagship?: boolean;
}

export const CAPABILITIES: Capability[] = [
  {
    title: 'Literature Landscape',
    description:
      'See corpus coverage, access levels, open-access status, publication years, recurring themes and detected methods, datasets and populations observed in the retrieved records.',
  },
  {
    title: 'Author-Reported Limitations',
    description:
      'Inspect verbatim excerpts where authors explicitly describe study limitations, each tied to its paper, section, access level and extraction method.',
  },
  {
    title: 'Future Research Directions',
    description:
      'Review explicit author recommendations for further work, kept separate from system observations and potential gap analysis.',
  },
  {
    title: 'Potential Research Gap Discovery',
    description:
      'Explore evidence-backed candidate gaps in the retrieved literature, classified by gap type and class and shown with coverage, supporting excerpts and any mapped counter-evidence.',
    flagship: true,
  },
  {
    title: 'Evidence-Linked Research Questions',
    description:
      'See suggested research questions linked to the potential gap they address and to the excerpts that motivated them.',
  },
  {
    title: 'Evidence Trail and References',
    description:
      'Expand every finding to supporting papers, verbatim excerpts, DOI or canonical source links and provenance. References come only from retrieved metadata.',
  },
];

export interface TransparencyPrinciple {
  title: string;
  description: string;
}

export const TRANSPARENCY_PRINCIPLES: TransparencyPrinciple[] = [
  {
    title: 'Real academic sources, not invented references',
    description:
      'Papers come from actual scholarly services and references are built only from retrieved metadata. If retrieval fails, the report says so.',
  },
  {
    title: 'Traceable supporting papers and evidence excerpts',
    description:
      'Each excerpt keeps its paper, DOI or canonical URL, source, section, access level, extraction method and timestamp. Page numbers appear only from exact matches.',
  },
  {
    title: 'Author statements, system observations and AI kept distinct',
    description:
      'Verbatim author-reported limitations and future work are separated from deterministic observations and any optional internal assistance.',
  },
  {
    title: 'Corpus-scoped potential research gaps',
    description:
      'Every candidate is labelled “Potential gap in the retrieved literature” and describes only the retrieved corpus — never proof of global absence.',
  },
  {
    title: 'Evidence strength and coverage',
    description:
      'Potential gaps show the supporting paper and excerpt counts, access-level coverage and a plain-language explanation of evidence strength — never proof.',
  },
  {
    title: 'Counter-evidence wherever available',
    description:
      'Retrieved records that complicate or contradict a candidate gap are mapped separately. Absence of mapped counter-evidence is not evidence of consensus.',
  },
  {
    title: 'Clear access-level distinctions',
    description:
      'Metadata, abstracts and legally accessible open-access full text are tracked separately. Metadata-only papers never produce excerpt-based findings.',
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
    role: 'Scholarly works, authors, topics, citation data and open-access locations.',
    tag: 'Metadata & OA locations',
  },
  {
    name: 'Semantic Scholar',
    role: 'Paper metadata, abstracts, citation counts and open-access PDF locations.',
    tag: 'Metadata & OA links',
  },
  {
    name: 'Crossref',
    role: 'DOI registration and publisher metadata.',
    tag: 'Metadata & DOI',
  },
  {
    name: 'arXiv',
    role: 'Open-access preprints in computer science, physics, mathematics and related fields.',
    tag: 'Preprints',
  },
  {
    name: 'Europe PMC',
    role: 'Life-science literature, abstracts and open-access full text (including JATS).',
    tag: 'Metadata & OA full text',
  },
  {
    name: 'PubMed',
    role: 'Biomedical and life-science citations via NCBI E-utilities.',
    tag: 'Biomedical metadata',
  },
  {
    name: 'DOAJ',
    role: 'Directory of Open Access Journals metadata.',
    tag: 'OA journal metadata',
  },
  {
    name: 'CORE',
    role: 'Open-access repository metadata when enabled by the deployment.',
    tag: 'Optional metadata',
    optional: true,
  },
  {
    name: 'Unpaywall',
    role: 'Open-access location enrichment when an email is configured.',
    tag: 'Optional OA enrichment',
    optional: true,
  },
];

export interface AudienceInfo {
  title: string;
  subtitle: string;
  description: string;
  uses: string[];
}

export const AUDIENCES: AudienceInfo[] = [
  {
    title: 'Undergraduate Students',
    subtitle: 'Build a clearer picture of a new field',
    description:
      'Start with a topic or assignment question and understand how retrieved literature is framed before committing to a direction.',
    uses: [
      'Explore real papers and recurring themes in a topic area',
      'Read author-reported limitations in context',
      'Find clearly labelled candidate directions for projects or reviews',
    ],
  },
  {
    title: 'Postgraduate Students',
    subtitle: 'Support literature reviews and study scoping',
    description:
      'Map methods, datasets, populations and limitations in a retrieved corpus, then export an evidence trail for your own evaluation.',
    uses: [
      'Compare recurring themes and coverage gaps within retrieved studies',
      'Inspect verbatim evidence excerpts with full provenance',
      'Develop evidence-linked questions for supervisor discussions',
    ],
  },
  {
    title: 'Academic Researchers',
    subtitle: 'Run an early-stage evidence scan',
    description:
      'Use AWORK.RE as a scoping aid to surface author-reported limitations, potential directions and mapped counter-evidence before deeper reading.',
    uses: [
      'Scan author-stated limitations and future directions across papers',
      'Inspect potential gaps alongside coverage and counter-evidence',
      'Verify every candidate direction against the cited sources',
    ],
  },
];

export interface ComparisonRow {
  dimension: string;
  conventional: string;
  aiChat: string;
  awork: string;
}

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    dimension: 'Literature discovery',
    conventional: 'Manual queries across multiple search tools; results depend on databases and query terms.',
    aiChat: 'Depends on the tool and prompt; citations may be missing, incomplete or not tied to a retrieved corpus.',
    awork: 'Retrieves real records from multiple scholarly sources and shows coverage and partial failures.',
  },
  {
    dimension: 'Author-reported limitations',
    conventional: 'Requires reading papers to find limitations stated by the authors.',
    aiChat: 'May summarise if prompted, but is not tied to verified excerpts from retrieved papers by default.',
    awork: 'Extracts verbatim author-reported limitation excerpts with provenance and access level.',
  },
  {
    dimension: 'Future research directions',
    conventional: 'Usually manual; authors mention directions in discussion sections.',
    aiChat: 'May generate plausible suggestions without tying each to a source excerpt.',
    awork: 'Separates author-stated future work from deterministic observations and potential gaps.',
  },
  {
    dimension: 'Evidence-linked potential gaps',
    conventional: 'Not a standard search-engine output.',
    aiChat: 'May propose ideas; grounding and traceability vary by tool and can be unsupported.',
    awork: 'Derives corpus-scoped candidate gaps, labelled potential, linked to supporting excerpts and coverage.',
  },
  {
    dimension: 'Supporting excerpts',
    conventional: 'Available only by opening and reading the source papers.',
    aiChat: 'Citations may be absent, incomplete or not tied to the exact claim.',
    awork: 'Shows paper, DOI or canonical link, source, section, access level, extraction method and timestamp.',
  },
  {
    dimension: 'Counter-evidence',
    conventional: 'Not typically synthesised as part of search results.',
    aiChat: 'Rarely separated from supporting claims.',
    awork: 'Maps contradictory or complicating evidence when present and notes that absence is not consensus.',
  },
  {
    dimension: 'Research questions',
    conventional: 'Formed manually after reading and synthesising papers.',
    aiChat: 'Can draft questions, but they are not necessarily linked to retrieved evidence.',
    awork: 'Suggests questions linked to a specific potential gap and its supporting excerpts.',
  },
];

export interface PrincipleCard {
  title: string;
  description: string;
}

export const INTEGRITY_PRINCIPLES: PrincipleCard[] = [
  {
    title: 'Evidence traceability',
    description:
      'Every potential gap, research question and excerpt links back to a retrieved paper and its provenance.',
  },
  {
    title: 'Transparent limitations',
    description:
      'Partial source failures, abstract-only coverage, metadata-only records and insufficient evidence are disclosed, not hidden.',
  },
  {
    title: 'Separation of evidence and inference',
    description:
      'Verbatim author statements are kept distinct from deterministic observations, inferred candidates and any optional internal suggestions.',
  },
  {
    title: 'No fabricated references',
    description:
      'Papers, DOIs, URLs, excerpts, authors, years and references come only from retrieved records or verified metadata.',
  },
  {
    title: 'No guaranteed research novelty',
    description:
      'A potential gap in a retrieved corpus is not proof that research is absent globally or that a study is novel or publishable.',
  },
  {
    title: 'Human verification expected',
    description:
      'AWORK.RE is an early-stage research aid. Always verify findings against the cited papers and a wider literature search.',
  },
];

export interface ChallengeItem {
  title: string;
  description: string;
}

export const RESEARCH_CHALLENGES: ChallengeItem[] = [
  {
    title: 'Literature is fragmented across tools',
    description:
      'Students and researchers query several search interfaces, then manually compare coverage, dates and study contexts before a picture of the field emerges.',
  },
  {
    title: 'Limitations are buried inside papers',
    description:
      'Author-reported limitations and future-work statements sit in discussions and conclusions. Finding them across a set of papers takes time and careful reading.',
  },
  {
    title: 'Inference can look like evidence',
    description:
      'A plausible-sounding gap or citation list is hard to verify when it is not tied to a retrieved record, an excerpt and a clear statement of its limits.',
  },
];

export interface EvidenceFlowStep {
  step: string;
  title: string;
  description: string;
}

export const EVIDENCE_FLOW: EvidenceFlowStep[] = [
  {
    step: '01',
    title: 'Retrieved source record',
    description: 'Title, authors, year, venue, DOI or canonical URL from a live scholarly provider.',
  },
  {
    step: '02',
    title: 'Access level',
    description: 'Metadata only, abstract, or legally accessible open-access full text — labelled explicitly.',
  },
  {
    step: '03',
    title: 'Verbatim excerpt',
    description: 'The supporting sentence with paper, section, provider, extraction method and timestamp.',
  },
  {
    step: '04',
    title: 'Potential gap in retrieved literature',
    description: 'A corpus-scoped candidate linked to supporting excerpts, coverage and mapped counter-evidence.',
  },
  {
    step: '05',
    title: 'Evidence-linked research question',
    description: 'A question tied to the candidate gap and the underlying excerpts, ready for human verification.',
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
      'AWORK.RE is a public Academic Research Intelligence Platform built around evidence-backed research gap discovery. Enter a research topic to retrieve real literature, understand the observed landscape, inspect author-reported limitations and future work, and explore potential research gaps and questions with supporting evidence.',
  },
  {
    question: 'Who can use it?',
    answer:
      'AWORK.RE is designed for undergraduate and postgraduate students, academic researchers and anyone exploring a research topic who wants to understand the retrieved literature and its limitations. The public workflow has no registration or account requirement.',
  },
  {
    question: 'How is it different from an academic search engine?',
    answer:
      'Search engines help you find papers. AWORK.RE starts from retrieved papers and analyses them: it extracts author-stated limitations and future work, clusters observed themes, examines coverage and presents potential gaps with an inspectable evidence trail. It does not replace academic search tools, systematic reviews or reading the source papers.',
  },
  {
    question: 'How are potential research gaps identified?',
    answer:
      'Candidate gaps are derived from explicit author-reported limitation and future-work excerpts in the retrieved corpus, grouped without chaining unrelated evidence, and presented with gap class, gap type, evidence strength, coverage, supporting excerpts and any mapped contradictory evidence. Every candidate is labelled “Potential gap in the retrieved literature”.',
  },
  {
    question: 'Does a missing topic mean no research exists?',
    answer:
      'No. Absence from retrieved results is never treated as proof that a topic is unexplored. Retrieval depends on source coverage, query wording, year filters and whether abstracts or full text are legally accessible. Absence from retrieved results is never treated as proof of global absence; potential gaps are candidate directions for further investigation.',
  },
  {
    question: 'Which academic sources are used?',
    answer:
      'Retrieval queries OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed and DOAJ, with additional open-access coverage from CORE and Unpaywall when configured. Availability, coverage and full-text access vary by source and query, and partial failures are shown in the report. Some sources primarily return metadata or abstracts rather than full text.',
  },
  {
    question: 'Does AWORK.RE use AI?',
    answer:
      'The core analysis is evidence-first and deterministic: themes, excerpts, potential gaps and questions are derived from retrieved literature, and every finding links back to supporting excerpts. Optional internal assistance is off by default for public analyses, is strictly validated against cited excerpts if enabled, is never treated as proof, and never adds claims beyond that evidence. The product works without it.',
  },
  {
    question: 'What is abstract versus full-text evidence?',
    answer:
      'Metadata covers fields such as title, authors, venue and identifiers. An abstract is the author-written summary. Full text is legally accessible open-access content parsed for verbatim excerpts. AWORK.RE labels each paper and excerpt by access level, never claims full-text analysis when only an abstract or metadata was available, and metadata-only papers never produce excerpt-based findings.',
  },
  {
    question: 'Can I verify supporting research?',
    answer:
      'Yes. Expand each potential gap or inspect the Supporting Evidence and References sections to see the paper title, DOI or canonical link, academic source, verbatim excerpt, section, access level, extraction method and timestamp. You can open the cited papers directly to verify the context and interpretation.',
  },
  {
    question: 'How accurate are potential research gaps?',
    answer:
      'Potential gaps are generated only from evidence extracted from the retrieved corpus and are linked to supporting excerpts, coverage and any mapped counter-evidence. Accuracy still depends on retrieval coverage, metadata quality, extraction precision and interpretation. They are not guaranteed to be complete, novel or publishable. Always verify against the cited papers and a wider literature search.',
  },
  {
    question: 'Does it replace reading papers?',
    answer:
      'No. AWORK.RE is an early-stage research intelligence aid. It helps you inspect evidence, coverage and candidate directions faster, but it does not replace reading the source papers, peer review, systematic review methods or guidance from supervisors and domain experts.',
  },
  {
    question: 'Do I need an account?',
    answer:
      'No. AWORK.RE is publicly accessible with no registration, login, profile or saved workspace. Enter a research topic and start research immediately.',
  },
  {
    question: 'What happens to my research session?',
    answer:
      'There is no account and no saved workspace. Each analysis runs as a temporary session protected by a random token kept in this browser tab. Job results are retained only temporarily on the service and expire automatically (30 minutes by default). Exports download directly to you. Do not submit confidential or personal information; temporary sessions are not a promise of anonymity.',
  },
  {
    question: 'Can I export reports?',
    answer:
      'Yes. Download a Markdown or JSON report containing the topic overview, literature coverage, themes, limitations, future directions, potential gaps, questions, evidence excerpts and references. You can also print or save the on-screen report as PDF from your browser. Export before your temporary session expires.',
  },
  {
    question: 'Is it free?',
    answer:
      'Yes — the public research workflow has no account, billing, subscription or paywall in this implementation. Requests are rate-limited and bounded to protect the shared service.',
  },
];
