import { useLayoutEffect, useRef, type ReactNode } from 'react';

export function ModalDialog({ labelId, descriptionId, children, className = '', preventClose = false, onClose }: {
  labelId: string; descriptionId?: string; children: ReactNode; className?: string;
  preventClose?: boolean; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const trigger = document.activeElement;
    const overflow = document.body.style.overflow;
    if (typeof element.showModal === 'function') element.showModal();
    else element.setAttribute('open', '');
    document.body.style.overflow = 'hidden';
    element.querySelector<HTMLElement>('[data-initial-focus]')?.focus({ preventScroll: true });
    return () => {
      if (typeof element.close === 'function') element.close();
      else element.removeAttribute('open');
      document.body.style.overflow = overflow;
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  return <dialog ref={dialog} aria-modal="true" aria-labelledby={labelId} aria-describedby={descriptionId}
    className={`app-dialog ${className}`} onCancel={(event) => { event.preventDefault(); if (!preventClose) onClose(); }}
    onKeyDown={(event) => {
      if (event.key === 'Escape' && typeof dialog.current?.showModal !== 'function') {
        event.preventDefault();
        if (!preventClose) onClose();
      }
    }}>
    {children}
  </dialog>;
}
