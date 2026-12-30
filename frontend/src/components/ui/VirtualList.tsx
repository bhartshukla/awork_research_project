import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';

const THRESHOLD = 24;
const OVERSCAN = 650;

export function VirtualList<T>({ items, itemKey, estimate, label, children, className = '' }: {
  items: readonly T[]; itemKey: (item: T) => string; estimate: number; label: string;
  children: (item: T) => ReactNode; className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const heights = useRef(new Map<string, number>());
  const [revision, remeasure] = useState(0);
  const [viewport, setViewport] = useState({ from: 0, to: 1120 });
  const [all, setAll] = useState(false);
  const [focused, setFocused] = useState<string>();
  const [expanded, setExpanded] = useState<string[]>([]);
  const canWindow = items.length > THRESHOLD && typeof ResizeObserver !== 'undefined';
  const virtual = canWindow && !all;
  const rows = useMemo(() => {
    let offset = 0;
    return items.map((item) => {
      const key = itemKey(item);
      const start = offset;
      offset += heights.current.get(key) ?? estimate;
      return { item, key, start, end: offset };
    });
  }, [items, itemKey, estimate, revision]);

  useLayoutEffect(() => {
    if (!virtual) return;
    let frame = 0;
    const update = () => {
      const top = root.current?.getBoundingClientRect().top ?? 0;
      const from = Math.max(0, -top - OVERSCAN);
      const to = Math.max(0, window.innerHeight - top + OVERSCAN);
      setViewport((previous) => previous.from === from && previous.to === to ? previous : { from, to });
    };
    const schedule = () => { window.cancelAnimationFrame(frame); frame = window.requestAnimationFrame(update); };
    // Other workspace panels can move the list without resizing it.
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    update();
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [virtual]);

  const visible = rows.filter(({ key, start, end }) => !virtual || key === focused || expanded.includes(key) ||
    (end >= viewport.from && start <= viewport.to));
  const visibleKeys = JSON.stringify(visible.map(({ key }) => key));
  useLayoutEffect(() => {
    const list = root.current;
    function trackExpanded(event: Event) {
      if (!(event.target instanceof HTMLDetailsElement)) return;
      const row = event.target.closest<HTMLElement>('[data-row]');
      const key = row?.dataset.row;
      if (!key) return;
      const open = Boolean(row?.querySelector('details[open]'));
      setExpanded((keys) => open ? keys.includes(key) ? keys : [...keys, key] : keys.filter((value) => value !== key));
    }
    list?.addEventListener('toggle', trackExpanded, true);
    return () => list?.removeEventListener('toggle', trackExpanded, true);
  }, []);

  useLayoutEffect(() => {
    if (!virtual || !root.current) return;
    const observer = new ResizeObserver((entries) => {
      let changed = false;
      for (const { target } of entries) {
        const key = (target as HTMLElement).dataset.row;
        const height = Math.ceil(target.getBoundingClientRect().height);
        if (key && height > 0 && heights.current.get(key) !== height) {
          heights.current.set(key, height);
          changed = true;
        }
      }
      if (changed) remeasure((value) => value + 1);
    });
    root.current.querySelectorAll(':scope > div > [data-row]').forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, [virtual, visibleKeys]);

  let previousEnd = 0;
  return <div className={className}>
    {canWindow && <button type="button" className="see-more-link mb-2" aria-pressed={all} onClick={() => setAll(!all)}>
      {all ? 'Optimize list display' : 'Render all listed results'}
    </button>}
    <div ref={root} role="list" aria-label={label} className="virtual-list">
      {visible.map(({ item, key, start, end }) => {
        const space = start - previousEnd;
        previousEnd = end;
        return <div key={key} style={space > 0 ? { paddingTop: space } : undefined}>
          <div role="listitem" className="virtual-row" data-row={key} onFocusCapture={() => setFocused(key)}
            onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused((value) => value === key ? undefined : value); }}>{children(item)}</div>
        </div>;
      })}
      {virtual && <div aria-hidden="true" style={{ height: Math.max(0, (rows[rows.length - 1]?.end ?? 0) - previousEnd) }} />}
    </div>
  </div>;
}
