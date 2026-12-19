import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';

const platformLinks = [
  { label: 'What you can do', href: '#platform' },
  { label: 'Product', href: '#product' },
  { label: 'Workflow', href: '#workflow' },
  { label: 'Sources', href: '#sources' },
  { label: 'FAQ', href: '#faq' },
];

const workspaceLinks = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Discover Papers', to: '/discover' },
  { label: 'Paper Library', to: '/library' },
  { label: 'Research Reports', to: '/reports' },
];

const transparencyLinks = [
  { label: 'Academic sources', href: '#sources' },
  { label: 'AI assistance', href: '#ai' },
  { label: 'Guest access & privacy', href: '#privacy' },
];

export function LandingFooter() {
  return (
    <footer className="border-t border-[#E5EAF2] bg-white">
      <div className="mx-auto w-full max-w-[1200px] px-5 pb-8 pt-14 sm:px-8 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_0.85fr_0.85fr_1fr]">
          <div className="max-w-sm">
            <Link
              to="/"
              aria-label="AWORK.RE home"
              className="inline-flex min-h-11 items-center gap-2.5 rounded-md"
            >
              <img src="/awork-logo.svg" alt="" className="h-7 w-7" aria-hidden="true" />
              <span className="text-[18px] font-bold tracking-[-0.035em] text-[#101B35]">
                AWORK<span className="text-[#3867F5]">.RE</span>
              </span>
            </Link>
            <p className="mt-4 text-sm font-semibold leading-relaxed text-[#172033]">
              Research Smarter. Discover Deeper. Create Better.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#566277]">
              An academic research workspace for discovering literature, understanding papers,
              organizing sources and preparing structured drafts.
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
