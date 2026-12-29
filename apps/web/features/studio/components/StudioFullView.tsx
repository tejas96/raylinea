'use client';
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';

/** A paper or a drawing on the screen, over everything; Esc closes it. */
export function StudioFullView({
  className,
  title,
  onClose,
  onKey,
  children,
}: {
  className?: string;
  title: string;
  onClose: () => void;
  onKey?: (key: string) => void;
  children: ReactNode;
}) {
  const page = useRef<HTMLDialogElement>(null);
  const [tabbed, setTabbed] = useState(false);
  useLayoutEffect(() => {
    const at = page.current;
    at?.showModal();
    // Closed before it goes: the focus goes back to where it came from only then.
    return () => at?.close();
  }, []);
  return (
    <dialog
      ref={page}
      className={`hg-paper-view ${className ?? ''}`}
      aria-label={title}
      onClose={() => {
        // One that was closed and opened again in the same turn is not closed.
        if (page.current?.open !== true) onClose();
      }}
      // The studio under it hears no key: an Undo there would change the design that this paper is of.
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Tab') setTabbed(true);
        if (!(event.metaKey || event.ctrlKey || event.altKey)) onKey?.(event.key);
      }}
      data-tabbed={tabbed}
    >
      {children}
    </dialog>
  );
}
