import { describe, expect, it } from 'vitest';
import { buildComparison } from '../features/research/comparisonEngine';
import { comparisonCsv } from '../features/research/comparisonExport';
import { createEvidenceContext, traceEvidence } from '../features/research/gapEvidence';
import { migrateSession } from '../features/research/session/sessionMigrations';
import { createSessionFromInput } from '../features/research/session/sessionFactory';
import type { CorpusPaper, EvidenceRecord, OpenText, PaperRelationship } from '../features/research/session/types';
import { DEFAULT_INPUT, FIXED_NOW, makeCorpus, makeCorpusPaper } from './fixtures/literature';

const contextText = [
  'Population: Adult volunteers', 'Sample size: 120', 'Setting: Central test laboratory',
  'Study design: Controlled benchmark', 'Dataset: Benchmark version 2', 'Dataset source: Public repeat testing archive',
  'Primary outcome: Correct detections', 'Intervention: Sensor shielding', 'Comparator: Standard unshielded readings',
  'Measurement instrument: Calibrated test sensor', 'Measurement conditions: Chamber held at 1.5 degrees Celsius',
  'Follow-up: 30 days', 'Evaluation protocol: Fixed external test split', 'Baseline: Standard threshold model',
  'Metric: Accuracy', 'Metric definition: Correct predictions divided by all predictions', 'Measurement units: %',
].join('. ') + '. ';

function makePaper(index: number, abstract: string | null, sourced = true): CorpusPaper {
  const doi = sourced ? '10.5555/comparison-case-' + index : null;
  const providerId = 'record-' + index;
  return makeCorpusPaper(index, {
    id: 'paper-' + index, doi, title: 'Measurement study ' + index, abstract,
    providerRecords: sourced ? [{
      ...makeCorpus().papers[0].providerRecords[0], provider: 'crossref', providerId, doi,
      landingPageUrl: 'https://example.org/' + providerId, recordUrl: 'https://example.org/' + providerId,
      retrievedAt: FIXED_NOW, abstract,
    }] : [],
  });
}

function evaluate(papers: CorpusPaper[], evidence: EvidenceRecord[] = [], openTexts?: Record<string, OpenText>) {
  const corpus = makeCorpus({ papers });
  return { analysis: buildComparison({ corpus, evidence, openTexts }, papers), context: createEvidenceContext(corpus, openTexts) };
}

function relate(paper: CorpusPaper, target: CorpusPaper, kind: PaperRelationship['kind']): CorpusPaper {
  return { ...paper, relationships: [{ kind, confidence: kind === 'publication_version' ? 'provider_asserted' : 'candidate',
    relatedPaperId: target.id, relatedDoi: target.doi,
    sources: [{ provider: 'crossref', providerId: paper.doi, sourceUrl: 'https://example.org/relation', signal: 'fixture' }],
  }] };
}

describe('controlled cross-paper comparison evaluation', () => {
  it('traces every reported cell to an exact retained excerpt, including short labelled values', () => {
    const first = makePaper(1, contextText + 'Reported numerical result: 91.5%. Confidence interval: 90–93%.');
    const second = makePaper(2, contextText + 'Reported numerical result: 90.5%.');
    const { analysis, context } = evaluate([first, second]);
    const reported = analysis.profiles.flatMap(profile => Object.values(profile.cells)).filter(cell => cell.state === 'reported');
    expect(reported.length).toBeGreaterThanOrEqual(30);
    for (const cell of reported) {
      expect(cell.citations.length).toBeGreaterThan(0);
      expect(cell.citations.every(({ evidence }) => traceEvidence(evidence, context, { allowShortExcerpt: true }))).toBe(true);
    }
    expect(analysis.profiles[0]).toMatchObject({ coverage: 'abstract_only',
      cells: { sampleSize: { state: 'reported', value: '120' }, numeric: { state: 'reported', value: '91.5%' } } });
    expect(analysis.numerical[0].reasons).toEqual([]);
    expect(analysis.numerical[0]).toMatchObject({ directlyComparable: true, sameReportedValue: false });
    expect(analysis.insights.some(insight => insight.title === 'Different reported numerical values')).toBe(true);
    expect(analysis.insights.find(insight => insight.title === 'Shared reported dataset name')?.citations).toHaveLength(2);
    console.info(JSON.stringify({ suite: 'Synthetic comparison source audit', reportedCells: reported.length,
      checkedCitations: reported.reduce((total, cell) => total + cell.citations.length, 0) }));
  });

  it.each([
    ['different units', contextText.replace('Measurement units: %', 'Measurement units: percentage points')],
    ['different populations', contextText.replace('Adult volunteers', 'School students')],
    ['different protocol', contextText.replace('Fixed external test split', 'Random internal validation split')],
    ['different outcome definitions', contextText.replace('Correct predictions divided by all predictions', 'Correct positives divided by all positive predictions')],
    ['different dataset versions', contextText.replace('Benchmark version 2', 'Benchmark version 3')],
    ['different measurement conditions', contextText.replace('1.5 degrees Celsius', '1.8 degrees Celsius')],
    ['missing baseline', contextText.replace('Baseline: Standard threshold model. ', '')],
  ])('abstains from numerical interpretation with %s', (_label, altered) => {
    const { analysis } = evaluate([makePaper(1, contextText + 'Reported numerical result: 90%.'),
      makePaper(2, altered + 'Reported numerical result: 91.')]);
    expect(analysis.numerical[0].directlyComparable).toBe(false);
    expect(analysis.numerical[0].reasons.length).toBeGreaterThan(0);
    expect(analysis.insights.some(insight => insight.title.includes('numerical values'))).toBe(false);
  });

  it('abstains when an identical metric or protocol is only a label', () => {
    const source = contextText.replace('Correct predictions divided by all predictions', 'Accuracy') + 'Reported numerical result: 90%.';
    const { analysis } = evaluate([makePaper(1, source), makePaper(2, source)]);
    expect(analysis.numerical[0].reasons).toContain('A metric definition and evaluation protocol need more detail than a short label');
    expect(analysis.numerical[0].directlyComparable).toBe(false);
  });

  it('keeps sparse abstract and metadata-only cases explicit', () => {
    const { analysis } = evaluate([
      makePaper(1, 'Research objective: Estimate detection rates. We used a calibrated probe to measure failures.'),
      makePaper(2, null, false),
    ]);
    expect(analysis.profiles[0].cells.sampleSize).toMatchObject({ state: 'not_reported', citations: [] });
    expect(analysis.profiles[1]).toMatchObject({ coverage: 'metadata_only', reportedCount: 0 });
    expect(analysis.numerical[0].directlyComparable).toBe(false);
  });

  it.each(['publication_version', 'possible_publication_version', 'possible_shared_study'] as const)(
    'keeps %s visible without an independent matched result', kind => {
      const first = makePaper(1, contextText + 'Reported numerical result: 91%.');
      const second = makePaper(2, contextText + 'Reported numerical result: 91%.');
      const { analysis } = evaluate([relate(first, second, kind), second]);
      expect(analysis.numerical[0].directlyComparable).toBe(false);
      expect(analysis.numerical[0].reasons.join(' ')).toMatch(/version|study/i);
      expect(analysis.profiles[0].cells.numeric.state).toBe('reported');
    },
  );

  it('does not compare repeated canonical DOI records as independent results', () => {
    const first = makePaper(1, contextText + 'Reported numerical result: 90%.');
    const second = { ...makePaper(2, contextText + 'Reported numerical result: 90%.'), doi: first.doi };
    expect(evaluate([first, second]).analysis.numerical[0]).toMatchObject({ directlyComparable: false,
      reasons: expect.arrayContaining([expect.stringMatching(/duplicate identifiers/i)]) });
  });

  it('retains shared-study uncertainty when the candidate link was attached to another publication version', () => {
    const content = contextText + 'Reported numerical result: 91%.';
    const publication = makePaper(1, content);
    const other = makePaper(3, content);
    const preprint = relate(makePaper(2, content), publication, 'publication_version');
    const linkedPreprint = { ...preprint, relationships: [
      ...(preprint.relationships ?? []), ...(relate(preprint, other, 'possible_shared_study').relationships ?? []),
    ] };
    const corpus = makeCorpus({ papers: [publication, linkedPreprint, other] });
    const { numerical } = buildComparison({ corpus, evidence: [] }, [publication, other]);
    expect(numerical[0]).toMatchObject({ directlyComparable: false,
      reasons: expect.arrayContaining(['Possible shared study or publication version']),
      relationship: { kind: 'possible_shared_study' } });
  });

  it('keeps opposing findings and supports qualified agreement only under reported comparable conditions', () => {
    const positive = 'Sensor shielding was associated with fewer false detections.';
    const negative = 'Sensor shielding was not associated with fewer false detections.';
    const first = makePaper(1, contextText + 'Findings: ' + positive);
    const second = makePaper(2, contextText + 'Findings: ' + negative);
    const insight = evaluate([first, second]).analysis.insights.find(item => item.title.includes('conflicting'))!;
    expect(insight.citations[0].evidence.excerpt?.replace(/\.$/, '')).toBe(positive.replace(/\.$/, ''));
    expect(insight.counterEvidence?.map(({ evidence }) => evidence.excerpt?.replace(/\.$/, '')))
      .toEqual([negative.replace(/\.$/, '')]);
    const unrelated = makePaper(2, contextText.replace('Adult volunteers', 'School students') + 'Findings: ' + negative);
    expect(evaluate([first, unrelated]).analysis.insights.some(item => item.title.includes('conflicting'))).toBe(false);
    const agreeing = makePaper(2, contextText + 'Findings: ' + positive);
    expect(evaluate([first, agreeing]).analysis.insights.some(item => item.kind === 'agreement')).toBe(true);
  });

  it('rejects untrusted and fabricated evidence, preserves reviewed exclusions, and accepts matching licensed sections', () => {
    const excerpt = 'We measured heat with calibrated sensors.';
    const base = makePaper(1, excerpt);
    const source = base.providerRecords[0];
    const evidence: EvidenceRecord = {
      id: 'rejected', paperId: base.id, doi: base.doi, provider: source.provider,
      providerRecordId: source.providerId ?? undefined, sourceUrl: source.recordUrl, section: 'Abstract', locator: 'Abstract',
      excerpt, claimType: 'Methodology', accessLevel: 'abstract', validationStatus: 'rejected',
    };
    const fake = { ...evidence, id: 'fake', claimType: 'Findings', excerpt: 'We proved treatment efficacy in 900 participants.',
      validationStatus: 'source_linked' as const };
    const untrusted = { ...makePaper(2, 'Sample size: 999.'), providerRecords: [
      { ...source, abstract: 'Sample size: 999.', doi: null, recordUrl: 'javascript:alert(1)', landingPageUrl: null },
    ] };
    const paper = { ...base, pmcid: 'PMC123' };
    const document: OpenText = { pmcid: 'PMC123', sourceUrl: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC123/',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/', retrievedAt: FIXED_NOW,
      sections: [{ title: 'Methods', text: 'Sample size: 42. Data collection: Structured observations.' }] };
    const { analysis } = evaluate([paper, untrusted], [evidence, fake], { [paper.id]: document });
    expect(analysis.profiles[0]).toMatchObject({ coverage: 'licensed_sections',
      cells: { sampleSize: { state: 'reported', value: '42' }, methodology: { state: 'not_reported' }, findings: { state: 'not_reported' } } });
    expect(analysis.profiles[1].reportedCount).toBe(0);
    const mismatched = evaluate([paper], [], { [paper.id]: { ...document, pmcid: 'PMC124' } });
    expect(mismatched.analysis.profiles[0].cells.sampleSize.state).toBe('not_reported');
  });

  it('preserves competing statements from different retained snapshots', () => {
    const paper = makePaper(1, 'Sample size: 44.');
    paper.providerRecords.push({ ...paper.providerRecords[0], provider: 'openalex', abstract: 'Sample size: 48.' });
    const result = evaluate([paper]).analysis.profiles[0].cells.sampleSize;
    expect(result).toMatchObject({ state: 'unclear', citations: [
      { evidence: { excerpt: '44.' } }, { evidence: { excerpt: '48.' } },
    ] });
  });

  it('exports traceable reports safely and migrates both old and structured reports', () => {
    const paper = { ...makePaper(1, 'Sample size: 44.'), title: '=DANGEROUS()' };
    const { analysis } = evaluate([paper]);
    const csv = comparisonCsv(analysis);
    expect(csv).toContain("\"'=DANGEROUS()\"");
    expect(csv).toContain('https://example.org/record-1');
    const old = { id: 'older', title: 'Legacy', paperIds: [paper.id], summary: 'Original export', createdAt: FIXED_NOW };
    const saved = { ...old, id: 'newer', summary: csv, evidenceSignature: analysis.signature,
      view: { group: 'methods', showMissing: false, hiddenFields: ['design'] } };
    const decoded = migrateSession({ ...createSessionFromInput(DEFAULT_INPUT, FIXED_NOW),
      comparisons: [old, saved], activeComparisonId: saved.id });
    expect(decoded?.comparisons).toEqual([old, saved]);
    expect(decoded?.activeComparisonId).toBe(saved.id);
  });

  it('keeps the six-paper work bounded and measures a selected-corpus build', () => {
    const papers = Array.from({ length: 32 }, (_, index) => makePaper(index,
      contextText + 'Reported numerical result: ' + (88 + index % 4) + '%.'));
    const corpus = makeCorpus({ papers });
    const before = performance.now();
    const analysis = buildComparison({ corpus, evidence: [] }, papers.slice(0, 6));
    const elapsedMs = performance.now() - before;
    expect(analysis.profiles).toHaveLength(6);
    expect(analysis.numerical).toHaveLength(15);
    expect(analysis.numerical.every(pair => pair.directlyComparable)).toBe(true);
    console.info(JSON.stringify({ suite: 'Synthetic six-paper comparison workload', corpusPapers: papers.length,
      selectedPapers: analysis.profiles.length, fieldCells: Object.keys(analysis.profiles[0].cells).length * 6,
      pairs: analysis.numerical.length, localBuildMs: Number(elapsedMs.toFixed(1)) }));
  });
});
