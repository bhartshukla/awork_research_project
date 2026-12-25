import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { usePageMeta } from '../../hooks/usePageMeta';
import { LandingNavbar } from '../landing/components/LandingNavbar';
import { LandingFooter } from '../landing/components/LandingFooter';
import { POLICY_DOCUMENTS, type PolicyKind } from './policyContent';
import '../landing/landing.css';

const RELATED_LINKS: Record<PolicyKind, { label: string; to: string }[]> = {
  limitations: [
    { label: 'Privacy Information', to: '/privacy' },
    { label: 'Terms of Use', to: '/terms' },
  ],
  privacy: [
    { label: 'Research Limitations', to: '/research-limitations' },
    { label: 'Terms of Use', to: '/terms' },
  ],
  terms: [
    { label: 'Research Limitations', to: '/research-limitations' },
    { label: 'Privacy Information', to: '/privacy' },
  ],
};

export function PolicyPage({ kind }: { kind: PolicyKind }) {
  const doc = POLICY_DOCUMENTS[kind];

  usePageMeta({
    title: doc.metaTitle,
    description: doc.metaDescription,
    path: doc.path,
  });

  useEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [kind]);

  return (
    <div className="landing-page min-h-screen bg-[#F6F8FC] text-[#172033]">
      <a href="#main-content" className="landing-skip-link">
        Skip to main content
      </a>
      <LandingNavbar />

      <main id="main-content" tabIndex={-1} className="scroll-mt-[68px] outline-none">
        <section className="border-b border-[#E5EAF2] bg-white">
          <div className="mx-auto w-full max-w-[900px] px-5 pb-10 pt-12 sm:px-8 sm:pb-12 sm:pt-16 lg:pt-20">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2F5AD9]">
              {doc.eyebrow}
            </p>
            <h1 className="mt-3 text-balance text-[clamp(2rem,4.4vw,3rem)] font-semibold leading-[1.1] tracking-[-0.04em] text-[#101B35]">
              {doc.title}
            </h1>
            <p className="mt-5 max-w-3xl text-pretty text-[16px] leading-[1.75] text-[#475467]">
              {doc.intro}
            </p>
          </div>
        </section>

        <article className="mx-auto w-full max-w-[900px] px-5 py-10 sm:px-8 sm:py-14">
          <div className="rounded-2xl border border-[#DCE4F0] bg-white p-5 shadow-[0_22px_55px_-48px_rgba(16,27,53,0.5)] sm:p-8">
            <div className="space-y-8">
              {doc.sections.map((section, index) => (
                <section key={section.heading} aria-labelledby={`policy-section-${index}`}>
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EEF2FF] text-[11px] font-bold tabular-nums text-[#2F5AD9]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h2
                      id={`policy-section-${index}`}
                      className="text-[18px] font-semibold leading-snug tracking-[-0.02em] text-[#101B35]"
                    >
                      {section.heading}
                    </h2>
                  </div>
                  <div className="mt-3 space-y-3 pl-0 sm:pl-9">
                    {section.paragraphs?.map((paragraph) => (
                      <p key={paragraph} className="text-[14.5px] leading-relaxed text-[#475467]">
                        {paragraph}
                      </p>
                    ))}
                    {section.bullets && (
                      <ul className="space-y-2.5">
                        {section.bullets.map((bullet) => (
                          <li
                            key={bullet}
                            className="flex items-start gap-2.5 text-[14.5px] leading-relaxed text-[#475467]"
                          >
                            <ShieldCheck
                              className="mt-1 h-4 w-4 shrink-0 text-[#3867F5]"
                              aria-hidden="true"
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              ))}
            </div>

            <div className="mt-9 flex flex-col gap-4 border-t border-[#E5EAF2] pt-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
                {RELATED_LINKS[kind].map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="rounded-md text-[#2F5AD9] underline-offset-4 hover:underline"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
              <Link
                to="/research"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-lg bg-[#3867F5] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2F5AD9] sm:self-auto"
              >
                Start Research
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </article>
      </main>

      <LandingFooter />
    </div>
  );
}
