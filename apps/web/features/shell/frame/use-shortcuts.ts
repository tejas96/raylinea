'use client';
import { useSearchKey } from '@raylinea/ui';
import { useEffect, useLayoutEffect, useRef } from 'react';

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(?:INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** The keys that work on every page. A letter alone is never one while somebody types. */
export function useShortcuts(acts: {
  readonly search: () => void;
  readonly keys: () => void;
}): void {
  const now = useRef(acts);
  useLayoutEffect(() => {
    now.current = acts;
  });
  useSearchKey(acts.search);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '?' || event.defaultPrevented || isTyping(event.target)) return;
      event.preventDefault();
      now.current.keys();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
