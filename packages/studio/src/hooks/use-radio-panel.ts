'use client';
import { type RefObject, useEffect, useInsertionEffect, useRef } from 'react';
import { focusFor, useKeyLast } from './use-key-last';
import { usePressAway } from './use-press-away';

/**
 * A panel of choices opened from a button (the picture panel, the Objects step's lists) — the web's platform
 * adapter: it opens on the choice in force, as a radio group does, the arrows walk its choices, Esc
 * or a press outside closes it, and the button takes the focus back. The Esc is the
 * panel's: the studio's own Esc leaves the job in hand alone.
 */
export function useRadioPanel(
  panel: RefObject<HTMLElement | null>,
  open: boolean,
  onClose: () => void,
  /** The button that opened it, which takes the focus back and closes the panel itself. */
  opener: RefObject<HTMLElement | null>,
  /** A selector of the opener, so a press on it is not a press outside. */
  keep: string,
): void {
  usePressAway(panel, open, onClose, keep);
  useRadioKeys(panel, open, onClose, () => opener.current);
}

/** The same of a panel that stays open while a person works on the model beside it. */
export function useRadioKeys(
  panel: RefObject<HTMLElement | null>,
  open: boolean,
  onClose: () => void,
  /** The button that opened it, or its holder, as it stands once the panel is closed. */
  opener: () => HTMLElement | null,
): void {
  // Closed by Esc, its × or a choice, the panel took the focus with it: the opener takes it back once
  // it is on the screen again (on a phone the tools come back as the panel goes). A press outside
  // that put the focus somewhere keeps it there.
  const was = useRef(open);
  const keyed = useKeyLast();
  const back = useRef(opener);
  useInsertionEffect(() => {
    back.current = opener;
  });
  useEffect(() => {
    const closed = was.current && !open;
    was.current = open;
    if (!closed) return;
    const frame = requestAnimationFrame(() => {
      if (document.activeElement !== document.body && document.activeElement !== null) return;
      const at = back.current();
      const button = at?.matches('button, [role="button"]') ? at : at?.querySelector('button');
      focusFor(button, keyed.current);
    });
    return () => cancelAnimationFrame(frame);
  }, [open, keyed]);
  // The newest close, read when a key comes: a studio that draws again keeps the panel as it is.
  const close = () => onClose();
  const closeNow = useRef(close);
  useInsertionEffect(() => {
    closeNow.current = close;
  });
  useEffect(() => {
    if (!open) return;
    const radios = () =>
      Array.from(
        panel.current?.querySelectorAll<HTMLElement>(
          '[role="radio"]:not(:disabled):not([aria-disabled="true"])',
        ) ?? [],
      );
    // Opened, it lands once on the choice in force; the arrows then walk from there.
    const checked = panel.current?.querySelector<HTMLElement>(
      '[role="radio"][aria-checked="true"]',
    );
    focusFor(checked ?? radios()[0], keyed.current);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeNow.current();
        return;
      }
      const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
      if (by === undefined) return;
      const all = radios();
      const at = all.indexOf(document.activeElement as HTMLElement);
      if (at === -1) return;
      event.preventDefault();
      all[(at + by + all.length) % all.length]?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, panel, keyed]);
}
