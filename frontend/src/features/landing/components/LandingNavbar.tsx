import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Platform', href: '#platform' },
  { label: 'Features', href: '#features' },
  { label: 'Workflow', href: '#workflow' },
  { label: 'For Researchers', href: '#researchers' },
  { label: 'FAQ', href: '#faq' },
];

const workspaceCta =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#3867F5] font-semibold text-white shadow-[0_8px_20px_-12px_rgba(56,103,245,0.85)] transition-colors hover:bg-[#2F5AD9]';

export function LandingNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const trigger = triggerRef.current;
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        return;
      }

      if (event.key !== 'Tab' || !panelRef.current) return;
      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.getClientRects().length > 0);

      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(focusTimer);
      trigger?.focus();
    };
  }, [mobileOpen]);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-[#E5EAF2]/90 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] w-full max-w-[1200px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-10">
          <Link
            to="/"
            aria-label="AWORK.RE home"
            className="inline-flex min-h-11 items-center gap-2.5 rounded-md"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE4F0] bg-[#F6F8FC]">
              <img src="/awork-logo.svg" alt="" className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-[17px] font-bold tracking-[-0.035em] text-[#101B35]">
              AWORK<span className="text-[#3867F5]">.RE</span>
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-7 lg:flex">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-md py-2 text-[13px] font-medium text-[#566277] transition-colors hover:text-[#172033]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/dashboard"
              className={`${workspaceCta} px-3 text-xs sm:px-4 sm:text-sm`}
            >
              Open Workspace
              <ArrowRight className="hidden h-4 w-4 sm:block" aria-hidden="true" />
            </Link>
            <button
              ref={triggerRef}
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#DCE4F0] bg-white text-[#172033] transition-colors hover:bg-[#F6F8FC] lg:hidden"
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              aria-controls="landing-mobile-menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div
          ref={panelRef}
          id="landing-mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className="fixed inset-0 z-[60] flex flex-col bg-white lg:hidden"
        >
          <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#E5EAF2] px-5 sm:px-8">
            <Link
              to="/"
              aria-label="AWORK.RE home"
              onClick={() => setMobileOpen(false)}
              className="inline-flex min-h-11 items-center gap-2.5 rounded-md"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE4F0] bg-[#F6F8FC]">
                <img src="/awork-logo.svg" alt="" className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-[17px] font-bold tracking-[-0.035em] text-[#101B35]">
                AWORK<span className="text-[#3867F5]">.RE</span>
              </span>
            </Link>
            <button
              ref={closeRef}
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#DCE4F0] bg-white text-[#172033] transition-colors hover:bg-[#F6F8FC]"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Mobile navigation" className="flex-1 overflow-y-auto px-5 py-8 sm:px-8">
            <div className="space-y-1">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-12 items-center justify-between rounded-lg px-3 text-[17px] font-semibold text-[#172033] transition-colors hover:bg-[#F6F8FC]"
                >
                  {item.label}
                  <ArrowRight className="h-4 w-4 text-[#68748A]" aria-hidden="true" />
                </a>
              ))}
            </div>

            <div className="mt-8 border-t border-[#E5EAF2] pt-6">
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className={`${workspaceCta} w-full px-4 text-sm`}
              >
                Open Workspace
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <p className="mt-3 text-center text-xs leading-relaxed text-[#566277]">
                Start exploring without mandatory registration.
              </p>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
