export interface Capability {
  id: 'discover' | 'understand' | 'organize' | 'create';
  title: string;
  description: string;
}

export const CAPABILITIES: Capability[] = [
  {
    id: 'discover',
    title: 'Discover',
    description: 'Find academic papers across configured scholarly sources.',
  },
  {
    id: 'understand',
    title: 'Understand',
    description: 'Read PDFs, analyze paper content and compare saved research papers.',
  },
  {
    id: 'organize',
    title: 'Organize',
    description: 'Manage research projects, saved literature, notes and citations.',
  },
  {
    id: 'create',
    title: 'Create',
    description: 'Prepare structured research reports from selected project and paper information.',
  },
];

export interface WorkflowStage {
  step: string;
  label: string;
  title: string;
  description: string;
}

export const WORKFLOW_STEPS: WorkflowStage[] = [
  {
    step: '01',
    label: 'DISCOVER',
    title: 'Find relevant literature',
    description: 'Find relevant literature and save useful papers.',
  },
  {
    step: '02',
    label: 'UNDERSTAND',
    title: 'Read and examine papers',
    description: 'Read PDFs, examine paper content and compare saved studies.',
  },
  {
    step: '03',
    label: 'ORGANIZE',
    title: 'Connect the work',
    description: 'Keep research projects, notes and citations connected.',
  },
  {
    step: '04',
    label: 'CREATE',
    title: 'Prepare a draft',
    description: 'Prepare editable research report drafts and export supported formats.',
  },
];

export interface AcademicSource {
  name: string;
  role: string;
}

export const ACADEMIC_SOURCES: AcademicSource[] = [
  {
    name: 'OpenAlex',
    role: 'Scholarly works, authors, topics and open-access locations.',
  },
  {
    name: 'Semantic Scholar',
    role: 'Paper metadata, abstracts and citation counts.',
  },
  {
    name: 'Crossref',
    role: 'DOI registry and publisher metadata, also used for DOI lookup.',
  },
  {
    name: 'arXiv',
    role: 'Open-access preprints in computer science, physics, mathematics and related fields.',
  },
  {
    name: 'Unpaywall',
    role: 'Optional open-access location enrichment when configured.',
  },
];

export interface Audience {
  id: string;
  title: string;
  description: string;
}

export const AUDIENCES: Audience[] = [
  {
    id: 'students',
    title: 'Students',
    description: 'Organize academic reading, notes and research assignments.',
  },
  {
    id: 'postgraduate',
    title: 'Postgraduate researchers',
    description: 'Manage growing literature collections, projects and citations.',
  },
  {
    id: 'phd',
    title: 'PhD scholars',
    description: 'Keep long-running research work, literature and notes structured.',
  },
  {
    id: 'academic-independent',
    title: 'Academic and independent researchers',
    description: 'Organize papers, compare studies and prepare editable research drafts.',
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
      'AWORK.RE is an academic research workspace for finding literature, reading and comparing papers, organizing projects and notes, managing citations and preparing structured report drafts. It is not a generic AI chatbot or a publishing platform.',
  },
  {
    question: 'Who can use it?',
    answer:
      'Students, postgraduate researchers, PhD scholars and academic or independent researchers. It supports your research process but does not replace supervision, peer review or ethics review.',
  },
  {
    question: 'Do I need an account?',
    answer:
      'No. You can open the workspace as a guest without mandatory registration. A guest identity is created in your browser.',
  },
  {
    question: 'Which academic sources are supported?',
    answer:
      'Discovery can query OpenAlex, Semantic Scholar, Crossref and arXiv. Crossref also supports DOI lookup in the Citation Manager, and Unpaywall can add open-access locations when configured. These are independent services; availability, coverage and full-text access vary.',
  },
  {
    question: 'Can I read and analyze PDFs?',
    answer:
      'Yes. The PDF reader accepts PDFs up to 20 MB and supports in-browser page navigation, zoom, extracted-text search and document metadata. Text selection and highlighting are not implemented, and opened PDFs are session-only. Paper Analysis builds a structured breakdown from pasted text or a PDF.',
  },
  {
    question: 'How does AI assistance work?',
    answer:
      'AI is optional. Evidence Mode retrieves academic sources and shows source cards and available evidence; generating an evidence-backed narrative requires local AI. General Mode offers AI-generated suggestions for brainstorming, not verified evidence. AI responses need a locally configured and running Ollama runtime.',
  },
  {
    question: 'How are citations handled?',
    answer:
      'The Citation Manager formats APA 7, MLA 9, IEEE and Chicago references from metadata you enter or load, with Crossref DOI lookup. Missing fields are flagged rather than invented. Report references come from selected paper metadata. Always check citations against the original source.',
  },
  {
    question: 'Where is my guest workspace data stored?',
    answer:
      'A guest identity is stored in browser localStorage, and structured workspace data is kept in IndexedDB in this browser. Successful backend operations can also be mirrored to a backend development store. JSON workspace export is available. Guest data is not device-only and does not provide cross-device sync or absolute anonymity.',
  },
];

// --- Research intelligence homepage content ---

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
