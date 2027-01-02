'use client';
import { useSearchKey } from '@raylinea/ui';
import { useEffect, useLayoutEffect, useRef } from 'react';

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(?:INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** A dialog or a list over the page has the keys to itself; a message in the corner has not. */
const isCovered = () =>
  document.querySelector('[role="dialog"]:not([data-slot="toast"]),[role="menu"]') !== null;

/** How long the letter after `G` is waited for. */
const GO_WAIT_MS = 1500;

interface ShortcutActs {
  readonly search: () => void;
  /** One letter alone. */
  readonly keys: Readonly<Record<string, () => void>>;
  /** The letter after `G`. */
  readonly goTo: Readonly<Record<string, () => void>>;
}

/** The keys that work on every page. A letter is never one while somebody types or something is open. */
export function useShortcuts(acts: ShortcutActs): void {
  const now = useRef(acts);
  const goSince = useRef(0);
  useLayoutEffect(() => {
    now.current = acts;
  });
  useSearchKey(acts.search);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const isHeld = event.ctrlKey || event.metaKey || event.altKey;
      if (isHeld || event.defaultPrevented || isTyping(event.target) || isCovered()) return;
      const key = event.key.toLowerCase();
      const isAfterGo = event.timeStamp - goSince.current < GO_WAIT_MS && goSince.current > 0;
      goSince.current = key === 'g' ? event.timeStamp : 0;
      const act = (isAfterGo ? now.current.goTo : now.current.keys)[key];
      if (act === undefined) return;
      event.preventDefault();
      act();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
