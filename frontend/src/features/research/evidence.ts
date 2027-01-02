import { topicPapers } from './session/topicResults';
import { createEvidenceContext, sourceSectionMarkers } from './gapEvidence';
import { buildResearchGaps } from './gapReasoning';
import { externalUrl } from './components/analysisHelpers';
import { evidenceTerms } from './evidenceRelationships';
import type {
  CorpusPaper, EvidenceRecord, OpenText, PaperIntelligenceRecord, QueryPlan, ResearchCorpus,
} from './session/types';

export const COMPARISON_FIELDS = [
  'Research objective', 'Research question', 'Methodology', 'Study design',
  'Dataset', 'Population', 'Sample size', 'Geography', 'Variables', 'Tools',
  'Findings', 'Conclusion', 'Research contributions', 'Limitations', 'Future work', 'Year', 'Venue',
] as const;

const patterns: Record<string, RegExp> = {
  'Research objective': /\b(?:we (?:aimed|sought|set out) to|(?:our|the) (?:aim|objective|purpose) (?:is|was)|(?:aim|objective|purpose) of (?:this|the) study|this (?:study|research|paper) (?:aims?|seeks?))\b/i,
  'Research problem': /\b(?:the problem addressed|this study addresses)\b/i,
  'Research question': /\b(?:research questions?|we asked whether)\b/i,
  'Background': /^(?:background|introduction)\s*:/i,
  'Theoretical framework': /\b(?:theoretical framework|grounded in .* theory)\b/i,
  'Methodology': /\b(?:we (?:used|applied|conducted|performed|adopted|employed|evaluat(?:e|ed)|trained|compar(?:e|ed)|benchmark(?:ed)?|measur(?:e|ed))|(?:this|the present) study (?:evaluates|benchmarks|measures|compares)|(?:was|were) (?:used to|trained on|collected from|evaluated using|analy[sz]ed using|estimated using|benchmarked on)|(?:using|based on) (?:a |an )?(?:survey|interviews?|regression|random forest|machine learning|deep learning))\b/i,
  'Study design': /\b(?:cross-sectional|case-control|cohort study|randomi[sz]ed (?:controlled )?trial|longitudinal study|systematic review|meta-analysis)\b/i,
  'Dataset': /\b(?:data ?sets?|data (?:were|was) obtained from)\b/i,
  'Population': /\b(?:participants?|respondents?|patients?|study population)\b/i,
  'Sample size': /\b(?:n\s*=\s*\d+|sample (?:size )?of \d|\d[\d,.]*\s+(?:participants|patients|respondents|subjects))\b/i,
  'Geography': /\b(?:geograph(?:ic|ical)|study (?:site|location)|conducted in|recruited in)\b/i,
  'Variables': /\b(?:dependent variables?|independent variables?|covariates?|primary outcome)\b/i,
  'Tools': /\b(?:software|toolkit|framework version|SPSS|PyTorch|TensorFlow|Stata)\b/i,
  'Data collection': /\b(?:data (?:were|was) collected|questionnaires?|interviews?)\b/i,
  'Analysis techniques': /\b(?:regression analysis|statistical analysis|thematic analysis|variance analysis)\b/i,
  'Findings': /\b(?:we found|our findings|(?:the |our )?results? (?:show(?:ed|s)?|indicat(?:e|ed|es)|suggest(?:ed|s)?|demonstrat(?:e|ed|es))|(?:was|were) (?:not )?associated with|(?:achiev(?:es|ed)|reduc(?:es|ed)|improv(?:es|ed)) (?:a |an |up to )?\d+(?:\.\d+)?\s*(?:%|ms|seconds?|fold|×))(?=\W|$)/i,
  'Conclusion': /\b(?:in conclusion|conclusions?\s*:|we conclude)\b/i,
  'Research contributions': /\b(?:our (?:main |primary )?contributions? (?:is|are|include)|we (?:introduce|release|present) (?:a |an |the )?(?:new |novel |open[- ]source )?(?:benchmarks?|datasets?|methods?|frameworks?|tools?))\b/i,
  'Limitations': /\b(?:(?:this|our|the present) (?:study|review|analysis|work) (?:has|had|was subject to) (?:[\w-]+ ){0,4}limitations?|(?:our|this|the present) (?:study|review|analysis|work) (?:is|was) limited|limitations? (?:of (?:our|this|the present) (?:study|review|analysis)|include)|(?:a|one|the main) limitation (?:of (?:our|this) study )?(?:is|was))\b/i,
  'Future work': /\b(?:(?:future|further|additional|more) (?:research|testing|work|evaluation|validation|studies|investigations?) (?:should|could|may|is needed|are needed|is required|are required|is warranted|are warranted)|(?:future|further) (?:research|work|studies) (?:will|must) (?:investigate|examine|evaluate|address)|(?:a )?(?:more detailed|better) understanding of [^.!?]{12,110} (?:is|are) (?:needed|required))\b/i,
  'Open question': /\b(?:little is known about|remains? (?:largely |relatively )?(?:unknown|unclear|unexplored|understudied|uncertain|unresolved)|(?:there is|there remains) (?:a )?(?:lack|shortage) of (?:(?:direct|empirical|robust|consistent) )?(?:evidence|research|studies)|(?:has|have) yet to be (?:evaluated|examined|investigated|established)|(?:evidence|data) (?:is|are|remains?) (?:limited|scarce|inconclusive|mixed) (?:on|for|regarding|about)|(?:whether|how) [^.!?]{8,125} remains? (?:an open question|to be determined))\b/i,
};

const multilingualSignals: Record<string, RegExp> = {
  'Research objective': /(?:el objetivo de (?:este|nuestro) estudio|l’objectif de cette étude|l'objectif de cette étude)/iu,
  'Methodology': /(?:se (?:utilizó|utilizaron|realizó|realizaron|analizaron)|nous avons (?:utilisé|mené|comparé|évalué|mesuré))/iu,
  'Findings': /(?:los resultados (?:muestran|mostraron|indican)|les résultats (?:montrent|indiquent|suggèrent))/iu,
  'Limitations': /(?:las limitaciones de (?:este|nuestro) estudio incluyen|una limitación (?:es|fue)|une limite de cette étude (?:est|était))/iu,
  'Future work': /(?:se necesitan más (?:estudios|investigaciones)|des études supplémentaires sont nécessaires)/iu,
};

const explicitGap = {
  Limitations: /\b(?:this (?:study|analysis|review) (?:is on|used|was conducted at) (?:a )?laboratory scale|(?:we|(?:our|this|the present) (?:study|review|analysis|evaluation|benchmark)) (?:did not|could not|does not) (?:include|examine|evaluate|assess|account for|measure|quantify|record|monitor|validate|test))\b/i,
  'Future work': /\b(?:(?:future directions|future perspectives|future research priorities) include|(?:requires?|needs?) (?:additional|further|future) (?:validation|evaluation|testing)|(?:there is a need|we need) to (?:critically )?(?:investigate|validate|examine|quantify|evaluate|assess))\b/i,
  'Open question': /\b(?:uncertaint(?:y|ies) (?:about|persist regarding|remain regarding)|(?:most|previous|existing) studies (?:are |were )?limited to|(?:little|limited) attention (?:has been|was) (?:given|paid) to|(?:has|have) received limited attention|(?:there are|evidence points to) knowledge gaps? (?:on|in|about|regarding)|(?:the review|this study) (?:highlights?|identifies?) (?:key |multifaceted |major )?challenges in)\b/i,
};

const gapSectionSignals: Record<string, RegExp> = {
  Findings: /\b(?:is|are|was|were|had|found|showed|indicated|observed|increased|decreased|improved|declined|reported|rose|fell|remained|differed|identified|achieved|outperformed|predicted|correlated|measured)\b|\bp\s*[:<=>]/i,
  Limitations: /\b(?:limit(?:ed|ation|ations)?|restrict\w*|exclude\w*|underrepresent\w*|only|lack\w*|bias\w*|(?:could|may|might|did) not|small sample|single (?:site|cent(?:er|re)))\b/i,
  'Future work': /\b(?:should|could|recommend\w*|needed|required|warrant\w*|remain\w*|would benefit)\b/i,
};

export function selectComparisonPapers(papers: CorpusPaper[], evidence: EvidenceRecord[], _plan?: QueryPlan, limit = 2) {
  const claimTypes = ['Methodology', 'Findings', 'Author-reported limitation'];
  const fields = new Map<string, Set<string>>();
  const comparableFields = new Map<string, Map<string, Set<string>>>();
  for (const item of evidence) {
    if (!externalUrl(item.sourceUrl) || !item.excerpt || item.validationStatus === 'rejected') continue;
    if (claimTypes.includes(item.claimType)) {
      const reported = fields.get(item.paperId) ?? new Set<string>();
      reported.add(item.claimType);
      fields.set(item.paperId, reported);
    }
    if (!['Research objective', 'Study design', 'Methodology', 'Population', 'Dataset'].includes(item.claimType)) continue;
    const scope = comparableFields.get(item.paperId) ?? new Map<string, Set<string>>();
    scope.set(item.claimType, new Set([...(scope.get(item.claimType) ?? []), ...evidenceTerms(item.excerpt)]));
    comparableFields.set(item.paperId, scope);
  }
  const titles = new Set<string>();
  const ranked = papers.map((paper) => ({
    paper, reported: fields.get(paper.id) ?? new Set<string>(),
    score: paper.relevance.score + 5 * (fields.get(paper.id)?.size ?? 0),
  })).sort((a, b) => b.score - a.score).filter(({ paper }) => {
    const title = paper.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if (titles.has(title)) return false;
    titles.add(title);
    return true;
  });
  const linked = ranked.filter(({ reported }) => reported.size > 0);
  const [first, ...others] = linked.length >= limit ? linked : ranked;
  if (!first) return [];
  const shared = (item: typeof first) => {
    const fieldCoverage = claimTypes.filter((field) => first.reported.has(field) && item.reported.has(field)).length;
    const scope = comparableFields.get(item.paper.id);
    const firstScope = comparableFields.get(first.paper.id);
    let sharedScope = 0;
    for (const [field, terms] of firstScope ?? []) {
      const alternatives = scope?.get(field);
      if (alternatives && [...terms].filter((term) => alternatives.has(term)).length >= 2) sharedScope++;
    }
    return fieldCoverage + sharedScope * 2;
  };
  others.sort((a, b) => b.score + 4 * shared(b) - a.score - 4 * shared(a));
  return [first, ...others].slice(0, limit).map(({ paper }) => paper);
}

export function isHeadingFragment(excerpt: string | null): boolean {
  return /^(?:abstract\s+\d|\d+(?:\.\d+)*[.\s]+(?:abstract|results|findings|methods|discussion|introduction|conclusions?)\b)/i
    .test(excerpt?.trim() ?? '');
}

function abstractSentences(abstract: string) {
  const markers = [...abstract.matchAll(sourceSectionMarkers)];
  const regions = markers.map((marker, index) => ({
    label: marker[1],
    body: abstract.slice(marker.index + marker[0].length, markers[index + 1]?.index ?? abstract.length),
  }));
  regions.unshift({ label: '', body: abstract.slice(0, markers[0]?.index ?? abstract.length) });
  const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
  return regions.flatMap(({ label, body }) =>
    [...segmenter.segment(body)].map(({ segment }) => ({ label, excerpt: segment.trim() }))
      .filter(({ excerpt }) => excerpt.length >= 24 && excerpt.length <= 1100
        && !isHeadingFragment(excerpt))
  );
}

export function selectTopicExcerpt(abstract: string, plan: QueryPlan | undefined): string {
  const normalize = (value: string) => value.toLocaleLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const concepts = (plan?.concepts ?? []).filter(({ source }) => source === 'topic');
  const variants = concepts.map(({ term }) => [term, ...(plan?.synonyms[term] ?? [])].map(normalize).filter(Boolean));
  const candidates = abstractSentences(abstract);
  let best: string | undefined;
  let bestScore = -1;
  for (const { excerpt, label } of candidates) {
    const normalized = ` ${normalize(excerpt)} `;
    const matched = variants.filter((values) => values.some((value) =>
      normalized.includes(` ${value} `) || normalized.includes(` ${value}s `))).length;
    const relevantSection = sectionMatches('Findings', label) || sectionMatches('Conclusion', label) ? 1 : 0;
    const score = matched * 3 + relevantSection;
    if (score > bestScore) {
      best = excerpt;
      bestScore = score;
    }
  }
  return best ?? abstract;
}

function sectionMatches(field: string, label: string): boolean {
  const name = label.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  if (!name) return false;
  if (field === 'Limitations' && /\b(?:limitations?|caveats?)\b/.test(name) && !/\b(?:strengths?|discussion|future)\b/.test(name)) return true;
  if (field === 'Future work' && /^(?:(?:directions?|recommendations?) for (?:future|further) research|(?:future|further) (?:work|studies|research|directions))\b/.test(name)) return true;
  const fieldBySection: Record<string, string> = {
    objective: 'Research objective', aims: 'Research objective', results: 'Findings',
    methods: 'Methodology', 'materials and methods': 'Methodology',
    limitation: 'Limitations', 'future research': 'Future work',
    conclusions: 'Conclusion', introduction: 'Background',
    objetivo: 'Research objective', objetivos: 'Research objective', objectif: 'Research objective', objectifs: 'Research objective',
    metodos: 'Methodology', methodes: 'Methodology', resultados: 'Findings', resultats: 'Findings', conclusiones: 'Conclusion',
  };
  return (fieldBySection[name] ?? name).toLowerCase() === field.toLowerCase();
}

export function analyzeCorpus(corpus: ResearchCorpus, openTexts: Record<string, OpenText> = {}) {
  const evidence: EvidenceRecord[] = [];
  const paperIntelligence: PaperIntelligenceRecord[] = [];
  const context = createEvidenceContext(corpus, openTexts);
  const { families } = context;
  for (const paper of topicPapers(corpus)) {
    const profile: PaperIntelligenceRecord = { paperId: paper.id, fields: {}, evidenceIds: [] };
    paperIntelligence.push(profile);
    const exactProvider = paper.abstract ? paper.providerRecords.find((record) => record.abstract === paper.abstract) : undefined;
    const truncatedProvider = !exactProvider && paper.abstract ? paper.providerRecords.find((record) =>
      record.abstract?.endsWith('…') && record.abstract.length >= 1_150 &&
      paper.abstract?.startsWith(record.abstract.slice(0, -1))) : undefined;
    const provider = exactProvider ?? truncatedProvider;
    const attestedPrefix = truncatedProvider?.abstract?.slice(0, -1);
    const sentenceBoundaries = attestedPrefix ? [...attestedPrefix.matchAll(/[.!?](?=\s|$)/g)] : [];
    const completeSentence = sentenceBoundaries[sentenceBoundaries.length - 1]?.index;
    const abstract = exactProvider ? paper.abstract : completeSentence === undefined ? null :
      attestedPrefix?.slice(0, completeSentence + 1);
    const abstractUrl = [provider?.landingPageUrl, provider?.recordUrl, provider?.doi && `https://doi.org/${provider.doi}`]
      .map(externalUrl).find(Boolean);
    const openText = context.validatedDocuments.get(paper.id);
    const sources = [
      ...(abstract && provider && abstractUrl ? [{
        text: abstract, title: 'Abstract', url: abstractUrl, provider: provider.provider,
        sourceId: provider.providerId ?? provider.doi ?? undefined, retrievedAt: provider.retrievedAt,
        accessLevel: 'abstract' as const, licenseUrl: undefined,
      }] : []),
      ...(openText?.sections.map(({ title, text }) => ({
        text, title, url: openText.sourceUrl,
        provider: openText.sourceUrl.startsWith('https://pmc.ncbi.nlm.nih.gov/') ? 'pubmed_central' : 'europe_pmc',
        sourceId: openText.pmcid, retrievedAt: openText.retrievedAt,
        accessLevel: 'partial' as const, licenseUrl: openText.licenseUrl,
      })) ?? []),
    ];
    const sentences = sources.flatMap((source) =>
      abstractSentences(source.text).map((item) => ({ ...source, ...item }))
    );
    for (const [field, pattern] of Object.entries(patterns)) {
      const maximum = field === 'Limitations' || field === 'Future work' ? 4 : 2;
      const matching = sentences.filter(({ excerpt, label, title }) => {
        if (pattern.test(excerpt) || multilingualSignals[field]?.test(excerpt)) return true;
        if (explicitGap[field as keyof typeof explicitGap]?.test(excerpt)) return true;
        return (sectionMatches(field, label) || sectionMatches(field, title)) &&
          (gapSectionSignals[field]?.test(excerpt) ?? true);
      });
      const hits = [
        ...matching.filter(({ accessLevel }) => accessLevel === 'abstract').slice(0, maximum),
        ...matching.filter(({ accessLevel }) => accessLevel === 'partial').slice(0, maximum),
      ];
      if (!hits.length) continue;
      profile.fields[field] = hits.map(({ excerpt }) => excerpt).join(' ');
      for (const [index, hit] of hits.entries()) {
        const { excerpt, label, provider, sourceId, retrievedAt, url, title, accessLevel, licenseUrl } = hit;
        const claimType = field === 'Limitations' ? 'Author-reported limitation'
          : field === 'Future work' ? 'Author-reported future direction'
          : field === 'Open question' ? 'Author-reported uncertainty' : field;
        const id = `${paper.id}:${field}:${index}`;
        evidence.push({
          id, paperId: paper.id, provider, doi: paper.doi,
          publicationFamilyId: families.get(paper.id),
          providerRecordId: sourceId, retrievedAt,
          sourceUrl: url, section: title, locator: label || title, excerpt, licenseUrl,
          accessLevel, claimType, validationStatus: url ? 'source_linked' : 'retrieved',
        });
        profile.evidenceIds.push(id);
      }
    }
  }
  return { evidence, paperIntelligence, gaps: buildResearchGaps(context, evidence) };
}
