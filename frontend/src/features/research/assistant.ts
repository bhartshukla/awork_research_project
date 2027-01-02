import { currentDatasets } from './datasetResults';
import { describeGap, gapHeading } from './gapPresentation';
import { createEvidenceContext } from './gapEvidence';
import { isHeadingFragment } from './evidence';
import { externalUrl } from './components/analysisHelpers';
import type { ChatMessage, ResearchSession } from './session/types';
import { createLocalId } from './session/sessionFactory';

const stopWords = new Set(['about', 'what', 'which', 'does', 'this', 'that', 'with', 'from', 'these', 'those', 'explain', 'paper', 'papers', 'research', 'source', 'sources', 'there', 'more']);
export const asksAboutGaps = (text: string) => /\b(gaps?|limitations?|future work|missing|research question|open questions?|unanswered)\b/i.test(text);
export const isChatGreeting = (text: string) => /^(?:hi|hello|hey|help|thanks|thank you|what can you do)[.!?\s]*$/i.test(text.trim());
function words(text: string): string[] {
  return [...new Set((text.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []).filter((word) => !stopWords.has(word)))];
}

function overlap(query: string[], contents: string) {
  const terms = new Set(words(contents));
  return query.filter((word) => terms.has(word)).length;
}

export function assistantIntent(session: ResearchSession, prompt: string) {
  const lastQuestion = [...session.chat].reverse().find((message) => message.role === 'user')?.content ?? '';
  const isFollowUp = /\b(this|that|those|these|it|its|they|their|above|more|support it|licen[sc]e|file format)\b/i.test(prompt);
  const explicitIntent = asksAboutGaps(prompt) || /\b(?:datasets?|findings?|results?|methods?|methodology|compare|study design)\b/i.test(prompt);
  const intent = isFollowUp && !explicitIntent ? `${prompt} ${lastQuestion}` : prompt;
  const gapQuestion = asksAboutGaps(intent);
  return { intent, isFollowUp, explicitIntent, gapQuestion, datasetQuestion: /\bdatasets?\b/i.test(intent) && !gapQuestion };
}

export function answerFromSession(session: ResearchSession, prompt: string): ChatMessage {
  const papers = session.corpus?.papers ?? [];
  const previous = [...session.chat].reverse().find((message) => message.role === 'assistant');
  const { intent, isFollowUp, explicitIntent, datasetQuestion } = assistantIntent(session, prompt);
  const userTerms = words(prompt);
  const create = (content: string, sourceIds: string[] = []): ChatMessage => ({
    id: createLocalId('message'), role: 'assistant', content, createdAt: new Date().toISOString(), sourceIds,
  });

  if (isChatGreeting(prompt)) return create(`I can look for research gaps, compare study methods, and find datasets for “${session.input.topic}”. What would you like to investigate?`);

  if (datasetQuestion) {
    const priorIds = new Set(isFollowUp && !explicitIntent ? previous?.sourceIds : []);
    const cited = session.datasets.filter(({ id }) => priorIds.has(id));
    const current = session.datasetSearch?.topic && session.datasetSearch.topic !== session.input.topic
      ? [] : currentDatasets(session);
    const matches = (cited.length ? cited : current.filter((record) => record.topicMatch !== false ||
      prompt.toLowerCase().includes(record.name.toLowerCase()) || session.datasetShortlist?.includes(record.id)))
      .map((record) => ({ record, score: overlap(userTerms, `${record.name} ${record.description ?? ''}`) }))
      .sort((a, b) => b.score - a.score || (b.record.matchedTerms?.length ?? 0) - (a.record.matchedTerms?.length ?? 0))
      .slice(0, 3).map(({ record }) => record);
    return matches.length
      ? create(matches.map((dataset) =>
        `${dataset.name} (${dataset.repository}). License: ${dataset.license ?? 'unreported'}.${dataset.restrictions ? ` Access: ${dataset.restrictions}.` : ''}${dataset.formats?.length ? ` Formats: ${dataset.formats.join(', ')}.` : ''}${dataset.missingTopicTerms?.length ? ` Metadata does not cover: ${dataset.missingTopicTerms.join(', ')}.` : ''}`
      ).join('\n\n') + '\n\nCheck the linked documentation before assessing suitability.', matches.map(({ id }) => id))
      : create(session.datasetSearch?.topic === session.input.topic
        ? 'The repositories did not return a close dataset for this topic. Open Dataset Discovery to review broader results and the missing topic terms.'
        : 'Search Dataset Discovery for this topic to retrieve repository records.');
  }

  if (!papers.length) return create(`This session has no papers yet for “${session.input.topic}”. Current status: ${session.status.replace(/_/g, ' ')}.`);

  const excluded = new Set(session.gaps.filter((gap) => gap.status === 'rejected' && !gap.id.startsWith('model-question:'))
    .flatMap((gap) => gap.evidenceIds));
  const evidence = session.evidence.filter((item) => item.validationStatus !== 'rejected' && !excluded.has(item.id)
    && !isHeadingFragment(item.excerpt));
  const candidates = session.gaps.filter((gap) => gap.status !== 'rejected');
  const requestedPaper = papers.find((paper) =>
    (paper.doi && prompt.toLowerCase().includes(paper.doi.toLowerCase())) ||
    prompt.toLowerCase().includes(paper.title.toLowerCase())
  );
  if (asksAboutGaps(intent) && !requestedPaper) {
    const context = createEvidenceContext(session.corpus, session.openTexts);
    const ranked = candidates.map((gap) => {
      const detail = describeGap(gap, evidence, context);
      const relevance = overlap(userTerms, `${gap.title} ${gap.description} ${detail.studies.map(({ excerpt }) => excerpt).join(' ')}`);
      return { gap, detail, relevance };
    }).filter(({ detail }) => detail.studies.length)
      .sort((a, b) => b.relevance - a.relevance || Number(b.detail.main) - Number(a.detail.main)
        || b.detail.studies.length - a.detail.studies.length);
    const prior = isFollowUp && !explicitIntent ? ranked.find(({ gap }) =>
      gap.evidenceIds.some((id) => previous?.sourceIds.includes(id))) : undefined;
    const shortlist = prior ? [prior] : ranked.slice(0, /\bgaps\b/i.test(prompt) ? 3 : 1);
    if (!shortlist.length) return create('I found no source-linked gap in the available text. Try a specific population, setting, or method to narrow the question.');
    return create(shortlist.map(({ gap, detail }, index) => {
      const count = detail.publicationCount;
      const first = detail.studies[0];
      const heading = gapHeading(gap, first.excerpt);
      return `${shortlist.length > 1 ? `${index + 1}. ` : ''}${detail.question ? 'Study question: ' : ''}${heading}\n${count} cited publication ${count === 1 ? 'record' : 'records'} in this search.\n“${first.excerpt}”${detail.conflicting ? '\nThe retrieved evidence also includes a potentially opposing result.' : ''}`;
    }).join('\n\n') + '\n\nCheck the linked studies for scope and more recent work before making a novelty claim.',
    [...new Set(shortlist.flatMap(({ detail }) => [...detail.studies.slice(0, 2), ...detail.opposing.slice(0, 1)].map(({ id }) => id)))]);
  }

  if (/\b(additional|search terms|where.*search)\b/i.test(prompt)) {
    const queries = session.corpus?.queryPlan.queries.slice(0, 4).map(({ text }) => text);
    return create(`The saved query plan contains ${queries?.length ? queries.map((query) => `“${query}”`).join(', ') : `“${session.input.topic}”`}. To test coverage, try a synonym, a method named by a relevant paper, or a narrower population or location.`,
      papers.slice(0, 3).map(({ id }) => id));
  }

  const findings = /\b(findings?|results?|outcomes?|conclusions?)\b/i.test(intent);
  const methods = /\b(methods?|methodolog\w*|design)\b/i.test(intent) || (!findings && /\b(compare|comparison)\b/i.test(intent));
  const selected = new Set(session.selectedPaperIds ?? papers.slice(0, 2).map(({ id }) => id));
  const priorPapers = new Set(evidence.filter(({ id }) => previous?.sourceIds.includes(id)).map(({ paperId }) => paperId));
  const pool = evidence.filter((item) => {
    if (!item.excerpt || !externalUrl(item.sourceUrl)) return false;
    if (requestedPaper && item.paperId !== requestedPaper.id) return false;
    if (findings) return (requestedPaper || selected.has(item.paperId)) && ['Findings', 'Conclusion'].includes(item.claimType);
    if (methods) return (requestedPaper || selected.has(item.paperId)) && ['Methodology', 'Study design', 'Analysis techniques'].includes(item.claimType);
    return true;
  });
  const matches = pool.map((item) => ({
    item, score: overlap(userTerms, `${item.excerpt ?? ''} ${papers.find(({ id }) => id === item.paperId)?.title ?? ''}`) +
      (isFollowUp && (priorPapers.has(item.paperId) || previous?.sourceIds.includes(item.paperId)) ? 2 : 0),
  })).filter(({ score }) => findings || methods || requestedPaper || score > 0).sort((a, b) => b.score - a.score);
  const byPaper = new Map<string, (typeof evidence)[number]>();
  for (const { item } of matches) if (!byPaper.has(item.paperId)) byPaper.set(item.paperId, item);
  const chosen = [...byPaper.values()].slice(0, 4);
  if (chosen.length) return create(
    `${findings ? 'Reported findings from the selected papers' : methods ? 'Reported methods from the selected papers' : 'Excerpts related to your question'}\n\n` +
    chosen.map((item) => `${papers.find(({ id }) => id === item.paperId)?.title ?? 'Paper'}: “${item.excerpt}”`).join('\n\n'),
    chosen.map(({ id }) => id)
  );
  if (requestedPaper) return create(`The structured evidence for “${requestedPaper.title}” is insufficient to answer this question. Check the source for more detail.`, [requestedPaper.id]);

  if (/\b(strongest|coverage|available|summary|highly relevant)\b/i.test(prompt)) {
    const withAbstracts = papers.filter((paper) => paper.abstract);
    return create(`${papers.length} papers were retrieved and ${withAbstracts.length} have an abstract. The leading records below are ranked for topic relevance. Evidence strength requires assessing study design and the original paper.`,
      papers.slice(0, 3).map(({ id }) => id));
  }
  return create('I could not find sufficient evidence for that question in this session. Try naming a paper, a method, a dataset or a reported limitation.');
}
