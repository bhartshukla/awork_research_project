import { comparisonFields, comparisonStatus } from './comparisonSchema';
import type { ComparisonAnalysis } from './comparisonEngine';

function quotedCsv(value: string) {
  // A paper title or extract can contain spreadsheet formula syntax.
  const sanitized = /^(?:[\s\uFEFF]*[=+\-@]|[\t\r\n])/u.test(value) ? "'" + value : value;
  return '"' + sanitized.replace(/"/g, '""') + '"';
}

export function comparisonCsv(analysis: ComparisonAnalysis) {
  const rows: string[][] = [
    ['Paper ID', 'Paper title', 'DOI', 'Dimension', 'State', 'Reported value', 'Evidence ID', 'Evidence excerpt',
      'Source URL', 'Section', 'Locator', 'Provider', 'Provider record ID', 'Retrieved at', 'License', 'Publication identity'],
  ];
  for (const profile of analysis.profiles) for (const [key, label] of comparisonFields) {
    const cell = profile.cells[key];
    const prefix = [profile.paper.id, profile.paper.title, profile.paper.doi ?? '', label, comparisonStatus[cell.state],
      cell.state === 'reported' ? cell.value : cell.reason];
    if (!cell.citations.length) rows.push([...prefix, '', '', '', '', '', '', '', '', '', '']);
    for (const { evidence, publicationId } of cell.citations) rows.push([...prefix, evidence.id, evidence.excerpt ?? '',
      evidence.sourceUrl ?? '', evidence.section ?? '', evidence.locator ?? '', evidence.provider ?? '',
      evidence.providerRecordId ?? '', evidence.retrievedAt ?? '', evidence.licenseUrl ?? '', publicationId]);
  }
  rows.push([], ['Numerical compatibility', 'First paper ID', 'Second paper ID', 'Reason']);
  for (const pair of analysis.numerical) rows.push([
    pair.directlyComparable ? 'Comparable reported measurements' : 'Not directly comparable',
    ...pair.paperIds, pair.reasons.join(' / '),
  ]);
  rows.push([], ['Insight', 'Explanation', 'Evidence role', 'Paper ID', 'Evidence ID', 'Evidence excerpt', 'Source URL', 'Section', 'Locator']);
  for (const insight of analysis.insights) for (const [role, citations] of [
    ['Supporting context', insight.citations], ['Counter-evidence', insight.counterEvidence ?? []],
  ] as const) for (const { evidence } of citations) rows.push([
    insight.title, insight.text, role, evidence.paperId, evidence.id, evidence.excerpt ?? '', evidence.sourceUrl ?? '',
    evidence.section ?? '', evidence.locator ?? '',
  ]);
  return rows.map(row => row.map(quotedCsv).join(',')).join('\r\n');
}
