import { useId } from 'react';
import { ModalDialog } from '../../../components/ui/ModalDialog';

import { formatDateTime } from '../../../utils/format';
import {
  accessFacts,
  doiUrl,
  formatAuthorList,
  formatScore,
  providerLabel,
  RESEARCH_RELEVANCE_LABELS,
  RELEVANCE_TONES,
} from '../corpusFormat';
import type { CorpusPaper, OpenText } from '../session/types';
import { externalUrl } from './analysisHelpers';

interface PaperDetailDialogProps {
  paper: CorpusPaper;
  openText?: OpenText;
  onClose: () => void;
}

const BREAKDOWN_ROWS: Array<{
  key: keyof CorpusPaper['relevance']['breakdown'];
  label: string;
  weight: string;
}> = [
  { key: 'titleCoverage', label: 'Title coverage', weight: '42%' },
  { key: 'abstractCoverage', label: 'Abstract coverage', weight: '28%' },
  { key: 'keywordCoverage', label: 'Keyword coverage', weight: '12%' },
  { key: 'conceptCoverage', label: 'Concept coverage', weight: '10%' },
  { key: 'venueCoverage', label: 'Venue coverage', weight: '8%' },
];

function ExtLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  const safeHref = externalUrl(href);
  if (!safeHref) return null;
  return (
    <a
      href={safeHref}
      target="_blank"
      rel="noopener noreferrer"
      className="break-all font-medium text-primary underline decoration-primary/30 underline-offset-2 hover:text-primary-dark"
    >
      {children}
    </a>
  );
}

function Chip({ children, tone = 'bg-canvas text-muted' }: {
  children: React.ReactNode;
  tone?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${tone}`}
    >
      {children}
    </span>
  );
}

function Fact({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-bold uppercase tracking-[0.08em] text-muted">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm leading-6 text-ink">{children}</dd>
    </div>
  );
}

export function PaperDetailDialog({ paper, openText, onClose }: PaperDetailDialogProps) {
  const titleId = useId();

  const access = paper.access;
  const hasSections = Boolean(openText?.sections.length);
  const relevance = paper.relevance;
  const conflicts = paper.metadataConflicts;

  return (
    <ModalDialog labelId={titleId} className="max-w-3xl" onClose={onClose}>
        <div className="flex items-start justify-between gap-4 p-5">
          <div className="min-w-0">
            <p className="eyebrow">Paper details</p>
            <h2
              id={titleId}
              className="mt-1 break-words text-lg font-bold leading-7 text-ink"
            >
              {paper.title}
            </h2>
            <div className="mt-2 flex flex-wrap gap-2">
              <Chip tone={RELEVANCE_TONES[relevance.category]}>
                {RESEARCH_RELEVANCE_LABELS[relevance.category]} · {formatScore(relevance.score)}
              </Chip>
              {paper.isPreprint && (
                <Chip tone="bg-warning-soft text-warning">
                  Preprint
                </Chip>
              )}
              {paper.dedup.merged && (
                <Chip>
                  Merged from {paper.dedup.mergedProviderCount} providers
                </Chip>
              )}
            </div>
          </div>
          <button
            data-initial-focus
            type="button"
            onClick={onClose}
            className="btn-secondary shrink-0"
          >
            Close
          </button>
        </div>

        <div className="space-y-6 p-5">
          <section aria-labelledby="detail-sources-heading">
            <h3
              id="detail-sources-heading"
              className="text-sm font-bold uppercase tracking-[0.08em] text-muted"
            >
              Original source links
            </h3>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {access.landingPageUrl ? (
                <ExtLink href={access.landingPageUrl}>
                  Landing page (provider-reported)
                </ExtLink>
              ) : (
                <span className="text-muted">Landing page not reported</span>
              )}
              {access.pdfUrl ? (
                <ExtLink href={access.pdfUrl}>PDF link (as reported)</ExtLink>
              ) : (
                <span className="text-muted">PDF link not reported</span>
              )}
              {paper.doi ? (
                <ExtLink href={doiUrl(paper.doi)}>DOI resolver</ExtLink>
              ) : (
                <span className="text-muted">DOI not reported</span>
              )}
            </div>
            <p className="mt-2 text-xs leading-5 text-muted">
              A landing page or PDF link is shown only when a provider returned
              it. It is not proof that the paper is open access.
            </p>
          </section>

          <section aria-labelledby="detail-biblio-heading">
            <h3
              id="detail-biblio-heading"
              className="text-sm font-bold uppercase tracking-[0.08em] text-muted"
            >
              Publication metadata
            </h3>
            <dl className="mt-3 grid gap-4 sm:grid-cols-2">
              <Fact label="Authors">
                {formatAuthorList(paper.authors)}
                {paper.authors.some((author) => author.orcid || author.affiliations.length > 0) && (
                  <ul className="mt-1 space-y-1 text-xs leading-5 text-muted">
                    {paper.authors
                      .filter(
                        (author) =>
                          author.orcid || author.affiliations.length > 0
                      )
                      .map((author) => (
                        <li key={`${author.name}-${author.orcid ?? ''}`}>
                          {author.name}
                          {author.orcid ? ` · ORCID ${author.orcid}` : ''}
                          {author.affiliations.length > 0
                            ? ` · ${author.affiliations.join('; ')}`
                            : ''}
                        </li>
                      ))}
                  </ul>
                )}
              </Fact>
              <Fact label="Year and publication date">
                {paper.year ?? 'Year not reported'}
                {paper.publicationDate ? ` · ${paper.publicationDate}` : ''}
              </Fact>
              <Fact label="Venue">{paper.venue ?? 'Venue not reported'}</Fact>
              <Fact label="Publisher">
                {paper.publisher ?? 'Publisher not reported'}
              </Fact>
              <Fact label="Publication type">
                {paper.publicationType ?? 'Not reported'}
                {paper.isPreprint ? ' · Preprint' : ''}
              </Fact>
              <Fact label="Volume, issue, pages">
                {[
                  paper.volume ? `Vol. ${paper.volume}` : null,
                  paper.issue ? `Issue ${paper.issue}` : null,
                  paper.pages ? `pp. ${paper.pages}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Not reported'}
              </Fact>
            </dl>
          </section>

          <section aria-labelledby="detail-identifiers-heading">
            <h3
              id="detail-identifiers-heading"
              className="text-sm font-bold uppercase tracking-[0.08em] text-muted"
            >
              Identifiers
            </h3>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <Fact label="DOI">{paper.doi ?? 'Not reported'}</Fact>
              <Fact label="PubMed ID (PMID)">{paper.pmid ?? 'Not reported'}</Fact>
              <Fact label="PubMed Central ID (PMCID)">
                {paper.pmcid ?? 'Not reported'}
              </Fact>
              <Fact label="arXiv ID">{paper.arxivId ?? 'Not reported'}</Fact>
              <Fact label="OpenAlex ID">
                {paper.openalexId ?? 'Not reported'}
              </Fact>
              <Fact label="Semantic Scholar ID">
                {paper.semanticScholarId ?? 'Not reported'}
              </Fact>
            </dl>
          </section>

          <section aria-labelledby="detail-abstract-heading">
            <h3
              id="detail-abstract-heading"
              className="text-sm font-bold uppercase tracking-[0.08em] text-muted"
            >
              Abstract
            </h3>
            {paper.abstract ? (
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink">
                {paper.abstract}
              </p>
            ) : (
              <p className="mt-2 rounded-md bg-canvas p-3 text-sm leading-6 text-muted">
                No abstract was returned by the retrieved providers. The paper
                record exists, but an abstract is not available.
              </p>
            )}
            {(paper.keywords.length > 0 || paper.concepts.length > 0) && (
              <div className="mt-3 space-y-2">
                {paper.keywords.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold uppercase tracking-[0.08em] text-muted">
                      Keywords:
                    </span>
                    {paper.keywords.map((keyword) => (
                      <Chip key={keyword}>{keyword}</Chip>
                    ))}
                  </div>
                )}
                {paper.concepts.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold uppercase tracking-[0.08em] text-muted">
                      Provider concepts:
                    </span>
                    {paper.concepts.map((concept) => (
                      <Chip key={concept}>{concept}</Chip>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          <section aria-labelledby="detail-access-heading">
            <h3
              id="detail-access-heading"
              className="text-sm font-bold uppercase tracking-[0.08em] text-muted"
            >
              Access and full text
            </h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {hasSections && <Chip>Licensed full-text excerpts</Chip>}
              {accessFacts(paper).filter((fact) => !hasSections || !/metadata only|abstract only|full text/i.test(fact.label)).map((fact) => (
                <Chip key={fact.label} tone={fact.tone}>
                  {fact.label}
                </Chip>
              ))}
            </div>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <Fact label="Record exists">
                {access.recordExists ? 'Yes' : 'No'}
              </Fact>
              <Fact label="Abstract available">
                {access.abstractAvailable ? 'Yes' : 'No'}
              </Fact>
              <Fact label="Verified open access">
                {access.verifiedOpenAccess === true
                  ? 'Yes — a provider explicitly asserted open access'
                  : access.verifiedOpenAccess === false
                    ? 'No — a provider explicitly reported closed access'
                    : 'Not verified by any retrieved provider'}
              </Fact>
              <Fact label="Open access status">
                {access.openAccessStatus === 'open_access'
                  ? 'Open access'
                  : access.openAccessStatus === 'closed'
                    ? 'Closed'
                    : 'Unknown'}
                {access.license ? ` · License: ${access.license}` : ''}
              </Fact>
              <Fact label="Actual full text retrieved">
                {hasSections ? `${openText?.sections.length} licensed sections retrieved` :
                  access.fullTextRetrieved ? 'Yes' : 'No full-text excerpts available in this view'}
              </Fact>
              <Fact label="Access level used for this record">
                {hasSections ? 'Selected licensed sections and available metadata' : access.accessLevel === 'abstract'
                  ? 'Abstract and metadata only'
                  : 'Metadata only'}
              </Fact>
            </dl>
            {hasSections && openText ? <details className="see-more mt-3">
              <summary>Read retrieved sections</summary>
              <div className="mt-2 space-y-3 text-sm">
                <div className="flex flex-wrap gap-4">
                  {externalUrl(openText.sourceUrl) && <a href={openText.sourceUrl} target="_blank" rel="noreferrer">Open full-text source</a>}
                  {externalUrl(openText.licenseUrl) && <a href={openText.licenseUrl} target="_blank" rel="noreferrer">View license</a>}
                </div>
                {openText.sections.map(({ title, text }, index) => <details className="see-more" key={`${title}-${index}`}>
                  <summary>{title}</summary><p className="mt-1 whitespace-pre-line">{text}</p>
                </details>)}
              </div>
            </details> : <p className="mt-3 rounded-md bg-canvas p-3 text-xs leading-5 text-muted">{access.fullTextNote}</p>}
            {access.openAccessClaims.length > 0 && (
              <div className="mt-3 overflow-x-auto">
                <table className="provider-record-table w-full min-w-[520px] border-collapse text-left text-xs">
                  <caption className="pb-1 text-left text-xs font-medium text-muted">
                    Provider open-access claims (kept separately; conflicts are
                    not collapsed)
                  </caption>
                  <thead>
                    <tr className="text-muted">
                      <th scope="col" className="py-1.5 pr-3 font-bold">
                        Provider
                      </th>
                      <th scope="col" className="py-1.5 pr-3 font-bold">
                        Claim
                      </th>
                      <th scope="col" className="py-1.5 font-bold">
                        Evidence
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {access.openAccessClaims.map((claim) => (
                      <tr
                        key={`${claim.provider}-${claim.status}-${claim.evidence}`}
                        className="align-top"
                      >
                        <td className="py-1.5 pr-3 font-medium text-ink">
                          {providerLabel(claim.provider)}
                        </td>
                        <td className="py-1.5 pr-3 text-ink">
                          {claim.status === 'open_access' ? 'Open access' : 'Closed'}
                        </td>
                        <td className="py-1.5 break-words text-muted">
                          {claim.evidence}
                          {claim.license ? ` · License: ${claim.license}` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section aria-labelledby="detail-relevance-heading">
            <h3
              id="detail-relevance-heading"
              className="text-sm font-bold uppercase tracking-[0.08em] text-muted"
            >
              Relevance assessment
            </h3>
            <p className="mt-2 text-sm leading-6 text-ink">
              <span className="font-bold">
                {RESEARCH_RELEVANCE_LABELS[relevance.category]} · {formatScore(relevance.score)} / 100.
              </span>{' '}
              {relevance.explanation}
            </p>
            <p className="mt-1 text-xs leading-5 text-muted">{relevance.note}</p>
            <div className="mt-3 space-y-2">
              {BREAKDOWN_ROWS.map((row) => {
                const coverage = relevance.breakdown[row.key];
                return (
                  <div key={row.key} className="flex items-center gap-3 text-xs">
                    <span className="w-32 shrink-0 text-muted">
                      {row.label}{' '}
                      <span className="text-muted/80">({row.weight})</span>
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-canvas">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{
                          width: `${Math.round(Math.min(1, Math.max(0, coverage)) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="w-10 shrink-0 text-right font-medium text-ink">
                      {Math.round(coverage * 100)}%
                    </span>
                  </div>
                );
              })}
            </div>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <Fact label="Matched concepts">
                {relevance.matchedConcepts.length > 0
                  ? relevance.matchedConcepts.join(', ')
                  : 'None'}
              </Fact>
              <Fact label="Matched keywords">
                {relevance.matchedKeywords.length > 0
                  ? relevance.matchedKeywords.join(', ')
                  : 'None'}
              </Fact>
              <Fact label="Matched fields">
                {relevance.matchedFields.length > 0
                  ? relevance.matchedFields.join(', ')
                  : 'None'}
              </Fact>
              <Fact label="Matched terms">
                {relevance.matchedTerms.length > 0
                  ? relevance.matchedTerms.join(', ')
                  : 'None'}
              </Fact>
            </dl>
            {paper.retrievalQueries.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-bold uppercase tracking-[0.08em] text-muted">
                  Retrieval queries that returned this paper
                </p>
                <ul className="mt-1.5 space-y-1 text-xs leading-5 text-muted">
                  {paper.retrievalQueries.map((hit) => (
                    <li key={`${hit.provider}-${hit.query}`}>
                      <span className="font-medium text-ink">
                        {providerLabel(hit.provider)}:
                      </span>{' '}
                      {hit.query}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section aria-labelledby="detail-provenance-heading">
            <h3
              id="detail-provenance-heading"
              className="text-sm font-bold uppercase tracking-[0.08em] text-muted"
            >
              Provider provenance ({paper.providerRecords.length} record
              {paper.providerRecords.length === 1 ? '' : 's'})
            </h3>
            <p className="mt-1 text-xs leading-5 text-muted">
              Each provider record is preserved exactly as reported. Merged
              fields are selected deterministically; differing values remain
              visible as metadata conflicts.
            </p>
            <ul className="mt-2 space-y-2">
              {paper.providerRecords.map((record, index) => (
                <li
                  key={`${record.provider}-${record.providerId ?? index}`}
                  className="rounded-md bg-canvas p-3 text-xs leading-5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-ink">
                      {providerLabel(record.provider)}
                    </span>
                    {record.providerId && (
                      <span className="break-all text-muted">
                        ID: {record.providerId}
                      </span>
                    )}
                    {record.recordUrl && (
                      <ExtLink href={record.recordUrl}>Provider record</ExtLink>
                    )}
                    {record.isPreprint && (
                      <Chip tone="bg-warning-soft text-warning">
                        Preprint
                      </Chip>
                    )}
                  </div>
                  <dl className="mt-1.5 grid gap-x-4 gap-y-1 sm:grid-cols-2">
                    <div>
                      <dt className="inline font-medium text-ink">
                        Reported title:{' '}
                      </dt>
                      <dd className="inline break-words text-muted">
                        {record.title ?? 'Not reported'}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline font-medium text-ink">Year: </dt>
                      <dd className="inline text-muted">
                        {record.year ?? 'Not reported'}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline font-medium text-ink">Venue: </dt>
                      <dd className="inline break-words text-muted">
                        {record.venue ?? 'Not reported'}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline font-medium text-ink">
                        Open-access claim:{' '}
                      </dt>
                      <dd className="inline break-words text-muted">
                        {record.openAccessStatus === 'open_access'
                          ? 'Open access'
                          : record.openAccessStatus === 'closed'
                            ? 'Closed'
                            : 'Unknown'}
                        {record.openAccessEvidence
                          ? ` (${record.openAccessEvidence})`
                          : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline font-medium text-ink">
                        Cited by (provider-reported):{' '}
                      </dt>
                      <dd className="inline text-muted">
                        {record.citedByCount ?? 'Not reported'}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline font-medium text-ink">
                        Retrieved via query:{' '}
                      </dt>
                      <dd className="inline break-words text-muted">
                        {record.query ?? 'Identifier lookup'}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-1 text-muted">
                    Provider record retrieved {formatDateTime(record.retrievedAt)}
                    {record.doi ? ` · DOI ${record.doi}` : ''}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="detail-dedup-heading">
            <h3
              id="detail-dedup-heading"
              className="text-sm font-bold uppercase tracking-[0.08em] text-muted"
            >
              Deduplication and conflicts
            </h3>
            <dl className="mt-2 grid gap-3 text-sm sm:grid-cols-2">
              <Fact label="Merged record">
                {paper.dedup.merged
                  ? `Yes — ${paper.dedup.mergedRecordCount} records from ${paper.dedup.mergedProviderCount} providers`
                  : 'No — single provider record'}
              </Fact>
              <Fact label="Match confidence / method">
                {paper.dedup.confidence ?? 'Not merged'}
                {paper.dedup.methods.length > 0
                  ? ` · ${paper.dedup.methods.join(', ')}`
                  : ''}
              </Fact>
              <Fact label="Identifiers matched">
                {paper.dedup.identifiersMatched.length > 0
                  ? paper.dedup.identifiersMatched.join(', ')
                  : 'None'}
              </Fact>
              <Fact label="Provider-reported metrics (not used for ranking)">
                Cited by: {paper.metrics.citedByCount ?? 'Not reported'} ·
                References: {paper.metrics.referenceCount ?? 'Not reported'}
              </Fact>
            </dl>
            {!!paper.relationships?.length && <details className="see-more mt-3">
              <summary>Publication and study links ({paper.relationships.length})</summary>
              <ul className="mt-2 space-y-2 text-sm">
                {paper.relationships.map((link, index) => <li key={index}>
                  <p>{link.kind === 'publication_version' ? 'Provider-reported publication version'
                    : link.kind === 'possible_publication_version' ? 'Possible publication version'
                    : 'Possible shared study'}
                  {link.relatedDoi && <> · <ExtLink href={doiUrl(link.relatedDoi)}>{link.relatedDoi}</ExtLink></>}</p>
                  {link.sources.map((source, sourceIndex) => <p key={sourceIndex} className="text-muted">
                    <ExtLink href={source.sourceUrl}>{providerLabel(source.provider)}</ExtLink> · {source.signal}
                  </p>)}
                </li>)}
              </ul>
            </details>}
            {conflicts.length > 0 ? (
              <div className="mt-3 space-y-2">
                <p className="text-xs font-bold uppercase tracking-[0.08em] text-muted">
                  Metadata conflicts preserved ({conflicts.length})
                </p>
                {conflicts.map((conflict) => (
                  <div
                    key={conflict.field}
                    className="rounded-md bg-warning-soft p-3 text-xs leading-5"
                  >
                    <p className="font-bold text-warning">
                      {conflict.field}
                    </p>
                    <ul className="mt-1 space-y-0.5 text-ink">
                      {conflict.values.map((value) => (
                        <li key={`${value.provider}-${value.value}`}>
                          <span className="font-medium">
                            {providerLabel(value.provider)}:
                          </span>{' '}
                          {value.value}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs leading-5 text-muted">
                No provider metadata conflicts were detected for this record.
              </p>
            )}
            <p className="mt-3 text-xs leading-5 text-muted">
              Normalized {formatDateTime(paper.processing.normalizedAt)} ·
              Deduplicated {formatDateTime(paper.processing.deduplicatedAt)} ·
              Ranked {formatDateTime(paper.processing.rankedAt)} · Corpus version{' '}
              {paper.processing.corpusVersion}
            </p>
          </section>
        </div>

        <div className="flex justify-end p-4">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Close paper details
          </button>
        </div>
    </ModalDialog>
  );
}
