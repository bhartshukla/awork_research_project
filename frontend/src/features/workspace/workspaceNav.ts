import type { LucideIcon } from 'lucide-react';
import {
  Bookmark,
  Bot,
  Compass,
  Database,
  FlaskConical,
  FolderKanban,
  History,
  Home,
  Library,
  ListChecks,
  MessageCircleQuestion,
  Search,
  Settings,
  Telescope,
} from 'lucide-react';

export interface WorkspaceNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  group: 'Primary' | 'Secondary';
  end?: boolean;
  description: string;
}

export const PRIMARY_NAV_ITEMS: WorkspaceNavItem[] = [
  {
    to: '/dashboard',
    label: 'Home',
    icon: Home,
    group: 'Primary',
    end: true,
    description: 'Research command center: active projects, search, insights and next actions.',
  },
  {
    to: '/discover',
    label: 'Discover Research',
    icon: Compass,
    group: 'Primary',
    description: 'Search academic literature, inspect evidence and discover potential research gaps.',
  },
  {
    to: '/projects',
    label: 'My Projects',
    icon: FolderKanban,
    group: 'Primary',
    description: 'Project workspaces with literature, evidence, gaps, questions, methodology and plan.',
  },
  {
    to: '/library',
    label: 'Research Library',
    icon: Library,
    group: 'Primary',
    description: 'Central academic library of papers, notes, collections and citations.',
  },
  {
    to: '/planning',
    label: 'Research Planning',
    icon: ListChecks,
    group: 'Primary',
    description: 'Milestones, tasks, deadlines and research decision log.',
  },
];

export const SECONDARY_NAV_ITEMS: WorkspaceNavItem[] = [
  {
    to: '/saved',
    label: 'Saved Items',
    icon: Bookmark,
    group: 'Secondary',
    description: 'Saved gaps, evidence excerpts, research questions and notes.',
  },
  {
    to: '/activity',
    label: 'Recent Activity',
    icon: History,
    group: 'Secondary',
    description: 'Recorded project, library, workspace and analysis activity.',
  },
  {
    to: '/settings',
    label: 'Settings',
    icon: Settings,
    group: 'Secondary',
    description: 'Workspace session, export, reset and preferences.',
  },
];

export const WORKSPACE_NAV_ITEMS: WorkspaceNavItem[] = [
  ...PRIMARY_NAV_ITEMS,
  ...SECONDARY_NAV_ITEMS,
];

export const NAV_GROUPS: ('Primary' | 'Secondary')[] = ['Primary', 'Secondary'];

export const ROUTE_META: Record<string, { title: string; description: string }> = {
  '/dashboard': {
    title: 'Home',
    description: 'Continue your research, explore new topics and review evidence-backed insights.',
  },
  '/discover': {
    title: 'Discover Research',
    description: 'Search academic sources, inspect literature and uncover potential research gaps.',
  },
  '/projects': {
    title: 'My Projects',
    description: 'Organised research workspaces with literature, evidence, gaps and planning.',
  },
  '/projects/:id': {
    title: 'Project Workspace',
    description: 'Unified project workspace: Overview, Literature, Evidence, Gaps, Questions, Methodology, Datasets & Plan.',
  },
  '/library': {
    title: 'Research Library',
    description: 'Central academic library with papers, provenance, notes, tags and citations.',
  },
  '/planning': {
    title: 'Research Planning',
    description: 'Structured stages, milestones, tasks and research decisions.',
  },
  '/saved': {
    title: 'Saved Items',
    description: 'Bookmarked papers, evidence excerpts, notes and research questions.',
  },
  '/activity': {
    title: 'Recent Activity',
    description: 'Recent recorded project, library and workspace actions.',
  },
  '/settings': {
    title: 'Settings',
    description: 'Workspace identity, data export, reset and environment transparency.',
  },
  '/assistant': {
    title: 'AI Research Assistant',
    description: 'Secondary contextual assistant grounded in your project evidence — never a generic chatbot.',
  },
};

export const STAGE_ICONS: Record<string, LucideIcon> = {
  topic: Telescope,
  literature_discovery: Search,
  literature_review: Library,
  gap_identification: Compass,
  research_question: MessageCircleQuestion,
  methodology: FlaskConical,
  dataset: Database,
  research_planning: ListChecks,
};

export { Bot };
