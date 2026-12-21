export interface NavLinkItem {
  label: string;
  href: string;
}

export const NAV_LINKS: NavLinkItem[] = [
  { label: 'Platform', href: '#platform' },
  { label: 'Research Intelligence', href: '#research-intelligence' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Academic Sources', href: '#sources' },
  { label: 'FAQ', href: '#faq' },
];

export interface ResearchChallenge {
  step: string;
  title: string;
  description: string;
}

export const RESEARCH_CHALLENGES: ResearchChallenge[] = [
  {
    step: '01',
    title: 'Too much literature',
    description: 'Students struggle to identify which studies are relevant.',
  },
  {
    step: '02',
    title: 'Scattered research evidence',
    description: 'Findings, limitations and future directions are spread across different papers.',
  },
  {
    step: '03',
    title: 'Unclear research direction',
    description:
      'Students struggle to turn existing literature into a defensible research question.',
  },
];

export interface GapExplorerStage {
  step: string;
  title: string;
  points: string[];
}

export const GAP_EXPLORER_STAGES: GapExplorerStage[] = [
  {
    step: '01',
    title: 'Literature Landscape',
    points: [
      'Explore relevant academic papers.',
      'Understand publication coverage.',
      'Identify recurring research themes.',
    ],
  },
  {
    step: '02',
    title: 'Research Limitations',
    points: [
      'Extract limitations explicitly reported by authors where accessible.',
      'Identify future research recommendations.',
    ],
  },
  {
    step: '03',
    title: 'Potential Research Gaps',
    points: [
      'Analyze retrieved literature.',
      'Identify areas that may need further investigation.',
      'Separate evidence-backed observations from system-generated hypotheses.',
    ],
  },
  {
    step: '04',
    title: 'Research Questions',
    points: [
      'Develop potential research questions from identified evidence.',
      'Explain why each question may be worth investigating.',
    ],
  },
  {
    step: '05',
    title: 'Evidence Trail',
    points: [
      'Connect findings to supporting papers.',
      'Show DOI, source, publication metadata and accessible evidence.',
      'Clearly communicate evidence limitations.',
    ],
  },
];

export interface WorkflowStageItem {
  step: string;
  title: string;
  description: string;
  highlight?: boolean;
}

export const WORKFLOW_STAGES: WorkflowStageItem[] = [
  {
    step: '01',
    title: 'Discover',
    description: 'Find relevant academic literature.',
  },
  {
    step: '02',
    title: 'Understand',
    description: 'Explore papers, findings, limitations and evidence.',
  },
  {
    step: '03',
    title: 'Analyze',
    description: 'Identify themes, potential research gaps and research questions.',
    highlight: true,
  },
  {
    step: '04',
    title: 'Create',
    description: 'Organize your findings and prepare structured research drafts.',
  },
];

export interface WorkspaceFeatureLink {
  label: string;
  to: string;
}

export interface WorkspaceFeature {
  title: string;
  description: string;
  links: WorkspaceFeatureLink[];
}

export const WORKSPACE_FEATURES: WorkspaceFeature[] = [
  {
    title: 'Academic Paper Discovery',
    description: 'Search configured scholarly sources and save useful papers to your library.',
    links: [{ label: 'Open Discovery', to: '/discover' }],
  },
  {
    title: 'Paper Library',
    description: 'Keep saved papers, reading state, tags and personal notes together.',
    links: [{ label: 'Open Paper Library', to: '/library' }],
  },
  {
    title: 'PDF Reader and Analysis',
    description: 'Read accessible PDFs in the browser and build structured paper analyses.',
    links: [
      { label: 'Open PDF Reader', to: '/pdf-workspace' },
      { label: 'Open Paper Analysis', to: '/analysis' },
    ],
  },
  {
    title: 'AI Research Assistant',
    description: 'Use optional local AI for evidence-context questions or general brainstorming.',
    links: [{ label: 'Open AI Assistant', to: '/ai-assistant' }],
  },
  {
    title: 'Research Projects',
    description: 'Group papers, notes and drafts around a research project.',
    links: [{ label: 'Open Projects', to: '/projects' }],
  },
  {
    title: 'Notes and Knowledge Organization',
    description: 'Write and organize Markdown research notes alongside your sources.',
    links: [{ label: 'Open Notes', to: '/notes' }],
  },
  {
    title: 'Citation Management',
    description:
      'Format APA 7, MLA 9, IEEE and Chicago references from entered or loaded metadata.',
    links: [{ label: 'Open Citations', to: '/citations' }],
  },
  {
    title: 'Structured Research Reports',
    description: 'Assemble editable drafts from projects and selected saved papers.',
    links: [{ label: 'Open Reports', to: '/reports' }],
  },
];

export interface AcademicProvider {
  name: string;
  role: string;
  tag: string;
}

export const ACADEMIC_PROVIDERS: AcademicProvider[] = [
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
    role: 'DOI registry and publisher metadata, also used for DOI lookup.',
    tag: 'Discovery & DOI lookup',
  },
  {
    name: 'arXiv',
    role: 'Open-access preprints in computer science, physics, mathematics and related fields.',
    tag: 'Discovery & preprints',
  },
  {
    name: 'Unpaywall',
    role: 'Optional open-access location enrichment when configured.',
    tag: 'Optional enrichment',
  },
];

export interface AiMode {
  id: string;
  label: string;
  description: string;
}

export const AI_MODES: AiMode[] = [
  {
    id: 'evidence-mode',
    label: 'Evidence Mode',
    description:
      'Retrieves academic sources and displays available evidence. Evidence-backed narrative generation requires optional local AI.',
  },
  {
    id: 'general-mode',
    label: 'General Mode',
    description:
      'Helps with brainstorming, explanations and research ideas. Suggestions are not automatically verified academic evidence.',
  },
];

export interface AudienceProfile {
  title: string;
  description: string;
}

export const AUDIENCE_PROFILES: AudienceProfile[] = [
  {
    title: 'Undergraduate and postgraduate students',
    description:
      'Work through coursework research projects, literature reviews and early research questions with literature, notes and evidence in one place.',
  },
  {
    title: 'Research scholars',
    description:
      'Organize studies, compare findings and develop research questions for dissertations and ongoing projects.',
  },
  {
    title: 'PhD researchers',
    description:
      'Keep long-running literature reviews, reading notes, citations and possible research directions connected.',
  },
  {
    title: 'Academic and independent researchers',
    description:
      'Explore a topic area, examine reported limitations and prepare evidence-backed research questions and structured drafts.',
  },
];

export interface GuestFact {
  label: string;
  text: string;
}

export const GUEST_FACTS: GuestFact[] = [
  {
    label: 'Guest-first access',
    text: 'Open the workspace without creating an account. On first use, a guest identity is created and stored in browser localStorage.',
  },
  {
    label: 'Browser workspace storage',
    text: 'Projects, papers, notes, reports, Gap Explorer analyses and related structured records are stored in IndexedDB in this browser.',
  },
  {
    label: 'Backend development-store mirror',
    text: 'When the backend is reachable in a local or development deployment, successful operations can also be mirrored to a backend development store. The backend is preferred while running.',
  },
  {
    label: 'Workspace export',
    text: 'Settings exports workspace data as JSON. Paper analyses and research reports can be exported as Markdown, and citations as plain text.',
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
      'AWORK.RE is an academic research intelligence platform. It helps you explore academic literature, understand existing studies, uncover potential research gaps and develop evidence-backed research questions, with supporting tools for reading, notes, citations and structured reports.',
  },
  {
    question: 'How is it different from academic paper search engines?',
    answer:
      'Paper search engines help you find literature. AWORK.RE connects discovery with the rest of the research process. Research Gap Explorer analyzes retrieved literature to surface author-reported limitations, future work, potential gaps and evidence-linked research questions. Findings describe only the retrieved corpus, not the entire literature.',
  },
  {
    question: 'What is Research Gap Explorer?',
    answer:
      'Research Gap Explorer is available in the workspace sidebar. Enter a research topic, choose providers, and it retrieves papers, extracts author-stated limitations and future work from accessible abstracts or full text, and organizes themes, coverage, potential gaps, research questions and an evidence trail. Deterministic analysis works without AI; optional local AI can assist with validated interpretations and suggestions.',
  },
  {
    question: 'Which academic sources are supported?',
    answer:
      'Discovery queries OpenAlex, Semantic Scholar, Crossref and arXiv. The Gap Explorer can also query Europe PMC, PubMed and DOAJ, plus CORE when its optional API key is configured. Unpaywall adds optional open-access location enrichment. These are independent services; coverage, availability and full-text access vary.',
  },
  {
    question: 'How are potential research gaps identified?',
    answer:
      'Gap Explorer combines deterministic extraction of author-stated limitations and future work with corpus-scoped coverage analysis. Potential gaps are labeled "Potential gap in the retrieved literature" and link to supporting excerpts and provenance, with any contradictory-evidence candidates. Optional AI suggestions are validated against cited evidence. They are not confirmed global gaps or proof of absence.',
  },
  {
    question: 'Does AWORK.RE provide verified research evidence?',
    answer:
      'No. AWORK.RE retrieves real metadata and accessible content where providers allow, and keeps a trail of paper ID, DOI where available, source, section, excerpt and extraction method. It does not independently verify that a paper\'s claims are correct, does not fabricate missing evidence, and does not replace reading the source or peer review. AI or model confidence is never proof.',
  },
  {
    question: 'Do I need an account?',
    answer:
      'No. Guest-first access lets you open the workspace without mandatory registration. A guest identity and workspace data are kept in your browser, with backend development-store mirroring where available. Cross-device synchronization is not guaranteed.',
  },
  {
    question: 'Does AI require Ollama?',
    answer:
      'Yes. AI-generated responses use a locally configured and running Ollama runtime. AI is optional and is not required to retrieve literature, run deterministic Gap Explorer analysis or use the rest of the workspace.',
  },
  {
    question: 'Can I use it without AI?',
    answer:
      'Yes. Discovery, library, PDF reading, citations, notes, research reports and deterministic Gap Explorer analysis work without Ollama. AI-assisted features show an unavailable state when it is not running.',
  },
  {
    question: 'Where is my guest workspace data stored?',
    answer:
      'Structured workspace data is stored in IndexedDB in this browser, and preferences and the guest identity use localStorage. When the backend is reachable, successful operations can also be mirrored to a backend development store. Settings can export a JSON copy or reset the guest workspace. Guest mode does not guarantee cross-device synchronization or absolute anonymity.',
  },
];
