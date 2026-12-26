import type { LucideIcon } from 'lucide-react';

export interface MetricItem {
  label: string;
  value: string | number;
  note?: string;
  icon?: LucideIcon;
  tone?: 'blue' | 'green' | 'amber' | 'purple' | 'red';
}

const TONE_STYLE: Record<string, { bg: string; color: string }> = {
  blue: { bg: 'var(--ws-accent-soft)', color: 'var(--ws-accent)' },
  green: { bg: 'var(--ws-green-soft)', color: 'var(--ws-green)' },
  amber: { bg: 'var(--ws-amber-soft)', color: 'var(--ws-amber)' },
  purple: { bg: 'var(--ws-purple-soft)', color: 'var(--ws-purple)' },
  red: { bg: 'var(--ws-red-soft)', color: 'var(--ws-red)' },
};

export function ResearchMetrics({
  items,
  columns = 4,
}: {
  items: MetricItem[];
  columns?: 3 | 4;
}) {
  return (
    <div className={`ws-grid ${columns === 3 ? 'ws-grid-3' : 'ws-grid-4'}`}>
      {items.map((item) => {
        const Icon = item.icon;
        const style = TONE_STYLE[item.tone ?? 'blue'];
        return (
          <div className="ws-stat" key={item.label}>
            <div className="ws-stat-label">
              {Icon && (
                <span
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md"
                  style={{ background: style.bg, color: style.color }}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              )}
              {item.label}
            </div>
            <div className="ws-stat-value">{item.value}</div>
            {item.note && <div className="ws-stat-note">{item.note}</div>}
          </div>
        );
      })}
    </div>
  );
}
