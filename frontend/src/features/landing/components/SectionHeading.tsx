import type { ReactNode } from 'react';

interface SectionHeadingProps {
  id?: string;
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: 'left' | 'center';
  tone?: 'light' | 'dark';
  className?: string;
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  align = 'left',
  tone = 'light',
  className = '',
}: SectionHeadingProps) {
  const alignment = align === 'center' ? 'mx-auto text-center items-center' : 'items-start';
  const titleColor = tone === 'dark' ? 'text-white' : 'text-[#172033]';
  const descriptionColor = tone === 'dark' ? 'text-[#C9D4E8]' : 'text-[#566277]';
  const eyebrowColor = tone === 'dark' ? 'text-[#9BB5FF]' : 'text-[#2F5AD9]';

  return (
    <div className={`flex max-w-3xl flex-col ${alignment} ${className}`.trim()}>
      {eyebrow && (
        <p className={`mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] ${eyebrowColor}`}>
          {eyebrow}
        </p>
      )}
      <h2
        id={id}
        className={`text-balance text-3xl font-semibold tracking-[-0.035em] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.1] ${titleColor}`}
      >
        {title}
      </h2>
      {description && (
        <p className={`mt-4 max-w-2xl text-base leading-relaxed sm:text-[17px] ${descriptionColor}`}>
          {description}
        </p>
      )}
    </div>
  );
}
