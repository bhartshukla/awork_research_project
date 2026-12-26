import { PublicInfoPage } from './PublicInfoPage';

export function AboutPage() {
  return (
    <PublicInfoPage
      eyebrow="About AWORK.RE"
      title="Research intelligence built on traceable evidence."
      intro="AWORK.RE helps researchers explore real academic literature, inspect what those records actually say, and identify candidate gaps that are clearly tied to the retrieved corpus. It is a scoping and verification aid, not an oracle and not a substitute for reading the sources."
      blocks={[
        {
          heading: 'What AWORK.RE does',
          paragraphs: [
            'AWORK.RE queries multiple scholarly sources for a topic or question, combines the returned records, and produces a structured report. The report separates retrieved metadata, author-reported statements, deterministic observations, optional AI assistance and candidate findings.',
            'You can inspect the papers, evidence excerpts, access levels, extraction details and provenance behind each section. Candidate gaps and research questions are presented as suggestions that must be checked against the cited sources.',
          ],
          bullets: [
            'Retrieves records from configured academic providers and reports partial or failed source calls.',
            'Extracts author-reported limitations and future-work statements as verbatim excerpts where the access level allows it.',
            'Surfaces corpus coverage, themes, methods, datasets and populations observed in the retrieved records.',
            'Generates potential research gaps and evidence-backed questions only where supporting excerpts exist.',
            'Exports the analysis as Markdown or JSON, or prints it as a PDF from the browser.',
          ],
        },
        {
          heading: 'What AWORK.RE does not do',
          paragraphs: [
            'AWORK.RE is not a complete literature database, a peer-review service, or a guarantee that a gap is real. It does not invent references, complete missing metadata or infer page numbers that were not extracted.',
            'A missing result may reflect query wording, provider access, paywalls, indexing or source failure. A potential gap may be an artefact of the retrieved corpus rather than a genuine absence in the field.',
          ],
          bullets: [
            'It does not replace reading papers, supervisor feedback or a formal systematic review protocol.',
            'It does not claim global absence or scientific consensus from a small or partial corpus.',
            'It does not make recruitment, clinical, legal or other high-stakes decisions on its own.',
            'It does not treat optional AI suggestions as verified findings.',
          ],
        },
        {
          heading: 'Who it is for',
          paragraphs:
            'AWORK.RE is designed for students, researchers and teams who need to orient a literature review, compare what retrieved studies report, and build an auditable trail before committing to a research direction.',
        },
        {
          heading: 'How evidence stays visible',
          paragraphs:
            'Every evidence-linked section keeps its source record and provenance. Excerpts are preserved as stored, access levels are labelled, and page numbers appear only when an exact PDF page-text match was extracted. Counter-evidence is mapped separately where available; the absence of mapped counter-evidence is not treated as consensus.',
        },
      ]}
      ctaLabel="Start with Discover Research"
      ctaTo="/discover"
    />
  );
}