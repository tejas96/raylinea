'use client';
import { type RefObject, useEffect, useRef } from 'react';
import { focusFor, useKeyLast } from './use-key-last';

/**
 * The keyboard's way from a page of a window to the next: the control pressed goes with its page, so the focus,
 * which would fall to the map, goes to the title of the page that came (`to`: to another part of it).
 */
export function usePageFocus<Holder extends HTMLElement = HTMLDivElement>(
  page: string,
  to = 'h2',
): RefObject<Holder | null> {
  const holder = useRef<Holder | null>(null);
  const keyed = useKeyLast();
  const last = useRef(page);
  useEffect(() => {
    if (last.current === page) return;
    last.current = page;
    // A frame on: a focus with no control is given to the map by then.
    const frame = requestAnimationFrame(() => {
      const at = document.activeElement;
      if (at !== document.body && at?.matches('.hg-studio-scene') !== true) return;
      focusFor(holder.current?.querySelector<HTMLElement>(to), keyed.current, {
        preventScroll: true,
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [page, to, keyed]);
  return holder;
}
