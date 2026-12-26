import { CalendarDays } from 'lucide-react';
import { Badge } from './WorkspaceUi';

export interface TimelineItem {
  id: string;
  title: string;
  date?: string | null;
  meta?: string;
  description?: string;
  status?: 'done' | 'open' | 'today' | 'overdue';
}

function parseDate(value?: string | null): number {
  if (!value) return Number.MAX_SAFE_INTEGER;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? Number.MAX_SAFE_INTEGER : time;
}

function formatTimelineDate(value?: string | null): string {
  if (!value) return 'No date set';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function ResearchTimeline({
  items,
  emptyLabel = 'No milestones or dated tasks yet.',
}: {
  items: TimelineItem[];
  emptyLabel?: string;
}) {
  if (items.length === 0) {
    return (
      <p className="rounded-[10px] border border-dashed border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] px-3 py-4 text-xs text-[var(--ws-muted)]">
        {emptyLabel}
      </p>
    );
  }

  const sorted = [...items].sort((a, b) => parseDate(a.date) - parseDate(b.date));

  return (
    <ol className="relative ml-1.5 space-y-3 border-l border-[var(--ws-line-strong)] pl-4">
      {sorted.map((item) => {
        const tone =
          item.status === 'done'
            ? 'green'
            : item.status === 'overdue'
              ? 'red'
              : item.status === 'today'
                ? 'amber'
                : 'blue';
        return (
          <li key={item.id} className="relative">
            <span
              className="absolute -left-[21.5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white"
              style={{
                background:
                  tone === 'green'
                    ? 'var(--ws-green)'
                    : tone === 'red'
                      ? 'var(--ws-red)'
                      : tone === 'amber'
                        ? '#c28d2c'
                        : 'var(--ws-accent)',
              }}
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[var(--ws-ink)]">{item.title}</span>
              {item.status && (
                <Badge tone={tone}>
                  {item.status === 'done'
                    ? 'Completed'
                    : item.status === 'overdue'
                      ? 'Overdue'
                      : item.status === 'today'
                        ? 'Due today'
                        : 'Planned'}
                </Badge>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[var(--ws-muted)]">
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-3 w-3" aria-hidden="true" />
                {formatTimelineDate(item.date)}
              </span>
              {item.meta && <span>· {item.meta}</span>}
            </div>
            {item.description && (
              <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                {item.description}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
