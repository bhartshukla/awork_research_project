import { Link, useLocation } from 'react-router-dom';

const EXPLORE_LINKS = [
  { label: 'Research Intelligence', href: '#product' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Research Capabilities', href: '#capabilities' },
  { label: 'Academic Sources', href: '#sources' },
];

const PLATFORM_LINKS = [
  { label: 'Start Research', href: '/research' },
  { label: 'Evidence & Methodology', href: '#approach' },
  { label: 'FAQ', href: '#faq' },
];

const INFORMATION_LINKS = [
  { label: 'Research Limitations', href: '/research-limitations' },
  { label: 'Privacy Information', href: '/privacy' },
  { label: 'Terms of Use', href: '/terms' },
];

export function LandingFooter() {
  const location = useLocation();
  const isLanding = location.pathname === '/';
  const resolveSectionHref = (href: string) =>
    href.startsWith('#') && !isLanding ? `/${href}` : href;

  return (
    <footer className="bg-[#0B1427] pb-8 pt-12 text-[#C7D2E4] sm:pt-14">
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.55fr_1fr_1fr_1fr] lg:gap-8">
          <div className="max-w-sm">
            <Link
              to="/"
              aria-label="AWORK.RE home"
              className="inline-flex items-center rounded-xl bg-white px-3 py-2"
            >
              <img src="/logo.png" alt="" className="h-12 w-auto" aria-hidden="true" />
            </Link>
            <p className="mt-4 text-sm font-semibold text-white">Academic Research Intelligence Platform</p>
            <p className="mt-2 text-[13px] leading-relaxed text-[#9FB0C9]">
              Evidence-backed research gap discovery. Explore real academic literature, inspect
              author-reported limitations and develop research questions you can trace back to
              retrieved papers.
            </p>
          </div>

          <nav aria-label="Explore links">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8FA1BC]">
              Explore
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {EXPLORE_LINKS.map((item) => (
                <li key={item.href}>
                  <a
                    href={resolveSectionHref(item.href)}
                    className="rounded-md py-0.5 text-[#C7D2E4] transition-colors hover:text-white"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Platform links">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8FA1BC]">
              Platform
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {PLATFORM_LINKS.map((item) => (
                <li key={item.href}>
                  {item.href.startsWith('/') ? (
                    <Link
                      to={item.href}
                      className="rounded-md py-0.5 text-[#C7D2E4] transition-colors hover:text-white"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <a
                      href={resolveSectionHref(item.href)}
                      className="rounded-md py-0.5 text-[#C7D2E4] transition-colors hover:text-white"
                    >
                      {item.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Information links">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8FA1BC]">
              Information
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {INFORMATION_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    to={item.href}
                    className="rounded-md py-0.5 text-[#C7D2E4] transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs leading-relaxed text-[#8FA1BC] sm:flex-row sm:items-start sm:justify-between">
          <p>
            AWORK.RE retrieves real academic metadata and accessible content. Findings describe only
            the retrieved corpus and are not proof that research is absent or that a paper is
            correct. Always verify against the cited sources.
          </p>
          <p className="shrink-0 sm:text-right">
            &copy; {new Date().getFullYear()} AWORK.RE. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
