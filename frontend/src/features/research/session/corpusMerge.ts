import type { CorpusPaper, PaperRelationship, ResearchCorpus } from './types';

const identifiers = ['doi', 'pmid', 'pmcid', 'arxivId'] as const;
const normalized = (value: string | null) => value?.trim().toLowerCase() || null;
const providerKey = ({ provider, providerId }: CorpusPaper['providerRecords'][number]) =>
  providerId ? provider + ':' + providerId : undefined;

function samePublication(first: CorpusPaper, second: CorpusPaper): boolean {
  const matches = (key: typeof identifiers[number]) =>
    Boolean(normalized(first[key]) && normalized(first[key]) === normalized(second[key]));
  if (identifiers.some((key) => first[key] && second[key] && !matches(key))) return false;
  if (first.isPreprint !== second.isPreprint && !matches('doi')) return false;
  if (identifiers.some(matches)) return true;
  if ((first.openalexId && first.openalexId === second.openalexId)
    || (first.semanticScholarId && first.semanticScholarId === second.semanticScholarId)) return true;
  const providers = new Set(first.providerRecords.map(providerKey).filter(Boolean));
  return second.providerRecords.some((record) => providers.has(providerKey(record)));
}

function union<T>(first: T[], second: T[]): T[] {
  const keys = new Set(first.map(item => JSON.stringify(item)));
  const additions = second.filter(item => {
    const key = JSON.stringify(item);
    if (keys.has(key)) return false;
    keys.add(key);
    return true;
  });
  return additions.length ? [...first, ...additions] : first;
}

function enrich(saved: CorpusPaper, incoming: CorpusPaper): CorpusPaper {
  // A new timestamp alone does not change a snapshot. Preserve the earliest
  // observed source and append only material changes to its metadata.
  const snapshot = ({ retrievedAt: _retrievedAt, ...record }: CorpusPaper['providerRecords'][number]) => JSON.stringify(record);
  const snapshots = new Set(saved.providerRecords.map(snapshot));
  const newRecords = incoming.providerRecords.filter(record => {
    const key = snapshot(record);
    if (snapshots.has(key)) return false;
    snapshots.add(key);
    return true;
  });
  const savedAbstract = saved.abstract && saved.providerRecords.some(record => record.abstract === saved.abstract);
  const incomingAbstract = incoming.abstract && incoming.providerRecords.some(record => record.abstract === incoming.abstract);
  const abstract = !savedAbstract && incomingAbstract ? incoming.abstract : saved.abstract;
  return {
    ...saved,
    doi: saved.doi ?? incoming.doi,
    pmid: saved.pmid ?? incoming.pmid,
    pmcid: saved.pmcid ?? incoming.pmcid,
    arxivId: saved.arxivId ?? incoming.arxivId,
    openalexId: saved.openalexId ?? incoming.openalexId,
    semanticScholarId: saved.semanticScholarId ?? incoming.semanticScholarId,
    publicationType: saved.publicationType ?? incoming.publicationType,
    publicationDate: saved.publicationDate ?? incoming.publicationDate,
    year: saved.year ?? incoming.year,
    venue: saved.venue ?? incoming.venue,
    authors: saved.authors.length ? saved.authors : incoming.authors,
    abstract,
    access: {
      ...saved.access,
      abstractAvailable: Boolean(abstract),
      landingPageUrl: saved.access.landingPageUrl ?? incoming.access.landingPageUrl,
      openAccessClaims: union(saved.access.openAccessClaims, incoming.access.openAccessClaims),
    },
    providers: union(saved.providers, incoming.providers),
    providerRecords: newRecords.length ? [...saved.providerRecords, ...newRecords] : saved.providerRecords,
    metadataConflicts: union(saved.metadataConflicts, incoming.metadataConflicts),
    relevance: (incoming.relevance.topicMatch !== false) === (saved.relevance.topicMatch !== false)
      ? (incoming.relevance.score > saved.relevance.score ? incoming.relevance : saved.relevance)
      : (incoming.relevance.topicMatch === true ? incoming.relevance : saved.relevance),
    retrievalQueries: union(saved.retrievalQueries, incoming.retrievalQueries),
  };
}

export function mergeCorpusPapers(
  current: ResearchCorpus | null | undefined,
  incoming: ResearchCorpus | undefined,
  supplemental = false
) {
  if (!incoming?.papers.length) return current?.papers ?? [];
  if (current?.corpusId === incoming.corpusId) return current.papers;
  if (!current?.papers.length && !supplemental) return incoming.papers;
  const papers = [...(current?.papers ?? [])];
  const aliases = new Map<string, string>();
  const usedIds = new Set(papers.map(({ id }) => id));
  const relationships = new Map<string, PaperRelationship[]>();
  const candidates = incoming.papers.map(paper => papers.filter(saved => samePublication(saved, paper)));
  const claims = new Map<string, number>();
  for (const matches of candidates) {
    if (matches.length !== 1) continue;
    const id = matches[0].id;
    claims.set(id, (claims.get(id) ?? 0) + 1);
  }
  let remaining = supplemental ? 48 : incoming.papers.length;

  for (const [position, paper] of incoming.papers.entries()) {
    const matches = candidates[position];
    const match = matches.length === 1 && claims.get(matches[0].id) === 1 ? matches[0] : undefined;
    if (match) {
      papers[papers.indexOf(match)] = enrich(match, paper);
      aliases.set(paper.id, match.id);
    } else {
      if (remaining < 1 || (supplemental && paper.relevance.topicMatch !== true)) continue;
      remaining--;
      let id = paper.id;
      for (let suffix = 1; usedIds.has(id); suffix++) id = paper.id + ':separate:' + suffix;
      usedIds.add(id);
      aliases.set(paper.id, id);
      papers.push({ ...paper, id, relationships: undefined });
    }
    relationships.set(aliases.get(paper.id)!, paper.relationships ?? []);
  }

  const byDoi = new Map<string, string[]>();
  for (const paper of papers) {
    const doi = normalized(paper.doi);
    if (doi) byDoi.set(doi, [...(byDoi.get(doi) ?? []), paper.id]);
  }
  return papers.map(paper => {
    const added = (relationships.get(paper.id) ?? []).map(link => ({
      ...link,
      relatedPaperId: link.relatedPaperId ? aliases.get(link.relatedPaperId) ?? null : null,
    }));
    const existing = paper.relationships ?? [];
    const links = union(existing, added).flatMap(link => {
      const candidates = byDoi.get(normalized(link.relatedDoi) ?? '') ?? [];
      const target = link.relatedPaperId && usedIds.has(link.relatedPaperId) ? link.relatedPaperId
        : candidates.length === 1 ? candidates[0] : null;
      return target === paper.id || (!target && !link.relatedDoi) ? []
        : [target === link.relatedPaperId ? link : { ...link, relatedPaperId: target }];
    });
    if (links.length === existing.length && links.every((link, index) => link === existing[index])) return paper;
    return { ...paper, relationships: union([], links) };
  }).sort((first, second) => second.relevance.score - first.relevance.score ||
    first.title.localeCompare(second.title) || first.id.localeCompare(second.id));
}

export function publicationFamilies(papers: CorpusPaper[]): Map<string, string> {
  const neighbors = new Map(papers.map(paper => [paper.id, new Set<string>()]));
  for (const paper of papers) {
    for (const link of paper.relationships ?? []) {
      const target = link.relatedPaperId;
      if (link.kind !== 'publication_version' || link.confidence !== 'provider_asserted' || !target || !neighbors.has(target)) continue;
      neighbors.get(paper.id)!.add(target);
      neighbors.get(target)!.add(paper.id);
    }
  }
  const families = new Map<string, string>();
  for (const id of [...neighbors.keys()].sort()) {
    if (families.has(id) || !neighbors.get(id)?.size) continue;
    const pending = [id];
    while (pending.length) {
      const next = pending.pop()!;
      if (families.has(next)) continue;
      families.set(next, id);
      pending.push(...neighbors.get(next)!);
    }
  }
  return families;
}
