import { PublicInfoPage } from './PublicInfoPage';
import { HERO_WORKFLOW, WORKFLOW_STAGES } from '../content';

export function HowItWorksPage() {
  return (
    <PublicInfoPage
      eyebrow="How It Works"
      title="From a research question to an evidence-linked report."
      intro="AWORK.RE runs a scoped retrieval and analysis, then presents the result as a report with explicit coverage, author-reported evidence and candidate findings. You stay in control of what gets saved, selected and exported."
      blocks={[
        {
          heading: 'The research workflow',
          paragraphs:
            'Start with a topic, question, problem or set of keywords. AWORK.RE queries the configured scholarly sources, combines the records it can retrieve, and runs the analysis against that corpus.',
          bullets: HERO_WORKFLOW.map((step) => `${step.label}: ${step.concept}`),
        },
        {
          heading: 'What happens during an analysis',
          paragraphs:
            'Providers are queried with the submitted scope. Retrieved records are normalised, access levels are recorded, and the system extracts author-reported limitations and future-work statements where full or abstract text is available. Coverage, themes and candidate gaps are then derived from the retrieved corpus.',
          bullets: WORKFLOW_STAGES.map(
            (stage) => `${stage.step} · ${stage.title}: ${stage.description}`
          ),
        },
        {
          heading: 'What the report contains',
          paragraphs:
            'The report follows a fixed structure so the same evidence is presented consistently: research overview, literature landscape, research themes, author-reported limitations, future research directions, potential research gaps, evidence-backed research questions, supporting evidence, references and export.',
          bullets: [
            'Research overview: what was asked, which sources responded and how much of the corpus was accessible.',
            'Literature landscape: the retrieved papers and their access levels.',
            'Research themes: recurring patterns observed in titles, abstracts and accessible texts.',
            'Author-reported limitations and future directions: verbatim excerpts with provenance.',
            'Potential research gaps: candidates derived from the retrieved evidence, with coverage and contrary evidence where available.',
            'Evidence-backed questions: suggestions linked to the gaps and excerpts that motivated them.',
            'Supporting evidence, references and export: every excerpt, paper record and export option.',
          ],
        },
        {
          heading: 'What you control',
          paragraphs:
            'Analyses are scoped to the submitted query. You can review, save, select and export findings, and project-linked workflows keep records tied to the project. Temporary analysis state is separate from permanent projects and library records.',
          bullets: [
            'New Analysis resets the temporary analysis workspace without deleting permanent projects or saved papers.',
            'Saving findings, questions and decisions requires explicit action and is labelled appropriately.',
            'Exporting generates files only from the retrieved analysis, never from assumptions.',
            'Temporary state is cleared when a new analysis starts or when the browser refresh reset applies.',
          ],
        },
        {
          heading: 'What the report does not claim',
          paragraphs:
            'AWORK.RE labels candidate gaps as potential and corpus-scoped. It does not prove global absence, establish consensus, or replace peer review. Metadata-only papers do not produce excerpt-based findings, and partial provider results are disclosed.',
          bullets: [
            'Potential gap means a candidate supported by the retrieved evidence, not a confirmed research gap.',
            'Absence of mapped counter-evidence is not evidence that no counter-evidence exists.',
            'AI-assisted wording, when used, is separated from deterministic evidence.',
            'References come only from retrieved paper metadata; missing fields are marked, not guessed.',
          ],
        },
      ]}
      ctaLabel="Run a discovery analysis"
      ctaTo="/discover"
    />
  );
}