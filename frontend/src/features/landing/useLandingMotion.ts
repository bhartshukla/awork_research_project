import { useEffect, type RefObject } from 'react';

export function useLandingMotion(rootRef: RefObject<HTMLElement>, enabled: boolean) {
  useEffect(() => {
    const root = rootRef.current;
    if (!enabled || !root || !window.matchMedia || typeof IntersectionObserver === 'undefined') return;

    const played = new WeakSet<Element>();
    let disposed = false;
    let cleanup: (() => void) | undefined;

    void import('gsap').then(({ gsap }) => {
      if (disposed) return;
      const motion = gsap.matchMedia(root);
      cleanup = () => motion.revert();

      motion.add('(prefers-reduced-motion: no-preference)', (context) => {
        let observing = true;
        const observer = new IntersectionObserver((entries) => {
          if (!observing) return;
          const visible: Element[] = [];
          for (const { target, isIntersecting } of entries) {
            if (!isIntersecting) continue;
            observer.unobserve(target);
            if (played.has(target)) continue;
            played.add(target);
            if (!target.contains(document.activeElement)) visible.push(target);
          }
          if (!visible.length) return;

          context.add(() => {
            gsap.fromTo(visible, { opacity: 0.45, y: 16 }, {
              opacity: 1,
              y: 0,
              duration: 0.65,
              ease: 'power2.out',
              stagger: 0.055,
              clearProps: 'opacity,transform',
            });
          });
        }, { rootMargin: '0px 0px 24px 0px', threshold: 0.05 });

        root.querySelectorAll('[data-landing-reveal]').forEach((element) => {
          if (!played.has(element)) observer.observe(element);
        });
        return () => {
          observing = false;
          observer.disconnect();
        };
      });
    }).catch(() => {
      cleanup?.();
    });

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [enabled, rootRef]);
}
