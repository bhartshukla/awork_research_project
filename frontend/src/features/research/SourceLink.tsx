import type { ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';

/** Render an http(s) link only; missing or unsafe URLs render nothing. */
export function SourceLink({
  href,
  children,
  className = '',
}: {
  href: string | null;
  children: ReactNode;
  className?: string;
}) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex items-center gap-1 font-medium text-[#1f5c4b] hover:underline ${className}`}
    >
      {children}
      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
    </a>
  );
}
