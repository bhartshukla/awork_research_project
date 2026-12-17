export type FeatureCategoryId =
  | 'discover'
  | 'analyze'
  | 'organize'
  | 'create'
  | 'intelligence';

export type FeaturePreviewKind =
  | 'discovery'
  | 'library'
  | 'pdf'
  | 'analysis'
  | 'compare'
  | 'projects'
  | 'notes'
  | 'citations'
  | 'report'
  | 'evidence'
  | 'general-ai';

export type FeatureStatus = 'available' | 'limited' | 'optional-ai' | 'metadata';

export interface FeatureItem {
  id: string;
  category: FeatureCategoryId;
  name: string;
  status: FeatureStatus;
  statusLabel: string;
  purpose: string;
  value: string;
  interaction: string[];
  example: string;
  availability: string;
  preview: FeaturePreviewKind;
  route: string;
  routeLabel: string;
}

export interface FeatureCategory {
  id: FeatureCategoryId;
  label: string;
  title: string;
  description: string;
}

export const FEATURE_CATEGORIES: FeatureCategory[] = [
  {
    id: 'discover',
    label: 'DISCOVER',
    title: 'Find relevant scholarly records without tab overload.',
    description:
      'Search configured academic sources, review the metadata they return, and keep the papers worth returning to.',
  },
  {
    id: 'analyze',
    label: 'ANALYZE',
    title: 'Read closely, break papers down, and compare them side by side.',
    description:
      'Use focused reading and structured analysis tools — with clear limits on what each tool can actually do.',
  },
  {
    id: 'organize',
    label: 'ORGANIZE',
    title: 'Give projects, notes, and references a dependable structure.',
    description:
      'Keep the context around your reading in one workspace so citations and writing do not start from scratch.',
  },
  {
    id: 'create',
    label: 'CREATE',
    title: 'Turn organized inputs into an editable research draft.',
    description:
      'Assemble structured reports from your project and saved-paper metadata, with provenance stated up front.',
  },
  {
    id: 'intelligence',
    label: 'RESEARCH INTELLIGENCE',
    title: 'Use AI as an optional aid — never as an invisible authority.',
    description:
      'Choose between a source-first Evidence Mode and General AI suggestions whose limits are shown in the interface.',
  },
];

export const FEATURES: FeatureItem[] = [
  {
    id: 'academic-paper-discovery',
    category: 'discover',
    name: 'Academic Paper Discovery',
    status: 'available',
    statusLabel: 'Available',
    purpose:
      'Search configured scholarly sources from one query surface, with provider selection, filters, and metadata-rich results.',
    value:
      'Spend less time hopping between databases and more time judging which papers are relevant to your question.',
    interaction: [
      'Enter a query and optionally choose providers',
      'Filter by year, author, open access, and sort order',
      'Review returned metadata and save useful papers',
    ],
    example:
      'A postgraduate student searches a dissertation topic, filters the results by publication year, and saves a shortlist to the library.',
    availability:
      'Searches configured providers through one query surface. Provider availability, coverage, rate limits, and partial results vary by service; any provider-side failure is surfaced alongside returned results.',
    preview: 'discovery',
    route: '/discover',
    routeLabel: 'Open Discovery',
  },
  {
    id: 'saved-paper-library',
    category: 'discover',
    name: 'Saved Paper Library',
    status: 'available',
    statusLabel: 'Available',
    purpose:
      'Keep saved papers, reading state, tags, and personal notes in one searchable collection.',
    value:
      'Turn one-off search results into a reusable reading list with enough context to remember why each paper matters.',
    interaction: [
      'Save a paper from Discovery',
      'Search or filter the library and mark items read or unread',
      'Edit tags, personal notes, and metadata without losing source details',
    ],
    example:
      'A PhD scholar tags saved papers by chapter theme, marks core readings as read, and keeps a short note attached to each record.',
    availability:
      'Save papers from Discovery and return to them after refresh. Reading state, tags, personal notes, and metadata edits stay with the saved record in your workspace.',
    preview: 'library',
    route: '/library',
    routeLabel: 'Open Library',
  },
  {
    id: 'pdf-reader-extraction',
    category: 'analyze',
    name: 'PDF Reader & Extraction',
    status: 'limited',
    statusLabel: 'Available with limits',
    purpose:
      'Open a PDF in the browser to read it, move between pages, zoom, and search extracted text with document metadata alongside.',
    value:
      'Keep first-pass reading and text lookup close to the rest of your workspace without leaving the browser.',
    interaction: [
      'Upload a .pdf file up to 20 MB',
      'Navigate pages, zoom, and search extracted text',
      'Use the search matches to locate relevant pages, then bring key passages into your analysis or notes',
    ],
    example:
      'A researcher opens a paper PDF, searches the extracted text for a methods term to find the right page, then pastes the key passage into Paper Analysis.',
    availability:
      'Accepts .pdf files up to 20 MB and rejects invalid, corrupt, oversized, or no-text files. Page navigation, zoom, text search, and document metadata are available. Text selection and highlighting are not implemented, and an opened PDF is session-only rather than kept after refresh.',
    preview: 'pdf',
    route: '/pdf-workspace',
    routeLabel: 'Open PDF Reader',
  },
  {
    id: 'paper-analysis',
    category: 'analyze',
    name: 'Paper Analysis',
    status: 'limited',
    statusLabel: 'Available with limits',
    purpose:
      'Build a structured breakdown of a paper covering its research problem, objectives, questions, methods, datasets, findings, limitations, future scope, and keywords.',
    value:
      'Bring a consistent first-pass reading framework to every paper, then edit, save, and export the result.',
    interaction: [
      'Paste at least 20 characters of paper text or choose a PDF',
      'Run Analyze Paper to populate the structured sections',
      'Review the result, note sections flagged as unavailable, and export Markdown',
    ],
    example:
      'A student pastes a paper’s abstract and methods text to create a structured first pass before a literature review meeting.',
    availability:
      'Works with pasted paper text, saves the breakdown, and exports Markdown. Sections that cannot be found are flagged as unavailable rather than invented. A PDF-upload path is also offered, though pasted text is the more thoroughly checked route.',
    preview: 'analysis',
    route: '/analysis',
    routeLabel: 'Open Paper Analysis',
  },
  {
    id: 'paper-comparison',
    category: 'analyze',
    name: 'Paper Comparison',
    status: 'limited',
    statusLabel: 'Available with limits',
    purpose:
      'Compare 2 to 5 saved papers on authors, year, source/citation information, and abstracts in a structured table; optionally request an AI synthesis when local AI is running.',
    value:
      'See differences side by side before writing a comparative paragraph or choosing which methodology to examine more closely.',
    interaction: [
      'Save at least two papers to your library',
      'Select 2 to 5 papers to build the structured comparison table',
      'Read the table and, when local AI is available, request AI-Assisted Comparison',
    ],
    example:
      'A research team compares three saved papers’ abstracts and source details before deciding which methodology to inspect in full.',
    availability:
      'The structured comparison table for 2 to 5 saved papers is available. Optional AI-assisted comparison runs only when local AI is available; if it is unavailable, the assistant says so and the structured table remains usable.',
    preview: 'compare',
    route: '/compare',
    routeLabel: 'Open Compare Papers',
  },
  {
    id: 'research-projects',
    category: 'organize',
    name: 'Research Projects',
    status: 'available',
    statusLabel: 'Available',
    purpose:
      'Create project workspaces with a research domain, objectives, research questions, keywords, status, and progress.',
    value:
      'Give each study a clear home so objectives and progress do not live only in your head or scattered documents.',
    interaction: [
      'Create a project with its title and research details',
      'Update progress and status as the work develops',
      'Edit, archive, filter, or delete projects when the work changes',
    ],
    example:
      'A researcher sets up a literature review project with three objectives, tracks progress at 40%, and moves it from Planning to Literature Review.',
    availability:
      'Create, edit, filter, archive, and delete projects, with progress and status kept after refresh. Statuses are Planning, Literature Review, Research in Progress, Analysis, Completed, and Archived.',
    preview: 'projects',
    route: '/projects',
    routeLabel: 'Open Projects',
  },
  {
    id: 'research-notes',
    category: 'organize',
    name: 'Research Notes',
    status: 'available',
    statusLabel: 'Available',
    purpose:
      'Write Markdown research notes with live preview, tags, optional project linking, and clear save feedback.',
    value:
      'Capture reading insights and decisions in a format you can revisit, link to a project, and keep when you export.',
    interaction: [
      'Create a note and write in Markdown',
      'Optionally link the note to a project and add tags',
      'Switch to Preview, save manually, or rely on autosave',
    ],
    example:
      'A student keeps one note per literature theme, tags each with its chapter, and links the note to the relevant project.',
    availability:
      'Create, edit, save, preview, delete, and keep notes after refresh. Notes support Markdown, tags, optional project links, and manual save with autosave.',
    preview: 'notes',
    route: '/notes',
    routeLabel: 'Open Notes',
  },
  {
    id: 'citation-manager',
    category: 'organize',
    name: 'Citation Manager',
    status: 'metadata',
    statusLabel: 'Available · metadata-based',
    purpose:
      'Generate APA 7, MLA 9, IEEE, and Chicago citations from saved-paper metadata or entered details, with DOI lookup through Crossref.',
    value:
      'Move from reading to referencing without retyping every field — and see when metadata is incomplete.',
    interaction: [
      'Load metadata from a saved paper or look up a DOI',
      'Review or edit title, authors, year, venue, DOI, and URL',
      'Generate all four styles, copy a citation, or export .txt',
    ],
    example:
      'A researcher looks up a DOI, checks the populated details, and copies an IEEE citation into a draft reference list.',
    availability:
      'Generates APA 7, MLA 9, IEEE, and Chicago citations from loaded or entered metadata, with copy and .txt export. Crossref DOI lookup populates metadata when available. Missing fields are flagged without fabrication; citations are only as reliable as the metadata supplied, so verify before submission.',
    preview: 'citations',
    route: '/citations',
    routeLabel: 'Open Citations',
  },
  {
    id: 'research-report-generator',
    category: 'create',
    name: 'Research Report Generator',
    status: 'metadata',
    statusLabel: 'Available · metadata-based',
    purpose:
      'Assemble a structured report draft from a project and selected saved papers, with selectable sections, save, and Markdown export.',
    value:
      'Move from scattered notes and references to an editable draft whose inputs and provenance are visible.',
    interaction: [
      'Choose a project, saved papers, a report title, and sections',
      'Generate Draft and edit section content in place',
      'Save the report and export it as Markdown',
    ],
    example:
      'A research professional generates a literature review outline from a project and a shortlist of saved papers, then rewrites the draft in their own words.',
    availability:
      'Generates an editable draft from a project and selected saved papers, with save and Markdown export. References are drawn from selected paper metadata and labelled “References (From Selected Paper Metadata)” — they are not automatically verified citations.',
    preview: 'report',
    route: '/reports',
    routeLabel: 'Open Reports',
  },
  {
    id: 'evidence-mode',
    category: 'intelligence',
    name: 'Evidence Mode',
    status: 'limited',
    statusLabel: 'Available with limits · optional local AI',
    purpose:
      'A source-first assistant mode that retrieves academic sources for a question, maps claims to evidence when it can, and surfaces insufficient evidence instead of forcing an answer.',
    value:
      'See what supports an answer — and when support is missing — before relying on it.',
    interaction: [
      'Turn on Evidence Mode in AI Assistant',
      'Ask a research question, optionally with saved-paper or PDF context',
      'Review source cards, evidence excerpts, and claim links; read insufficient-evidence or unavailable-AI messages carefully',
    ],
    example:
      'A PhD scholar asks a methodology question to see which retrieved sources discuss it. If evidence or local AI is insufficient, the interface says so and shows what was retrieved.',
    availability:
      'Evidence Mode can retrieve sources and display source cards, metadata, and evidence excerpts. If support is insufficient, it returns an insufficient-evidence response. Generating an evidence-backed narrative answer requires optional local AI; when unavailable, the interface reports a local AI limitation rather than a source-retrieval failure.',
    preview: 'evidence',
    route: '/ai-assistant',
    routeLabel: 'Open AI Assistant',
  },
  {
    id: 'general-ai-suggestions',
    category: 'intelligence',
    name: 'General AI Suggestions',
    status: 'optional-ai',
    statusLabel: 'Optional local AI',
    purpose:
      'Ask the assistant for brainstorming, explanations, or draft ideas in General Mode, with replies framed as AI suggestions rather than evidence.',
    value:
      'Use AI as an optional thinking aid without confusing a fluent answer with a verified source.',
    interaction: [
      'Keep Evidence Mode off and optionally attach saved-paper or PDF text as context',
      'Send a prompt or choose a suggested prompt',
      'Treat the reply as an AI-generated suggestion and check every idea against sources',
    ],
    example:
      'A student asks for possible ways to structure a literature review outline, then checks and rewrites every idea against their saved sources.',
    availability:
      'Available only when a local AI runtime is running. General Mode replies are AI-generated suggestions, not verified evidence, and can be incomplete or wrong. When local AI is unavailable, the interface says so and the rest of the workspace continues to work.',
    preview: 'general-ai',
    route: '/ai-assistant',
    routeLabel: 'Open AI Assistant',
  },
];

export const PLATFORM_PILLARS = [
  {
    id: 'discover',
    title: 'Discover with context',
    description:
      'Search configured academic sources, deduplicate overlapping records, and save useful papers to a library you can filter and annotate.',
  },
  {
    id: 'understand',
    title: 'Read and understand',
    description:
      'Open PDFs in the browser, generate a structured paper breakdown, and compare saved papers side by side.',
  },
  {
    id: 'organize',
    title: 'Organize the work',
    description:
      'Keep projects, Markdown notes, reading state, and metadata-based citations together instead of across scattered files.',
  },
  {
    id: 'create',
    title: 'Create with guardrails',
    description:
      'Draft structured reports and use optional local AI where source limits, unavailable states, and non-evidence labels stay visible.',
  },
];

export const PROBLEM_SOLUTIONS = [
  {
    problem: 'Sources, PDFs, notes, and citations live in different places.',
    solution:
      'Move from Discovery to Library, reading, projects, notes, and citations in one workspace built around the research workflow.',
  },
  {
    problem: 'AI answers can sound certain even when support is thin.',
    solution:
      'Evidence Mode separates retrieved sources from AI suggestions, and surfaces insufficient evidence instead of filling the gap with invented claims.',
  },
  {
    problem: 'Drafting starts with scattered material and unclear provenance.',
    solution:
      'Citations and report references are derived from selected metadata, labelled for what they are, and left editable so you stay in control.',
  },
  {
    problem: 'Generic chat tools do not follow the rhythm of research.',
    solution:
      'Use focused tools for the stages that matter — discover, understand, explore, organize, and create — with no mandatory registration to begin.',
  },
];

export const WORKFLOW_STEPS = [
  {
    step: '01',
    label: 'DISCOVER',
    title: 'Find relevant literature',
    description:
      'Search configured academic sources, apply filters, and save papers that deserve a closer look. Provider limits are shown instead of hidden.',
    tools: ['Academic Paper Discovery', 'Saved Paper Library'],
  },
  {
    step: '02',
    label: 'UNDERSTAND',
    title: 'Read and break down papers',
    description:
      'Open a PDF to read and search its text, or paste paper text into Paper Analysis to build a structured first-pass breakdown.',
    tools: ['PDF Reader & Extraction', 'Paper Analysis'],
  },
  {
    step: '03',
    label: 'EXPLORE',
    title: 'Compare and question',
    description:
      'Put saved papers side by side, or ask Evidence Mode a question and inspect the sources and evidence it surfaces. Treat every answer as something to check.',
    tools: ['Paper Comparison', 'Evidence Mode', 'General AI Suggestions'],
  },
  {
    step: '04',
    label: 'ORGANIZE',
    title: 'Keep context together',
    description:
      'Structure project objectives and progress, capture Markdown notes, and build citations from saved metadata while incomplete fields are flagged.',
    tools: ['Research Projects', 'Research Notes', 'Citation Manager'],
  },
  {
    step: '05',
    label: 'CREATE',
    title: 'Draft, then own the final pass',
    description:
      'Generate an editable report draft from your project and selected papers, export it, and verify every citation and claim before formal use.',
    tools: ['Research Report Generator'],
  },
];

export const ACADEMIC_SOURCES = [
  {
    name: 'OpenAlex',
    role: 'Scholarly works, authors, topics, citation counts, and open-access locations.',
    status: 'Discovery provider',
  },
  {
    name: 'Semantic Scholar',
    role: 'Paper metadata, abstracts, and citation counts.',
    status: 'Discovery provider · rate limits possible',
  },
  {
    name: 'Crossref',
    role: 'DOI registry and publisher metadata, also used for DOI lookup in Citation Manager.',
    status: 'Discovery provider + DOI lookup',
  },
  {
    name: 'arXiv',
    role: 'Open-access preprints, especially in computer science, physics, mathematics, and related fields.',
    status: 'Discovery provider · subject coverage varies',
  },
  {
    name: 'Unpaywall',
    role: 'Optional open-access location enrichment when configured and a DOI is available.',
    status: 'Optional enrichment · not a Discovery provider',
  },
];

export const INTENDED_AUDIENCES = [
  {
    id: 'undergraduate',
    title: 'Undergraduate students',
    description:
      'Bring course readings, paper breakdowns, and notes into one place when preparing essays, seminars, or a first research project.',
    useCase:
      'Use it to keep a shortlist of readings, structure notes in Markdown, and learn how citations differ across styles.',
  },
  {
    id: 'postgraduate',
    title: 'Postgraduate students',
    description:
      'Organize a growing literature list, compare saved papers, and keep citations and report drafts connected to a project.',
    useCase:
      'Use it to manage sources for a dissertation chapter and assemble a structured draft before revising it in your own words.',
  },
  {
    id: 'phd',
    title: 'PhD scholars',
    description:
      'Track long-running projects, examine papers closely, and keep reading notes, evidence, and citations close together.',
    useCase:
      'Use it to maintain a reading log, compare methods across saved papers, and inspect how Evidence Mode surfaces sources on a question.',
  },
  {
    id: 'academic-researchers',
    title: 'Academic researchers',
    description:
      'Structure project objectives and literature notes, and prepare an organized draft from saved metadata for your own review.',
    useCase:
      'Use it to keep your individual view of a study’s sources and notes consistent from exploration through drafting.',
  },
  {
    id: 'independent-researchers',
    title: 'Independent researchers',
    description:
      'Start a workspace without mandatory registration and bring literature discovery, reading, notes, and references into one browser-based flow.',
    useCase:
      'Use guest mode to explore a topic, save relevant papers, and export your workspace when you need a portable copy.',
  },
  {
    id: 'research-professionals',
    title: 'Research professionals',
    description:
      'Keep policy, industry, or applied research inputs structured, with transparent citation metadata and editable report drafts.',
    useCase:
      'Use it to organize background literature, track project progress, and generate a metadata-based draft for further expert review.',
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
      'AWORK.RE is an AI-powered academic research and intelligence workspace. It brings academic paper discovery, saved-paper organization, PDF reading, structured paper analysis and comparison, research projects, Markdown notes, citation management, report drafting, and optional source-aware AI assistance into one workspace. It is not a generic AI chatbot or a publishing platform.',
  },
  {
    question: 'Who is AWORK.RE intended for?',
    answer:
      'It is intended for undergraduate and postgraduate students, PhD scholars, academic researchers, independent researchers, and research professionals who want a more organized way to work with academic literature and sources. It supports your research process; it does not replace a supervisor, peer reviewer, or ethics board.',
  },
  {
    question: 'Do I need an account to use the workspace?',
    answer:
      'No. You can open the workspace as a guest without mandatory registration. A guest identity is created in your browser and lets you use the workspace directly. Account sign-in is not required for the guest workflow described on this page.',
  },
  {
    question: 'Which academic sources are supported?',
    answer:
      'Academic Paper Discovery is designed to query OpenAlex, Semantic Scholar, Crossref, and arXiv. Citation Manager can look up DOI metadata through Crossref, and Unpaywall is an optional open-access enrichment when configured. These are independent external services: availability, coverage, rate limits, and full-text access vary, and AWORK.RE does not guarantee that every provider returns results or full text.',
  },
  {
    question: 'Can I read PDFs in AWORK.RE?',
    answer:
      'Yes. The PDF Reader accepts .pdf files up to 20 MB and provides in-browser page rendering, page navigation, zoom, extracted-text search, and document metadata alongside the viewer. Invalid, corrupt, oversized, and no-text PDFs are rejected. Text selection/highlighting is not implemented, and an opened PDF is session-only rather than saved across refreshes.',
  },
  {
    question: 'How do AI answers work?',
    answer:
      'AI is optional and uses an Ollama runtime running on your own machine when available. No paid AI API is required for the features described here, and no AI model is bundled with the workspace. If local AI is unavailable, AI-dependent features show a Local AI Unavailable message while the rest of the workspace continues to work. AI output can be incomplete or wrong and should never be treated as final authority.',
  },
  {
    question: 'What is Evidence Mode?',
    answer:
      'Evidence Mode is the source-first assistant mode. It retrieves academic sources for a question, displays source cards when sources are found, extracts evidence excerpts when accessible, and maps claims to evidence when it can. If support is insufficient, it returns an insufficient-evidence response rather than presenting an unsupported answer as fact. A locally generated evidence-backed answer still requires local AI; if AI is unavailable, retrieved sources can still be shown and the limitation is attributed to local AI — not to failed source retrieval.',
  },
  {
    question: 'Are citations verified automatically?',
    answer:
      'No. Citation Manager formats references from the metadata you enter or load, and flags missing fields rather than inventing them. A Crossref DOI lookup can populate metadata from a live registry response. Report references are drawn from selected paper metadata and labelled as such. Always check authors, year, venue, DOI, page numbers, and the citation text against the original source before submitting formal work.',
  },
  {
    question: 'Where is guest workspace data stored?',
    answer:
      'Guest mode creates a browser-based guest identity stored in localStorage. Structured workspace data is mirrored in IndexedDB in this browser, and workspace data is also saved through the backend when available. In local/development setups, a backend development store mirrors records on the server machine. Guest data is therefore not device-only, does not provide cross-device sync, and should not be treated as absolute anonymity.',
  },
  {
    question: 'Can I export my workspace and saved work?',
    answer:
      'Yes. Settings provides a workspace export as JSON for supported workspace data. Research Notes can be saved and previewed, Paper Analysis and Research Reports can be exported as Markdown, and Citation Manager can export generated citations as .txt. Exports reflect the saved data available at the time you export them.',
  },
  {
    question: 'Does AWORK.RE guarantee novelty, publication, or plagiarism-free work?',
    answer:
      'No. AWORK.RE does not guarantee that your research is novel, publishable, accepted, or free of plagiarism, and it is not a plagiarism checker. It helps organize inputs, inspect sources, and draft structure; the originality, accuracy, attribution, and final quality of your work remain your responsibility.',
  },
  {
    question: 'Does AWORK.RE replace a research supervisor or peer review?',
    answer:
      'No. AWORK.RE is a research workspace, not a supervisor, examiner, editor, or peer-review system. Use it to organize and inspect your own work, and rely on qualified people and appropriate institutional processes for expert guidance, ethical review, and publication decisions.',
  },
  {
    question: 'Are topic finding, research gap exploration, or dataset discovery available?',
    answer:
      'No. Those capabilities are not part of the current workspace. Research Topic Finder, Trending Research Topics, Highly Rated Research Topics, Research Gap Explorer, Dataset Discovery & Matching, Research Methodology Assistant, Research Pipeline Explainer, Research Tools Directory, and India Research Ethics & Legal Guide are not implemented modules today and are not shown here as available features.',
  },
];
