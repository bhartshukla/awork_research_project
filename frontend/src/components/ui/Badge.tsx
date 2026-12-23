import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'neutral' | 'blue' | 'green' | 'amber' | 'red';
  className?: string;
  title?: string;
}

const BADGE_VARIANTS: Record<NonNullable<BadgeProps['variant']>, string> = {
  neutral: 'border-[#DCE4F0] bg-[#F6F8FC] text-[#475467]',
  blue: 'border-[#B9C8F5] bg-[#EEF2FF] text-[#1F3F9E]',
  green: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  amber: 'border-amber-200 bg-amber-50 text-amber-900',
  red: 'border-red-200 bg-red-50 text-red-800',
};

export function Badge({ children, variant = 'neutral', className = '', title }: BadgeProps) {
  return (
    <span
      title={title}
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium leading-5 ${BADGE_VARIANTS[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
