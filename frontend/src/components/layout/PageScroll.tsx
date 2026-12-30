import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const STORAGE_KEY = 'awork.page-scroll.v1';

function loadPositions() {
  try {
    return new Map<string, number>(JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? '[]'));
  } catch {
    return new Map<string, number>();
  }
}

export function PageScroll() {
  const { key, hash } = useLocation();
  const navigation = useNavigationType();
  const positions = useRef<Map<string, number> | null>(null);

  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => { window.history.scrollRestoration = previous; };
  }, []);

  useLayoutEffect(() => {
    const entries = positions.current ??= loadPositions();
    const saved = navigation === 'POP' ? entries.get(key) : undefined;
    let restoring = saved !== undefined;
    let observer: ResizeObserver | undefined;
    let confirmation = 0;
    const remember = () => {
      if (restoring) return;
      entries.delete(key);
      entries.set(key, window.scrollY);
      const oldest = entries.keys().next().value;
      if (entries.size > 80 && oldest !== undefined) entries.delete(oldest);
    };
    const persist = () => {
      try { window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...entries])); } catch { /* Storage may be blocked. */ }
    };
    const beforeLink = (event: MouseEvent) => {
      const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href]');
      if (!link || link.target === '_blank') return;
      remember();
      persist();
    };
    const stop = () => {
      restoring = false;
      observer?.disconnect();
      remember();
    };
    const restore = () => {
      if (!restoring || saved === undefined) return;
      if (Math.abs(window.scrollY - saved) > 1) window.scrollTo({ top: saved, behavior: 'instant' });
      window.cancelAnimationFrame(confirmation);
      confirmation = window.requestAnimationFrame(() => {
        if (Math.abs(window.scrollY - saved) <= 1) stop();
        else if (document.documentElement.scrollHeight - window.innerHeight >= saved - 1) restore();
      });
    };

    if (restoring && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(restore);
      observer.observe(document.body);
    }
    const frame = window.requestAnimationFrame(() => {
      if (saved !== undefined) { restore(); return; }
      const target = hash && document.getElementById(hash.slice(1));
      if (target) target.scrollIntoView?.({ behavior: 'instant' });
      else if (window.scrollY) window.scrollTo({ top: 0, behavior: 'instant' });
      remember();
    });
    const timeout = window.setTimeout(() => { if (restoring) stop(); }, 2500);
    const interrupt = () => { if (restoring) stop(); };
    window.addEventListener('scroll', remember, { passive: true });
    window.addEventListener('wheel', interrupt, { passive: true });
    window.addEventListener('touchmove', interrupt, { passive: true });
    window.addEventListener('keydown', interrupt);
    window.addEventListener('click', beforeLink, true);
    window.addEventListener('pagehide', persist);
    return () => {
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(confirmation);
      window.clearTimeout(timeout);
      observer?.disconnect();
      window.removeEventListener('scroll', remember);
      window.removeEventListener('wheel', interrupt);
      window.removeEventListener('touchmove', interrupt);
      window.removeEventListener('keydown', interrupt);
      window.removeEventListener('click', beforeLink, true);
      window.removeEventListener('pagehide', persist);
      persist();
    };
  }, [key, hash, navigation]);
  return null;
}
