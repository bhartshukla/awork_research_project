import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';

const platformLinks = [
  { label: 'Platform', href: '#platform' },
  { label: 'Features', href: '#features' },
  { label: 'Workflow', href: '#workflow' },
  { label: 'For Researchers', href: '#researchers' },
  { label: 'FAQ', href: '#faq' },
];

const workspaceLinks = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Discover Papers', to: '/discover' },
  { label: 'Paper Library', to: '/library' },
  { label: 'Research Reports', to: '/reports' },
  { label: 'Settings', to: '/settings' },
];

const transparencyLinks = [
  { label: 'Source transparency', href: '#sources' },
  { label: 'AI transparency', href: '#ai' },
  { label: 'Guest workspace & data', href: '#privacy' },
  { label: 'Product limitations', href: '#limitations' },
  { label: 'Product previews', href: '#preview' },
];

export function LandingFooter() {
  return (
    <footer className="border-t border-[#E5EAF2] bg-white">
      <div className="mx-auto w-full max-w-[1200px] px-5 pb-8 pt-14 sm:px-8 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[1.35fr_0.8fr_0.8fr_1fr]">
          <div className="max-w-sm">
            <Link
              to="/"
              aria-label="AWORK.RE home"
              className="inline-flex min-h-11 items-center gap-2.5 rounded-md"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCE4F0] bg-[#F6F8FC]">
                <img src="/awork-logo.svg" alt="" className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-[18px] font-bold tracking-[-0.035em] text-[#101B35]">
                AWORK<span className="text-[#3867F5]">.RE</span>
              </span>
            </Link>
            <p className="mt-4 text-sm font-semibold leading-relaxed text-[#172033]">
              Research Smarter. Discover Deeper. Create Better.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#566277]">
              AI-Powered Academic Research &amp; Intelligence Workspace. Source-first by design,
              with honest limits and optional local AI.
            </p>
          </div>

          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#172033]">
              Platform
            </h2>
            <ul className="mt-4 space-y-2.5">
              {platformLinks.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="inline-flex min-h-7 items-center text-[13px] font-medium text-[#566277] transition-colors hover:text-[#2F5AD9]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#172033]">
              Workspace
            </h2>
            <ul className="mt-4 space-y-2.5">
              {workspaceLinks.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex min-h-7 items-center text-[13px] font-medium text-[#566277] transition-colors hover:text-[#2F5AD9]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#172033]">
              Transparency
            </h2>
            <ul className="mt-4 space-y-2.5">
              {transparencyLinks.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="inline-flex min-h-7 items-center text-[13px] font-medium text-[#566277] transition-colors hover:text-[#2F5AD9]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-[#E5EAF2] pt-6 text-xs text-[#566277] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} AWORK.RE. Academic research workspace.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p>No source. No unsupported factual claim.</p>
            <a
              href="#top"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md font-semibold text-[#2F5AD9] transition-colors hover:text-[#1F44B6]"
            >
              Back to top
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
