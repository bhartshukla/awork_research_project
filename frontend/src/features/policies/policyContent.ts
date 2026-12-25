export interface PolicySection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface PolicyDocument {
  path: string;
  eyebrow: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  sections: PolicySection[];
}

export const RESEARCH_LIMITATIONS: PolicyDocument = {
  path: '/research-limitations',
  eyebrow: 'Research limitations',
  title: 'What AWORK.RE can — and cannot — tell you.',
  metaTitle: 'Research Limitations — AWORK.RE',
  metaDescription:
    'Understand the scope, coverage, access-level and interpretation limits of AWORK.RE evidence-backed research intelligence.',
  intro:
    'AWORK.RE is an early-stage research intelligence aid. It helps you inspect retrieved literature, author-reported evidence and potential directions. It does not replace reading source papers, systematic review methods, peer review or guidance from supervisors and domain experts.',
  sections: [
    {
      heading: 'Findings describe only the retrieved corpus',
      paragraphs: [
        'Every candidate gap is labelled “Potential gap in the retrieved literature”. It describes only the records retrieved for that analysis, not the whole of published research.',
        'A missing topic in retrieved results does not prove that research does not exist globally. Absence from a bounded corpus is never treated as proof of global absence.',
      ],
    },
    {
      heading: 'Retrieval coverage varies',
      paragraphs: [
        'Results depend on the sources available to the deployment, the query wording, optional filters and source availability at the time of the request. Partial source failures are shown in the report.',
        'The public workflow is bounded by design. By default it analyses up to 25 unique papers per request, and you can choose a lower limit. Rate limits and temporary session lifetimes also apply.',
      ],
    },
    {
      heading: 'Access levels are not interchangeable',
      bullets: [
        'Metadata-only records supply fields such as title, authors, venue and identifiers. They do not produce excerpt-based findings.',
        'Abstract-level analysis uses the author-written summary provided by a source. It is not a full-text analysis.',
        'Full-text analysis is claimed only when legally accessible open-access content was actually retrieved and parsed. Paywalled content is never bypassed.',
      ],
    },
    {
      heading: 'Extraction and inference have limits',
      paragraphs: [
        'Limitation and future-work excerpts are extracted from accessible text and kept with provenance. Extraction can miss context, and deterministic themes or classifications can be imperfect.',
        'Optional internal AI assistance is disabled for public analyses by default. If enabled by a deployment, it is constrained to the retrieved evidence and remains a suggestion rather than proof. Potential gaps and research questions are candidates for investigation.',
      ],
    },
    {
      heading: 'No guarantee of novelty, accuracy or completeness',
      paragraphs: [
        'AWORK.RE does not guarantee that a candidate gap is novel, publishable, complete or suitable for a thesis, grant or paper. It does not guarantee that a suggested research question is original or well-formed.',
        'Verify every finding against the cited papers and a wider literature search before relying on it.',
      ],
    },
    {
      heading: 'Temporary sessions and exports',
      paragraphs: [
        'Analyses run as temporary sessions. Results expire automatically after a short lifetime (30 minutes by default) and may become unavailable earlier if the session is cleared or the service is restarted. Download or print the report before the session expires.',
      ],
    },
    {
      heading: 'Responsible use',
      bullets: [
        'Do not submit confidential, personal or sensitive information to the public workflow.',
        'Temporary sessions are not a promise of anonymity.',
        'Follow your institution’s academic integrity rules and cite the original source papers you rely on.',
      ],
    },
  ],
};

export const PRIVACY_POLICY: PolicyDocument = {
  path: '/privacy',
  eyebrow: 'Privacy information',
  title: 'How the public research workflow handles information.',
  metaTitle: 'Privacy Information — AWORK.RE',
  metaDescription:
    'How AWORK.RE handles research topics, temporary sessions, exports, rate limiting and third-party requests in its public workflow.',
  intro:
    'AWORK.RE has no registration, login, profile, saved workspace or account dashboard. This page explains, in plain language, what the public research workflow sends, keeps temporarily and does not store.',
  sections: [
    {
      heading: 'Information you enter',
      paragraphs: [
        'When you start an analysis, you enter a research topic and may optionally add a research question, discipline, keywords, publication year range, a maximum paper count and a full-text preference. These fields are sent to the AWORK.RE backend to run the analysis.',
        'The backend sends search terms derived from your request to the configured academic sources so it can retrieve literature. Those third-party services process requests under their own terms and privacy practices.',
        'Do not submit confidential, personal or sensitive information. Your topic may reveal what you are researching.',
      ],
    },
    {
      heading: 'No account or saved workspace',
      paragraphs: [
        'You do not create an account and we do not ask for your name or email address. Public analyses are not saved to an account, profile or workspace.',
      ],
    },
    {
      heading: 'Temporary session handling',
      paragraphs: [
        'Each analysis runs as a temporary job protected by a random session token. The token is kept in your browser tab’s session storage so a refresh can reattach to the same analysis, and it is cleared when the tab session ends or you start a different analysis.',
        'Analysis results are retained temporarily on the service and expire automatically — 30 minutes by default. Export downloads are generated directly from the analysis result when you request them. There is no account or saved profile to delete.',
      ],
    },
    {
      heading: 'Rate limiting, security and operation',
      paragraphs: [
        'The public endpoints are rate limited and bounded to protect the shared service. Applying limits requires processing a temporary client identifier derived from the request, such as connection or forwarded address information. Basic request metadata may also be processed to secure the service and diagnose errors.',
        'Do not treat temporary sessions as anonymous.',
      ],
    },
    {
      heading: 'Cookies, analytics and advertising',
      paragraphs: [
        'This public frontend does not set advertising cookies and does not include third-party analytics or advertising scripts. It uses browser session storage for the temporary research session described above. Student and research data are not sold.',
        'The interface loads the Arimo typeface from Google Fonts, which may receive standard request information such as your IP address when your browser fetches the font.',
      ],
    },
    {
      heading: 'External links and exported reports',
      paragraphs: [
        'Paper titles, DOI links and source links open third-party websites. Those sites have their own privacy practices. Reports you download or print are created for you to keep and are not sent anywhere by AWORK.RE beyond the export request.',
      ],
    },
    {
      heading: 'Research limitations',
      paragraphs: [
        'Read the Research Limitations page for the boundaries that apply to findings, coverage and verification. It forms part of how this service should be understood and used.',
      ],
    },
  ],
};

export const TERMS_OF_USE: PolicyDocument = {
  path: '/terms',
  eyebrow: 'Terms of use',
  title: 'Terms for using the public AWORK.RE service.',
  metaTitle: 'Terms of Use — AWORK.RE',
  metaDescription:
    'Terms of use for AWORK.RE public academic research intelligence, including acceptable use, evidence limits and third-party sources.',
  intro:
    'These terms describe how the public AWORK.RE implementation works. By using the service, you agree to use it responsibly and to verify its outputs before relying on them. This page is a plain-language product notice, not formal legal advice.',
  sections: [
    {
      heading: 'What the service is',
      paragraphs: [
        'AWORK.RE is a public, account-free academic research intelligence tool built around evidence-backed research gap discovery. It retrieves academic metadata and accessible content, extracts author-reported evidence, presents potential gaps in the retrieved literature and suggests evidence-linked research questions.',
        'It is not a generic AI chatbot, paper-writing service, project management dashboard or substitute for academic supervision, peer review or reading the source papers.',
      ],
    },
    {
      heading: 'Evidence and output limits',
      paragraphs: [
        'Outputs are derived from retrieved records and accessible excerpts, but retrieval coverage, metadata quality, extraction accuracy and interpretation vary. Candidate gaps and research questions are potential directions for investigation, not proof of novelty, absence of prior work or publication potential.',
        'References and links are built from retrieved metadata. Always open and verify the cited sources yourself; source metadata and availability can change.',
      ],
    },
    {
      heading: 'Acceptable use',
      bullets: [
        'Do not use the service for unlawful purposes, harassment or misuse of third-party scholarly services.',
        'Do not attempt to bypass rate limits, session protections or access controls, or overload the service.',
        'Do not submit confidential, personal or sensitive information.',
        'Do not represent generated candidate gaps, questions or excerpts as a complete systematic review or as guarantees of research novelty.',
      ],
    },
    {
      heading: 'Availability and temporary sessions',
      paragraphs: [
        'The service is rate limited and bounded. Analyses run in temporary sessions that expire automatically (30 minutes by default), and the service may be unavailable, change or be withdrawn without notice. Export any report you want to keep before the session expires.',
      ],
    },
    {
      heading: 'Third-party sources and intellectual property',
      paragraphs: [
        'Retrieved papers, metadata, abstracts, full texts, trademarks and provider services belong to their respective authors, publishers, repositories and service operators. Your use of linked material must respect their terms and licences. AWORK.RE does not bypass paywalls or grant rights to third-party content.',
        'Reports and exports generated for you are provided for your research exploration. Cite the original source works you use.',
      ],
    },
    {
      heading: 'No warranties; verify before relying',
      paragraphs: [
        'The service is provided on an “as available” and “as is” basis for research exploration. AWORK.RE does not warrant that results are complete, accurate, current, novel or fit for a particular purpose. You remain responsible for evaluating findings against the cited papers and a wider literature search, and for how you use them.',
      ],
    },
    {
      heading: 'Related information',
      paragraphs: [
        'Read the Privacy Information page for data handling and the Research Limitations page for coverage, access-level and interpretation limits. Start a research analysis only when you understand and accept those limits.',
      ],
    },
  ],
};

export const POLICY_DOCUMENTS = {
  limitations: RESEARCH_LIMITATIONS,
  privacy: PRIVACY_POLICY,
  terms: TERMS_OF_USE,
} as const;

export type PolicyKind = keyof typeof POLICY_DOCUMENTS;
