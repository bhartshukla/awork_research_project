interface SectionHeadingProps {
  id: string;
  eyebrow: string;
  title: string;
  description?: string;
  tone?: 'light' | 'dark';
  align?: 'left' | 'center';
  className?: string;
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  tone = 'light',
  align = 'left',
  className = '',
}: SectionHeadingProps) {
  const dark = tone === 'dark';

  return (
    <div
      className={`max-w-3xl ${align === 'center' ? 'mx-auto text-center' : ''} ${className}`}
    >
      <p
        className={`text-[11px] font-semibold uppercase tracking-[0.18em] ${
          dark ? 'text-[#9DB7FF]' : 'text-[#2F5AD9]'
        }`}
      >
        {eyebrow}
      </p>
      <h2
        id={id}
        className={`mt-3 text-balance text-[clamp(1.75rem,3.2vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.035em] ${
          dark ? 'text-white' : 'text-[#101B35]'
        }`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`mt-4 text-pretty text-[15.5px] leading-relaxed ${
            dark ? 'text-[#C7D2E4]' : 'text-[#475467]'
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
}
