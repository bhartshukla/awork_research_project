import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Scale,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { LandingNavbar } from '../components/LandingNavbar';
import { LandingFooter } from '../components/LandingFooter';
import { AUDIENCES, TRANSPARENCY_PRINCIPLES } from '../content';
import '../landing.css';

export interface InfoBlock {
  heading: string;
  paragraphs?: string | string[];
  bullets?: string[];
}

function toParagraphs(value?: string | string[]): string[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

interface PublicInfoPageProps {
  eyebrow: string;
  title: string;
  intro: string;
  blocks: InfoBlock[];
  ctaLabel?: string;
  ctaTo?: string;
}

export function PublicInfoPage({
  eyebrow,
  title,
  intro,
  blocks,
  ctaLabel = 'Explore Research',
  ctaTo = '/discover',
}: PublicInfoPageProps) {
  return (
    <div className="landing-page min-h-screen bg-[#F5F2E9] text-[#17251f]">
      <a href="#main-content" className="landing-skip-link">
        Skip to main content
      </a>
      <LandingNavbar />

      <main id="main-content" tabIndex={-1} className="scroll-mt-[68px] outline-none">
        <section className="border-b border-[#d8d0bd] bg-[#F5F2E9]">
          <div className="mx-auto w-full max-w-[1100px] px-5 pb-12 pt-14 sm:px-8 sm:pb-16 sm:pt-20">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1f5c4b]">
              {eyebrow}
            </p>
            <h1 className="mt-4 max-w-4xl text-balance text-[clamp(2rem,4.6vw,3.4rem)] font-semibold leading-[1.08] tracking-[-0.04em]">
              {title}
            </h1>
            <p className="mt-5 max-w-3xl text-pretty text-[16px] leading-[1.75] text-[#4b574e]">
              {intro}
            </p>
          </div>
        </section>

        <article className="mx-auto w-full max-w-[1100px] px-5 py-12 sm:px-8 sm:py-16">
          <div className="space-y-12">
            {blocks.map((block, index) => (
              <section key={block.heading} aria-labelledby={`about-block-${index}`}>
                <div className="grid gap-6 lg:grid-cols-[minmax(0,0.34fr)_minmax(0,1fr)] lg:gap-12">
                  <div>
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a6a35]">
                      {String(index + 1).padStart(2, '0')}
                    </p>
                    <h2
                      id={`about-block-${index}`}
                      className="mt-2 text-[22px] font-semibold leading-snug tracking-[-0.02em] sm:text-[26px]"
                    >
                      {block.heading}
                    </h2>
                  </div>
                  <div className="min-w-0">
                    {toParagraphs(block.paragraphs).map((paragraph) => (
                      <p
                        key={paragraph.slice(0, 48)}
                        className="mb-4 text-[15px] leading-[1.8] text-[#3f4b42]"
                      >
                        {paragraph}
                      </p>
                    ))}
                    {block.bullets && (
                      <ul className="space-y-3">
                        {block.bullets.map((bullet) => (
                          <li
                            key={bullet}
                            className="flex items-start gap-2.5 text-[14.5px] leading-relaxed text-[#3f4b42]"
                          >
                            <CheckCircle2
                              className="mt-1 h-4 w-4 shrink-0 text-[#1f5c4b]"
                              aria-hidden="true"
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </section>
            ))}
          </div>

          <div className="mt-14 grid gap-5 md:grid-cols-3">
            <div className="rounded-xl border border-[#d3c9b3] bg-white p-5">
              <ShieldCheck className="h-5 w-5 text-[#1f5c4b]" aria-hidden="true" />
              <h3 className="mt-3 text-sm font-semibold">Evidence stays attached</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#556157]">
                Excerpts, paper records, access levels and extraction details remain visible as you
                move through a report.
              </p>
            </div>
            <div className="rounded-xl border border-[#d3c9b3] bg-white p-5">
              <Scale className="h-5 w-5 text-[#8a6a35]" aria-hidden="true" />
              <h3 className="mt-3 text-sm font-semibold">Limits are explicit</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#556157]">
                Potential gaps are labelled as corpus-scoped candidates, and missing evidence is
                disclosed rather than filled in.
              </p>
            </div>
            <div className="rounded-xl border border-[#d3c9b3] bg-white p-5">
              <ShieldAlert className="h-5 w-5 text-[#1f5c4b]" aria-hidden="true" />
              <h3 className="mt-3 text-sm font-semibold">No fabricated results</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#556157]">
                References and excerpts come from retrieved records. Failed or partial sources are
                shown as such.
              </p>
            </div>
          </div>

          <div className="mt-12 rounded-2xl border border-[#1f5c4b] bg-[#17251f] p-6 text-white sm:p-8">
            <h2 className="text-xl font-semibold tracking-[-0.02em] sm:text-2xl">
              Put the evidence model to work
            </h2>
            <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-[#d7e0d8]">
              Search real literature, inspect the retrieved corpus and generate a report whose
              claims remain tied to sources and stated limits.
            </p>
            <Link
              to={ctaTo}
              className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#F5F2E9] px-4 text-sm font-semibold text-[#17251f] transition-colors hover:bg-[#e9e2d2]"
            >
              {ctaLabel}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </article>

        <section className="border-t border-[#d8d0bd] bg-white">
          <div className="mx-auto w-full max-w-[1100px] px-5 py-12 sm:px-8 sm:py-16">
            <h2 className="text-[24px] font-semibold tracking-[-0.03em] sm:text-[30px]">
              Built for the people who need to trace a claim
            </h2>
            <div className="mt-7 grid gap-5 md:grid-cols-3">
              {AUDIENCES.map((audience) => (
                <div
                  key={audience.title}
                  className="rounded-xl border border-[#d8d0bd] bg-[#FBF8F0] p-5"
                >
                  <h3 className="text-[16px] font-semibold">{audience.title}</h3>
                  <p className="mt-1 text-[13px] font-medium text-[#1f5c4b]">
                    {audience.subtitle}
                  </p>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[#4b574e]">
                    {audience.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div>
                <h3 className="text-[18px] font-semibold">Transparency commitments</h3>
                <ul className="mt-4 space-y-3">
                  {TRANSPARENCY_PRINCIPLES.slice(0, 4).map((principle) => (
                    <li
                      key={principle.title}
                      className="border-b border-dotted border-[#c9bfaa] pb-3"
                    >
                      <p className="text-[14px] font-semibold">{principle.title}</p>
                      <p className="mt-1 text-[13px] leading-relaxed text-[#556157]">
                        {principle.description}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-[#d8d0bd] bg-white p-5">
                <h3 className="text-[18px] font-semibold">Practical limits</h3>
                <ul className="mt-4 space-y-3 text-[14px] leading-relaxed text-[#3f4b42]">
                  <li>
                    <strong className="font-semibold">Corpus-scoped only.</strong> Findings describe
                    the records retrieved for a query, not all literature on a topic.
                  </li>
                  <li>
                    <strong className="font-semibold">Not a guarantee.</strong> A potential gap is a
                    candidate for investigation, not proof that no work exists.
                  </li>
                  <li>
                    <strong className="font-semibold">Access matters.</strong> Metadata-only and
                    abstract-only records are labelled; excerpt-based findings require accessible
                    text.
                  </li>
                  <li>
                    <strong className="font-semibold">AI is optional.</strong> Optional assistance
                    is separated from deterministic evidence and does not replace verification.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}