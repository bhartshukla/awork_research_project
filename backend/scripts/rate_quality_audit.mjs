// Run from the project root with Node.js 24 or newer after the live capture.
import { readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { extname } from 'node:path';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.endsWith('.ts') && specifier.startsWith('.') && !extname(specifier)) {
      return nextResolve(specifier + '.ts', context);
    }
    return nextResolve(specifier, context);
  },
});

const { analyzeCorpus, selectComparisonPapers } = await import('../../frontend/src/features/research/evidence.ts');
const { describeGap } = await import('../../frontend/src/features/research/gapPresentation.ts');
const { paperUrl } = await import('../../frontend/src/features/research/components/analysisHelpers.ts');
function passes(text, facets) {
  const words = ' ' + normalize(text) + ' ';
  return facets.filter((group) => group.split('|').some((alternative) => {
    const term = normalize(alternative);
    if (term.length < 4) return words.includes(' ' + term + ' ') || words.includes(' ' + term + 's ');
    return words.includes(' ' + term);
  })).length / facets.length;
}
function normalize(value) {
  return String(value ?? '').toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function url(value) {
  try {
    const parsed = new URL(value);
    return ['https:', 'http:'].includes(parsed.protocol) && parsed.hostname ? parsed.href : '';
  } catch {
    return '';
  }
}

function topDistinct(records, key, cap = 3) {
  const seen = new Set();
  const top = [];
  for (const record of records) {
    const value = key(record);
    if (seen.has(value)) continue;
    seen.add(value);
    top.push(record);
    if (top.length === cap) break;
  }
  return top;
}

function markdown(text) {
  return String(text ?? '').replace(/[\r\n|]+/g, ' ').replace(/[<>\[\]]/g, '').trim();
}

function recordLink(name, link) {
  return link ? '[' + markdown(name) + '](<' + link.replaceAll('>', '%3E').replaceAll('<', '%3C') + '>)' : markdown(name);
}

const officialEvidence = ['Methodology', 'Findings', 'Author-reported limitation'];
const average = (items) => items.reduce((sum, value) => sum + value, 0) / (items.length || 1);
const show = (value) => value.toFixed(1);
const file = process.argv[2] ?? 'backend/.local-data/senior-qa-100.jsonl';
function readCapture(path) {
  const rows = readFileSync(path, 'utf8').trim().split('\n').map(JSON.parse).sort((a, b) => a.index - b.index);
  const cohort = rows[0]?.cohort ?? 'regression';
  const expected = { regression: 100, development: 6, unseen: 20, confirmation: 12 }[cohort];
  if (!expected || rows.length !== expected || rows.some((row, offset) =>
    row.index !== offset + 1 || (row.cohort ?? 'regression') !== cohort || (row.totalCases ?? 100) !== expected)) {
    throw Error('Expected one record for every topic.');
  }
  return rows;
}
const rows = readCapture(file);
const topicCount = rows.length;

function grade(row) {
  const { facets } = row;
  const corpus = row.literature.corpus;
  const papers = (corpus?.papers ?? []).filter(({ relevance }) => relevance.topicMatch === true);
  const distinctPapers = topDistinct(papers, (paper) => normalize(paper.title), papers.length);
  const datasets = (row.datasets.datasets ?? []).filter(({ topicMatch }) => topicMatch === true);
  const topPapers = distinctPapers.slice(0, 3);
  const topDatasets = topDistinct(datasets, (item) => item.versionFamily ?? item.doi ?? item.id);
  const paperCoverage = (paper) => passes(paper.title + ' ' + (paper.abstract ?? ''), facets);
  const samplePaperCoverage = topPapers.map(paperCoverage);
  const sampleDatasetCoverage = topDatasets.map((item) =>
    passes(item.name + ' ' + (item.description ?? '') + ' ' + (item.subjects ?? []).join(' '), facets));
  const paperScore = topPapers.reduce((sum, paper, index) => sum + samplePaperCoverage[index] *
    (7 + 1.5 * Number(Boolean(paperUrl(paper))) + 1.5 * Number(Boolean(paper.abstract))), 0) / 3;
  const datasetScore = topDatasets.reduce((sum, item, index) => sum + sampleDatasetCoverage[index] *
    (7 + 2 * Number(Boolean(url(item.sourceUrl))) + Number(Boolean(item.license))), 0) / 3;

  const { gaps, evidence } = corpus ? analyzeCorpus(corpus) : { gaps: [], evidence: [] };
  const byId = new Map(papers.map((paper) => [paper.id, paper]));
  const assessed = gaps.map((gap) => ({ gap, detail: describeGap(gap, evidence) }))
    .filter(({ detail }) => detail.studies.length > 0)
    .sort((a, b) => Number(a.detail.question) - Number(b.detail.question) ||
      Number(b.detail.main) - Number(a.detail.main) || b.detail.studies.length - a.detail.studies.length);
  const topGaps = assessed.slice(0, 3);
  const gapScore = topGaps.reduce((sum, { gap, detail }) => {
    const support = [...detail.studies, ...detail.opposing];
    const excerptScope = Math.max(...support.map((item) => passes(
      [byId.get(item.paperId)?.title, item.excerpt].join(' '), facets)));
    const authorSignal = detail.studies.some(({ claimType }) => claimType.startsWith('Author-reported '));
    const scope = gap.id.startsWith('design-coverage:') ? 0 : 2 * Number(authorSignal || detail.conflicting || detail.question);
    return sum + (4 * excerptScope + 2 + 2 * Number(support.length >= 2) + scope);
  }, 0) / 3;
  const pickedPapers = selectComparisonPapers(papers, evidence, corpus?.queryPlan).map((paper) => {
    const fields = officialEvidence.filter((field) => evidence.some((item) => item.paperId === paper.id &&
      item.claimType === field && url(item.sourceUrl)));
    return { paper, fields };
  });
  const compareScore = pickedPapers.reduce((sum, { paper, fields }) => sum + paperCoverage(paper) *
    (8 * fields.length / 3 + 2 * Number(Boolean(paperUrl(paper)))), 0) / 2;
  const total = paperScore * .4 + gapScore * .25 + compareScore * .15 + datasetScore * .2;
  return { ...row, paperScore, datasetScore, gapScore, compareScore, total, topPapers, topDatasets,
    topGaps, pickedPapers, samplePaperCoverage, sampleDatasetCoverage, gapCount: assessed.length,
    paperCount: papers.length, duplicateCloseTitles: papers.length - distinctPapers.length, datasetCount: datasets.length };
}

const results = rows.map(grade);
const metric = (name) => show(average(results.map((row) => row[name])));
const count = (test) => results.filter(test).length;
const allPaperSamples = results.flatMap((row) => row.samplePaperCoverage);
const allDatasetSamples = results.flatMap((row) => row.sampleDatasetCoverage);
const paperSamples = results.flatMap(({ topPapers }) => topPapers);
const datasetSamples = results.flatMap(({ topDatasets }) => topDatasets);
const gapSamples = results.flatMap(({ topGaps }) => topGaps);
const gapCitations = gapSamples.flatMap(({ detail }) => [...detail.studies, ...detail.opposing]);
const ratio = (records, predicate) => records.filter(predicate).length + '/' + records.length;
const uninterrupted = results.filter(({ seconds }) => seconds <= 60);
const times = uninterrupted.map(({ seconds }) => seconds).sort((a, b) => a - b);
const quantile = (fraction) => times[Math.ceil(times.length * fraction) - 1];
const literatureStatuses = (row) => row.literature.providerStatuses ?? row.literature.corpus?.providerStatuses ?? [];
const serviceResponded = (entries) => entries.some(({ status }) => ['ok', 'partial'].includes(status));
const providers = new Map();
for (const row of results) {
  const groups = [
    [literatureStatuses(row), 'provider'],
    [row.datasets.statuses ?? [], 'repository'],
  ];
  for (const [entries, key] of groups) {
    for (const entry of entries) {
      const tally = providers.get(entry[key]) ?? {};
      tally[entry.status] = (tally[entry.status] ?? 0) + 1;
      providers.set(entry[key], tally);
    }
  }
}
const links = results.map((row) => {
  const paper = row.topPapers[0];
  const dataset = row.topDatasets[0];
  return '| ' + [
    row.index, markdown(row.topic), show(row.paperScore), show(row.gapScore), show(row.compareScore),
    show(row.datasetScore), '**' + show(row.total) + '**',
    [paper && recordLink(paper.title, paperUrl(paper)), dataset && recordLink(dataset.name, url(dataset.sourceUrl))].filter(Boolean).join(' / ') || '—',
  ].join(' | ') + ' |';
});
const lines = [
  `# Awork.Re research quality — ${topicCount} ${rows[0].cohort ?? 'regression'} topics`, '',
  '## Results at a glance', '',
  '- Overall research output: **' + metric('total') + '/10** across ' + topicCount + ' topics.',
  '- Papers: **' + metric('paperScore') + '/10**. ' + count((r) => r.paperCount > 0) + '/' + topicCount + ' topics had an app-screened close paper. ' +
    allPaperSamples.filter((x) => x === 1).length + '/' + allPaperSamples.length + ' sampled titles and abstracts covered every predeclared facet.',
  '- Gap discovery: **' + metric('gapScore') + '/10**. ' + count((r) => r.gapCount > 0) +
    '/' + topicCount + ' topics surfaced an excerpt-linked candidate or study question from the deterministic abstract pipeline.',
  '- Comparison: **' + metric('compareScore') + '/10**. ' + count((r) => r.pickedPapers.length >= 2 &&
    r.pickedPapers.every(({ fields }) => fields.length > 0)) + '/' + topicCount + ' topics had two selected papers with at least one linked comparison field each.',
  '- Dataset discovery: **' + metric('datasetScore') + '/10**. ' + count((r) => r.datasetCount > 0) +
    '/' + topicCount + ' topics had an app-screened close dataset. ' + allDatasetSamples.filter((x) => x === 1).length + '/' +
    allDatasetSamples.length + ' sampled dataset records covered every predeclared facet.',
  '- No provider returned a completed or partial response in ' + count((r) => !serviceResponded(literatureStatuses(r))) +
    ' literature cases and ' + count((r) => !serviceResponded(r.datasets.statuses ?? [])) + ' dataset cases.',
  '- ' + (results.length - uninterrupted.length) + ' cases exceeded 60s by audit wall clock. They remain in the ratings. ' +
    'Across the ' + uninterrupted.length + ' cases lasting at most 60s, average overall score was ' +
    show(average(uninterrupted.map(({ total }) => total))) + '/10 and median elapsed time was ' + show(quantile(.5)) +
    's. These are audit timings. They do not establish production tail latency.', '',
  '## Evidence and metadata checks', '',
  '| Check | Count |',
  '|---|---:|',
  '| Sampled papers with an abstract | ' + ratio(paperSamples, (paper) => paper.abstract) + ' |',
  '| Sampled papers with author, year, venue and DOI | ' + ratio(paperSamples, (paper) =>
    paper.authors?.length && paper.year && paper.venue && paper.doi) + ' |',
  '| Sampled papers with a well-formed source URL | ' + ratio(paperSamples, paperUrl) + ' |',
  '| Repeated normalized titles among close papers | ' + results.reduce((sum, row) => sum + row.duplicateCloseTitles, 0) +
    '/' + results.reduce((sum, row) => sum + row.paperCount, 0) + ' |',
  '| Sampled gaps or questions with more than one supporting record | ' + ratio(gapSamples, ({ detail }) => detail.studies.length > 1) + ' |',
  '| Sampled gap citations with an excerpt and well-formed source URL | ' + ratio(gapCitations, (item) => item.excerpt && url(item.sourceUrl)) + ' |',
  '| Sampled datasets with description, year and license metadata | ' + ratio(datasetSamples, (item) =>
    item.description && item.publishedAt && item.license) + ' |',
  '| Sampled dataset records with a well-formed source URL | ' + ratio(datasetSamples, (item) => url(item.sourceUrl)) + ' |',
  '| Sampled dataset records with explicit open-access metadata | ' + ratio(datasetSamples, (item) => item.accessStatus === 'open') + ' |',
  '| Sampled dataset records with a file link | ' + ratio(datasetSamples, (item) => item.downloadUrls?.some(url)) + ' |', '',
  '## Method and limitations', '',
  `One live run of ${topicCount} predeclared topic strings through the application’s retrieval services. Four topics were in flight, with retries disabled, six-second provider timeouts, a 16-second literature deadline, and up to ten records per primary provider call. Dataset scoring uses the first catalog page. Browser observations are reported separately.`, '',
  'All scores are out of 10. A missing result occupies an empty sample slot and earns zero for that slot. Results are scored by an independent, predeclared vocabulary checklist, not by the app’s relevance score. Prefix matching and known synonyms reduce exact-word bias but can miss paraphrases, translations and contextual drift. A source URL gets credit for valid format. The scan does not verify every linked page, study quality, statistical conclusion, or whether a gap is novel.', '',
  '- Papers use the first three distinct close results. Each record gets up to 7 points for facet coverage and up to 1.5 each for a source URL and an abstract, with credit scaled by facet coverage.',
  '- Datasets use the first three distinct close results. Each record gets up to 7 points for facet coverage, 2 for a URL, and 1 for declared license metadata, with credit scaled by facet coverage.',
  '- Gaps use the first three candidates or questions that have a linked excerpt in the app’s abstract analysis. Each gets up to 4 points for topic coverage in the title and supporting excerpt, 2 for links, 2 for multiple sources, and 2 for explicit author support, a linked conflict, or a clearly labelled study question. Licensed full text and live Ollama synthesis are sampled separately in the browser.',
  '- Comparison inspects two distinct close papers, using the app’s evidence-based selection. Each gets up to 8 points for linked Methodology, Findings and Limitations fields and 2 for a paper URL, with credit scaled by facet coverage.',
  '- Overall result weights are 40% papers, 25% gaps, 15% comparison and 20% datasets. Scores are useful as coverage indicators for this case set. They do not establish unbiased retrieval or market readiness.', '',
  '## Topic-by-topic ratings', '',
  '| # | Topic | Papers | Gaps | Compare | Datasets | Overall | Leading paper / dataset |',
  '|---:|---|---:|---:|---:|---:|---:|---|',
  ...links, '',
  '## Provider response counts', '',
  '| Provider or catalog | Status counts |',
  '|---|---|',
  ...[...providers].sort(([a], [b]) => a.localeCompare(b)).map(([name, tally]) =>
    '| ' + markdown(name) + ' | ' + Object.entries(tally).sort().map(([status, n]) => status + ': ' + n).join(', ') + ' |'),
  '', '## Ranked result samples', '',
];
for (const row of results) {
  lines.push('### ' + row.index + '. ' + markdown(row.topic), '',
    '- Facets: ' + row.facets.map((group) => markdown(group.replaceAll('|', ' / '))).join(', '),
    '- ' + row.paperCount + ' close papers, ' + row.gapCount + ' abstract-linked gaps or questions and ' + row.datasetCount +
      ' close datasets. Service run took ' + row.seconds + 's.',
    ...row.topPapers.map((paper) => '- Paper: ' + recordLink(paper.title, paperUrl(paper))),
    ...row.topGaps.map(({ gap, detail }) => '- ' + (detail.question ? 'Question' : 'Gap candidate') + ': ' +
      recordLink(gap.title, url(detail.studies[0]?.sourceUrl))),
    ...row.topDatasets.map((item) => '- Dataset: ' + recordLink(item.name, url(item.sourceUrl)) +
      ' · ' + markdown(item.license || 'license unreported')),
    '');
}
const baseline = process.argv[4];
if (baseline) {
  const otherRows = readCapture(baseline);
  if (otherRows.some(({ topic, facets }, index) => topic !== rows[index].topic ||
    JSON.stringify(facets) !== JSON.stringify(rows[index].facets))) throw Error('Capture topics or facets differ.');
  const previous = otherRows.map(grade);
  const paired = results.map((after, index) => ({ before: previous[index], after }));
  const definitions = [
    ['Papers', 'paperScore', literatureStatuses],
    ['Research gaps', 'gapScore', literatureStatuses],
    ['Comparison', 'compareScore', literatureStatuses],
    ['Datasets', 'datasetScore', (row) => row.datasets.statuses ?? []],
  ];
  lines.push('## Comparison on topics with provider responses in both captures', '',
    'The same scoring rules and current evidence analysis were applied to both captures. This subset excludes topics without a response in either run. The provider mix may still differ.', '',
    '| Feature | Paired topics | Earlier capture | Current capture |', '|---|---:|---:|---:|');
  for (const [label, key, statuses] of definitions) {
    const sample = paired.filter(({ before, after }) =>
      serviceResponded(statuses(before)) && serviceResponded(statuses(after)));
    lines.push('| ' + label + ' | ' + sample.length + ' | ' +
      (sample.length ? show(average(sample.map(({ before }) => before[key]))) + ' | ' +
        show(average(sample.map(({ after }) => after[key]))) : '— | —') + ' |');
  }
  lines.push('');
}
const output = process.argv[3] ?? 'backend/.local-data/quality-audit-latest.md';
writeFileSync(output, lines.join('\n'), 'utf8');
console.log(lines.slice(0, 11).join('\n'));
