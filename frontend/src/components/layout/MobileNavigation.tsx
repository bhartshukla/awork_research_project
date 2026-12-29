import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { Logo } from '../ui/Logo';

export function MobileNavigation({ children, className = 'md:hidden' }: {
  children: ReactNode; className?: string;
}) {
  const { key } = useLocation();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => { setOpen(false); }, [key]);
  useEffect(() => {
    const element = drawer.current;
    if (!element || !open || element.open) return;
    element.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onResize = () => {
      if (trigger.current && getComputedStyle(trigger.current).display === 'none') setOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      element.close();
      document.body.style.overflow = previous;
      if (trigger.current && getComputedStyle(trigger.current).display !== 'none') {
        trigger.current.focus({ preventScroll: true });
      }
    };
  }, [open]);

  return <>
    <button ref={trigger} type="button" className={`nav-icon-button ${className}`} aria-label="Open navigation"
      aria-expanded={open} aria-controls={id} onClick={() => setOpen(true)}><Icon name="menu-line" /></button>
    <dialog ref={drawer} id={id} className="mobile-drawer" aria-label="Mobile navigation"
      onCancel={(event) => { event.preventDefault(); setOpen(false); }}
      onClick={(event) => {
        const target = event.target;
        if (target === event.currentTarget || (target instanceof Element && target.closest('a'))) setOpen(false);
      }}>
      <div className="mobile-drawer-inner">
        <div className="flex items-center justify-between gap-3">
          <Logo compact />
          <button type="button" className="nav-icon-button" aria-label="Close navigation" onClick={() => setOpen(false)}>
            <Icon name="close-line" />
          </button>
        </div>
        <nav aria-label="Mobile primary" className="mobile-drawer-links">{children}</nav>
      </div>
    </dialog>
  </>;
}
