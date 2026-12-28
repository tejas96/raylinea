'use client';
import { type RefObject, useEffect, useRef } from 'react';
import { focusFor, useKeyLast } from './use-key-last';

/**
 * The keyboard's way from a page of the signs to the next: the control pressed goes with its page, so the
 * focus, which would fall to the map, goes to the title of the page that came.
 */
export function useApprovalFocus(page: string): RefObject<HTMLDivElement | null> {
  const holder = useRef<HTMLDivElement | null>(null);
  const keyed = useKeyLast();
  const last = useRef(page);
  useEffect(() => {
    if (last.current === page) return;
    last.current = page;
    // A frame on: a focus with no control is given to the map by then.
    const frame = requestAnimationFrame(() => {
      const at = document.activeElement;
      if (at !== document.body && at?.matches('.hg-studio-scene') !== true) return;
      focusFor(holder.current?.querySelector<HTMLElement>('h2'), keyed.current, {
        preventScroll: true,
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [page, keyed]);
  return holder;
}
