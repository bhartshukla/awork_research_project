export type ProjectStatus =
  | 'Planning'
  | 'Literature Review'
  | 'Research in Progress'
  | 'Analysis'
  | 'Completed'
  | 'Archived';

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  createdAt: string;
  researchInterests: string[];
  preferredDomains: string[];
  isDevUser: boolean;
}

export interface ResearchProject {
  id: string;
  userId: string;
  title: string;
  description: string;
  research_domain: string;
  objectives: string[];
  research_questions: string[];
  keywords: string[];
  status: ProjectStatus;
  progress: number;
  createdAt: string;
  updatedAt: string;
}

export interface NormalizedPaper {
  id: string;
  title: string;
  abstract: string | null;
  authors: string[];
  publication_year: number | null;
  doi: string | null;
  source: string;
  journal: string | null;
  citation_count: number | null;
  url: string | null;
  pdf_url: string | null;
  is_open_access: boolean | null;
  topics: string[];
}

export interface SavedPaper extends NormalizedPaper {
  userId: string;
  project_ids: string[];
  tags: string[];
  notes: string;
  is_read: boolean;
  is_important: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SearchResponse {
  query: string;
  total: number;
  page: number;
  page_size: number;
  providers_queried: string[];
  provider_errors: { provider: string; message: string }[];
  results: NormalizedPaper[];
  has_more?: boolean;
}

export interface PaperAnalysis {
  id: string;
  userId: string;
  paper_id: string | null;
  project_id: string | null;
  title: string;
  abstract: string | null;
  overview: string | null;
  research_problem: string | null;
  research_objectives: string[];
  research_questions: string[];
  methodology: string | null;
  dataset_and_tools: string | null;
  main_findings: string[];
  limitations: string[];
  future_scope: string[];
  keywords: string[];
  references: string[];
  unavailable_sections: string[];
  extraction_method: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResearchNote {
  id: string;
  userId: string;
  title: string;
  content: string;
  tags: string[];
  project_id: string | null;
  paper_id: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReportSection {
  key: string;
  title: string;
  content: string;
  is_ai_draft: boolean;
}

export interface ResearchReport {
  id: string;
  userId: string;
  title: string;
  project_id: string | null;
  paper_ids: string[];
  selected_sections: string[];
  sections: ReportSection[];
  references: string[];
  createdAt: string;
  updatedAt: string;
}

export type CitationStyle = 'APA7' | 'MLA9' | 'IEEE' | 'CHICAGO';

export interface CitationEntry {
  style: CitationStyle;
  formatted: string;
  is_complete: boolean;
  missing_fields: string[];
}

export interface AIResponse {
  available: boolean;
  model: string;
  content: string;
  source_distinction: string;
  error: string | null;
}

export interface ActivityItem {
  id: string;
  type: string;
  title: string;
  entityId: string;
  createdAt: string;
}

