import type { ReactNode } from 'react';
import { Info } from 'lucide-react';

/**
 * Compact, keyboard-accessible explanation icon. Uses a native disclosure so
 * it works on touch devices as well as with a keyboard. On small screens the
 * explanation appears as a fixed card above the bottom edge so it never causes
 * horizontal overflow; from `sm` up it anchors beside the icon.
 */
export function InfoTip({
  label,
  children,
  className = '',
  align = 'left',
}: {
  label: string;
  children: ReactNode;
  className?: string;
  align?: 'left' | 'right';
}) {
  return (
    <details className={`no-print relative inline-block shrink-0 align-middle ${className}`}>
      <summary
        aria-label={`Explain: ${label}`}
        title={label}
        className="inline-flex h-5 w-5 cursor-pointer list-none items-center justify-center rounded-full border border-[#c6bca6] bg-white text-[#46534c] transition-colors hover:border-[#a9c5b7] hover:text-[#1f5c4b] [&::-webkit-details-marker]:hidden"
      >
        <Info className="h-3 w-3" aria-hidden="true" />
      </summary>
      <div
        className={`fixed inset-x-4 bottom-4 z-[85] rounded-lg border border-[#d5cdbb] bg-white p-3 text-left text-[11px] font-normal leading-relaxed text-[#46534c] shadow-[0_16px_36px_-16px_rgba(23, 37, 31,0.55)] sm:absolute sm:inset-x-auto sm:bottom-auto sm:top-6 sm:z-50 sm:w-56 ${
          align === 'right' ? 'sm:right-0' : 'sm:left-0'
        }`}
      >
        {children}
      </div>
    </details>
  );
}
