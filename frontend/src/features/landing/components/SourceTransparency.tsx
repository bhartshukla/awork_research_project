import {
  AlertTriangle,
  BookOpen,
  FileText,
  Link2,
  Quote,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { ACADEMIC_SOURCES } from '../content';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

const sourceIcons = [Search, BookOpen, FileText, FileText, Link2];

const transparencyPractices = [
  {
    title: 'Metadata is not evidence',
    text: 'A title, abstract, DOI, or citation count describes a paper. It does not prove that the paper’s full text was read or that it supports a particular claim.',
    icon: FileText,
  },
  {
    title: 'Partial failures stay visible',
    text: 'If a provider is rate-limited or fails, returned results can remain visible alongside a partial-provider notice. Gaps are not filled with invented records.',
    icon: AlertTriangle,
  },
  {
    title: 'Evidence links are conditional',
    text: 'Evidence Mode shows excerpts and claim links only when accessible evidence supports them. When support is insufficient, it says so instead of forcing an answer.',
    icon: ShieldCheck,
  },
  {
    title: 'Citations are metadata-derived',
    text: 'Citation and report references come from supplied or retrieved metadata. Missing fields are flagged rather than fabricated, and report references are labelled for what they are.',
    icon: Quote,
  },
];

export function SourceTransparency() {
  return (
    <section
      id="sources"
      aria-labelledby="sources-heading"
      className="scroll-mt-24 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <Reveal>
          <SectionHeading
            id="sources-heading"
            eyebrow="Source transparency"
            title="Every Research Claim Should Have a Source."
            description="AWORK.RE is designed around a simple discipline: show where information came from, separate metadata from evidence, and make gaps visible."
            align="center"
            className="mx-auto"
          />
        </Reveal>

        <Reveal delay={60}>
          <div className="relative mt-10 overflow-hidden rounded-2xl bg-[#101B35] p-7 text-white sm:p-9">
            <div
              aria-hidden="true"
              className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(92,131,255,0.24),transparent_68%)]"
            />
            <div className="relative grid gap-7 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#9BB5FF]">
                  Source-first principle
                </p>
                <p className="mt-3 text-balance text-2xl font-semibold leading-tight tracking-[-0.02em] text-white sm:text-[2rem]">
                  NO SOURCE. NO UNSUPPORTED FACTUAL CLAIM.
                </p>
              </div>
              <p className="text-sm leading-relaxed text-[#C9D4E8] lg:border-l lg:border-white/12 lg:pl-7">
                This is the standard the workspace is designed around. It does not make every output
                automatically correct. It means the product should show its basis, flag missing
                support, and never fabricate a DOI, author, URL, or citation to look complete.
              </p>
            </div>
          </div>
        </Reveal>

        <div className="mt-14 grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14">
          <Reveal>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2F5AD9]">
                Academic source ecosystem
              </p>
              <h3 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-[#172033]">
                Five external services, each with a defined role.
              </h3>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#566277]">
                Discovery draws on configured search providers. Unpaywall is used only as optional
                enrichment — not as a search provider in the Discovery selector.
              </p>

              <ul className="mt-6 space-y-2.5">
                {ACADEMIC_SOURCES.map((source, index) => {
                  const Icon = sourceIcons[index] ?? BookOpen;
                  return (
                    <li
                      key={source.name}
                      className="flex items-start gap-3 rounded-xl border border-[#E5EAF2] bg-white p-4 shadow-[0_10px_30px_-30px_rgba(16,27,53,0.38)]"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EDF3FF] text-[#3867F5]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <h4 className="text-sm font-semibold text-[#172033]">{source.name}</h4>
                          <span className="rounded-md border border-[#DCE4F0] bg-[#F8FAFD] px-2 py-0.5 text-[10px] font-medium leading-snug text-[#475467]">
                            {source.status}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#566277]">
                          {source.role}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={70}>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2F5AD9]">
                What transparency means in practice
              </p>
              <h3 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-[#172033]">
                What you can inspect — and what you should still check.
              </h3>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {transparencyPractices.map((item) => (
                  <article
                    key={item.title}
                    className="rounded-xl border border-[#E5EAF2] bg-[#F6F8FC] p-4"
                  >
                    <item.icon className="h-4 w-4 text-[#3867F5]" aria-hidden="true" />
                    <h4 className="mt-3 text-sm font-semibold text-[#172033]">{item.title}</h4>
                    <p className="mt-2 text-xs leading-relaxed text-[#566277]">{item.text}</p>
                  </article>
                ))}
              </div>

              <div className="mt-4 rounded-xl border border-[#D3DFF2] bg-[#EDF3FF]/70 p-4 text-xs leading-relaxed text-[#3F4C61]">
                <span className="font-semibold text-[#172033]">Independent services:</span> OpenAlex,
                Semantic Scholar, Crossref, arXiv, and Unpaywall are external scholarly services.
                AWORK.RE is not affiliated with, sponsored by, or endorsed by them. A metadata record
                does not guarantee that full text is available, and provider coverage varies by
                discipline and query.
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
