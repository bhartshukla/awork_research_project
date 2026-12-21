import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';

const exploreLinks = [
  { label: 'Platform', href: '#platform' },
  { label: 'Research Intelligence', href: '#research-intelligence' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Academic Sources', href: '#sources' },
  { label: 'FAQ', href: '#faq' },
];

const workspaceLinks = [
  { label: 'Open Workspace', to: '/dashboard' },
  { label: 'Research Gap Explorer', to: '/gap-explorer' },
];

export function LandingFooter() {
  return (
    <footer className="border-t border-[#E5EAF2] bg-white">
      <div className="mx-auto w-full max-w-[1200px] px-5 pb-8 pt-14 sm:px-8 lg:px-10">
        <div className="grid gap-10 md:grid-cols-[1.4fr_0.8fr_0.8fr] lg:gap-16">
          <div className="max-w-md">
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
            <p className="mt-4 text-sm leading-relaxed text-[#566277]">
              An academic research intelligence platform for discovering literature, understanding
              evidence and developing research directions.
            </p>
            <p className="mt-4 text-[13px] font-semibold text-[#172033]">
              No source. No unsupported factual claim.
            </p>
          </div>

          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#172033]">
              Explore
            </h2>
            <ul className="mt-4 space-y-2.5">
              {exploreLinks.map((item) => (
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
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-[#E5EAF2] pt-6 text-xs text-[#566277] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} AWORK.RE. Academic research intelligence platform.</p>
          <a
            href="#top"
            className="inline-flex min-h-9 items-center gap-1.5 self-start rounded-md font-semibold text-[#2F5AD9] transition-colors hover:text-[#1F44B6] sm:self-auto"
          >
            Back to top
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
