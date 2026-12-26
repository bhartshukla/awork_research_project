import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ListTree } from 'lucide-react';

interface ReportNavItem {
  id: string;
  label: string;
}

interface ReportNavGroup {
  label: string;
  items: ReportNavItem[];
}

const REPORT_NAV_GROUPS: ReportNavGroup[] = [
  {
    label: 'Overview',
    items: [
      { id: 'report-overview', label: 'Research Overview' },
      { id: 'report-landscape', label: 'Literature Landscape' },
    ],
  },
  {
    label: 'Understand the literature',
    items: [
      { id: 'report-themes', label: 'Research Themes' },
      { id: 'report-limitations', label: 'Author-Reported Limitations' },
      { id: 'report-future-directions', label: 'Future Research Directions' },
    ],
  },
  {
    label: 'Discover research gaps',
    items: [
      { id: 'report-gaps', label: 'Potential Research Gaps' },
      { id: 'report-gap-guide', label: 'Evidence strength & coverage' },
      { id: 'report-evidence', label: 'Supporting evidence (all excerpts)' },
    ],
  },
  {
    label: 'Develop research questions',
    items: [{ id: 'report-questions', label: 'Evidence-Backed Research Questions' }],
  },
  {
    label: 'Evidence & export',
    items: [
      { id: 'report-evidence', label: 'Supporting Evidence' },
      { id: 'report-references', label: 'References' },
      { id: 'report-export', label: 'Export' },
    ],
  },
];

const OBSERVED_SECTION_IDS = [
  'report-overview',
  'report-landscape',
  'report-themes',
  'report-limitations',
  'report-future-directions',
  'report-gaps',
  'report-gap-guide',
  'report-questions',
  'report-evidence',
  'report-references',
  'report-export',
];

export function ReportNav() {
  const [activeId, setActiveId] = useState('report-overview');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        const next = OBSERVED_SECTION_IDS.find((id) => visible.has(id));
        if (next) setActiveId(next);
      },
      { rootMargin: '-88px 0px -68% 0px', threshold: 0 }
    );
    for (const id of OBSERVED_SECTION_IDS) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <aside
      aria-label="Report navigation"
      className="no-print hidden lg:sticky lg:top-[84px] lg:block lg:self-start"
    >
      <div className="max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl border border-[#e2dccd] bg-white p-4 shadow-[0_16px_38px_-32px_rgba(23, 37, 31,0.45)]">
        <p className="flex items-center gap-1.5 px-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#1f5c4b]">
          <ListTree className="h-3.5 w-3.5" aria-hidden="true" />
          Report sections
        </p>
        <nav aria-label="Report sections" className="mt-3 space-y-3.5">
          {REPORT_NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#4f5c54]">
                {group.label}
              </p>
              <ul className="mt-1 space-y-0.5">
                {group.items.map((item) => {
                  const active = activeId === item.id;
                  return (
                    <li key={`${group.label}-${item.id}`}>
                      <a
                        href={`#${item.id}`}
                        aria-current={active ? 'location' : undefined}
                        onClick={() => setActiveId(item.id)}
                        className={`block rounded-lg px-2 py-1.5 text-xs leading-snug transition-colors ${
                          active
                            ? 'bg-[#e7efe9] font-semibold text-[#164637]'
                            : 'text-[#46534c] hover:bg-[#f4efe3] hover:text-[#17251f]'
                        }`}
                      >
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <p className="mt-4 border-t border-[#e2dccd] px-1 pt-3 text-[11px] leading-relaxed text-[#4f5c54]">
          All findings describe only the retrieved corpus and remain potential research directions,
          not proof that research is absent.
        </p>
      </div>
    </aside>
  );
}

export function ReportMobileNav() {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  const close = () => {
    if (detailsRef.current) detailsRef.current.open = false;
  };

  return (
    <details
      ref={detailsRef}
      className="no-print group sticky top-[76px] z-30 rounded-2xl border border-[#d5cdbb] bg-white/95 shadow-[0_12px_30px_-24px_rgba(23, 37, 31,0.5)] backdrop-blur lg:hidden"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2 text-sm font-semibold text-[#17251f]">
          <ListTree className="h-4 w-4 text-[#1f5c4b]" aria-hidden="true" />
          Explore report sections
        </span>
        <ChevronDown
          className="h-4 w-4 text-[#4f5c54] transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <nav
        aria-label="Report sections on mobile"
        className="max-h-[70vh] overflow-y-auto border-t border-[#e2dccd] px-4 py-3"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {REPORT_NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#4f5c54]">
                {group.label}
              </p>
              <ul className="mt-1 space-y-0.5">
                {group.items.map((item) => (
                  <li key={`${group.label}-${item.id}`}>
                    <a
                      href={`#${item.id}`}
                      onClick={close}
                      className="block rounded-lg px-2 py-1.5 text-xs leading-snug text-[#46534c] transition-colors hover:bg-[#f4efe3] hover:text-[#17251f]"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>
    </details>
  );
}
