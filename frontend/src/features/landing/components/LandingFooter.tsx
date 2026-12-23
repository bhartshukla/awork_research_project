import { Link } from 'react-router-dom';
import { NAV_LINKS } from '../content';

const FOOTER_LINKS = [...NAV_LINKS, { label: 'Start Research', href: '/research' }];

export function LandingFooter() {
  return (
    <footer className="bg-[#0B1427] py-10 text-[#C7D2E4]">
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-8 px-5 sm:px-8 lg:flex-row lg:items-start lg:justify-between lg:px-10">
        <div className="max-w-md">
          <Link
            to="/"
            aria-label="AWORK.RE home"
            className="inline-flex items-center gap-2.5 rounded-md"
          >
            <img src="/awork-logo.svg" alt="" className="h-7 w-7" aria-hidden="true" />
            <span className="text-[17px] font-bold tracking-[-0.035em] text-white">
              AWORK<span className="text-[#7EA0FF]">.RE</span>
            </span>
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-[#9FB0C9]">
            Academic Research Intelligence Platform for evidence-backed research gap discovery.
            No source. No unsupported factual claim.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {FOOTER_LINKS.map((item) => (
            <Link
              key={item.href}
              to={item.href.startsWith('#') ? `/${item.href}` : item.href}
              className="rounded-md py-1 text-[#C7D2E4] transition-colors hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="mx-auto mt-8 w-full max-w-[1240px] border-t border-white/10 px-5 pt-5 text-xs text-[#8FA1BC] sm:px-8 lg:px-10">
        <p>
          AWORK.RE retrieves real academic metadata and accessible content. Findings describe only
          the retrieved corpus and are not proof that research is absent or that a paper is correct.
        </p>
      </div>
    </footer>
  );
}
